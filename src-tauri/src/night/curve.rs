use serde::{Deserialize, Serialize};

pub type Ramp = [[u16; 256]; 3];

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Settings {
    pub key: u8,
    pub adaptive_key: u8,
    pub auto: bool,
    #[serde(default)]
    pub contrast: i8,
    pub threshold: u8,
    pub gamma: u16, // hundredths, relative to the saved display ramp
    pub brightness: u8,
    pub warmth: i8,
}

impl Settings {
    pub fn valid(self) -> bool {
        (6..=11).contains(&self.key)
            && (6..=11).contains(&self.adaptive_key)
            && self.key != self.adaptive_key
            && [2, 4, 6, 8, 12, 16, 24, 32].contains(&self.threshold)
            && (100..=220).contains(&self.gamma)
            && self.brightness <= 30
            && (-20..=30).contains(&self.contrast)
            && (-20..=20).contains(&self.warmth)
    }

    // Mirror in night-mode.ts for fallback calibration. Zero and white are fixed,
    // and the derivative stays positive throughout the allowed slider range.
    fn level(self, index: usize, channel: usize) -> f64 {
        let x = (index as f64 / 255.).powf(100. / self.gamma as f64);
        let tint = self.warmth as f64 * [1., 0., -1.][channel];
        let y = x + (self.brightness as f64 + tint) / 100. * x * (1. - x);
        (y + self.contrast as f64 / 100. * y * (1. - y) * (2. * y - 1.)) * 255.
    }

    fn sample(self, base: &Ramp, index: usize, c: usize) -> f64 {
        let f = self.level(index, c).clamp(0., 255.);
        let i = f as usize;
        let a = base[c][i] as f64;
        a + (base[c][(i + 1).min(255)] as f64 - a) * (f - i as f64)
    }

    pub fn ramp(self, base: &Ramp) -> Ramp {
        std::array::from_fn(|c| std::array::from_fn(|i| self.sample(base, i, c).round() as u16))
    }

    // Fit two reference tones in 8-bit output codes. These are display
    // preferences, not measurements of the game's lighting or physical nits.
    pub fn tune(self, base: &Ramp) -> Self {
        if !self.auto {
            return self;
        }
        let luma = |s: Self, i| {
            (0.2126 * s.sample(base, i, 0)
                + 0.7152 * s.sample(base, i, 1)
                + 0.0722 * s.sample(base, i, 2))
                / 257.
        };
        let neutral = Self {
            gamma: 100,
            brightness: 0,
            contrast: 0,
            warmth: 0,
            ..self
        };
        let floor = luma(neutral, self.threshold as usize);
        let dark_target = (floor + 46.).clamp(48., 80.);
        let mid_target = 118. + 0.7 * (dark_target - 52.);
        let mut best = self;
        let mut error = f64::INFINITY;
        for gamma in 100..=220 {
            for brightness in 0..=30 {
                let s = Self {
                    gamma,
                    brightness,
                    ..self
                };
                let score =
                    (luma(s, 16) - dark_target).powi(2) + (luma(s, 64) - mid_target).powi(2);
                if score < error {
                    best = s;
                    error = score;
                }
            }
        }
        best
    }
}

pub fn close(a: &Ramp, b: &Ramp) -> bool {
    // Some drivers quantize to eight bits.
    a.iter()
        .flatten()
        .zip(b.iter().flatten())
        .all(|(x, y)| x.abs_diff(*y) <= 257)
}

pub fn supported(ramp: &Ramp) -> bool {
    ramp.iter()
        .all(|row| row[0] < 16384 && row[255] > 32767 && row.windows(2).all(|s| s[1] >= s[0]))
}

#[cfg(test)]
pub fn linear() -> Ramp {
    [std::array::from_fn(|i| i as u16 * 257); 3]
}

#[cfg(test)]
mod tests {
    use super::*;
    const PRESET: Settings = Settings {
        key: 8,
        adaptive_key: 9,
        contrast: 0,
        auto: true,
        threshold: 6,
        gamma: 160,
        brightness: 12,
        warmth: 0,
    };

    #[test]
    fn curve_preserves_calibration_endpoints_and_order() {
        let mut base = linear();
        for x in &mut base[2] {
            *x = 125 + *x / 2;
        }
        for gamma in [100, 160, 220] {
            for warmth in [-20, 0, 20] {
                for brightness in [0, 30] {
                    let ramp = Settings {
                        gamma,
                        warmth,
                        brightness,
                        ..PRESET
                    }
                    .ramp(&base);
                    for c in 0..3 {
                        assert_eq!((ramp[c][0], ramp[c][255]), (base[c][0], base[c][255]));
                        assert!(ramp[c].windows(2).all(|w| w[1] >= w[0]));
                    }
                }
            }
        }
        assert_eq!(
            Settings {
                gamma: 100,
                brightness: 0,
                ..PRESET
            }
            .ramp(&base),
            base
        );
    }

    #[test]
    fn tunes_for_monitor_and_user_without_compounding() {
        let base = linear();
        let tuned = PRESET.tune(&base);
        eprintln!("Linear display preset {tuned:?}");
        let out = tuned.ramp(&base);
        assert!(out[0][16].abs_diff(52 * 257) < 257);
        assert!(out[0][64].abs_diff(118 * 257) < 257);
        assert_eq!((tuned.gamma, tuned.brightness), (163, 14));
        assert_eq!(tuned.tune(&base), tuned);
        assert!(PRESET.tune(&out).gamma < tuned.gamma);
        assert!(
            Settings {
                threshold: 24,
                ..PRESET
            }
            .tune(&base)
            .ramp(&base)[0][16]
                > out[0][16]
        );
        let manual = Settings {
            auto: false,
            ..PRESET
        };
        assert_eq!(manual.tune(&out), manual);
        assert!(!Settings { key: 12, ..PRESET }.valid());
        assert!(!Settings {
            adaptive_key: 8,
            ..PRESET
        }
        .valid());
        assert!(!Settings {
            adaptive_key: 12,
            ..PRESET
        }
        .valid());
        assert!(!Settings { gamma: 0, ..PRESET }.valid());
        assert!(!Settings {
            warmth: -50,
            ..PRESET
        }
        .valid());
        assert!(!supported(&[[0; 256]; 3]));
    }
}
