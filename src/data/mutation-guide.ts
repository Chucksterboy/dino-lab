import { preyDriveHealthPercent } from '../lib/mutation-effects';
import { BLEED_HP_FRACTION } from '../lib/bleeding';

export interface MutationGuide {
  effect: string;
  detail?: string;
  unlock?: string;
  valueLabel?: string;
  unit?: 'percent' | 'points' | 'water' | 'multiplier';
}

/** Player-facing interpretations of the named records and their consumers in build 27525491. */
export const mutationGuide: Record<string, MutationGuide | undefined> = {
  'Congenital Hypoalgesia': {
    effect: 'You take less damage from heavier attackers, even those of your own species. Each hit uses both dinosaurs’ current weights.',
    detail: 'Weighing 10% less reduces damage by 5%. You get the full reduction at 70% of the attacker’s weight or less by default, 60% at Entombed 1 and 50% at Entombed 2. Equal or heavier dinosaurs get no reduction.',
    valueLabel: 'Maximum damage reduction', unit: 'percent',
  },
  'Hypermetabolic Inanition': {
    effect: 'Damage increases as soon as food drops below 100%. Each 10 percentage points you lose adds 1.5% damage by default, 2% at Entombed 1 or 2.5% at Entombed 2.',
    detail: 'Each hit uses your current food level, regardless of the target’s health. At half food you get half the bonus. At empty you get the full bonus.',
    valueLabel: 'Maximum extra damage', unit: 'percent',
  },
  'Accelerated Prey Drive': {
    effect: `Deal extra damage if the target has ${preyDriveHealthPercent}% health or less before the hit. If a hit takes it from 40% to 30%, the bonus starts on the next hit.`,
    valueLabel: 'Extra damage', unit: 'percent',
  },
  'Hemomania': {
    effect: 'Deal extra damage to a target that’s already bleeding. One bleed gives the full bonus. More bleeds don’t increase it.',
    detail: 'Bonuses multiply. With Hemomania and Accelerated Prey Drive at Default, a 100-damage hit deals 115.5 damage to a bleeding target at 35% health before defenses.',
    valueLabel: 'Extra damage', unit: 'percent',
  },
  'Tactile Endurance': {
    effect: 'Taking a hit can restore stamina based on the share of your maximum HP lost. You still take the damage.',
  },
  'Gastronomic Regeneration': {
    effect: 'Eating can heal you below 95% food. The amount depends on your weight.',
  },
  'Multichambered Lungs': {
    effect: 'Lowers the stamina thresholds for recovery. They normally sit at 20%, 40% and 60%.',
    detail: 'Default lowers them to 15%, 35% and 55%. Entombed 1 gives 10%, 30% and 50%. Entombed 2 gives 5%, 25% and 45%.',
    unlock: 'Travel a total of 2 km.',
    valueLabel: 'Reduction to each threshold', unit: 'points',
  },
  'Reinforced Tendons': {
    effect: 'Jumping costs less stamina. A jump that usually costs 20 costs 15 at Default, 13 at Entombed 1 and 10 at Entombed 2.',
    unlock: 'Jump 50 times.', valueLabel: 'Jump stamina saved', unit: 'percent',
  },
  'Social Behavior': {
    effect: 'The group leader can have a larger group. Multiply the usual limit by the value below and round down.',
    detail: 'A group that normally holds 3 members can hold 4, 6 or 9.',
    valueLabel: 'Group limit multiplier', unit: 'multiplier',
  },
  'Sustained Hydration': {
    effect: 'You lose water more slowly and recover it at the usual rate. At Default, you lose 8 units instead of 10.',
    valueLabel: 'Water drain reduction', unit: 'percent',
  },
  'Efficient Digestion': {
    effect: 'Food lasts longer. At Default, you lose 8 units instead of 10.',
    valueLabel: 'Food drain reduction', unit: 'percent',
  },
  'Enhanced Digestion': {
    effect: 'All three diet nutrients last longer.',
    unlock: 'Keep at least one nutrient active for a total of 3,600 game updates.',
    valueLabel: 'Nutrient drain reduction', unit: 'percent',
  },
  'Heightened Ghrelin': {
    effect: 'You can eat more before overeating. The limit rises to 1.25×, 1.5× or 1.75× the usual amount.',
    unlock: 'Stay at 80% fullness or higher for a total of 1,800 game updates.',
    valueLabel: 'Increase to overeating threshold', unit: 'percent',
  },
  'Reabsorption': {
    effect: 'Regain water in rain or while swimming in drinkable water.',
    valueLabel: 'Water restored per update', unit: 'water',
  },
  'Hematophagy': {
    effect: 'Eating restores water. The amount depends on the portion size, your hunger and thirst capacities, and the mutation tier.',
    valueLabel: 'Hydration factor',
  },
  'Xerocole Adaptation': {
    effect: 'Eating plants restores water. The amount depends on your reserves and how much you eat.',
    valueLabel: 'Hydration factor',
  },
  'Increased Inspiratory Capacity': {
    effect: 'Your oxygen lasts longer underwater and refills at the usual rate. At Default, you use 8.5 units instead of 10.',
    valueLabel: 'Oxygen drain reduction', unit: 'percent',
  },
  'Osteosclerosis': {
    effect: 'Take less fracture damage. At Default, a hit that would deal 100 fracture damage deals 80.',
    valueLabel: 'Fracture damage reduction', unit: 'percent',
  },
  'Osteophagic': {
    effect: 'Eating bones helps fractures heal faster.',
    unlock: 'Eat bone while you have a head, body or leg fracture.',
    valueLabel: 'Fracture recovery bonus',
  },
  'Epidermal Fibrosis': {
    effect: 'You lose less blood from wounds. The hit itself still deals full damage.',
    detail: `Losing 10% of your blood costs ${(BLEED_HP_FRACTION * 10).toFixed(1)}% of your maximum HP. This bonus adds to your natural bleed resistance, up to 100%.`,
    valueLabel: 'Extra bleed resistance', unit: 'points',
  },
  'Enlarged meniscus': {
    effect: 'Falls drain stamina first. Any damage left over comes out of your health.',
  },
  'Hydroregenerative': {
    effect: 'Recover health faster in the rain.',
    valueLabel: 'Health recovery bonus',
  },
  'Photosynthetic Regeneration': {
    effect: 'Recover stamina faster during the day.',
    valueLabel: 'Stamina recovery bonus',
  },
  'Photosynthetic Tissue': {
    effect: 'Recover health and locked health faster during the day.',
    valueLabel: 'Health recovery bonus',
  },
  'Nocturnal': {
    effect: 'Recover health and locked health faster at night.',
    valueLabel: 'Health recovery bonus',
  },
  'Cellular Regeneration': {
    effect: 'Recover health faster. This bonus adds to other recovery bonuses.',
    valueLabel: 'Health recovery bonus',
  },
  'Augmented Tapetum': {
    effect: 'See better at night. Each tier improves your night vision.',
    unlock: 'Kill five player-controlled dinosaurs at night. Only dinosaurs that haven’t unlocked Augmented Tapetum count.',
    valueLabel: 'Night vision setting',
  },
  'Submerged Optical Retention': {
    effect: 'See outlines farther away underwater. The bonus scales with your normal vision range.',
    valueLabel: 'Additional outline range', unit: 'percent',
  },
  'Infrasound Communication': {
    effect: 'Other players hear a quieter call when you use text chat. At Default, the volume drops by half.',
    valueLabel: 'Chat sound reduction', unit: 'percent',
  },
  'Hypervigilance': {
    effect: 'See more around you while eating or drinking and hear other animals’ footsteps more easily.',
  },
  'Truculency': {
    effect: 'Each buck has a better chance of shaking off a latched animal. It can still fail.',
    valueLabel: 'Extra chance per buck', unit: 'points',
  },
  'Wader': {
    effect: 'Move faster when walking along the bottom in shallow water.',
    valueLabel: 'Wading bonus',
  },
  'Hydrodynamic': {
    effect: 'Improves swimming speed. The exact gain in km/h is unknown.',
    valueLabel: 'Swimming speed factor',
  },
  'Featherweight': {
    effect: 'Other players see your footprints fade sooner. Each print gets the same reduction.',
    valueLabel: 'Footprint duration factor',
  },
  'Advanced Gestation': {
    effect: 'Shortens gestation, incubation and the wait between eggs. Incubation takes 50%, 25% or 10% of the usual time.',
    detail: 'An egg that normally takes 20 minutes to hatch takes 10, 5 or 2 minutes. Incubation can’t fall below 10% of the usual time.',
    valueLabel: 'Egg cycle factor',
  },
  'Prolific Reproduction': {
    effect: 'Your young grow faster, recover health and stamina faster, and need less food.',
    valueLabel: 'Offspring bonus',
  },
  'Parthenogenesis': {
    effect: 'Females can nest without a mate.',
  },
  'Sequential Hermaphroditism': {
    effect: 'Changes your dinosaur’s sex when you choose this mutation. Your offspring won’t inherit it.',
    detail: 'If the change is refused, you stay paired with your mate.',
  },
  'Cannibalistic': {
    effect: 'Adds your own species to your preferred prey if it isn’t already on the list. Eating your own kind can then provide nutrients.',
  },
  'Reniculate Kidneys': {
    effect: 'You can drink saltwater.',
    unlock: 'Drink a total of 1,000 units of saltwater across any number of drinks.',
  },
  'Barometric Sensitivity': {
    effect: 'Get an early warning when a storm or drought approaches.',
  },
};
