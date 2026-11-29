import type { Mechanic, Sample } from '../data/types';

type OptionalNumber = number | null | undefined;

function finite(value: OptionalNumber): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function positive(value: OptionalNumber): value is number {
  return finite(value) && value > 0;
}

export function clampPercent(value: number, minimum = 0): number {
  return Math.max(minimum, Math.min(100, value));
}

/** Player-tested bite modifiers, applied to the attacker's native growth value. */
export const FRACTURE_BITE_MULTIPLIER = 0.5;

export function biteStrengthMultiplier(healthPercent: number, fractured: boolean): number {
  const healthPointsBelowHalf = Math.max(0, 50 - Math.max(10, healthPercent));
  const healthMultiplier = 1 - healthPointsBelowHalf * 0.0125;
  return fractured ? healthMultiplier * FRACTURE_BITE_MULTIPLIER : healthMultiplier;
}

/** Seconds until hunger/water reaches zero; missing source duration is unknown. */
export function survivalDuration(fullSeconds: OptionalNumber, levelPercent: OptionalNumber): number | null {
  if (!positive(fullSeconds) || !finite(levelPercent)) return null;
  return fullSeconds * clampPercent(levelPercent) / 100;
}

/** Duration for 100 stamina at the reference adult sprint rate. */
export function sampleSprintDuration(sample: Sample | undefined): number | null {
  return sample?.growth === 75 && positive(sample.values.staminaDrain) ? sample.values.staminaDrain : null;
}
/** Meters at a fixed gait; negative source refill durations are not travel costs. */
export function travelDistance(speedKmh: OptionalNumber, seconds: OptionalNumber): number | null {
  if (!finite(speedKmh) || speedKmh < 0 || !finite(seconds) || seconds < 0) return null;
  return speedKmh / 3.6 * seconds;
}

/** Multiplier attacks only. Wildlife absolute attacks must use their flat value. */
export function attackDamage(biteForce: OptionalNumber, multiplier: OptionalNumber): number | null {
  if (!positive(biteForce) || !positive(multiplier)) return null;
  return biteForce * multiplier;
}

export function isActiveMechanic(mechanic: Mechanic): boolean {
  return mechanic.raw['Row status'] !== 'unused';
}

/** Scale the native damage by the selected attack-power curve point. */
export function mechanicDamage(bite: OptionalNumber, mechanic: Mechanic): number | null {
  if (mechanic.mode === 'absolute') return mechanic.value;
  if (mechanic.mode !== 'multiplier' || !finite(bite) || !positive(mechanic.value)) return null;
  if (positive(mechanic.baseBite) && finite(mechanic.baseDamage) && mechanic.value === Number(mechanic.raw.Value)) {
    return bite / mechanic.baseBite * mechanic.baseDamage;
  }
  return attackDamage(bite, mechanic.value);
}

/** Number of constant-damage events needed to deplete current HP. */
export function hitsToKill(hp: OptionalNumber, damage: OptionalNumber): number | null {
  if (!positive(hp) || !positive(damage)) return null;
  const quotient = hp / damage;
  if (!Number.isFinite(quotient)) return null;
  if (quotient < 1) return 1; // Includes positive ratios that underflow to zero.
  // Decimal source values such as 153 / 10.2 can land a few floating-point
  // steps above an integer. Correct only that representational noise. A true
  // source-multiplier remainder (1000 / 249.999925) must still round upward.
  const nearest = Math.round(quotient);
  const tolerance = 4 * Number.EPSILON * Math.max(1, quotient);
  if (nearest >= 1 && Math.abs(quotient - nearest) <= tolerance) return nearest;
  return Math.ceil(quotient);
}

export function weightDifferencePercent(weight: OptionalNumber, otherStateWeight: OptionalNumber): number | null {
  if (!positive(weight) || !positive(otherStateWeight)) return null;
  return (weight / otherStateWeight - 1) * 100;
}

/** Return a duration magnitude without inventing growth scaling for swim. */
export function swimDuration(sourceSeconds: OptionalNumber): number | null {
  return finite(sourceSeconds) && sourceSeconds !== 0 ? Math.abs(sourceSeconds) : null;
}
