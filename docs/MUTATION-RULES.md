# Mutation rules in EVRIMA 0.22.198

The [Windows client capture](../src/data/raw/native-mutations.json) for Steam build 27525491 contains 41 named mutations with descriptions, groups and unlock flags. The native table supplies three values for 39 entries. The guide shows Default, Entombed 1 and Entombed 2 for effects with a measured strength. Switches have no strength list. Tactile Endurance and Gastronomic Regeneration still have gameplay checks, but this build omits their default tier values. The guide leaves those numbers out.

The [official patch notes](https://store.steampowered.com/news/app/376210/view/762960796751758000?l=english) place the Prime eligibility deadline at 75% growth and the fourth mutation unlock at 100% for Prime Elders. Players can entomb at 100%. Infertility begins after aging finishes. The developers report that duplicate inheritance may still occur when both parents have the same mutation in different slots.

## Blood loss

Epidermal Fibrosis adds 15, 20 or 25 percentage points to bleed resistance. The bleed multiplier cannot fall below zero. This affects blood loss from wounds and leaves the initial hit unchanged. Losing 10% of the blood pool costs 3.3% of maximum HP. Hemomania separately checks for an active bleed before a hit.

## Damage on a hit

The native function `ReturnedDamageAfterMutations` reads current attributes on each hit. These rules apply to damage processed by that function.

| Mutation | Whose condition is checked | Calculation |
| --- | --- | --- |
| Congenital Hypoalgesia | Defender’s current weight relative to attacker’s current weight | Equal or heavier defenders receive no reduction. For a lighter defender the reduction is the smaller of the tier cap and `0.5 × (1 − defender weight / attacker weight)`. The caps are 15%, 20% and 25%. |
| Hypermetabolic Inanition | Attacker’s current food divided by maximum food | Across the normal food meter, extra damage equals the missing food fraction multiplied by 15%, 20% or 25%. At 99% food the three bonuses are already 0.15%, 0.20% and 0.25%. |
| Hemomania | Defender’s active bleed count | Any positive count gives the whole 5%, 7% or 10% bonus. Further bleeds add nothing to it. |
| Accelerated Prey Drive | Defender’s current HP divided by maximum HP before this hit | At or below 35% HP, the attack gains 10%, 15% or 20% damage. |

For example, a 600 kg defender facing a 1,000 kg attacker has a 40% weight disadvantage. Half of that is 20%. A hit worth 100 before defense therefore deals 85 at Default and 80 at either entombed tier. This comparison also works between two members of the same species. The game multiplies the attacker’s active bonuses, then applies the defender’s reduction.

Combat Arena models food from 0% to 100%. The native damage function subtracts the reported hunger fraction from one without an additional clamp. The behavior of a live dinosaur with an overfilled stomach has not been verified.

## Other thresholds

| Effect or unlock | What the client checks |
| --- | --- |
| Gastronomic Regeneration | Feeding can heal when food is strictly below 95% of capacity. The amount depends on current weight and the active coefficient. |
| Tactile Endurance | Incoming damage divided by maximum HP determines the fraction of maximum stamina restored, up to the active cap. Current stamina cannot exceed its maximum. |
| Truculency | Adds 5, 10 or 15 percentage points to the bucking chance. A buck can still fail. |
| Multichambered Lungs | Stamina regeneration uses three thresholds of 20%, 40% and 60%. The equipped tier subtracts 5, 10 or 15 percentage points from each. The unlock requires 200,000 units of accumulated travel, or 2 km. |
| Advanced Gestation | Incubation time uses the species’ egg incubation time and multiplier, multiplied by `clamp(1 − tier value, 0.10, 1)`. This leaves 50%, 25% or 10% of the normal incubation time. |
| Enhanced Digestion | At least one diet nutrient must remain for the unlock counter to advance. It unlocks at 3,600 qualifying updates. |
| Heightened Ghrelin | The unlock counter advances at 80% food or higher and unlocks at 1,800 qualifying updates. Once equipped, the tiers increase overeating capacity by 25%, 50% or 75%. |
| Augmented Tapetum | The death callback credits a nighttime kill of a player-controlled dinosaur to its recorded damage causer. It skips victims who already unlocked this mutation. The fifth qualifying kill unlocks it. |
| Reinforced Tendons, Reniculate Kidneys and Osteophagic | The respective unlocks are 50 counted jumps, 1,000 accumulated units drunk from saltwater, and eating bone with an active fracture. |

## Checking a future build

The inspected executable was `TheIsleClient-Win64-Shipping.exe`, SHA-256 `8919f83838ab3808de1fdcadbab90f6d5d02339f15f64298af31a6ce04562f88`. These image-relative addresses identify the checks in build 27525491.

| Check | Native location |
| --- | --- |
| Registration and default values | `0x106D240` and `0x5D1BE33` |
| Stamina returned after a hit | `0x5E0BD77` through `0x5E0BE10` |
| Food cutoff in four feeding callbacks | `0x5AB0B40`, `0x5ABC74A`, `0x5ABD118`, `0x5ABDBDD` |
| Bleed resistance | `0x5E130A2` and `0x5E14DCF` |
| Bucking chance | `0x5AEBA48` through `0x5AEBA86` |

Recheck the consumers when the client fingerprint changes. Unlock update counts alone do not establish elapsed minutes. Day and night checks use the game’s sky state. For effects such as Hydrodynamic, the guide retains the registered coefficient where the final change to a species’ displayed statistic has not been established.
