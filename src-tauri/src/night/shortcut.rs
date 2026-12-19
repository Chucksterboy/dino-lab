use super::{
    adaptive::{Meter, Reading},
    capture::Capture,
    curve::Settings,
    display::{monitor, Adjustment, Outcome},
    Activity, Controls, Mode, Request,
};
use std::{
    ptr::null_mut,
    sync::mpsc::{Receiver, RecvTimeoutError},
    time::{Duration, Instant},
};
use windows_sys::Win32::{
    Foundation::{CloseHandle, HWND, INVALID_HANDLE_VALUE},
    System::Diagnostics::ToolHelp::*,
    UI::{Input::KeyboardAndMouse::*, WindowsAndMessaging::*},
};

const PRESET_ID: i32 = 0x4e4d;
const ADAPTIVE_ID: i32 = 0x4e4e;

// Only inspect the executable name of the foreground PID from a process list.
// No game process handle, keyboard hook or input simulation.
fn is_isle(pid: u32) -> bool {
    unsafe {
        let snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snapshot == INVALID_HANDLE_VALUE {
            return false;
        }
        let mut item = PROCESSENTRY32W::default();
        item.dwSize = size_of_val(&item) as u32;
        let mut ok = Process32FirstW(snapshot, &mut item);
        let mut found = false;
        while ok != 0 {
            if item.th32ProcessID == pid {
                let n = item
                    .szExeFile
                    .iter()
                    .position(|&u| u == 0)
                    .unwrap_or(item.szExeFile.len());
                found = String::from_utf16_lossy(&item.szExeFile[..n])
                    .eq_ignore_ascii_case("TheIsleClient-Win64-Shipping.exe");
                break;
            }
            ok = Process32NextW(snapshot, &mut item);
        }
        CloseHandle(snapshot);
        found
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
struct Game(HWND, u32);
impl Game {
    fn foreground() -> Option<Self> {
        unsafe {
            let hwnd = GetForegroundWindow();
            let mut pid = 0;
            if hwnd.is_null()
                || IsIconic(hwnd) != 0
                || IsWindowVisible(hwnd) == 0
                || GetWindowThreadProcessId(hwnd, &mut pid) == 0
                || pid == 0
            {
                return None;
            }
            Some(Self(hwnd, pid))
        }
    }
    fn alive(self) -> bool {
        let mut pid = 0;
        unsafe { GetWindowThreadProcessId(self.0, &mut pid) != 0 && pid == self.1 }
    }
}

fn toggle(current: Mode, pressed: Mode) -> Mode {
    if current == pressed {
        Mode::Off
    } else {
        pressed
    }
}

// Only reserve keys the user has opted into, and only in the foreground game.
// A conflict on one key must not block the other key or an explicit button.
struct Shortcuts {
    preset: bool,
    adaptive: bool,
}

impl Shortcuts {
    fn register(id: i32, key: u8) -> bool {
        let modifiers = MOD_CONTROL | MOD_SHIFT | MOD_NOREPEAT;
        let vk = VK_F1 as u32 + key as u32 - 1;
        unsafe { RegisterHotKey(null_mut(), id, modifiers, vk) != 0 }
    }

    fn bind(s: Controls, publish: &impl Fn(&str) -> bool) -> Self {
        let preset = s.preset_shortcut && Self::register(PRESET_ID, s.preset.key);
        let adaptive = s.adaptive_shortcut && Self::register(ADAPTIVE_ID, s.preset.adaptive_key);
        match (
            s.preset_shortcut && !preset,
            s.adaptive_shortcut && !adaptive,
        ) {
            (true, true) => publish("error Both shortcuts are unavailable. Choose different keys."),
            (true, false) => publish("error Manual shortcut unavailable. Choose another key."),
            (false, true) => publish("error Adaptive shortcut unavailable. Choose another key."),
            _ => publish("clear"),
        };
        Self { preset, adaptive }
    }

    fn poll(&self, mut mode: Mode) -> Mode {
        let mut msg = MSG::default();
        unsafe {
            while PeekMessageW(&mut msg, null_mut(), WM_HOTKEY, WM_HOTKEY, PM_REMOVE) != 0 {
                match msg.wParam as i32 {
                    PRESET_ID if self.preset => mode = toggle(mode, Mode::Preset),
                    ADAPTIVE_ID if self.adaptive => mode = toggle(mode, Mode::Adaptive),
                    _ => {}
                }
            }
        }
        mode
    }
}
impl Drop for Shortcuts {
    fn drop(&mut self) {
        unsafe {
            if self.preset {
                UnregisterHotKey(null_mut(), PRESET_ID);
            }
            if self.adaptive {
                UnregisterHotKey(null_mut(), ADAPTIVE_ID);
            }
        }
        self.poll(Mode::Off); // discard queued presses when focus or binding changes
    }
}

const CAPTURE_ERROR: &str =
    "Couldn’t read The Isle window. Try borderless mode or use the preset shortcut.";

struct AdaptiveSession {
    capture: Capture,
    meter: Meter,
    next_sample: Instant,
    next_step: Instant,
    last_frame: Instant,
    sent: Option<Reading>,
}

impl AdaptiveSession {
    fn open(game: Game, display: &Adjustment, settings: Settings) -> Outcome<Self> {
        let calibrated = display.calibrated(Settings {
            auto: true,
            contrast: 0,
            ..settings
        });
        if Game::foreground() != Some(game) || !is_isle(game.1) {
            return Err(CAPTURE_ERROR);
        }
        let capture =
            Capture::open(windows::Win32::Foundation::HWND(game.0)).map_err(|_| CAPTURE_ERROR)?;
        let now = Instant::now();
        Ok(Self {
            capture,
            meter: Meter::new(calibrated),
            next_sample: now,
            next_step: now,
            last_frame: now,
            sent: None,
        })
    }

    fn tick(
        &mut self,
        display: &mut Adjustment,
        focused: impl Fn() -> bool,
        publish: &impl Fn(&str) -> bool,
    ) -> Outcome<()> {
        let now = Instant::now();
        if !focused() {
            return Ok(());
        }
        if now >= self.next_sample {
            let scene = self.capture.read().map_err(|_| CAPTURE_ERROR)?;
            if let Some(scene) = scene {
                self.last_frame = now;
                self.meter.observe(scene);
                self.next_sample = now + Duration::from_secs(1);
            } else {
                self.next_sample = now + Duration::from_millis(150);
            }
        }
        if now.duration_since(self.last_frame) > Duration::from_secs(5) {
            return Err("No usable game image for five seconds. Adaptive mode stopped and released the window.");
        }
        if now >= self.next_step && self.meter.reading().is_some() {
            display.apply(self.meter.step(), focused)?;
            self.next_step = now + Duration::from_millis(250);
            let reading = self.meter.reading();
            if self.sent != reading {
                let data = serde_json::to_string(&reading).map_err(|_| CAPTURE_ERROR)?;
                if !publish(&format!("reading {data}")) {
                    return Err(CAPTURE_ERROR);
                }
                self.sent = reading;
            }
        }
        Ok(())
    }
}

fn restore(active: &mut Option<Adjustment>) -> Outcome<()> {
    if let Some(guard) = active {
        if guard.restore().is_err() {
            std::thread::sleep(Duration::from_millis(60));
            guard.restore()?;
        }
        *active = None;
    }
    Ok(())
}

fn run(
    inputs: &Receiver<Request>,
    publish: impl Fn(&str) -> bool,
    active: &mut Option<Adjustment>,
) -> Outcome<()> {
    let Ok(first) = inputs.recv() else {
        return Ok(());
    };
    let mut settings = first.settings;
    let mut mode = first.selection(Mode::Off);
    let mut bound: Option<Shortcuts> = None;
    let mut enabled: Option<Game> = None;
    let mut adaptive: Option<AdaptiveSession> = None;
    let mut cached = (None, false);
    let mut checked = Instant::now();
    let mut state = None;
    loop {
        let front = Game::foreground();
        if front != cached.0 {
            bound = None;
            adaptive = None;
            restore(active)?;
            cached = (front, front.is_some_and(|game| is_isle(game.1)));
        }
        if enabled.is_some_and(|game| !game.alive()) {
            enabled = None;
            mode = Mode::Off;
        }
        let game = front.filter(|_| cached.1);
        if let Some(current) = game {
            let keys = bound.get_or_insert_with(|| Shortcuts::bind(settings, &publish));
            let next = keys.poll(mode);
            if next != mode && Game::foreground() == game {
                adaptive = None;
                restore(active)?;
                mode = next;
                enabled = None;
            }
            if mode != Mode::Off && enabled.is_none() {
                enabled = game;
            }
            let handle = monitor(current.0);
            if enabled != game || active.as_ref().is_some_and(|g| g.monitor != handle) {
                adaptive = None;
                restore(active)?;
            }
            let focused = || Game::foreground() == game && monitor(current.0) == handle;
            if enabled == game && active.is_none() && focused() {
                let display = active.insert(Adjustment::open(handle)?);
                if mode == Mode::Adaptive {
                    adaptive = Some(AdaptiveSession::open(
                        current,
                        display,
                        settings.adaptive_settings(),
                    )?);
                } else {
                    // Apply the saved slot, without recalibrating it.
                    display.apply(settings.preset, focused)?;
                }
                checked = Instant::now();
            }
            if let (Some(session), Some(display)) = (&mut adaptive, active.as_mut()) {
                session.tick(display, focused, &publish)?;
            }
            if checked.elapsed() >= Duration::from_secs(2) {
                if let Some(guard) = active.as_ref() {
                    guard.verify()?;
                }
                checked = Instant::now();
            }
        } else {
            restore(active)?;
        }
        let phase = if adaptive.as_ref().is_some_and(|s| s.sent.is_none()) {
            "measuring"
        } else if active.is_some() {
            "on"
        } else if enabled.is_some() {
            "paused"
        } else if mode == Mode::Off {
            "ready"
        } else {
            "waiting"
        };
        if state != Some((phase, mode)) {
            state = Some((phase, mode));
            let event = Activity {
                phase: phase.to_owned(),
                mode,
            };
            let json = serde_json::to_string(&event).expect("serializable activity");
            if !publish(&format!("state {json}")) {
                return Ok(());
            }
        }
        let delay = if bound.is_some() { 35 } else { 180 };
        match inputs.recv_timeout(Duration::from_millis(delay)) {
            Ok(request) => {
                let next = request.settings;
                let selected = request.selection(mode);
                let (old, new) = (settings.preset, next.preset);
                if settings.preset_shortcut != next.preset_shortcut
                    || settings.adaptive_shortcut != next.adaptive_shortcut
                    || old.key != new.key
                    || old.adaptive_key != new.adaptive_key
                {
                    bound = None;
                }
                // Switching manual slots must not restart capture.
                let changed = match mode {
                    Mode::Off => false,
                    Mode::Adaptive => {
                        old.threshold != new.threshold
                            || settings.adaptive_settings().warmth
                                != next.adaptive_settings().warmth
                    }
                    Mode::Preset => {
                        (old.gamma, old.brightness, old.contrast, old.warmth)
                            != (new.gamma, new.brightness, new.contrast, new.warmth)
                    }
                };
                if selected != mode || changed {
                    adaptive = None;
                    restore(active)?;
                }
                if selected != mode {
                    enabled = None;
                }
                mode = selected;
                settings = next;
                state = None;
            }
            Err(RecvTimeoutError::Disconnected) => return Ok(()),
            Err(RecvTimeoutError::Timeout) => {}
        }
    }
}

pub(super) fn supervise(inputs: Receiver<Request>, publish: impl Fn(&str) -> bool) -> Outcome<()> {
    let mut active = None;
    let result = run(&inputs, publish, &mut active);
    restore(&mut active)?;
    result
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_key_toggles_its_own_mode_and_replaces_the_other() {
        for (key, other) in [
            (Mode::Preset, Mode::Adaptive),
            (Mode::Adaptive, Mode::Preset),
        ] {
            assert_eq!(toggle(Mode::Off, key), key);
            assert_eq!(toggle(key, key), Mode::Off);
            assert_eq!(toggle(other, key), key);
        }
    }
}
