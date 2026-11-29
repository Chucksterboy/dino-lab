# Mutation rules in EVRIMA 0.22.164

The Windows client for Steam build 26990233 registers 41 mutations. The accompanying capture records their names, native descriptions, groups, unlock flags and three default magnitudes. To interpret a magnitude, follow the named mutation from its registration to the calculation that uses it. All three columns in the app follow the order Default, Entombed 1, Entombed 2. [Native mutation records](../src/data/raw/native-mutations.json)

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
| Gastronomic Regeneration | Feeding can apply healing when current food is strictly below 95% of capacity. The feeding effect uses current weight times 0.05, 0.10 or 0.15. |
| Tactile Endurance | Incoming damage divided by max HP determines the fraction of max stamina restored. The fraction is capped at 25%, 35% or 50% per hit. Current stamina is capped at max stamina. |
| Multichambered Lungs | Stamina regeneration uses three thresholds of 20%, 40% and 60%. The equipped tier subtracts 5, 10 or 15 percentage points from each. The unlock requires 200,000 units of accumulated travel, or 2 km. |
| Advanced Gestation | Incubation time uses the species’ egg incubation time and multiplier, multiplied by `clamp(1 − tier value, 0.10, 1)`. This leaves 50%, 25% or 10% of the normal incubation time. |
| Enhanced Digestion | At least one diet nutrient must remain for the unlock counter to advance. It unlocks at 3,600 qualifying updates. |
| Heightened Ghrelin | The unlock counter advances at 80% food or higher and unlocks at 1,800 qualifying updates. Once equipped, the tiers increase overeating capacity by 25%, 50% or 75%. |
| Augmented Tapetum | The death callback credits a nighttime kill of a player-controlled dinosaur to its recorded damage causer. It skips victims who already unlocked this mutation. The fifth qualifying kill unlocks it. |
| Reinforced Tendons, Reniculate Kidneys and Osteophagic | The respective unlocks are 50 counted jumps, 1,000 accumulated units drunk from saltwater, and eating bone with an active fracture. |

## Checking a future build

The inspected executable was `TheIsleClient-Win64-Shipping.exe`, SHA-256 `885f7af2ff4e8e04e1cd26de54ed1742304ab3583fb5c6730a9c075255e38673`. These image-relative addresses identify the checks in this build.

| Check | Native location |
| --- | --- |
| Outgoing damage and weight defense | `0x5DBF350` through `0x5DBF580` |
| Stamina returned after a hit | `0x5D91B4B` through `0x5D91C08` |
| Food cutoff in one of four feeding callbacks | `0x5A894CC` through `0x5A894F3` |
| Stamina thresholds and travel unlock | `0x5DA9245`, `0x5DDC7A6` |
| Incubation duration | `0x5C15C99` through `0x5C15CE9` |
| Nutrient and fullness unlock counters | `0x5DABF64`, `0x5DB4E2F` |
| Nighttime kill credit | `0x5DC5539` through `0x5DC564E` |

Recheck the consumers when the client fingerprint changes. Unlock update counts alone do not establish elapsed minutes. Day and night checks use the game’s sky state. For effects such as Hydrodynamic, the guide retains the registered coefficient where the final change to a species’ displayed statistic has not been established.
