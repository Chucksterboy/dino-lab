import { preyDriveHealthPercent } from '../lib/mutation-effects';

export interface MutationGuide {
  effect: string;
  detail?: string;
  unlock?: string;
  valueLabel?: string;
  unit?: 'percent' | 'points' | 'water' | 'multiplier';
}

/** Player-facing interpretations of the named records and their consumers in build 26990233. */
export const mutationGuide: Record<string, MutationGuide | undefined> = {
  'Congenital Hypoalgesia': {
    effect: 'You take less damage from a heavier attacker. The game compares your current weights on each hit, including when both dinosaurs belong to the same species.',
    detail: 'If you weigh 10% less than the attacker, you take 5% less damage. At equal weight or heavier, you get no reduction. To reach the full tier bonus, your weight must be at most 70% of the attacker’s at Default, 60% at Entombed 1, or 50% at Entombed 2.',
    valueLabel: 'Maximum damage reduction', unit: 'percent',
  },
  'Hypermetabolic Inanition': {
    effect: 'The damage bonus starts as soon as your food meter drops below 100%. For every 10 percentage points of food you lose, you gain 1.5%, 2% or 2.5% extra damage, depending on your tier.',
    detail: 'At half food you get half the bonus. At empty you get the full bonus. The game reads the attacker’s food meter on each hit, independently of the target’s health.',
    valueLabel: 'Maximum extra damage', unit: 'percent',
  },
  'Accelerated Prey Drive': {
    effect: `Your hit deals extra damage when the target starts that hit at ${preyDriveHealthPercent}% health or less. Exactly ${preyDriveHealthPercent}% qualifies. If a hit takes the target from 40% to 30%, the next hit receives the bonus.`,
    valueLabel: 'Extra damage against low-health targets', unit: 'percent',
  },
  'Hemomania': {
    effect: 'Your hit deals extra damage if the target is already bleeding when damage is calculated. One active bleed qualifies for the full bonus at your tier. Additional bleeds do not increase it.',
    detail: 'Combat bonuses multiply. With Default Hemomania and Default Accelerated Prey Drive, a 100-damage hit deals 115.5 damage to a bleeding target at 35% health before its defenses apply.',
    valueLabel: 'Extra damage against bleeding targets', unit: 'percent',
  },
  'Tactile Endurance': {
    effect: 'Taking a hit restores stamina. The game divides incoming hit damage by your maximum HP and restores that fraction of your maximum stamina, capped at the tier value. The hit still deals its HP damage.',
    detail: 'A 100-damage hit against 1,000 maximum HP restores 10% of your maximum stamina. At the default tier, a 400-damage hit restores 25%. Stamina stops at full.',
    valueLabel: 'Maximum stamina restored per hit', unit: 'percent',
  },
  'Gastronomic Regeneration': {
    effect: 'Eating can heal you while your food meter is below 95%. At exactly 95% fullness the feeding check skips the healing effect.',
    detail: 'The feeding check multiplies your current weight by the tier value. At 1,000 kg that gives a base healing amount of 50, 100 or 150 HP.',
    valueLabel: 'Healing coefficient applied to weight', unit: 'percent',
  },
  'Multichambered Lungs': {
    effect: 'Lowers the three stamina levels used by the regeneration check. Without the mutation they are 20%, 40% and 60%.',
    detail: 'Default shifts those levels to 15%, 35% and 55%. Entombed 1 gives 10%, 30% and 50%. Entombed 2 gives 5%, 25% and 45%.',
    unlock: 'Travel a total of 2 km. The game keeps a running distance between sampled positions.',
    valueLabel: 'Reduction to each threshold', unit: 'points',
  },
  'Reinforced Tendons': {
    effect: 'Reduces the stamina cost of a jump. If a jump normally costs 20 stamina, it costs 15 at Default, 13 at Entombed 1 and 10 at Entombed 2.',
    unlock: 'Reach 50 counted jumps.', valueLabel: 'Jump stamina saved', unit: 'percent',
  },
  'Social Behavior': {
    effect: 'The group leader’s mutation multiplies the species’ normal group limit. The game rounds down to a whole number of members.',
    detail: 'A normal limit of 3 becomes 4, 6 or 9 members across the three tiers.',
    valueLabel: 'Group limit multiplier', unit: 'multiplier',
  },
  'Sustained Hydration': {
    effect: 'Slows water drain. At Default you lose 8 units for every 10 you would normally lose. The benefit applies as water drains.',
    valueLabel: 'Water drain reduction', unit: 'percent',
  },
  'Efficient Digestion': {
    effect: 'Slows the rate at which your food meter empties. At Default, 10 units of normal food loss become 8.',
    valueLabel: 'Food drain reduction', unit: 'percent',
  },
  'Enhanced Digestion': {
    effect: 'Slows the decay of your three diet nutrients. The game applies the reduction when it updates the nutrient meters.',
    unlock: 'The unlock counter advances while at least one diet nutrient remains and unlocks at 3,600 qualifying updates.',
    valueLabel: 'Nutrient drain reduction', unit: 'percent',
  },
  'Heightened Ghrelin': {
    effect: 'Increases how much excess food you can hold. The game multiplies the normal overeating threshold by 1.25, 1.5 or 1.75.',
    unlock: 'The hunger check counts updates at 80% fullness or higher and unlocks at 1,800 qualifying updates.',
    valueLabel: 'Increase to overeating threshold', unit: 'percent',
  },
  'Reabsorption': {
    effect: 'Recovers water during qualifying rain or while swimming in drinkable water. Each qualifying update adds the listed number of water units to your current reserve.',
    valueLabel: 'Water per qualifying update', unit: 'water',
  },
  'Hematophagy': {
    effect: 'Eating restores some water. The amount depends on the size of the feeding portion, your hunger and thirst capacities, and the mutation tier.',
    valueLabel: 'Feeding effect coefficient',
  },
  'Xerocole Adaptation': {
    effect: 'Eating plants restores some water. The amount scales with the feeding portion and your dinosaur’s reserves, so a single bite has no fixed water payout.',
    valueLabel: 'Plant feeding effect coefficient',
  },
  'Increased Inspiratory Capacity': {
    effect: 'Your oxygen lasts longer underwater. The oxygen update reduces how quickly the reserve drains. A 10-unit loss becomes 8.5 units at Default.',
    valueLabel: 'Oxygen drain reduction', unit: 'percent',
  },
  'Osteosclerosis': {
    effect: 'Reduces incoming fracture damage. At Default, an incoming 100 units of fracture damage is reduced to 80 in the fracture calculation.',
    valueLabel: 'Fracture damage reduction', unit: 'percent',
  },
  'Osteophagic': {
    effect: 'Eating bone speeds up recovery from an existing fracture.',
    unlock: 'Consume bone while you have a head, body or leg fracture.',
  },
  'Epidermal Fibrosis': {
    effect: 'Increases resistance to bleeding. The game reads the tier value in the bleed calculation, separately from ordinary hit damage.',
    valueLabel: 'Bleed resistance coefficient',
  },
  'Enlarged meniscus': {
    effect: 'Fall damage draws on your available stamina first. Health takes the remaining fall damage once that stamina is spent.',
  },
  'Hydroregenerative': {
    effect: 'Rain activates a bonus to health recovery. The weather check feeds the tier value into the health regeneration calculation.',
  },
  'Photosynthetic Regeneration': {
    effect: 'Improves stamina recovery while the game is in its daytime state.',
  },
  'Photosynthetic Tissue': {
    effect: 'Improves recovery of both regular and locked health during the game’s daytime state.',
  },
  'Nocturnal': {
    effect: 'Improves recovery of both regular and locked health during the game’s nighttime state.',
  },
  'Cellular Regeneration': {
    effect: 'Adds a bonus to normal health regeneration. The health-recovery calculation adds this tier value alongside other active recovery bonuses.',
  },
  'Augmented Tapetum': {
    effect: 'Improves night vision during the game’s nighttime state. Each tier gives a stronger night vision setting.',
    unlock: 'Be credited with killing five player-controlled dinosaurs at night. A kill counts only if the defeated dinosaur has yet to unlock Augmented Tapetum.',
    valueLabel: 'Night vision setting',
  },
  'Submerged Optical Retention': {
    effect: 'Extends underwater vision. The game scales the underwater outline range from your dinosaur’s existing visual range.',
    valueLabel: 'Additional outline range', unit: 'percent',
  },
  'Infrasound Communication': {
    effect: 'Reduces the sound your dinosaur makes when you use text chat. At Default, the chat vocalization uses half the normal sound factor.',
    valueLabel: 'Chat sound reduction', unit: 'percent',
  },
  'Hypervigilance': {
    effect: 'Widens your camera angles while eating or drinking and makes other animals’ footsteps easier to hear.',
  },
  'Truculency': {
    effect: 'When another animal is latched onto you, bucking gets an increased chance to dislodge it. The tier value adds to the bucking check.',
  },
  'Wader': {
    effect: 'Reduces the movement penalty when wading in shallow water. This applies to moving along the bottom on your feet.',
  },
  'Hydrodynamic': {
    effect: 'The game lists this as a swimming-speed mutation. Its effect values alone do not establish the change in km/h for a particular swimmer.',
    valueLabel: 'Swimming effect coefficient',
  },
  'Featherweight': {
    effect: 'Your footprints fade sooner, shortening the time other players can follow a trail you have already left.',
    valueLabel: 'Footprint effect coefficient',
  },
  'Advanced Gestation': {
    effect: 'Speeds up gestation, incubation and the cooldown between eggs. Incubation takes 50%, 25% or 10% of the normal time across the three tiers.',
    detail: 'For an egg that normally incubates in 20 minutes, the incubation timer becomes 10, 5 or 2 minutes. The game keeps a minimum of 10% of the normal incubation time.',
    valueLabel: 'Egg cycle coefficient',
  },
  'Prolific Reproduction': {
    effect: 'Benefits your babies. They grow faster, recover health and stamina faster, and need less food.',
    valueLabel: 'Offspring effect coefficient',
  },
  'Parthenogenesis': {
    effect: 'Allows a female to nest without a mate. It grants the nesting ability as a single effect.',
  },
  'Sequential Hermaphroditism': {
    effect: 'Changes your dinosaur’s sex when you take the mutation. Offspring do not inherit this mutation.',
  },
  'Cannibalistic': {
    effect: 'Adds your own species to your preferred prey so that eating it can provide nutrients. It applies to species that normally lack that preference.',
  },
  'Reniculate Kidneys': {
    effect: 'Lets your dinosaur drink saltwater once equipped. This mutation grants the ability at a single strength.',
    unlock: 'The saltwater drinking counter unlocks this at 1,000 accumulated units. It tracks the amount drunk across drinks.',
  },
  'Barometric Sensitivity': {
    effect: 'Gives you an early indication of an approaching storm or drought.',
  },
};
