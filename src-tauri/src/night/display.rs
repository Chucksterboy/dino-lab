use super::curve::{close, supported, Ramp, Settings};
use std::{
    mem::size_of,
    ptr::{null, null_mut},
};
use windows_sys::Win32::{
    Devices::Display::*,
    Foundation::HWND,
    Graphics::Gdi::*,
    UI::ColorSystem::{GetDeviceGammaRamp, SetDeviceGammaRamp},
};

pub type Outcome<T> = Result<T, &'static str>;
const UNKNOWN: &str = "Couldn’t verify this monitor. Check your display settings and try again.";
const READ: &str = "This display driver didn’t provide a usable colour curve.";
const DISABLED: &str = "Night mode needs an SDR display. HDR or advanced colour is active.";
const CONFLICT: &str = "Windows or another app changed the display colours. Night mode stopped.";
const FAILED: &str =
    "The display driver didn’t accept the preset. Try borderless mode with HDR off.";
const RESTORE: &str = "Couldn’t verify the original colours. Check Windows display settings.";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Display {
    name: [u16; 32],
    adapter: (i32, u32),
    target: u32,
}

pub fn monitor(hwnd: HWND) -> HMONITOR {
    unsafe { MonitorFromWindow(hwnd, MONITOR_DEFAULTTONULL) }
}

fn identify(handle: HMONITOR) -> Outcome<Display> {
    unsafe {
        let mut info = MONITORINFOEXW::default();
        info.monitorInfo.cbSize = size_of::<MONITORINFOEXW>() as u32;
        if handle.is_null() || GetMonitorInfoW(handle, &mut info.monitorInfo) == 0 {
            return Err(UNKNOWN);
        }
        let (mut n, mut m) = (0, 0);
        if GetDisplayConfigBufferSizes(QDC_ONLY_ACTIVE_PATHS, &mut n, &mut m) != 0 {
            return Err(UNKNOWN);
        }
        let mut paths = vec![DISPLAYCONFIG_PATH_INFO::default(); n as usize];
        let mut modes = vec![DISPLAYCONFIG_MODE_INFO::default(); m as usize];
        if QueryDisplayConfig(
            QDC_ONLY_ACTIVE_PATHS,
            &mut n,
            paths.as_mut_ptr(),
            &mut m,
            modes.as_mut_ptr(),
            null_mut(),
        ) != 0
        {
            return Err(UNKNOWN);
        }
        let mut result = None;
        for path in paths.iter().take(n as usize) {
            let source = path.sourceInfo;
            let mut name = DISPLAYCONFIG_SOURCE_DEVICE_NAME::default();
            name.header = DISPLAYCONFIG_DEVICE_INFO_HEADER {
                r#type: DISPLAYCONFIG_DEVICE_INFO_GET_SOURCE_NAME,
                size: size_of_val(&name) as u32,
                adapterId: source.adapterId,
                id: source.id,
            };
            if DisplayConfigGetDeviceInfo(&mut name.header) != 0 {
                return Err(UNKNOWN);
            }
            let prefix = |v: &[u16]| v.iter().position(|x| *x == 0).unwrap_or(v.len());
            if name.viewGdiDeviceName[..prefix(&name.viewGdiDeviceName)]
                != info.szDevice[..prefix(&info.szDevice)]
            {
                continue;
            }
            if result.is_some() {
                return Err(
                    "Use a single or extended display. Mirrored screens share a colour curve.",
                );
            }
            let target = path.targetInfo;
            let mut color = DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO::default();
            color.header = DISPLAYCONFIG_DEVICE_INFO_HEADER {
                r#type: DISPLAYCONFIG_DEVICE_INFO_GET_ADVANCED_COLOR_INFO,
                size: size_of_val(&color) as u32,
                adapterId: target.adapterId,
                id: target.id,
            };
            if DisplayConfigGetDeviceInfo(&mut color.header) != 0 {
                return Err(UNKNOWN);
            }
            // DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO.advancedColorEnabled
            if color.Anonymous.value & 2 != 0 {
                return Err(DISABLED);
            }
            result = Some(Display {
                name: info.szDevice,
                adapter: (target.adapterId.HighPart, target.adapterId.LowPart),
                target: target.id,
            });
        }
        result.ok_or(UNKNOWN)
    }
}

struct Dc(HDC);
impl Drop for Dc {
    fn drop(&mut self) {
        unsafe {
            DeleteDC(self.0);
        }
    }
}
impl Dc {
    fn open(id: Display) -> Outcome<Self> {
        // A named DC only. A NULL device would include other monitors.
        let dc = unsafe { CreateDCW(id.name.as_ptr(), id.name.as_ptr(), null(), null()) };
        if dc.is_null() {
            Err(UNKNOWN)
        } else {
            Ok(Self(dc))
        }
    }
    fn read(&self) -> Outcome<Ramp> {
        let mut ramp = [[0u16; 256]; 3];
        if unsafe { GetDeviceGammaRamp(self.0, ramp.as_mut_ptr().cast()) } == 0 {
            Err(READ)
        } else {
            Ok(ramp)
        }
    }
    fn write(&self, ramp: &Ramp) -> bool {
        unsafe { SetDeviceGammaRamp(self.0, ramp.as_ptr().cast()) != 0 }
    }
}

pub fn preview(handle: HMONITOR, settings: Settings) -> Outcome<Settings> {
    let base = Dc::open(identify(handle)?)?.read()?;
    if !supported(&base) {
        return Err(READ);
    }
    Ok(settings.tune(&base))
}

pub struct Adjustment {
    pub monitor: HMONITOR,
    id: Display,
    original: Ramp,
    applied: Ramp,
}

#[derive(Debug, PartialEq)]
enum Restore {
    Original,
    Ours,
    External,
}

fn ownership(current: &Ramp, base: &Ramp, ours: &Ramp) -> Restore {
    if current == base {
        Restore::Original
    } else if close(current, ours) {
        Restore::Ours
    } else {
        Restore::External
    }
}

impl Adjustment {
    pub fn open(handle: HMONITOR) -> Outcome<Self> {
        let id = identify(handle)?;
        let original = Dc::open(id)?.read()?;
        if !supported(&original) {
            return Err(READ);
        }
        Ok(Self {
            monitor: handle,
            id,
            original,
            applied: original,
        })
    }

    pub fn calibrated(&self, settings: Settings) -> Settings {
        settings.tune(&self.original)
    }

    pub fn apply(&mut self, settings: Settings, focused: impl Fn() -> bool) -> Outcome<()> {
        let requested = settings.ramp(&self.original);
        if requested == self.applied
            || (requested != self.original && close(&requested, &self.applied))
        {
            return Ok(());
        }
        let (dc, current) = self.current()?;
        if !close(&current, &self.applied) {
            return Err(CONFLICT);
        }
        if !focused() {
            return Ok(());
        }
        let ok = dc.write(&requested);
        // Some drivers silently reject a ramp. Keep enough state to roll
        // back even if a driver read fails immediately after the write.
        let previous = self.applied;
        self.applied = requested;
        let measured = dc.read()?;
        if close(&measured, &requested) {
            self.applied = measured;
            return if ok { Ok(()) } else { Err(FAILED) };
        }
        if close(&measured, &previous) {
            self.applied = previous;
        } else if identify(self.monitor)? == self.id {
            dc.write(&self.original);
            if !close(&dc.read()?, &self.original) {
                return Err(RESTORE);
            }
            self.applied = self.original;
        }
        Err(FAILED)
    }

    fn current(&self) -> Outcome<(Dc, Ramp)> {
        if identify(self.monitor)? != self.id {
            return Err(UNKNOWN);
        }
        let dc = Dc::open(self.id)?;
        let current = dc.read()?;
        Ok((dc, current))
    }

    pub fn verify(&self) -> Outcome<()> {
        let (_, current) = self.current()?;
        if close(&current, &self.applied) {
            Ok(())
        } else {
            Err(CONFLICT)
        }
    }

    pub fn restore(&self) -> Outcome<()> {
        let (dc, current) = self.current()?;
        match ownership(&current, &self.original, &self.applied) {
            Restore::Original => Ok(()),
            Restore::External => Err(CONFLICT),
            Restore::Ours => {
                dc.write(&self.original);
                if close(&dc.read()?, &self.original) {
                    Ok(())
                } else {
                    Err(RESTORE)
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::super::curve::linear;
    use super::*;

    #[test]
    fn only_restore_a_ramp_we_own() {
        let base = linear();
        let mut ours = base;
        ours[0][16] = 12500;
        assert_eq!(ownership(&base, &base, &ours), Restore::Original);
        assert_eq!(ownership(&ours, &base, &ours), Restore::Ours);
        let mut external = ours;
        external[1][55] = 500;
        assert_eq!(ownership(&external, &base, &ours), Restore::External);
    }

    #[test]
    #[ignore = "Read-only diagnostic for the attached Windows display"]
    fn inspect_display() {
        let handle = unsafe {
            MonitorFromPoint(
                windows_sys::Win32::Foundation::POINT::default(),
                MONITOR_DEFAULTTOPRIMARY,
            )
        };
        let s = Settings {
            key: 8,
            adaptive_key: 9,
            contrast: 0,
            auto: true,
            gamma: 160,
            brightness: 12,
            warmth: 0,
            threshold: 6,
        };
        let tuned = preview(handle, s).expect("read SDR calibration");
        let base = Dc::open(identify(handle).unwrap()).unwrap().read().unwrap();
        let result = tuned.ramp(&base);
        eprintln!(
            "Current monitor preset {tuned:?}, green channel at 16, 64, 255 before/after: {:?}",
            [16, 64, 255].map(|i| (base[1][i] / 257, result[1][i] / 257))
        );
    }
}
