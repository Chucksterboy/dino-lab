import { getSample } from '../data';
import type { Species, State } from '../data';
import { mutationCatalog, mutationMatchesDiet } from '../data/mutations';
import { agedSample } from './aging';
import { hitsToKill } from './calculations';
import { congenitalReduction, hungerDamageBonus, preyDriveHealthPercent } from './mutation-effects';

export const combatMutationNames = ['Hemomania', 'Accelerated Prey Drive', 'Hypermetabolic Inanition', 'Congenital Hypoalgesia', 'Epidermal Fibrosis'] as const;
type Name = typeof combatMutationNames[number];
type Tier = 0 | 1 | 2 | 3;
export type ArenaConditions = {
  tiers: Record<Name, Tier>;
  fractured: boolean;
  sharpenedClaws: boolean;
  hunger: number;
  stamina: number;
  water: number;
  bleeding: boolean;
  bloodLostPercent: number;
};

const native = new Map(mutationCatalog.map(row => [row.name, row]));

/** The regular growth channel (labelled Frail for adults) is shared until
 * adulthood. The Prime extension has unused juvenile keys, including negative
 * attack power on young Dilophosaurus and negative hatchling Omniraptor HP. */
export function arenaSample(specimen: Species, growth: number, state: State, ageMinutes = 0) {
  const channel = specimen.kind === 'playable' && growth < 75 ? 'Frail' : state;
  const sample = getSample(specimen, growth, channel);
  return sample && agedSample(specimen, sample, ageMinutes);
}

export function initialConditions(): ArenaConditions {
  return {
    tiers: {'Hemomania':0, 'Accelerated Prey Drive':0, 'Hypermetabolic Inanition':0, 'Congenital Hypoalgesia':0, 'Epidermal Fibrosis':0},
    hunger:100, stamina:100, water:100, bleeding:false, fractured:false, sharpenedClaws:false, bloodLostPercent:0,
  };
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

/** Direct hit defense adjustment, including DefensePower lost with age. */
export function incomingDamageMultiplier(defensePower?: number | null): number {
  if (defensePower == null || !Number.isFinite(defensePower)) return 1;
  return Math.max(0.01, Math.min(2, 2 - defensePower));
}

function bonus(actor: ArenaActor, name: Name): number {
  return canEquip(name, actor.diet) ? mutationValue(name, actor.conditions.tiers[name]) : 0;
}

/** Each direction models repeated equal attack events at fixed attacker HP, hunger, weight and bleeding conditions. */
export function combatEstimate(base: number | null | undefined, attacker: ArenaActor, target: ArenaActor, targetMaxHp: number | null, targetHealth: number, bypassCombatMutations = false) {
  if (targetHealth <= 0) return {first: null, events: 0, modeled: false};
  if (bypassCombatMutations) {
    const first = base != null && Number.isFinite(base) && base >= 0 ? base : null;
    return {first, events:hitsToKill(targetMaxHp == null ? null : targetMaxHp * targetHealth / 100, first), modeled:false};
  }
  const bleeding = bonus(attacker, 'Hemomania');
  const predation = bonus(attacker, 'Accelerated Prey Drive');
  const hunger = bonus(attacker, 'Hypermetabolic Inanition');
  const defense = bonus(target, 'Congenital Hypoalgesia');
  const modeled = bleeding > 0 || predation > 0 || hunger > 0 || defense > 0;
  const missingWeight = defense > 0 && (!(attacker.weight != null && attacker.weight > 0) || !(target.weight != null && target.weight > 0));
  if (base == null || !Number.isFinite(base) || base < 0 || missingWeight) return {first: null, events: null, modeled};
  const weightReduction = defense ? congenitalReduction(target.weight!, attacker.weight!, defense) : 0;
  const onBleed = target.conditions.bleeding ? 1 + bleeding : 1;
  const regular = base * onBleed * (1 + hungerDamageBonus(attacker.conditions.hunger, hunger)) * (1-weightReduction);
  const lower = regular * (1 + predation);
  const first = targetHealth <= preyDriveHealthPercent ? lower : regular;
  if (targetMaxHp == null || targetMaxHp <= 0) return {first, events:null, modeled};
  const hp = targetMaxHp * targetHealth/100;
  if (!predation || targetHealth <= preyDriveHealthPercent) return {first, events:hitsToKill(hp, first), modeled};
  const beforeThreshold = hitsToKill(hp - targetMaxHp*(preyDriveHealthPercent/100), regular);
  if (beforeThreshold == null) return {first, events:null, modeled};
  const remaining = hp - beforeThreshold*regular;
  const afterThreshold = remaining > 0 ? hitsToKill(remaining, lower) : 0;
  return {first, events:afterThreshold == null ? null : beforeThreshold+afterThreshold, modeled};
}
