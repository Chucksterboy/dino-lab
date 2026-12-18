//! Meter only the centre of the unadjusted game image. Output is always
//! relative to the original monitor calibration, never the previous boost.
use super::curve::Settings;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Scene {
    low: u8,
    pub(super) middle: u8,
    high: u8,
}

impl Scene {
    pub fn measure(bgra: &[u8], stride: usize, w: usize, h: usize) -> Option<Self> {
        if w < 128
            || h < 72
            || stride < w.checked_mul(4)?
            || bgra.len() < stride.checked_mul(h - 1)?.checked_add(w * 4)?
        {
            return None;
        }
        let mut hist = [0u32; 256];
        // Avoid the compass, corner HUD, window frame, and letterboxing.
        const COLS: usize = 96;
        const ROWS: usize = 54;
        for row in 0..ROWS {
            let y = h / 8 + (2 * row + 1) * (h - h / 8 * 2) / (2 * ROWS);
            for col in 0..COLS {
                let x = w / 8 + (2 * col + 1) * (w - w / 8 * 2) / (2 * COLS);
                let i = y * stride + x * 4;
                let luma = (54 * bgra[i + 2] as usize
                    + 183 * bgra[i + 1] as usize
                    + 19 * bgra[i] as usize
                    + 128)
                    >> 8;
                hist[luma] += 1;
            }
        }
        let p = |percent: u32| {
            let mut n = 0;
            for (i, count) in hist.iter().enumerate() {
                n += count;
                if n * 100 >= percent * (COLS * ROWS) as u32 {
                    return i as u8;
                }
            }
            255
        };
        // Flat or protected frames don't describe a usable scene.
        if p(98) - p(2) < 3 || p(98) < 5 {
            return None;
        }
        Some(Self {
            low: p(15),
            middle: p(50),
            high: p(90),
        })
    }

    fn median(frames: [Self; 3]) -> Self {
        let median = |v: fn(Self) -> u8| {
            let mut a = frames.map(v);
            a.sort_unstable();
            a[1]
        };
        Self {
            low: median(|s| s.low),
            middle: median(|s| s.middle),
            high: median(|s| s.high),
        }
    }

    fn target(self, calibrated: Settings) -> Settings {
        let smooth = |x: f64| {
            let x = x.clamp(0., 1.);
            x * x * (3. - 2. * x)
        };
        let mid = self.middle as f64;
        let high = self.high as f64;
        let low = self.low as f64;
        // Prioritize shadow detail but back off around sky and bright terrain.
        let lift = 1. - smooth((mid * 0.78 + low * 0.22 - 12.) / 86.);
        let extreme = 1. - smooth((mid - 6.) / 36.);
        let highlights = smooth((high - 128.) / 105.);
        let spread = smooth((high - low - 42.) / 125.);
        let gamma =
            ((calibrated.gamma as f64 - 100.) + 37. * extreme) * lift * (1. - 0.24 * highlights);
        let brightness = (calibrated.brightness as f64 + 12. * extreme + 5. * (1. - spread))
            * lift
            * (1. - 0.8 * highlights);
        // Expand flat, foggy midtones. Soften contrast in backlit scenes.
        let contrast = (26. - 40. * spread) * lift;
        Settings {
            gamma: 100 + gamma.round().clamp(0., 120.) as u16,
            brightness: brightness.round().clamp(0., 30.) as u8,
            contrast: contrast.round() as i8,
            warmth: (calibrated.warmth as f64 * lift).round() as i8,
            ..calibrated
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Reading {
    pub scene: u8,
    pub gamma: u16,
    pub brightness: u8,
    pub contrast: i8,
    pub warmth: i8,
}

pub struct Meter {
    calibrated: Settings,
    history: Option<[Scene; 3]>,
    target: Settings,
    current: Settings,
}

impl Meter {
    pub fn new(calibrated: Settings) -> Self {
        let neutral = Settings {
            gamma: 100,
            brightness: 0,
            contrast: 0,
            warmth: 0,
            ..calibrated
        };
        Self {
            calibrated,
            history: None,
            target: neutral,
            current: neutral,
        }
    }

    pub fn observe(&mut self, scene: Scene) {
        let history = self.history.get_or_insert([scene; 3]);
        history.rotate_left(1);
        history[2] = scene;
        let target = Scene::median(*history).target(self.calibrated);
        // Small changes near a decision boundary should not pump the display.
        if target.gamma == 100
            || self.target.gamma.abs_diff(target.gamma) >= 3
            || self.target.brightness.abs_diff(target.brightness) >= 2
            || self.target.contrast.abs_diff(target.contrast) >= 3
        {
            self.target = target;
        }
    }

    pub fn step(&mut self) -> Settings {
        // Called four times per second. Limit the jump even after a hard cut.
        let ease = |a: i32, b: i32, max: i32| {
            let d = b - a;
            a + d.signum() * ((d.abs() + 2) / 3).min(max)
        };
        let (a, b) = (self.current, self.target);
        self.current = Settings {
            gamma: ease(a.gamma.into(), b.gamma.into(), 11) as u16,
            brightness: ease(a.brightness.into(), b.brightness.into(), 4) as u8,
            contrast: ease(a.contrast.into(), b.contrast.into(), 5) as i8,
            warmth: ease(a.warmth.into(), b.warmth.into(), 3) as i8,
            ..a
        };
        self.current
    }

    pub fn reading(&self) -> Option<Reading> {
        let s = self.current;
        Some(Reading {
            scene: ((Scene::median(self.history?).middle as u16 * 100 + 127) / 255) as u8,
            gamma: s.gamma,
            brightness: s.brightness,
            contrast: s.contrast,
            warmth: s.warmth,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    const DARK: Scene = Scene {
        low: 3,
        middle: 12,
        high: 43,
    };
    const DAY: Scene = Scene {
        low: 62,
        middle: 145,
        high: 225,
    };
    const BASE: Settings = Settings {
        key: 8,
        auto: true,
        adaptive_key: 9,
        threshold: 6,
        gamma: 163,
        brightness: 14,
        contrast: 0,
        warmth: 6,
    };
    #[test]
    fn meters_padded_bgra_without_hud_or_blank_frames() {
        let stride = 192 * 4 + 8;
        let mut img = vec![255; stride * 108];
        assert!(Scene::measure(&img, stride, 192, 108).is_none());
        for y in 10..98 {
            for x in 20..172 {
                let offset = y * stride + x * 4;
                img[offset..offset + 3].fill(10 + (x % 10) as u8);
            }
        }
        let m = Scene::measure(&img, stride, 192, 108).unwrap();
        assert!((13..=16).contains(&m.middle) && m.high <= 19);
        assert!(Scene::measure(&img[..200], stride, 192, 108).is_none());
        img.fill(0);
        assert!(Scene::measure(&img, stride, 192, 108).is_none());
    }
    #[test]
    fn adapts_all_controls_and_returns_to_identity_after_daybreak() {
        let mut m = Meter::new(BASE);
        assert!(m.reading().is_none());
        m.observe(DARK);
        assert_eq!(m.step().gamma, 111);
        for _ in 0..24 {
            m.step();
        }
        let dark = m.step();
        assert!(dark.gamma > 160 && dark.contrast > 0 && dark.brightness > 14);
        m.observe(DAY);
        assert_eq!(m.step(), dark, "one flash");
        m.observe(DARK);
        assert_eq!(m.step(), dark);
        m.observe(DAY);
        m.observe(DAY);
        for _ in 0..24 {
            m.step();
        }
        let day = m.step();
        assert_eq!(
            (day.gamma, day.brightness, day.contrast, day.warmth),
            (100, 0, 0, 0)
        );
        assert_eq!(
            day.ramp(&super::super::curve::linear()),
            super::super::curve::linear()
        );
    }
    #[test]
    fn protects_highlights_and_preserves_tonal_order() {
        let glare = Scene { high: 245, ..DARK }.target(BASE);
        let dark = DARK.target(BASE);
        assert!(
            glare.brightness < dark.brightness && glare.contrast < 0 && glare.gamma < dark.gamma
        );
        let base = super::super::curve::linear();
        for middle in 0..=255 {
            let s = Scene {
                low: middle / 2,
                middle,
                high: middle.saturating_add(40),
            }
            .target(BASE);
            assert!(s.valid());
            for c in s.ramp(&base) {
                assert_eq!((c[0], c[255]), (0, 65535));
                assert!(c.windows(2).all(|a| a[0] <= a[1]));
            }
        }
    }
}
