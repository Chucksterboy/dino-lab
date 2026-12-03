import { getSample } from '../data';
import type { Sample, Species, State } from '../data/types';
import { moves, speciesMoves, variants } from '../data/attack-guide';
import effectsCapture from '../data/raw/native-attack-effects.json';
import { mechanicDamage } from './calculations';

type BleedEffect = { chance?: number; multiplier?: number };
const bleedByAbility: Record<string, BleedEffect | undefined> = effectsCapture.effects;
const biteAbilities: Record<string, string | undefined> = effectsCapture.baseBiteAbilities;

export type SpeciesAttack = {
  id: string;
  name: string;
  summary: string;
  unit: 'hit' | 'tick' | 'impact';
  damage: number;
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
  {label:'stage 3 (fully envenomated)', base:100},
];

function venomAttacks(specimen: Species, growth: number, state: State, opponent?: Opponent): SpeciesAttack[] {
  if (specimen.id !== 'troodon' && specimen.id !== 'dilophosaurus') return [];
  const power = getSample(specimen, growth, state)?.attackPower;
  // The library shows a reference opponent with defense power 1. The arena resolves the selected target.
  const defense = opponent ? opponent.sample?.defensePower : 1;
  if (power == null || defense == null) return [];
  const scale = power * Math.abs(2 - defense);

  if (specimen.id === 'dilophosaurus') {
    if (growth < 50 || opponent?.specimen.id === 'dilophosaurus' || opponent?.specimen.kind === 'wildlife') return [];
    return [{
      id:'hallucination-clone', name:'Hallucination clone · bite', unit:'hit', damage:85 * scale, abilities:['GA_HallucinationSpawn'],
      directional:false, bypassCombatMutations:true,
      summary:'At full hallucination (stage 3), send a clone after the target. Each event counts one successful clone bite. Combat mutations on the sender and target do not modify this hit.',
      detail:'One clone bite uses 85 × the venom-causing Dilo’s attack power × the target’s defense factor. The clone applies its own HP effect. The estimate counts successful clone bites during full hallucination.',
    }];
  }
  const otherTroodon = opponent?.specimen.id === 'troodon';
  return pounceStages.flatMap(({label, base}, stage) => {
    if (otherTroodon && stage > 0) return [];
    const progression = otherTroodon ? 'Another Troodon is immune to venom buildup.'
      : growth < 50 ? 'Below 50% growth, a pounce can use venom already on the target. It cannot advance the stage.'
      : stage === 3 ? 'A pounce at this stage refreshes full envenomation.'
      : 'A qualifying pounce starts the next stage after 5 seconds. During buildup, venom can also deal 2 HP per tick for up to five ticks.';
    return [{
      id:'venom-pounce-'+stage, name:'Venom pounce · '+label, unit:'hit' as const,
      damage:base * scale, directional:false, abilities:['GA_PounceVenom'],
      summary:'Choose the target’s venom stage before contact. '+progression+' Event counts hold that stage fixed and count direct pounce damage.',
      detail:`One pounce at this stage uses ${base} × Troodon’s attack power × the target’s defense factor. The pinned tick is a separate damage event.`,
    }];
  });
}

// A shared HP row can belong to several attacks. Only display a bleed setting
// here when all the linked abilities agree. Variants use their own ability.
function sharedBleed(abilities: string[]): BleedEffect | undefined {
  const settings = abilities.map(ability => bleedByAbility[ability]);
  const first = settings[0];
  if (!first) return;
  return {
    chance: settings.every(s => s?.chance === first.chance) ? first.chance : undefined,
    multiplier: settings.every(s => s?.multiplier === first.multiplier) ? first.multiplier : undefined,
  };
}

export function speciesAttacks(specimen: Species, growth: number, bite: number | null, state: State = 'Prime', opponent?: Opponent): SpeciesAttack[] {
  const options: SpeciesAttack[] = [];
  const byRow = new Map<string, SpeciesAttack>();

  function addRow(id: string, row: string, name: string, damage: number | null, abilities: string[], biteRatio?: number) {
    if (damage == null || !Number.isFinite(damage) || damage < 0) return;
    const move = speciesMoves[specimen.id]?.[row] ?? moves[row];
    const entry: SpeciesAttack = {
      id, name: move?.name ?? name, summary: move?.summary ?? 'One contact with the selected attack.',
      damage, unit: move?.unit ?? 'hit', directional: abilities.some(ability => ability.startsWith('GA_Directional')), biteRatio, abilities,
      bleed: row.startsWith('Damage.Pounce.') || row === 'Damage.Crush.Pin' ? undefined : sharedBleed(abilities),
    };
    options.push(entry);
    byRow.set(row, entry);
  }

  const primary = biteAbilities[specimen.id];
  addRow('bite', 'Damage.Bite', 'Bite', bite, primary ? [primary] : [], specimen.kind === 'playable' ? 1 : undefined);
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
    options.push({
      id: variant.ability, name: variant.name, summary: variant.summary, unit: variant.unit ?? 'hit',
      damage: shared.damage, biteRatio: shared.biteRatio, abilities:[variant.ability],
      directional: variant.ability.startsWith('GA_Directional'),
      bleed: bleedByAbility[variant.ability],
    });
  }
  return [...options, ...venomAttacks(specimen, growth, state, opponent)];
}
