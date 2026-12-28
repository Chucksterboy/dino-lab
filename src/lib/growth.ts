import type { Sample, Species } from '../data/types';
import times from '../data/raw/native-growth-times.json';
import { clampPercent } from './calculations';

const stages = new Map(times.records.map(record => [record.name, record]));

export function growthRecord(specimen: Species) {
  if (specimen.kind !== 'playable') return undefined;
  return stages.get(specimen.name) ?? specimen.aliases.map(name => stages.get(name)).find(Boolean);
}

export const growthSpeed = { min: 0.1, max: 5, step: 0.01 };
const storageKey = 'dinolab-library-growth-multiplier-v1';

export function validSpeed(value: number) {
  return Number.isFinite(value) && value >= growthSpeed.min && value <= growthSpeed.max;
}

export function loadGrowthSpeed() {
  try {
    const value = Number(localStorage.getItem(storageKey));
    if (validSpeed(value)) return Math.round(value * 100) / 100;
  } catch { /* Storage may be unavailable. */ }
  return 1;
}

export function saveGrowthSpeed(value: number) {
  try { localStorage.setItem(storageKey, String(value)); }
  catch { /* Keep the active estimate usable without storage. */ }
}

// The native timers describe 100 units of drain. Faster growth shortens
// exposure to that drain without changing the rate itself.
function unitsUsed(duration: number, secondsPer100: number | null) {
  return secondsPer100 != null && secondsPer100 > 0 && Number.isFinite(secondsPer100)
    ? 100 * duration / secondsPer100 : null;
}

export function growthEstimate(specimen: Species, sample: Sample, multiplier: number) {
  const record = growthRecord(specimen);
  if (!record || !validSpeed(multiplier) || !Number.isFinite(sample.growth)) return null;
  const growth = clampPercent(sample.growth);
  // Interpolate only within the selected stage, keeping fractional seconds until display.
  const baseElapsed = record.minutes.reduce((sum, minutes, i) =>
    sum + minutes * Math.min(1, Math.max(0, growth / 25 - i)), 0);
  const remainingMinutes = (record.totalMinutes - baseElapsed) / multiplier;
  return {
    growth, totalMinutes: record.totalMinutes / multiplier,
    elapsedMinutes: baseElapsed / multiplier, remainingMinutes,
    hunger: unitsUsed(remainingMinutes * 60, sample.values.hunger),
    thirst: unitsUsed(remainingMinutes * 60, sample.values.thirst),
  };
}

export type GrowthEstimate = NonNullable<ReturnType<typeof growthEstimate>>;
