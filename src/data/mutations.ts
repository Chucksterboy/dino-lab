import capture from './raw/native-mutations.json';

export type MutationGroup = 'Universal' | 'Carnivore' | 'Herbivore';

export interface Mutation {
  id: string;
  name: string;
  description: string;
  type: string;
  group: MutationGroup;
  requiresUnlock: boolean;
  values: number[];
  percentage: boolean;
}

function groupFor(type: string): MutationGroup {
  if (type.startsWith('Carnivore')) return 'Carnivore';
  if (type.startsWith('Herbivore')) return 'Herbivore';
  return 'Universal';
}

/** Native GetAvailableLifecycleMutationsAll checks diet against ETIMutationTypes. */
export function mutationMatchesDiet(type: string, diet: string): boolean {
  const group = groupFor(type);
  if (diet === 'Omnivore' || diet === 'Herbivore') return group !== 'Carnivore';
  if (diet === 'Scavenger' || diet === 'Carnivore') return group !== 'Herbivore';
  return false;
}

// The native damage calculation uses these coefficients as fractions.
const damageFractions = new Set(['Hemomania', 'Accelerated Prey Drive', 'Hypermetabolic Inanition', 'Congenital Hypoalgesia']);

export const mutationCatalog: Mutation[] = capture.records.map(record => ({
  id: record.name.toLowerCase().replaceAll(' ', '-'),
  name: record.name,
  description: record.effect.replace(/, no value$/, ''),
  group: groupFor(record.type),
  type: record.type,
  requiresUnlock: record.hasRequirement,
  percentage: damageFractions.has(record.name),
  values: record.effect.endsWith(', no value') ? [] : record.effectValues,
})).sort((left, right) => left.name.localeCompare(right.name, 'en'));

export const mutationPatch = capture.patch;
