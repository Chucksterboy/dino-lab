export type Preset = {
  key: number;
  adaptiveKey: number;
  auto: boolean;
  threshold: number;
  gamma: number;
  brightness: number;
  contrast: number;
  warmth: number;
};
export const shades = [2, 4, 6, 8, 12, 16, 24, 32];
export const keys = [6, 7, 8, 9, 10, 11];
export const defaults: Preset = { key: 8, adaptiveKey: 9, auto: true, threshold: 6, gamma: 163, brightness: 14, contrast: 0, warmth: 0 };
export const presetKey = 'dinolab-night-preset-v1';

export type Mode = 'preset' | 'adaptive';
export type Controls = { preset: Preset; presetShortcut: boolean; adaptiveShortcut: boolean };

// A button starts its mode and arms its shortcut. A checkbox only arms the key.
// Switching modes keeps the other binding available if it was explicitly enabled.
export function configure(preset: Preset, current: Controls | null, mode: Mode, enable: boolean): Controls | null {
  const presetShortcut = mode === 'preset' ? enable : !!current?.presetShortcut;
  const adaptiveShortcut = mode === 'adaptive' ? enable : !!current?.adaptiveShortcut;
  return presetShortcut || adaptiveShortcut ? {preset, presetShortcut, adaptiveShortcut} : null;
}

export function savedPreset(text: string | null): Preset {
  try {
    const p = JSON.parse(text ?? 'null');
    const between = (x: number, lo: number, hi: number) => Number.isInteger(x) && x >= lo && x <= hi;
    if (keys.includes(p.key) && shades.includes(p.threshold) && typeof p.auto === 'boolean' &&
        between(p.gamma, 100, 220) && between(p.brightness, 0, 30) && between(p.warmth, -20, 20) && between(p.contrast ?? 0,-20,30)) {
      // Earlier versions only stored a manual key, which could already be F9.
      const adaptiveKey = keys.includes(p.adaptiveKey) && p.adaptiveKey !== p.key
        ? p.adaptiveKey : p.key === defaults.adaptiveKey ? defaults.key : defaults.adaptiveKey;
      return { key: p.key, adaptiveKey, auto: p.auto, gamma: p.gamma, brightness: p.brightness, contrast: p.contrast ?? 0, warmth: p.warmth, threshold: p.threshold };
    }
  } catch { /* First run or corrupt storage. Never persist shortcut activation. */ }
  return defaults;
}

// The monitor applies its own calibration after this transform, just like
// the native lookup table in night/curve.rs. Work in sRGB code values.
function level(x: number, gamma: number, boost: number, contrast: number) {
  const raised = x ** (100 / gamma);
  const y = raised + boost / 100 * raised * (1 - raised);
  return y + contrast / 100 * y * (1 - y) * (2*y - 1);
}
export function previewTable(p: Preset, tint: number) {
  return Array.from({length:256}, (_, i) => level(i/255, p.gamma, p.brightness + tint * p.warmth,p.contrast).toFixed(6)).join(' ');
}

// Browser-only preview and fallback when an SDR ramp is unavailable.
export function standardPreview(p: Preset): Preset {
  if (!p.auto) return p;
  const dark = p.threshold + 46, mid = 118 + .7 * (dark - 52);
  let score = Infinity, best = p;
  for (let gamma=100; gamma<=220; gamma++) {
    for (let brightness=0; brightness<=30; brightness++) {
      const e = (255*level(16/255, gamma, brightness,p.contrast) - dark)**2 +
        (255*level(64/255, gamma, brightness,p.contrast) - mid)**2;
      if (e < score) { best = {...p, gamma, brightness}; score = e; }
    }
  }
  return best;
}
