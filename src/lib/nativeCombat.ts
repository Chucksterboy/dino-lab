import { mutationCatalog, mutationMatchesDiet } from '../data/mutations';
import { hitsToKill } from './calculations';

export const combatMutationNames = ['Hemomania', 'Accelerated Prey Drive', 'Hypermetabolic Inanition', 'Congenital Hypoalgesia'] as const;
type Name = typeof combatMutationNames[number];
type Tier = 0 | 1 | 2 | 3;
export type ArenaConditions = {
  tiers: Record<Name, Tier>;
  fractured: boolean;
  hunger: number;
  bleeding: boolean;
};

const native = new Map(mutationCatalog.map(row => [row.name, row]));
/** Build 26990233, ReturnedDamageAfterMutations: target GetHealth / GetMaxHealth <= 0.35. */
const PREDATION_THRESHOLD = 0.35;
/** Same routine, defensive branch: clamp(0.5 * (1 - target GetWeight / attacker GetWeight), 0, mutation value). */
const WEIGHT_DIFFERENCE_FACTOR = 0.5;

export function initialConditions(): ArenaConditions {
  return {tiers: {'Hemomania':0, 'Accelerated Prey Drive':0, 'Hypermetabolic Inanition':0, 'Congenital Hypoalgesia':0}, hunger:100, bleeding:false, fractured:false};
}

export function canEquip(name: Name, diet: string): boolean {
  const type = native.get(name)?.type;
  return !!type && mutationMatchesDiet(type,diet);
}

export function mutationValue(name: Name, tier: number): number {
  if (!Number.isInteger(tier) || tier < 1 || tier > 3) return 0;
  return native.get(name)?.values[tier - 1] ?? 0;
}

export type ArenaActor = {
  conditions: ArenaConditions;
  diet: string;
  weight: number | null | undefined;
};

function bonus(actor: ArenaActor, name: Name): number {
  return canEquip(name, actor.diet) ? mutationValue(name, actor.conditions.tiers[name]) : 0;
}

/** Each direction models repeated equal attack events at fixed attacker HP, hunger, weight and bleeding conditions. */
export function combatEstimate(base: number | null | undefined, attacker: ArenaActor, target: ArenaActor, targetMaxHp: number | null, targetHealth: number) {
  const bleeding = bonus(attacker, 'Hemomania');
  const predation = bonus(attacker, 'Accelerated Prey Drive');
  const hunger = bonus(attacker, 'Hypermetabolic Inanition');
  const defense = bonus(target, 'Congenital Hypoalgesia');
  const modeled = bleeding > 0 || predation > 0 || hunger > 0 || defense > 0;
  const missingWeight = defense > 0 && (!(attacker.weight != null && attacker.weight > 0) || !(target.weight != null && target.weight > 0));
  if (base == null || !Number.isFinite(base) || base < 0 || missingWeight) return {first: null, events: null, modeled};
  const weightReduction = defense && attacker.weight! > target.weight!
    ? Math.min(defense, WEIGHT_DIFFERENCE_FACTOR * (1 - target.weight! / attacker.weight!)) : 0;
  const onBleed = target.conditions.bleeding ? 1 + bleeding : 1;
  const hungerFraction = Math.max(0, Math.min(100, attacker.conditions.hunger)) / 100;
  const regular = base * onBleed * (1 + (1-hungerFraction) * hunger) * (1-weightReduction);
  const lower = regular * (1 + predation);
  const first = targetHealth <= 100*PREDATION_THRESHOLD ? lower : regular;
  if (targetMaxHp == null || targetMaxHp <= 0) return {first, events:null, modeled};
  const hp = targetMaxHp * targetHealth/100;
  if (!predation || targetHealth <= 100*PREDATION_THRESHOLD) return {first, events:hitsToKill(hp, first), modeled};
  const beforeThreshold = hitsToKill(hp - targetMaxHp*PREDATION_THRESHOLD, regular);
  if (beforeThreshold == null) return {first, events:null, modeled};
  const remaining = hp - beforeThreshold*regular;
  const afterThreshold = remaining > 0 ? hitsToKill(remaining, lower) : 0;
  return {first, events:afterThreshold == null ? null : beforeThreshold+afterThreshold, modeled};
}
