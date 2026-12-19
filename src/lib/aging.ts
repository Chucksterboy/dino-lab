import type { Sample, Species, State } from '../data/types';
import times from '../data/raw/native-growth-times.json';
import tuning from '../data/raw/native-aging.json';
import { bloodLossStaminaMultiplier } from './bleeding';

const totals = new Map(times.records.map(item => [item.name, item.totalMinutes]));
const costs = new Set(['staminaDrain', 'maximumSprintDuration', 'fastSwimDuration', 'slowSwimDuration', 'mudDuration']);

/** Minutes after reaching 100%. Nutrition and growth boosts do not shorten the base used here. */
export function ageTimeline(specimen: Species, state: State) {
  const base = totals.get(specimen.name) ?? specimen.aliases.map(alias => totals.get(alias)).find(Boolean);
  if (!base || specimen.kind !== 'playable') return null;
  const {plateauFraction, declineFraction} = state === 'Prime' ? times.aging.prime : times.aging.standard;
  const plateau = base * plateauFraction;
  const decline = Math.max(1, base * declineFraction);
  return {base, plateau, decline, end: plateau + decline, plateauFraction, declineFraction};
}

export function ageProgress(specimen: Species, state: State, minutes: number) {
  const timeline = ageTimeline(specimen, state);
  if (!timeline || !Number.isFinite(minutes) || minutes <= timeline.plateau) return 0;
  if (minutes >= timeline.end) return 1;
  return (minutes - timeline.plateau) / timeline.decline;
}

export function agingFactors(state: State, progress: number): Record<string, number> {
  return Object.fromEntries(tuning.records.map(stat => {
    const floor = state === 'Prime' ? stat.prime : stat.standard;
    return [stat.name, 1 + (floor - 1) * progress];
  }));
}

/** Duration is inverse to spending rate. Negative durations are refills. */
export function bloodAdjustedTime(key: string, value: number | null, bloodPercent: number) {
  return value != null && value > 0 && costs.has(key)
    ? value / bloodLossStaminaMultiplier(bloodPercent) : value;
}

export function agedSample(specimen: Species, sample: Sample, minutes: number): Sample {
  if (sample.growth !== 100 || minutes <= 0) return sample;
  const progress = ageProgress(specimen, sample.state, minutes);
  if (!progress) return sample;
  const factors = agingFactors(sample.state, progress);
  const values = {...sample.values};
  const scale = (keys: string[], multiplier: number) => {
    for (const key of keys) if (values[key] != null) values[key] *= multiplier;
  };
  scale(['speed', 'sprint'], factors.SprintSpeed);
  scale(['maxStamina'], factors.MaxStamina);
  scale(['hp'], factors.MaxHealth);
  scale(['bite'], factors.Attack);
  scale(['staminaRegen', 'staminaRest', 'staminaStand'], 1 / factors.StaminaRecovery);
  scale(['healthRest', 'healthStand'], 1 / factors.Healing);
  for (const key of costs) {
    const time = values[key];
    if (time != null && time > 0) values[key] = time / factors.StaminaConsumption;
  }
  return {...sample, values,
    attackPower: sample.attackPower == null ? undefined : sample.attackPower * factors.Attack,
    defensePower: sample.defensePower == null ? undefined : sample.defensePower * factors.Defense,
  };
}
