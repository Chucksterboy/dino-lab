# Playable species review

This review covers the 24 playable species in the local EVRIMA 0.22.198 installation, Steam build 27525491. The guide lives in **Species Library → Capabilities**. Expand an ability for its conditions or an attack for damage and timing. The values describe the game’s base rules. Server settings, mutations, injuries, animation playback and interruptions can change what a player sees.

## Species by species

The final column gives the times in seconds when the game schedules each attempt to shake off a pouncer, measured from the start of the buck animation. A pouncer can fall off before the last attempt. The 1.5-second cooldown is a separate timer.

| Playable | Mechanics reviewed | Buck attempts in seconds |
| --- | --- | --- |
| Allosaurus | Holding the running claw swipe takes 0.2 s. It checks for contact from 0.3 to 0.6 s. Ambush has separate latch, grapple, pin and dismount damage. | 1, 1.5, 4, 4.5 |
| Austroraptor | Latching and pinning have different damage ticks. Spearing has a 2.2 s entry, 0.2 s strike delay and 1.8 s exit. A clam has a 25% chance to break per attempt. | 0.5, 0.75, 1, 1.5 |
| Baryonyx | The defensive counter works at zero stamina. The counter checks from 0.12 to 0.24 s and the defensive lunge from 0.12 to 0.36 s. Sharpening takes 10 s and boosts the underwater strike by up to 25%. | 1, 1.5, 4, 4.5 |
| Beipiosaurus | Water latch and underwater foraging. The game looks for a spot 10–30 m away on a 60 s interval. Swimming and ground strikes have different timing. | 0.5, 1.5, 2.5, 3.5 |
| Carnotaurus | Charging uses 1.2 times sprint speed. The headbutt takes 2.5 s to prime. Forward checks run longer than side checks. | 1, 1.5, 4, 4.5 |
| Ceratosaurus | Carcass defense checks for an undisturbed body for 15 s and has a 30 s defense timer. See the [bile, charge and vomit breakdown](CERATOSAURUS.md). | 1, 1.5, 4, 4.5 |
| Deinosuchus | Water sense uses short and long ranges of 25 m and 200 m. A lunge costs 5% stamina in water and 15% on land. The launch and shore carry have separate limits. | 0.5, 1.25, 2.25 |
| Diabloceratops | Horn lock checks at 0.24–0.36 s. Sparring has a 1.25 s sidestep, a 2 s cooldown after spending a charge and 30 s charge recovery. Head reflection and impaling have separate requirements. | 0.1, 1, 2, 3 |
| Dilophosaurus | Hallucinations begin at 10% buildup, advance at 25% and allow clones at 50%. Three charges, 10 s recharge, 2.5 s between sends. Recovery starts after 60 s without another qualifying dose. | 0.5, 0.75, 1, 1.5 |
| Dryosaurus | Two dodge charges recover independently over 10 s each. Sprinting is allowed. A leg fracture blocks the dodge. | 1, 1.5, 2, 2.5 |
| Gallimimus | Mobilize lasts 3 s with a 3 s cooldown. Both kicks can start at zero stamina. Foraging checks 30–60 m away on a 60 s interval. | 1, 1.5, 2, 2.5 |
| Herrerasaurus | A drop has 3× wound strength. Falling velocity matters for the impact, so the guide keeps separate stagger and knockdown outcomes. | 0.5, 0.75, 1, 1.5 |
| Hypsilophodon | Blinding spit costs 10% food. Blindness can last 15 s. The victim can clear its eyes or submerge. Jumping from a latch costs 6% stamina. | 0.5, 1.5, 2.5, 3.5 |
| Kentrosaurus | Power swing takes 1 s to charge. Both versions cost 7.5% stamina. The shoulder check costs 2%. Defensive stance and the power swing cannot be used together. | 0.5, 1.5, 3.75, 5.5, 7.25 |
| Maiasaura | A young family member through 50% growth can gain 5% health and stamina regeneration near a grouped relative at least 50% grown within 20 m. Boxing works without stamina. | 0.7, 1.4, 2 |
| Omniraptor | The primary latch bite costs 2% stamina. The stronger wound attack costs 6%. Both have a 1 s base cooldown. Passive latch and pin ticks remain separate. | 0.5, 0.75, 1, 1.5 |
| Oviraptor | Evasive strike has two independently recharging 10 s charges. Egg breaking has separate drop and break delays of 0.15 and 0.2 s. Forage range is 30–60 m. | 0.5, 0.75, 1, 1.5 |
| Pachycephalosaurus | The tap becomes a held ram at 0.24 s. Impact depends on attack power and a head injury reduces it. The cooldown is 1.6 s. | 1, 1.5, 2, 2.5, 3, 3.5, 4 |
| Pteranodon | A double press within 0.4 s starts a dive roll lasting 0.8–2.5 s. Skimming starts after 1 s. Also checked flight recovery, airborne evasion, circling, spearing and shell breaking. | 0.5, 1, 1.5 |
| Stegosaurus | Power swing charges in 0.5 s and has a 0.8 s combo delay. It costs 5% stamina standing and 10% running. | 0.5, 1.5, 3.75, 5.5, 7.25 |
| Tenontosaurus | The kick checks for hits at 0.36–0.54 s and the tail at 0.42–0.6 s. The kick can fracture. The tail has a higher base knockdown weight limit. | 0.7, 1.4, 2 |
| Triceratops | Horn lock checks at 0.36–0.6 s. Reviewed the shared spar charge, block, push, sidestep, flip and reflection rules. | 1, 1.5, 2, 2.5 |
| Troodon | Each stage takes 5 s to build. The first two stages last 25 s each. Stage 3 starts at 45 s and an additional qualifying application adds 1 s to the remaining duration. | 0.4, 0.65, 0.9, 1.35 |
| Tyrannosaurus | Crush checks for a weakened target at 25% health, 20% stamina or 20% blood. The attacker must weigh at least a quarter of the target’s weight for this check. Also reviewed ambush sprint, muzzle swings, sparring and throw. | 1, 1.5, 4, 4.5 |

## Reading the values

- **Attack timing** uses the first and last contact checks in the attack animation. Intermediate checks can be discrete. Directional attacks can start earlier or later depending on where you aim. A projectile also takes time to reach the target.
- **Weight limits** multiply the selected dinosaur’s current weight by the attack’s native knockdown and stagger factors. They describe a target with standard resistance. No fixed weight is shown for attacks whose threshold depends on drop speed, angle or another unmodeled variable.
- **Stamina costs** are the base costs. Blood loss and other modifiers can raise them. The guide keeps the delay before an action, the duration of its effect and the time until you can use it again separate.
- **Combat Arena** still compares repeated contacts for the selected situation. Choosing a venom stage holds it fixed. The new timing notes do not simulate a sequence of inputs or a changing venom meter.

## Updating the evidence

Use the same installed build for the playable ability sets, balance rows, native defaults, effects and input mappings. Run `node tools/game-files/capture-combat-inputs.mjs <combat-export-directory>` to regenerate [the input and timing snapshot](../src/data/raw/native-combat-inputs.json). It follows the parent ability when a subclass omits a value. Kentrosaurus equips the Stegosaurus buck. The game spells the Rex buck class `GA_PounceStruggleTyranosaurus`.

Review the [impact multipliers](../src/data/raw/native-impact-limits.json) and [ability descriptions](../src/lib/species-capabilities.ts) separately when the game changes. The capture script does not derive conditional logic from class names. In particular, a shared ambush binding alone does not establish a Baryonyx speed boost, and Baryonyx lacks the spearing grant in this build.

The main timing checks for this build were `PounceStruggleTimes`, `TraceTimes` and its angle variants, `AbilityChargeRechargeRate`, `TailChargeStartDuration`, `ComboDelay`, `KnockdownStaggerPrimeTime`, `SparChargeCooldown`, `SparRechargeRate`, `GE_BlindEffect`, `CheckAndApplyHallucination`, `RegenHallucinationMeter`, `CheckAndApplyVenom` and `SetVenomStatus`. The hallucination meter recovers one three-hundredth of its maximum per second after the delay. The stage 3 venom timer uses the current remaining time plus one second when already active.
