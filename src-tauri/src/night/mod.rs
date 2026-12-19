//! The small worker owns both hotkeys and the single temporary display ramp.
//! Closing its input pipe (including when the parent crashes) triggers restore.
mod adaptive;
mod capture;
mod curve;
mod display;
mod shortcut;

use curve::Settings;
use serde::{Deserialize, Serialize};
use std::{
    io::{self, BufRead, BufReader, Write},
    process::{Child, Command, Stdio},
    sync::{mpsc, Arc, Mutex},
    thread,
};
use tauri::{Manager, State};

const STOPPED: &str = "The night mode helper stopped. Check the display and try again.";

#[derive(Clone, Copy, Debug, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum Mode {
    #[default]
    Off,
    Preset,
    Adaptive,
}

// Only the selected levels reach the worker. Shortcut activation is session-only.
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Controls {
    preset: Settings,
    #[serde(default)]
    adaptive_warmth: Option<i8>,
    preset_shortcut: bool,
    adaptive_shortcut: bool,
}

impl Controls {
    // Keep the user's adaptive calibration independent of manual slot changes.
    fn adaptive_settings(self) -> Settings {
        Settings {
            warmth: self.adaptive_warmth.unwrap_or(self.preset.warmth),
            ..self.preset
        }
    }

    fn armed(self, mode: Mode) -> bool {
        match mode {
            Mode::Preset => self.preset_shortcut,
            Mode::Adaptive => self.adaptive_shortcut,
            Mode::Off => false,
        }
    }
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
struct Request {
    settings: Controls,
    start: Option<Mode>,
}

impl Request {
    fn valid(self) -> bool {
        self.settings.preset.valid()
            && self.settings.adaptive_settings().valid()
            && (self.settings.preset_shortcut || self.settings.adaptive_shortcut)
            && self.start.is_none_or(|mode| self.settings.armed(mode))
    }

    // Ordinary slider edits must never reactivate a mode stopped by hotkey.
    fn selection(self, previous: Mode) -> Mode {
        let mode = self.start.unwrap_or(previous);
        if self.settings.armed(mode) {
            mode
        } else {
            Mode::Off
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
struct Activity {
    phase: String,
    mode: Mode,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Status {
    phase: String,
    mode: Mode,
    message: Option<String>,
    settings: Option<Controls>,
    reading: Option<adaptive::Reading>,
}

impl Status {
    fn off(message: Option<String>) -> Self {
        Self {
            phase: "off".into(),
            mode: Mode::Off,
            message,
            settings: None,
            reading: None,
        }
    }
}

#[derive(Default)]
struct Session {
    child: Option<Child>,
    feedback: Option<thread::JoinHandle<()>>,
    status: Option<Status>,
    events: Arc<Mutex<Updates>>,
}

// A game may be running for hours with the UI in the tray. Keep only the
// latest values, even if the webview never polls for updates.
#[derive(Default)]
struct Updates {
    activity: Option<Activity>,
    message: Option<Option<String>>,
    reading: Option<adaptive::Reading>,
}

impl Updates {
    fn push(&mut self, line: String) {
        if let Some(json) = line.strip_prefix("reading ") {
            self.reading = serde_json::from_str(json).ok();
        } else if let Some(error) = line.strip_prefix("error ") {
            self.message = Some(Some(error.to_owned()));
        } else if line == "clear" {
            self.message = Some(None);
        } else if let Some(json) = line.strip_prefix("state ") {
            self.activity = serde_json::from_str(json).ok();
            if self
                .activity
                .as_ref()
                .is_some_and(|a| a.mode != Mode::Adaptive)
            {
                self.reading = None;
            }
        }
    }
}

#[derive(Default, Clone)]
pub struct Control(Arc<Mutex<Session>>);

impl Session {
    fn start(&mut self) -> Result<(), String> {
        let mut child = Command::new(std::env::current_exe().map_err(|_| STOPPED)?)
            .arg("--night-mode-worker")
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|_| STOPPED)?;
        let out = child.stdout.take().ok_or(STOPPED)?;
        self.child = Some(child);
        self.events = Arc::default();
        let events = self.events.clone();
        self.feedback = Some(thread::spawn(move || {
            for line in BufReader::new(out).lines().map_while(Result::ok) {
                let Ok(mut updates) = events.lock() else {
                    break;
                };
                updates.push(line);
            }
        }));
        Ok(())
    }

    fn refresh(&mut self) -> Status {
        let exited = self
            .child
            .as_mut()
            .is_some_and(|c| matches!(c.try_wait(), Ok(Some(_))));
        if exited {
            self.child = None;
            if let Some(reader) = self.feedback.take() {
                let _ = reader.join();
            }
        }
        if let (Some(s), Ok(mut updates)) = (&mut self.status, self.events.lock()) {
            if let Some(activity) = updates.activity.take() {
                s.phase = activity.phase;
                s.mode = activity.mode;
            }
            if let Some(message) = updates.message.take() {
                s.message = message;
            }
            if s.mode != Mode::Adaptive {
                s.reading = None;
            } else if let Some(reading) = updates.reading.take() {
                s.reading = Some(reading);
            }
        }
        if exited {
            let msg = self
                .status
                .take()
                .and_then(|s| s.message)
                .unwrap_or_else(|| STOPPED.into());
            self.status = Some(Status::off(Some(msg)));
        }
        self.status.clone().unwrap_or_else(|| Status::off(None))
    }

    fn stop(&mut self) -> Result<Status, String> {
        if let Some(child) = self.child.as_mut() {
            drop(child.stdin.take());
            let result = child.wait().map_err(|_| STOPPED)?;
            let end = self.refresh();
            if !result.success() {
                return Ok(end);
            }
        }
        self.status = None;
        Ok(Status::off(None))
    }

    fn set(&mut self, next: Option<Controls>, start: Option<Mode>) -> Result<Status, String> {
        let Some(s) = next else {
            return self.stop();
        };
        let request = Request { settings: s, start };
        if !request.valid() {
            return Err("Invalid night mode setting.".into());
        }
        self.refresh();
        if self.child.is_none() {
            self.start()?;
            self.status = Some(Status {
                phase: "starting".into(),
                mode: Mode::Off,
                settings: Some(s),
                message: None,
                reading: None,
            });
        }
        let line = serde_json::to_string(&request).map_err(|_| STOPPED)?;
        let input = self
            .child
            .as_mut()
            .and_then(|c| c.stdin.as_mut())
            .ok_or(STOPPED)?;
        if writeln!(input, "{line}").is_err() {
            self.stop()?;
            return Err(STOPPED.into());
        }
        if let Some(status) = &mut self.status {
            let mode = request.selection(status.mode);
            if mode != status.mode {
                status.mode = mode;
                status.phase = "starting".into();
                status.reading = None;
            }
            if status.settings.is_some_and(|previous| {
                previous.preset.key != s.preset.key
                    || previous.preset.adaptive_key != s.preset.adaptive_key
                    || previous.adaptive_shortcut != s.adaptive_shortcut
                    || previous.preset_shortcut != s.preset_shortcut
            }) {
                status.message = None;
            }
            status.settings = Some(s);
        }
        Ok(self.status.clone().unwrap_or_else(|| Status::off(None)))
    }
}

pub fn initialize(app: &mut tauri::App) {
    app.manage(Control::default());
}
pub fn shutdown(app: &tauri::AppHandle) {
    if let Some(ctl) = app.try_state::<Control>() {
        if let Ok(mut session) = ctl.0.lock() {
            let _ = session.stop();
        }
    }
}

#[tauri::command]
pub fn night_preview(window: tauri::WebviewWindow, settings: Settings) -> Result<Settings, String> {
    if !settings.valid() {
        return Err("Invalid preset.".into());
    }
    let hwnd = window.hwnd().map_err(|_| STOPPED)?;
    display::preview(display::monitor(hwnd.0), settings).map_err(String::from)
}

#[tauri::command]
pub fn night_status(control: State<'_, Control>) -> Result<Status, String> {
    Ok(control.0.lock().map_err(|_| STOPPED)?.refresh())
}

#[tauri::command]
pub async fn set_night_mode(
    control: State<'_, Control>,
    settings: Option<Controls>,
    start: Option<Mode>,
) -> Result<Status, String> {
    let control = control.inner().clone();
    tauri::async_runtime::spawn_blocking(move || {
        control.0.lock().map_err(|_| STOPPED)?.set(settings, start)
    })
    .await
    .map_err(|_| STOPPED)?
}

pub fn worker() {
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || {
        for line in io::stdin().lock().lines().map_while(Result::ok) {
            let Ok(s) = serde_json::from_str::<Request>(&line) else {
                break;
            };
            if !s.valid() || tx.send(s).is_err() {
                break;
            }
        }
    });
    let write = |msg: &str| {
        let mut out = io::stdout().lock();
        writeln!(out, "{msg}").and_then(|_| out.flush()).is_ok()
    };
    if let Err(e) = shortcut::supervise(rx, write) {
        write(&format!("error {e}"));
        std::process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn controls() -> Controls {
        serde_json::from_str(
            r#"{"preset":{"auto":false,"gamma":160,"brightness":12,"threshold":6,"warmth":0,"key":8,"adaptiveKey":9},"presetShortcut":true,"adaptiveShortcut":false}"#,
        ).unwrap()
    }
    #[test]
    fn switching_manual_presets_keeps_adaptive_calibration() {
        let mut s = controls();
        assert_eq!(s.adaptive_settings(), s.preset);
        s.adaptive_warmth = Some(7);
        s.preset.warmth = -15;
        s.preset.gamma = 205;
        let fixed = s.preset;
        let automatic = s.adaptive_settings();
        assert_eq!(automatic.warmth, 7);
        assert_eq!(automatic.threshold, fixed.threshold);
        assert_eq!(s.preset.warmth, -15);
        assert_eq!(s.preset.gamma, 205);
        s.adaptive_warmth = Some(21);
        assert!(!Request {
            settings: s,
            start: None
        }
        .valid());
    }

    #[test]
    fn button_start_and_hotkey_activation_are_separate() {
        let mut request = Request {
            settings: controls(),
            start: None,
        };
        assert!(request.valid());
        assert_eq!(request.selection(Mode::Off), Mode::Off);
        assert_eq!(request.selection(Mode::Adaptive), Mode::Off);
        request.start = Some(Mode::Adaptive);
        assert!(!request.valid());
        request.start = Some(Mode::Preset);
        assert!(request.valid());
        assert_eq!(request.selection(Mode::Off), Mode::Preset);
        request.settings.adaptive_shortcut = true;
        assert_eq!(request.selection(Mode::Adaptive), Mode::Preset);
        request.start = Some(Mode::Adaptive);
        assert_eq!(request.selection(Mode::Preset), Mode::Adaptive);
        request.start = None;
        request.settings.preset.gamma = 213;
        assert_eq!(request.selection(Mode::Off), Mode::Off);
        assert_eq!(request.selection(Mode::Adaptive), Mode::Adaptive);
        request.settings.preset_shortcut = false;
        assert_eq!(request.selection(Mode::Adaptive), Mode::Adaptive);
        assert_eq!(request.selection(Mode::Preset), Mode::Off);
    }
    #[test]
    fn switching_back_to_manual_clears_only_live_readings() {
        let s = Controls {
            adaptive_shortcut: true,
            ..controls()
        };
        let mut session = Session::default();
        session.status = Some(Status {
            phase: "waiting".to_owned(),
            mode: Mode::Adaptive,
            message: None,
            settings: Some(s),
            reading: None,
        });
        {
            let mut changes = session.events.lock().unwrap();
            for level in [12, 40, 20] {
                let reading = adaptive::Reading {
                    scene: level,
                    gamma: 150,
                    brightness: 12,
                    contrast: 14,
                    warmth: 1,
                };
                changes.push(format!(
                    "reading {}",
                    serde_json::to_string(&reading).unwrap()
                ));
            }
            changes.push(r#"state {"phase":"paused","mode":"adaptive"}"#.to_owned());
        }
        assert_eq!(session.refresh().phase, "paused");
        assert_eq!(session.refresh().reading.unwrap().scene, 20);
        session
            .events
            .lock()
            .unwrap()
            .push(r#"state {"phase":"on","mode":"preset"}"#.to_owned());
        let status = session.refresh();
        assert_eq!(status.mode, Mode::Preset);
        assert!(status.reading.is_none());
        assert_eq!(status.settings, Some(s));
        assert!(session.stop().unwrap().reading.is_none());
    }
    #[test]
    fn invalid_settings_cannot_start_a_worker() {
        let mut session = Session::default();
        let mut s = controls();
        assert!(session.set(Some(s), Some(Mode::Adaptive)).is_err());
        s.preset.gamma = 500;
        assert!(session.set(Some(s), None).is_err());
        assert!(session.child.is_none());
        assert!(session.stop().unwrap().settings.is_none());
    }
}
