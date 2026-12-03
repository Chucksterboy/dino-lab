# Game-file data validation

Dino Lab uses the installed EVRIMA client, patch 0.22.164, Steam build 26990233, depot 376212, manifest 4447233542586093770. Species Library, Compare, Complete Picture, Mutations and Combat Arena share this snapshot. Combat Arena and Compare additionally use the player-tested injury modifiers described in [Health-dependent combat damage](HEALTH-DAMAGE-MODEL.md).

## Growth and movement

The numeric snapshot contains 101 whole-percent growth samples per condition for each of the 23 playable species. Each metric resolves through its species’ attribute table to the referenced curve asset. This matters when several species reuse the same asset or when the game's file naming differs from the app's display name. Frail uses the red curve channel and Prime uses the green channel. Curve sampling respects native interpolation and tangents. Weight and HP use their respective bindings. Speeds convert from centimetres per second to kilometres per hour by multiplying by 0.036. Formatting happens after calculation.

For wildlife, the adult attribute tables establish weight and maximum health for all eight entries. Walk, trot and sprint are included where the bound adult curves give a common value. The Boar sprint channels disagree, so its sprint field is blank. Its base bite balance is 40. The other seven entries have no verified attack balance in this snapshot.

Disputed swim values are omitted per species and gait across both conditions. Missing measurements and unresolved effects use null. Prime composite peak is a comparison statistic computed from normalized weight, bite force and sprint speed.

The sanctuary bee blueprint compares current weight against each species’ `WeightThresholdWhenStung` and `WeightThresholdWhenSwarmed` settings. An enabled threshold applies at equality. Zero disables that stage. The importer finds the first crossing on each condition’s native weight curve and keeps fractional growth for both graph markers.

## Combat and survival

The Species Library attack guide and both Combat Arena selectors use the same per-species attack list. Direct damage is measured per successful contact, passive tick or stomp impact. The captured native ability defaults supply the front and rear strikes for Dryosaurus, four quadrupedal attack directions for Maiasaura, and separate stagger or knockdown outcomes for charges and horn attacks. Both views include only attacks with verified direct damage at the selected growth and condition.

In build 26990233, Omniraptor equips `GA_PounceLatchAttack1` on PrimaryAttack and `GA_PounceLatchAttack2` on SecondaryAttack. Their respective balance rows at a base bite of 65 are 32.5 and 10 direct HP. The primary asset explicitly sets BleedingChance to zero. The secondary asset inherits a chance of 1 and wound multiplier of 1 from the native damaging ability. The latch class uses both fields directly. The independent latch and pin rows deal 5 and 35 HP per tick at that same bite force.

Troodon's venom pounce reads the target's status before contact. The game uses base damage of 25, 37.5, 50 and 100 for no venom through stage 3. It multiplies that base by the attacker's `AttackPower` and `abs(2 − target DefensePower)`, then applies the combat mutation calculation. The handler in client build 26990233 is at RVA `0x5A740E0`. At 50% growth a Troodon can start advancing venom on another species. A qualifying application schedules the next stage after five seconds and can deal five separate ticks of 2 HP, one second apart. Stage 3 refreshes full envenomation. The arena counts direct contacts with the stage held fixed. The balance row `Damage.Pounce.PinLoop` supplies the separate pinned tick.

Dilophosaurus equips `GA_HallucinationSpawn`. The spawn check requires hallucination stage 3 and excludes Dilophosaurus targets. In `BP_HallucinationChar`, the clone sets `MainDamage` to 85 times the last venom causer's attack power. Each of its three hit paths scales this by the target's defense factor and sends the result to `GE_HallucinationHitDamage`. That effect subtracts the amount from health and adds half to locked damage. The latter is already part of the hit. The clone applies the effect directly, bypassing the ordinary combat mutation calculation. Both special attacks read the attack-power attribute directly. The ordinary bite display applies the head fracture and wound adjustments separately in `WBP_MyDinosaurProfile.Load`.

`src/data/raw/native-attack-effects.json` records the verified bleed settings for individual abilities in that build. The capture follows equipped classes, Blueprint parent defaults and verified native getters. The trace-attack property layout was checked against the installed build before reading its child assets. Directional attacks can scale the base bleed chance by angle. An omitted field means its value is unresolved. Wound strength is a multiplier on wound creation. It does not specify an amount of blood lost per second. Arena event counts use direct HP damage and the configured bleeding condition for Hemomania.

The base bite is the species' Damage.Bite balance multiplied by its bound AttackPower curve at the selected growth. Combat Arena also includes damage rows associated with an equipped ability by an explicit row reference or a matching ability name. The captured links record which association was used. At constant damage, event counts divide remaining HP by damage and round up. Accelerated Prey Drive switches at 35% remaining health. Hemomania checks bleeding, Hypermetabolic Inanition uses the attacker’s hunger fraction and Congenital Hypoalgesia uses the weight ratio. The arena applies the registered value for the chosen mutation level. The model covers repeated body-hit events with the selected conditions.

The mutation catalog uses the client’s 41 named mutation records. The capture preserves the category, requirement flag and three effect values. The player guide also describes the conditions tested by the code that applies each effect. The two damage tables use the same calculations as Combat Arena. See [Mutation rules and evidence](MUTATION-RULES.md).

Survival and recovery times express the specified reserve in units at the native balance rate. A 100-unit timer is a rate reference. The comparison's sprint time is displayed at the 75% growth baseline.

## Reproduce the snapshot

Run `node tools/import-data.mjs --check` to compare the shipped dataset with the checked-in native capture and wildlife records. Run `node tools/import-data.mjs` to rebuild it. To capture playable and wildlife data again from an exported copy of this build, pass `--capture <exports-directory>`. An independent curve evaluation checked 51,106 populated growth values against the raw native tables and keys. The maximum absolute difference was under 0.000000002. The attribute bindings and the build identifier are retained in the capture. Run `npm test` to check data, calculations and application behavior.

Earlier dashboard and workbook audits describe historical releases. The executable bundles the current game-file dataset and the artwork.

## Species capabilities in build 26990233

The combat input capture covers the 23 playable species' equipped ability sets, the default PC key bindings, and the cooldown effects attached to those abilities. The capture tool follows Blueprint parent classes and reads constant effect durations. The guide labels these as base cooldowns, since animations, target state and charge time can further limit a move. Direct-damage results still use the same event model as Combat Arena.

Tyrannosaurus equips `GA_ApexAmbush` on Jump. Its activation graph accepts subadult, adult and elder stages, requires horizontal speed strictly above 1.10 times trot speed, then calls `SetCharging`. A 15-second wait ends the charge and a knockdown cancels it. The assigned cooldown effect has a duration of 90 seconds. Crouching alone does not activate the ability.

In the installed Windows build, `TIChargingDinosaurMovementComponent.GetChargeSpeed` reads sprint speed and multiplies it by `SpecialChargingSpeedMultiplier` for a subadult Tyrannosaurus or `ChargingSpeedMultiplier` otherwise. The component constructor initializes those fields to 1.30 and 1.20 respectively. The native subadult check includes 50% and excludes 75%. The guide uses each selected Prime or Frail sample before rounding to km/h. Its displayed activation threshold uses that same sample's trot speed.

Gallimimus adds its native `MobilizeBoost` of 400 cm/s to the sprint base before the movement component applies growth scaling. Its mobilize duration and cooldown defaults are both three seconds. Ceratosaurus's active carcass defense selects damage-taken multipliers of 0.75 or 0.50. In `GA_HeadButt`, the stagger and knockdown branches both send 75 (tap) or 125 (held) through a 0.75 multiplier if the attacker's head is fractured. Both damage functions read the owner's attack power. The fracture check compares that impact with 5% of the target's maximum health before evaluating the hit location. The guide shows the healthy attacker's impact before those target-specific adjustments.
