// Evrima 0.22.198, build 27525491.
export const BLEED_HP_FRACTION = 0.33;
/** Part of the HP already lost to bleeding, never a second HP deduction. */
export const LOCKED_BLEED_FRACTION = 0.5;
export const MAX_WOUNDED_BLEED_BONUS = 0.5;
export const MAX_BLOOD_LOSS_STAMINA_MULTIPLIER = 2;

/** GetBloodLossStaminaCostMultiplier, before other stamina modifiers. */
export function bloodLossStaminaMultiplier(bloodRemainingPercent: number): number {
  const remaining = Number.isFinite(bloodRemainingPercent) ? Math.max(0, Math.min(100, bloodRemainingPercent)) : 100;
  return MAX_BLOOD_LOSS_STAMINA_MULTIPLIER - remaining / 100;
}

/** CalculateAndSetBleeding scales the wound contribution from 50% HP down to 10%. */
export function woundBleedMultiplier(healthPercent: number): number {
  if (!Number.isFinite(healthPercent)) return 1;
  return 1 + Math.max(0, Math.min(1, (50 - healthPercent) / 40)) * MAX_WOUNDED_BLEED_BONUS;
}

/** Relative wound contribution at the recipient's current HP, before
 * resistance and clotting. This is neither an HP value nor a probability. */
export function woundStrengthAtHealth(strength: number, healthPercent: number): number {
  return strength * woundBleedMultiplier(healthPercent);
}

/** The game converts a fraction of the blood pool to a fraction of current max HP.
 * Age can change max HP without changing the size of the blood pool. */
export function bleedDamage(bloodLostPercent: number, maxHp: number): number {
  if (!Number.isFinite(bloodLostPercent) || !Number.isFinite(maxHp) || maxHp <= 0) return 0;
  return Math.min(100, Math.max(0, bloodLostPercent)) * BLEED_HP_FRACTION * maxHp / 100;
}

/** Apply only the additional loss once, before either animal attacks. */
export function healthAfterBleeding(maxHp: number | null | undefined, startingPercent: number, additionalLossPercent: number) {
  if (maxHp == null || !(maxHp > 0)) return {hp: null, percent: startingPercent, damage: null};
  const percent = Math.max(0, startingPercent - bleedDamage(additionalLossPercent, 100));
  const damage = Math.min(maxHp * startingPercent / 100, bleedDamage(additionalLossPercent, maxHp));
  return {hp: maxHp * percent / 100, percent, damage};
}
