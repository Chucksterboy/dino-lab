# Game-file data validation

Dino Lab uses the installed EVRIMA client, patch 0.22.198, Steam build 27525491, depot 376212, manifest 2660765991604257527. Species Library, Compare, Data table, Mutations and Combat Arena share this snapshot. Combat Arena and Compare additionally use the player-tested injury modifiers described in [Health-dependent combat damage](HEALTH-DAMAGE-MODEL.md).

## Growth and movement

The numeric snapshot contains 101 whole-percent growth samples per condition for each of the 24 playable species. Each metric resolves through its species’ attribute table to the referenced curve asset. This matters when several species reuse the same asset or when the game's file naming differs from the app's display name. Frail uses the red curve channel and Prime uses the green channel. Curve sampling respects native interpolation and tangents. Weight and HP use their respective bindings. Speeds convert from centimetres per second to kilometres per hour by multiplying by 0.036. Formatting happens after calculation.

For wildlife, the adult attribute tables establish weight and maximum health for all eight entries. Walk, trot and sprint are included where the bound adult curves give a common value. The Boar sprint channels disagree, so its sprint field is blank. Boar health fell from 350 to 125 HP. Its base bite balance is 40. The other seven entries have no verified attack balance in this snapshot.

Disputed swim values are omitted per species and gait across both conditions. Missing measurements and unresolved effects use null. Prime composite peak is a comparison statistic computed from normalized weight, bite force and sprint speed.

The sanctuary bee blueprint compares current weight against each species’ `WeightThresholdWhenStung` and `WeightThresholdWhenSwarmed` settings. An enabled threshold applies at equality. Zero disables that stage. The importer finds the first crossing on each condition’s native weight curve and keeps fractional growth for both graph markers.

## Growth after adulthood

At 75% the growth curve branches by condition. The full Prime endpoint now occurs at 100%. Each chart ends there. [Aging](AGING.md) is a separate calculation using the client’s timing defaults, species-specific Blueprint values and 12 endpoint multipliers. Both native channels remain intact, including exceptions such as non-Prime Deinosuchus gaining weight after adulthood.

In Patch notes, **Before patch** stays at the highest value of each stat on the old Prime curve from 75% through 100% growth. The calculation checks the interval boundaries, keyframes and peaks between keyframes. **After patch** uses the selected growth and condition, initially Prime at 100%. Change is 100 × (current − previous peak) ÷ previous peak before rounding. Baryonyx has no previous entry.

**At full decay** applies the selected condition’s final multipliers to the After patch values. Below 100%, the ≈ symbol marks projected speed and bite force. Actual aging begins at full growth. Weight stays unchanged.

## Combat and survival

Combat Arena uses the standard growth channel for both fighters below 75% growth. It applies the selected adult condition from 75% onward. This keeps the unused juvenile portion of the Prime curves from producing negative attack power for Dilophosaurus at 2–21% growth and invalid starting HP for Omniraptor at 0%. The raw curves remain available for inspection.

Each fighter's additional blood loss applies once before the first hit. The locked amount is half the HP lost to bleeding and is already included in that loss. For attacks with known wound strength, the Arena uses the recipient's remaining health to show the low-health multiplier. A 5× wound at 30% health becomes 6.25× before resistance and clotting. The multiplier does not increase direct hit damage.

The Species Library attack guide and both Combat Arena selectors use the same per-species attack list. Direct damage is measured per successful contact, passive tick or stomp impact. The captured native ability defaults supply the front and rear strikes for Dryosaurus, four quadrupedal attack directions for Maiasaura, and separate stagger or knockdown outcomes for charges and horn attacks. Both views include only attacks with verified direct damage at the selected growth and condition.

In build 27525491, Omniraptor equips `GA_PounceLatchAttack1` on PrimaryAttack and `GA_PounceLatchAttack2` on SecondaryAttack. At a base bite of 65, the primary latch bite deals 15 HP with zero bleed chance. The secondary deals 10 HP and inherits a base bleed chance of 1. It explicitly sets `BleedingMultiplier` to 5. The separate latch and pin rows deal 5 and 35 HP per tick. Carnotaurus's stagger and knockdown outcomes now deal 175 and 125 HP respectively at a base bite of 150. Pteranodon's evasive strike deals 30 HP at a base bite of 20.

Troodon's venom pounce reads the target's status before contact. The game uses base damage of 25, 37.5, 50 and 100 for no venom through stage 3. It multiplies that base by the attacker's `AttackPower` and `abs(2 − target DefensePower)`, then applies the combat mutation calculation. The stage selection and multipliers were checked in build 27525491 at RVA `0x5A9BB21` through `0x5A9BB9D`. At 50% growth a Troodon can start advancing venom on another species. A qualifying application schedules the next stage after five seconds and can deal five separate ticks of 2 HP, one second apart. Stages 1 and 2 each have a 25-second timer. Stage 3 starts at 45 seconds. Applying it again while active adds one second to the remaining time. The arena counts direct contacts with the stage held fixed. The balance row `Damage.Pounce.PinLoop` supplies the separate pinned tick.

The [species capability review](CAPABILITIES.md) covers timing, input restrictions and impact limits for all 24 playable species.

Dilophosaurus equips `GA_HallucinationSpawn`. The spawn check requires hallucination stage 3 and excludes Dilophosaurus targets. In `BP_HallucinationChar`, the clone sets `MainDamage` to 85 times the last venom causer's attack power. Each of its three hit paths scales this by the target's defense factor and sends the result to `GE_HallucinationHitDamage`. That effect subtracts the amount from health and adds half to locked damage. The latter is already part of the hit. The clone applies the effect directly, bypassing the ordinary combat mutation calculation. Both special attacks read the attack-power attribute directly. The ordinary bite display applies the head fracture and wound adjustments separately in `WBP_MyDinosaurProfile.Load`.

`src/data/raw/native-attack-effects.json` records individual ability settings. The capture follows equipped classes, Blueprint parent defaults and native getters. Entries marked `nativeDefault` use inherited settings where a specific override could not be verified. This includes both Stegosaurus power swings. The UI labels these estimates. Directional attacks can scale the base bleed chance by angle.

### Wound forecasts for build 27525491

Each Arena column repeats one attack against one recipient. Of the 136 attack options across 24 adult species, 85 can open wounds under the model, 45 have zero chance, and six lack verified wound settings. The fully charged Ceratosaurus bite inherits the normal bite's wound settings. The Allosaurus dismount, Dilophosaurus clone and four Troodon venom-stage hits show direct damage with bleed marked unknown. Pin ticks are separate. Wildlife targets have no verified playable blood curve and use direct damage when the selected attack could bleed.

- Ordinary contacts need a successful bleed roll and damage of at least 1% of max HP (RVA `0x5E0C920` to `0x5E0C9EF`). The projection assumes successful body hits and eligible rolls. Pin and latch loops call the wound routine directly. The latch and pin strengths are 1× and 3×, or 3× and 4× for Ambush (`0x5A6B633`, `0x5A8FD4A`). Crush and pin uses 0.25× (`0x5A89FCE` to `0x5A8A106`).
- Each wound contributes `damage × strength / 100` blood per second. Its estimated duration in seconds is `200 − 25 × (2 × stamina + health + food + water)` using fractions from 0 to 1 and post-hit health (`0x5E5ACB0` to `0x5E5AF4B`). The model rounds duration to the nearest second. Active wounds stack and expire independently (`0x5E13050`, `0x5E14BA0`). The periodic status effect ticks once per second. Server tick phase can vary.
- Apply the target’s movement multiplier (`0x5A15395`) of 0.25 resting, 0.5 standing, 0.75 walking, 1 trotting or 1.5 sprinting. Apply Epidermal Fibrosis resistance and recalculate the low-health bonus each second. Food, water, stamina and movement stay fixed. The estimate excludes healing, blood regeneration and additional sources of damage.
- The pre-combat blood slider removes blood and its HP cost once. New wounds spend only the remaining pool. While wounds bleed, follow-up hits qualify for Hemomania. The checkbox also allows pre-existing bleeding from the first hit. Each attack checks the target's remaining HP for Prey Drive.
- The projection shows actual HP lost over the selected sequence, capped at death. The combined count asks how few contacts would suffice if the attacker stopped and waited for the remaining wounds. The calculator also keeps the direct-only count. For extreme size differences, the count falls back to a labelled direct-only result if a direct wound would require more than 5,000 ticks. The selected sequence still includes bleeding.

For example, against a fresh 12,274 HP Prime Tyrannosaurus trotting with full reserves, three standing Power swings at 0, 3 and 6 seconds deal 3,277.5 direct HP. Using the base ability's 1× strength, the wounds last about 77, 79 and 82 seconds. Together they cost about 858.05 HP by second 88. The test suite checks all 3,236 adult attack and target combinations for this build. These are model checks. A live encounter can differ.

The installed client confirms the [0.22.198 bleeding changes](https://store.steampowered.com/news/app/376210/view/762960796751758000?l=english). All 24 playable species bind Blood and MaxBlood to the weight curve. Age can separately lower maximum health. The default damage fraction is 0.33 and the maximum extra bleeding is 0.50 (RVA `0x5A153DC` and `0x5A153E6`). The health update at `0x5E5278B` computes `blood lost ÷ MaxBlood × 0.33 × MaxHealth` and applies it directly to health. Half of that damage becomes locked health and is counted only once. Reaching zero blood alone no longer kills the animal.

`CalculateAndSetBleeding` increases the wound contribution by `50% × clamp((50 − health percent) ÷ 40, 0, 1)` at `0x5E131BE` through `0x5E13209`. The bonus is 25% at 30% HP and reaches 50% at 10% HP. `GetBloodLossStaminaCostMultiplier` at `0x5E1EFF0` scales stamina spending by `2 − clamp(Blood ÷ MaxBlood, 0, 1)` before other modifiers.

The base bite is the species' Damage.Bite balance multiplied by its bound AttackPower curve at the selected growth. The captured links record whether each equipped ability uses a serialized row reference, native default or matching ability name. At full growth both fighters can age independently. Normal body damage includes the attacker's age-adjusted bite and the target's `clamp(2 − DefensePower, 0.01, 2)` factor (RVA `0x5E0BBAB`). Venom and clone damage apply their own defense calculation once. Hit counts divide remaining HP by damage and round up, splitting the sequence at the 35% threshold for Accelerated Prey Drive. Hypermetabolic Inanition uses hunger and Congenital Hypoalgesia uses the weight ratio. Reflection from an incoming hit to a ceratopsian's head is explained separately because the repeated hits assume body contact.

The mutation catalog preserves the category and unlock flag for all 41 named mutations. In this build, 39 records have three tier values. Tactile Endurance and Gastronomic Regeneration retain their descriptions without unverified tier values. The two damage tables use the same calculations as Combat Arena. See [Mutation rules and evidence](MUTATION-RULES.md).

Survival and recovery times express the specified reserve in units at the native balance rate. A 100-unit timer is a rate reference. Movement times divide by the blood loss and aging cost multipliers. Refill times use the recovery rate instead. The comparison's sprint time is displayed at the 75% growth baseline.

## Reproduce the snapshot

Run `node tools/import-data.mjs --check` to compare the shipped dataset with the checked-in native capture and wildlife records. Run `node tools/import-data.mjs` to rebuild it. To capture playable and wildlife data again from an exported copy of this build, pass `--capture <exports-directory>`. Run `node tools/patch-comparison.mjs` after changing the game captures. Pass `--check` to verify the comparison file without rewriting it. The two stored builds agree with all 564 weight, sprint and bite samples at 75% and 100%. The 87.5% values are calculated directly from the native curves. The attribute bindings and the build identifier are retained in the capture. Run `npm test` to check data, calculations and application behavior.

Earlier dashboard and workbook audits describe historical releases. The executable bundles the current game-file dataset and the artwork.

## Species capabilities in build 27525491

The combat input capture covers the 24 playable species' equipped ability sets, the default PC key bindings, and the cooldown effects attached to those abilities. The capture tool follows Blueprint parent classes and reads constant effect durations. The guide labels these as base cooldowns, since animations, target state and charge time can further limit a move. Direct-damage results use the same event model as Combat Arena.

Baryonyx has a 150 base bite, 175 directional bite, 200 swimming bite, 200 underwater strike, 225 defensive strike, 175 defensive counter and two 300 lunges. In defensive stance on land, LMB strikes and RMB lunges. In water, RMB deals a direct hit without pinning. The attack assets set wound strength to 5× for both swimming attacks and the defensive lunge, 3× for the defensive strike and 2.5× for the water lunge. The defensive counter explicitly sets zero bleed chance. Spearfishing and fish burrows were absent at launch.

### Baryonyx claw sharpening

Build 27525491 uses the client defaults of 0.25 for `ClawSharpening.DamageBonus`, 10 for `ClawSharpening.SharpenSeconds` and 60 for `ClawSharpening.DullMinutes`. The exported Baryonyx balance table contains no overrides. The direct damage multiplier is 1 + 0.25 × sharpness, with sharpness clamped to 0–1. The default rate adds 1/10 per second while sharpening and loses 1/3,600 per second as the claws dull.

Both swimming attacks use `Damage.DirectionalSwimming`. Only `GA_DirectionalBaryonyxBiteUnderwater` has the claw flag among the equipped Baryonyx attacks in this build. The surface attack uses `GA_DirectionalBaryonyxBiteSwimming`. The switch compares fixed sharpness of 0 and 1. At 75% growth the underwater strike goes from 200 to 250 HP, and at fresh 100% Prime it goes from 220 to 275 HP against a neutral target. The multiplier applies once and leaves bite force, bleed chance and wound strength unchanged. These are client defaults and can differ on a customised server.

Herrerasaurus now equips its falling attack through `GA_Bite_Herrerasaurus`. The native class binds `Damage.DropKnockdown` and `Damage.DropStagger`. Its bleed getter at `0x5A7B7F0` selects the falling multiplier of 3× or the ordinary bite multiplier of 1×. The default input for both is LMB.

Tyrannosaurus equips `GA_ApexAmbush` on Jump. Its activation graph accepts subadult, adult and elder stages, requires horizontal speed strictly above 1.10 times trot speed, then calls `SetCharging`. A 15-second wait ends the charge and a knockdown cancels it. The assigned cooldown effect has a duration of 90 seconds. Crouching alone does not activate the ability.

In the installed Windows build, `TIChargingDinosaurMovementComponent.GetChargeSpeed` reads sprint speed and multiplies it by `SpecialChargingSpeedMultiplier` for a subadult Tyrannosaurus or `ChargingSpeedMultiplier` otherwise. The component constructor initializes those fields to 1.30 and 1.20 respectively. The native subadult check includes 50% and excludes 75%. The guide uses each selected Prime or Frail sample before rounding to km/h. Its displayed activation threshold uses that same sample's trot speed.

Gallimimus adds its native `MobilizeBoost` of 400 cm/s to the sprint base before the movement component applies growth scaling. Its mobilize duration and cooldown defaults are both three seconds. Ceratosaurus's active carcass defense selects damage-taken multipliers of 0.75 or 0.50. In `GA_HeadButt`, the stagger and knockdown branches both send 75 (tap) or 125 (held) through a 0.75 multiplier if the attacker's head is fractured. Both damage functions read the owner's attack power. The fracture check compares that impact with 5% of the target's maximum health before evaluating the hit location. The guide shows the healthy attacker's impact before those target-specific adjustments.
