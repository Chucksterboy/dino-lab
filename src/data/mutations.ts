import capture from './raw/native-mutations.json';
import { mutationGuide } from './mutation-guide';
import type { MutationGuide } from './mutation-guide';

export type MutationGroup = 'Universal' | 'Carnivore' | 'Herbivore';
export const mutationLevels = ['Default', 'Entombed 1', 'Entombed 2'] as const;

export interface Mutation {
  id: string;
  name: string;
  description: string;
  type: string;
  group: MutationGroup;
  requiresUnlock: boolean;
  values: number[];
  guide?: MutationGuide;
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

export const mutationCatalog: Mutation[] = capture.records.map(record => ({
  id: record.name.toLowerCase().replaceAll(' ', '-'),
  name: record.name,
  description: record.effect.replace(/, no value$/, ''),
  group: groupFor(record.type),
  type: record.type,
  requiresUnlock: record.hasRequirement,
  guide: mutationGuide[record.name],
  values: record.effect.endsWith(', no value') ? [] : record.effectValues,
})).sort((left, right) => left.name.localeCompare(right.name, 'en'));

export const mutationPatch = capture.patch;
