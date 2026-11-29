# Game-file data validation

Dino Lab uses the installed EVRIMA client, patch 0.22.164, Steam build 26990233, depot 376212, manifest 4447233542586093770. Species Library, Compare, Complete Picture, Mutations and Combat Arena share this snapshot. Combat Arena and Compare additionally use the player-tested injury modifiers described in [Health-dependent combat damage](HEALTH-DAMAGE-MODEL.md).

## Growth and movement

The numeric snapshot contains 101 whole-percent growth samples per condition for each of the 23 playable species. Each metric resolves through its species’ attribute table to the referenced curve asset. This matters when several species reuse the same asset or when the game's file naming differs from the app's display name. Frail uses the red curve channel and Prime uses the green channel. Curve sampling respects native interpolation and tangents. Weight and HP use their respective bindings. Speeds convert from centimetres per second to kilometres per hour by multiplying by 0.036. Formatting happens after calculation.

For wildlife, the adult attribute tables establish weight and maximum health for all eight entries. Walk, trot and sprint are included where the bound adult curves give a common value. The Boar sprint channels disagree, so its sprint field is blank. Its base bite balance is 40. The other seven entries have no verified attack balance in this snapshot.

Disputed swim values are omitted per species and gait across both conditions. Missing measurements and unresolved effects use null. Prime composite peak is a comparison statistic computed from normalized weight, bite force and sprint speed.

The sanctuary bee blueprint compares current weight against each species’ `WeightThresholdWhenStung` and `WeightThresholdWhenSwarmed` settings. An enabled threshold applies at equality. Zero disables that stage. The importer finds the first crossing on each condition’s native weight curve and keeps fractional growth for both graph markers.

## Combat and survival

The base bite is the species' Damage.Bite balance multiplied by its bound AttackPower curve at the selected growth. Combat Arena also includes damage rows associated with an equipped ability by an explicit row reference or a matching ability name. The captured links record which association was used. At constant damage, event counts divide remaining HP by damage and round up. Accelerated Prey Drive switches at 35% remaining health. Hemomania checks bleeding, Hypermetabolic Inanition uses the attacker’s hunger fraction and Congenital Hypoalgesia uses the weight ratio. The arena applies the registered value for the chosen mutation level. The model covers repeated body-hit events with the selected conditions.

The mutation catalog uses the client’s 41 named mutation records. The capture preserves the category, requirement flag and three effect values. The player guide also describes the conditions tested by the code that applies each effect. The two damage tables use the same calculations as Combat Arena. See [Mutation rules and evidence](MUTATION-RULES.md).

Survival and recovery times express the specified reserve in units at the native balance rate. A 100-unit timer is a rate reference. The comparison's sprint time is displayed at the 75% growth baseline.

## Reproduce the snapshot

Run `node tools/import-data.mjs --check` to compare the shipped dataset with the checked-in native capture and wildlife records. Run `node tools/import-data.mjs` to rebuild it. To capture playable and wildlife data again from an exported copy of this build, pass `--capture <exports-directory>`. An independent curve evaluation checked 51,106 populated growth values against the raw native tables and keys. The maximum absolute difference was under 0.000000002. The attribute bindings and the build identifier are retained in the capture. Run `npm test` to check data, calculations and application behavior.

Earlier dashboard and workbook audits describe historical releases. The executable bundles the current game-file dataset and the artwork.
