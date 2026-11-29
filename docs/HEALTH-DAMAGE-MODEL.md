# Health-dependent combat damage

Dino Lab applies these in-game measurements to the base stats from the installed EVRIMA snapshot.

The user supplied in-game displayed bite-force measurements for four Frail dinosaurs on 30 October 2026 and explicitly selected a shared percentage model for all playable dinosaurs. The user also confirmed no further bite-force reduction below 10% HP.

For remaining health percentage `H`, the model is:

`health multiplier = min(1, max(0.5, 0.375 + 0.0125 × H))`

| HP | Reduction from healthy damage |
| --- | --- |
| 50% or above | 0% |
| 49% | 1.25% |
| 40% | 12.50% |
| 30% | 25% |
| 20% | 37.50% |
| 10% or below | 50% |

## Supplied measurements

These are preserved observations, including the remaining discrepancies; the implementation uses the requested percentage rule rather than replacing observations to fit it.

| Frail species | Healthy bite | 49% HP | 40% HP | 30% HP | 20% HP | 10% HP |
| --- | --- | --- | --- | --- | --- | --- |
| Hypsilophodon | 1.4 | 1.39 | 1.21 | 1.05 | 0.88 | 0.70 |
| Ceratosaurus | 97.5 | 94.28 | 85.34 | 73.15 | 60.94 | 48.75 |
| Carnotaurus | 90 | 88.88 | 78.77 | 67.50 | 56.25 | 45 |
| Diabloceratops | 165 | 162.94 | 144.42 | 123.79 | 103.15 | 82.53 |

The user corrected Carno's 30% reading from 65.50 to 67.50, and Cera's 49% reading from 49.28 to 94.28. Cera at 49% remains below the model prediction of 96.28125; Hypsi at 40% remains below the prediction of 1.225. The Hypsi screenshot shows Poor Diet and no mutations were reported for that test. Growth, exact HP control, stamina and modifier settings were not independently measured by the app. This is a user-selected empirical model, not a claim of recovered engine code or independent validation of every species, condition and secondary attack.

## Integration

Combat Arena applies each playable attacker's health multiplier to its game-file bite at the selected growth and condition. A head fracture multiplies the result by 0.5. At 10% HP or below, a fractured dinosaur retains 25% of its healthy bite. Bite-based attacks use that adjusted bite before applying the selected mutations. Each direction of the matchup uses the attacker's starting health and the recipient's remaining HP.

Compare applies the fracture multiplier to the selected specimen's bite reading, relative differences and bite curves. Wildlife use their fixed reference damage.
