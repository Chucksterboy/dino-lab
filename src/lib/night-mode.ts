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
export const presetsKey = 'dinolab-night-presets-v2';
export const slots = [0, 1, 2] as const;
export type Slot = typeof slots[number];
export type Levels = Pick<Preset,'gamma'|'brightness'|'contrast'|'warmth'>;
export type NightPreferences = Pick<Preset,'key'|'adaptiveKey'|'threshold'> & {
  adaptiveWarmth: number;
  selected: Slot;
  presets: [Levels, Levels | null, Levels | null];
};

export type Mode = 'preset' | 'adaptive';
export type Controls = { preset: Preset; adaptiveWarmth?:number; presetShortcut: boolean; adaptiveShortcut: boolean };

// A button starts its mode and arms its shortcut. A checkbox only arms the key.
// Switching modes keeps the other binding available if it was explicitly enabled.
export function configure(preset: Preset, current: Controls | null, mode: Mode, enable: boolean): Controls | null {
  const presetShortcut = mode === 'preset' ? enable : !!current?.presetShortcut;
  const adaptiveShortcut = mode === 'adaptive' ? enable : !!current?.adaptiveShortcut;
  return presetShortcut || adaptiveShortcut ? {preset, presetShortcut, adaptiveShortcut} : null;
}

const between = (x: number, lo: number, hi: number) => Number.isInteger(x) && x >= lo && x <= hi;

function validLevels(value: unknown): value is Levels {
  if (!value || typeof value !== 'object') return false;
  const p = value as Levels;
  return between(p.gamma,100,220) && between(p.brightness,0,30)
    && between(p.contrast,-20,30) && between(p.warmth,-20,20);
}

export function levels({gamma,brightness,contrast,warmth}: Levels): Levels {
  return {gamma,brightness,contrast,warmth};
}

export function savedPreset(text: string | null): Preset {
  try {
    const p = JSON.parse(text ?? 'null');
    if (keys.includes(p.key) && shades.includes(p.threshold) && typeof p.auto === 'boolean' &&
        validLevels({...p,contrast:p.contrast ?? 0})) {
      // Earlier versions only stored a manual key, which could already be F9.
      const adaptiveKey = keys.includes(p.adaptiveKey) && p.adaptiveKey !== p.key
        ? p.adaptiveKey : p.key === defaults.adaptiveKey ? defaults.key : defaults.adaptiveKey;
      return { key: p.key, adaptiveKey, auto: p.auto, gamma: p.gamma, brightness: p.brightness, contrast: p.contrast ?? 0, warmth: p.warmth, threshold: p.threshold };
    }
  } catch { /* First run or corrupt storage. Never persist shortcut activation. */ }
  return defaults;
}

// Only the four display levels belong to each slot. Shortcut activation,
// in-progress slider edits and live adaptive readings never go to disk.
export function readPreferences(text: string | null, legacy: string | null): NightPreferences {
  const old = savedPreset(legacy);
  const fallback: NightPreferences = {
    key:old.key, adaptiveKey:old.adaptiveKey, threshold:old.threshold, adaptiveWarmth:old.warmth,
    selected:0, presets:[levels(standardPreview(old)),null,null],
  };
  if (!text) return fallback;
  try {
    const saved = JSON.parse(text);
    if (!Array.isArray(saved?.presets)) return fallback;
    const key = keys.includes(saved.key) ? saved.key : old.key;
    const adaptiveKey = keys.includes(saved.adaptiveKey) && saved.adaptiveKey !== key
      ? saved.adaptiveKey : key===defaults.adaptiveKey ? defaults.key : defaults.adaptiveKey;
    const read = (slot: Slot) => validLevels(saved.presets[slot]) ? levels(saved.presets[slot]) : null;
    const presets: NightPreferences['presets'] = [read(0) ?? fallback.presets[0],read(1),read(2)];
    return {
      key, adaptiveKey, presets,
      selected:slots.includes(saved.selected) && presets[saved.selected] ? saved.selected : 0,
      threshold:shades.includes(saved.threshold) ? saved.threshold : old.threshold,
      adaptiveWarmth:between(saved.adaptiveWarmth,-20,20) ? saved.adaptiveWarmth : old.warmth,
    };
  } catch {return fallback;}
}

export function selectedPreset({key,adaptiveKey,threshold,presets,selected}:NightPreferences): Preset {
  return {key,adaptiveKey,threshold,auto:false,...(presets[selected] ?? presets[0])};
}

export function saveSlot(current:NightPreferences, slot:Slot, value:Levels): NightPreferences {
  if (!validLevels(value)) throw new RangeError('Invalid display settings.');
  const presets:NightPreferences['presets'] = [...current.presets];
  presets[slot]=levels(value);
  return {...current,presets,selected:slot};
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
