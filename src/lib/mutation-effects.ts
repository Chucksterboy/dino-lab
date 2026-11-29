/** EVRIMA build 26990233, ReturnedDamageAfterMutations. All effects are fractions. */
export const preyDriveHealthPercent = 35;

export function hungerDamageBonus(foodPercent: number, maximum: number) {
  return (1 - Math.max(0, Math.min(100, foodPercent)) / 100) * maximum;
}

export function congenitalReduction(defenderKg: number, attackerKg: number, maximum: number) {
  if (attackerKg <= defenderKg || defenderKg <= 0) return 0;
  return Math.min(maximum, 0.5 * (1 - defenderKg / attackerKg));
}
