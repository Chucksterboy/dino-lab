import { getSample } from '../data';
import type { Sample, Species, State } from '../data/types';
import { moves, speciesMoves, variants } from '../data/attack-guide';
import effectsCapture from '../data/raw/native-attack-effects.json';
import cerato from '../data/raw/native-ceratosaurus.json';
import sharpening from '../data/raw/native-claw-sharpening.json';
import { mechanicDamage } from './calculations';
import { incomingDamageMultiplier } from './nativeCombat';

export type BleedEffect = {
  chance?: number;
  multiplier?: number;
  /** Inherited settings when a species-specific override could not be verified. */
  nativeDefault?: boolean;
  /** Pin and latch effects create a wound directly, outside the normal hit roll. */
  directWound?: boolean;
};
const bleedByAbility: Record<string, BleedEffect | undefined> = effectsCapture.effects;
const biteAbilities: Record<string, string | undefined> = effectsCapture.baseBiteAbilities;

export type SpeciesAttack = {
  id: string;
  row?: string;
  name: string;
  summary: string;
  unit: 'hit' | 'tick' | 'impact';
  damage: number;
  clawDamage?: { normal: number; sharpened: number };
  abilities?: string[];
  /** Damage of this event relative to the bite at the same growth and condition. */
  biteRatio?: number;
  directional: boolean;
  bleed?: BleedEffect;
  detail?: string;
  bypassCombatMutations?: boolean;
};

type Opponent = { specimen: Species; sample?: Sample };
const pounceStages = [
  {label:'no venom', base:25},
  {label:'stage 1', base:37.5},
  {label:'stage 2', base:50},
  {label:'stage 3', base:100},
];

function venomAttacks(specimen: Species, growth: number, sample: Sample | undefined, opponent?: Opponent): SpeciesAttack[] {
  if (specimen.id !== 'troodon' && specimen.id !== 'dilophosaurus') return [];
  const power = sample?.attackPower;
  // The library shows a reference opponent with defense power 1. The arena resolves the selected target.
  const defense = opponent ? opponent.sample?.defensePower : 1;
  if (power == null || defense == null) return [];
  const scale = power * Math.abs(2 - defense);

  if (specimen.id === 'dilophosaurus') {
    if (growth < 50 || opponent?.specimen.id === 'dilophosaurus' || opponent?.specimen.kind === 'wildlife') return [];
    return [{
      id:'hallucination-clone', name:'Hallucination clone bite', unit:'hit', damage:85 * scale, abilities:['GA_HallucinationSpawn'],
      directional:false, bypassCombatMutations:true,
      summary:'At stage 3, send a clone to bite the target. Each bite ignores both dinosaurs’ combat mutations.',
      detail:'Each clone bite deals 85 × the Dilophosaurus’s attack power × the target’s defense factor.',
    }];
  }
  const otherTroodon = opponent?.specimen.id === 'troodon';
  return pounceStages.flatMap(({label, base}, stage) => {
    if (otherTroodon && stage > 0) return [];
    const progression = otherTroodon ? 'Another Troodon is immune to venom buildup.'
      : growth < 50 ? 'Below 50% growth, a pounce can use venom already on the target. It cannot advance the stage.'
      : stage === 3 ? 'Each venom pounce adds 1 second to the remaining stage 3 timer.'
      : 'A well-timed pounce advances venom after 5 seconds. During buildup, venom can deal 2 HP per tick for up to five ticks.';
    return [{
      id:'venom-pounce-'+stage, name:`Venom pounce (${label})`, unit:'hit' as const,
      damage:base * scale, directional:false, abilities:['GA_PounceVenom'],
      summary:progression+' The estimate uses the same starting venom stage for each pounce and counts direct damage only.',
      detail:`Each pounce deals ${base} × Troodon’s attack power × the target’s defense factor. Damage while pinned is separate.`,
    }];
  });
}

// A shared HP row can belong to several attacks. Only display a bleed setting
// here when all the linked abilities agree. Variants use their own ability.
function sharedBleed(abilities: string[], row: string): BleedEffect | undefined {
  // The pin/loop phases have their own wound calls. Never inherit the parent
  // attack's chance for the dismount, ticks or separate venom hits.
  const ambush = abilities[0] === 'GA_Ambush';
  if (row === 'Damage.Pounce.PinLoop') return {directWound:true, multiplier:ambush ? 4 : 3};
  if (row === 'Damage.Pounce.LatchLoop' || row === 'Damage.Pounce.GrappleLoop') {
    return {directWound:true, multiplier:ambush ? 3 : 1};
  }
  if (row.startsWith('Damage.Pounce.')) return;
  if (row === 'Damage.Crush.Pin') return {directWound:true, multiplier:0.25};
  // Herrerasaurus now uses the same bite ability for its grounded and falling attacks.
  if (abilities[0] === 'GA_Bite_Herrerasaurus' && row.startsWith('Damage.Drop')) {
    const effect = effectsCapture.effects.GA_Bite_Herrerasaurus;
    return {chance:effect.chance, multiplier:effect.dropMultiplier};
  }
  const settings = abilities.map(ability => bleedByAbility[ability]);
  const first = settings[0];
  if (!first) return;
  return {
    chance: settings.every(s => s?.chance === first.chance) ? first.chance : undefined,
    multiplier: settings.every(s => s?.multiplier === first.multiplier) ? first.multiplier : undefined,
    ...(settings.some(s => s?.nativeDefault) && {nativeDefault:true}),
  };
}

export function speciesAttacks(specimen: Species, growth: number, bite: number | null, state: State = 'Prime', opponent?: Opponent, sample = getSample(specimen, growth, state), sharpenedClaws = false): SpeciesAttack[] {
  const options: SpeciesAttack[] = [];
  const byRow = new Map<string, SpeciesAttack>();
  const defense = incomingDamageMultiplier(opponent?.sample?.defensePower);

  function addRow(id: string, row: string, name: string, damage: number | null, abilities: string[], biteRatio?: number) {
    if (damage == null || !Number.isFinite(damage) || damage < 0) return;
    const specific = speciesMoves[specimen.id]?.[row];
    const move = specific ?? moves[row];
    if (specific?.ability) abilities = [specific.ability];
    const entry: SpeciesAttack = {
      id, row, name: move?.name ?? name, summary: move?.summary ?? 'One contact with the selected attack.',
      damage: damage * defense, unit: move?.unit ?? 'hit', directional: abilities.some(ability => ability.startsWith('GA_Directional')), biteRatio, abilities,
      bleed: sharedBleed(abilities, row),
    };
    options.push(entry);
    byRow.set(row, entry);
  }

  const primary = biteAbilities[specimen.id];
  addRow('bite', 'Damage.Bite', 'Bite', bite, primary ? [primary] : [], specimen.kind === 'playable' ? 1 : undefined);
  // Charging modifies the existing bite. Reuse its wound and adjusted damage
  // so the target's defense and the attacker's injuries are applied only once.
  const normal = byRow.get('Damage.Bite');
  if (normal && specimen.id === cerato.species && primary === cerato.biteAbility && growth >= cerato.hatchlingEndPercent) {
    options.push({...normal, id:'cerato-charged-bite', name:'Fully charged bite',
      damage:normal.damage * cerato.fullDamageMultiplier, biteRatio:cerato.fullDamageMultiplier,
      summary:`Hold RMB for about ${cerato.holdThresholdSeconds + cerato.fullChargeSeconds} seconds, then release. Each hit assumes a full charge. Bacteria and vomiting are separate from HP damage.`});
  }
  for (const mechanic of specimen.mechanics) {
    const row = mechanic.raw['Balance row'];
    if (!row || byRow.has(row) || mechanic.minGrowth > growth) continue;
    if (mechanic.mode !== 'absolute' && !(mechanic.mode === 'multiplier' && mechanic.chart === 'bite')) continue;
    addRow(mechanic.id, row, mechanic.name, mechanicDamage(bite, mechanic), (mechanic.raw.Ability ?? '').split(', ').filter(Boolean),
      mechanic.mode === 'multiplier' ? mechanic.value ?? undefined : undefined);
  }
  for (const variant of variants[specimen.id] ?? []) {
    const shared = byRow.get(variant.row);
    if (!shared) continue;
    // Surface and underwater hits share a balance row, but only the underwater ability has bIsClaw.
    const clawDamage = specimen.id === sharpening.species && variant.ability === sharpening.ability
      ? {normal:shared.damage, sharpened:shared.damage * (1 + sharpening.bonusFraction)} : undefined;
    const multiplier = sharpenedClaws && clawDamage ? 1 + sharpening.bonusFraction : 1;
    options.push({
      id: variant.ability, row:variant.row, name: variant.name, summary: variant.summary, unit: variant.unit ?? 'hit',
      damage: shared.damage * multiplier, clawDamage,
      biteRatio: shared.biteRatio == null ? undefined : shared.biteRatio * multiplier,
      abilities:[variant.ability],
      directional: variant.ability.startsWith('GA_Directional'),
      bleed: bleedByAbility[variant.ability],
    });
  }
  // Clones and venom use AttackPower and their own defense calculation exactly once.
  return [...options, ...venomAttacks(specimen, growth, sample, opponent)];
}
