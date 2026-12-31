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

## Attack coverage in Dino Lab 0.1.51

I checked all 24 species against their assigned abilities, input bindings, inherited defaults, animation contact checks and balance rows. The installed Steam build and depot manifest match the saved EVRIMA exports for build 27525491. The archive reader failed to initialise for a fresh export, so this review uses those saved files. It does not establish the behaviour of unexported animations, server overrides or live combat.

The species files assign 596 nonempty bindings across 257 distinct classes before shared abilities. These include voice calls, courtship, nesting and duplicate bindings. The combat guide groups related actions and separates outcomes that change damage. It also covers abilities without direct damage, such as scent, bucking and evasive movement.

At 100% Prime before decay, the library has **136 damage options**. These include alternate attacks, impact outcomes, stages and damage ticks. Each column counts options with that detail. A zero means the guide lacks a confirmed value for that field. It never means the move happens instantly or costs nothing.

| Species | Options | Stamina cost | Contact | End delay | Directional movement | Cooldown | Normal bite cost | Base buck strength |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Allosaurus | 9 | 5 | 3 | 2 | 2 | 2 | 1% | 50 |
| Austroraptor | 6 | 4 | 3 | 3 | 1 | 3 | 0.75% | 20 |
| Baryonyx | 8 | 7 | 6 | 4 | 4 | 5 | 1% | 50 |
| Beipiosaurus | 6 | 6 | 2 | 0 | 0 | 5 | 0.25% | 40 |
| Carnotaurus | 4 | 4 | 3 | 0 | 0 | 2 | 1% | 50 |
| Ceratosaurus | 4 | 4 | 2 | 0 | 0 | 2 | 1% | 56 |
| Deinosuchus | 3 | 3 | 1 | 0 | 0 | 3 | 2% | 40 |
| Diabloceratops | 9 | 8 | 6 | 9 | 1 | 1 | 1% | 50 |
| Dilophosaurus | 3 | 2 | 1 | 0 | 0 | 3 | 0.75% | 46 |
| Dryosaurus | 3 | 3 | 2 | 0 | 0 | 3 | 0.5% | 66 |
| Gallimimus | 4 | 4 | 1 | 0 | 0 | 4 | 0.75% | 30 |
| Herrerasaurus | 4 | 4 | 1 | 0 | 0 | 4 | 0.5% | 26 |
| Hypsilophodon | 2 | 1 | 1 | 0 | 0 | 0 | 0.25% | 40 |
| Kentrosaurus | 6 | 6 | 0 | 0 | 0 | 0 | 1% | 50 |
| Maiasaura | 16 | 14 | 5 | 5 | 5 | 4 | 1.5% | 70 |
| Omniraptor | 6 | 4 | 0 | 0 | 0 | 3 | 0.75% | 60 |
| Oviraptor | 3 | 2 | 0 | 0 | 0 | 1 | 0.25% | 60 |
| Pachycephalosaurus | 2 | 2 | 1 | 0 | 0 | 2 | 0.75% | 20 |
| Pteranodon | 4 | 3 | 2 | 0 | 1 | 1 | 0.5% | 40 |
| Stegosaurus | 4 | 4 | 1 | 0 | 0 | 1 | 1.5% | 50 |
| Tenontosaurus | 4 | 2 | 3 | 0 | 0 | 4 | 1% | 70 |
| Triceratops | 9 | 8 | 4 | 3 | 1 | 1 | 2% | 50 |
| Troodon | 7 | 2 | 1 | 0 | 0 | 2 | 0.25% | 70 |
| Tyrannosaurus | 10 | 8 | 6 | 3 | 3 | 5 | 2% | 50 |
| **Total options** | **136** | **110** | **55** | **29** | **18** | **61** | | |

### What the extra numbers mean

- **Stamina** shows the base cost for the action. A stamp and a stomp use different values. The two contacts of one Maiasaura stomp share one 5% cost. A passive latch tick does not repeat the cost of a latch bite. Some attacks still work with no stamina. The individual restrictions appear in attack details.
- **Contact** measures the first and last trace from animation start, or the release time for a projectile. **Movement** measures how long the move displaces the dinosaur. **End delay** is the ability's own timer. Adding these timers together would overstate the duration. **Cooldown** is the separate effect timer where one was available.
- **Bucking** uses each assigned struggle class's `StaminaDamage` and `PounceStruggleTimes`. The base strength is useful for comparison. The amount actually lost at one or more attempts needs further evidence. Kentrosaurus and Stegosaurus share one class.
- **Fractures** use the qualifying attack's base fracture multiplier. The Rex tap and hold values are 0.1 and 0.5. The bites and directional muzzle swing use 0.35. They also refer to `LC_FractureDamageMultiplier`. The guide keeps these separate from HP damage and the probability of breaking a bone.
- **Scent** reaches full range after holding Q for 10 seconds. Scents linger for 20 seconds. The standard search reaches 400 m standing still and 150 m while moving. Ceratosaurus can smell carcasses at three times that range, up to 1,200 m standing still and 450 m while moving. Oviraptor gets the same bonus for nests. Neither bonus extends footprint tracking or other scents. Deinosuchus water sense has separate detection rules.
- **Ceratosaurus** can select a fully charged bite in either Arena slot from 25% growth. Its damage uses the same adjusted bite, target defense and wound settings as the normal bite, with the full 2.3 multiplier applied once. Time to peak is 4 seconds from mouth opening, about 4.2 seconds from pressing RMB.

### Where the files stop short

These options have no reliable first and last contact checks in the current export. Some are repeated effects or follow-up events without a separate button press. Their charge, duration or cooldown can still be known. For instance, the Stegosaurus tail charge takes 0.5 seconds even though the precise impact window for its power swing remains unresolved.

| Species | Options without a confirmed contact or release window |
| --- | --- |
| Allosaurus | Bite, Pounce dismount, Latched pounce, Pinned pounce, Pounce grapple, Muscle spasm bite |
| Austroraptor | Bite, Pinned pounce, Latched pounce |
| Baryonyx | Bite, Water lunge |
| Beipiosaurus | Bite, Claw strike, Swimming bite, Swimming claw attack |
| Carnotaurus | Bite |
| Ceratosaurus | Bite, Fully charged bite |
| Deinosuchus | Bite, Lunge |
| Diabloceratops | Bite, Sprinting flip, Sprinting flip with knockdown |
| Dilophosaurus | Bite, Hallucination clone bite |
| Dryosaurus | Bite |
| Gallimimus | Bite, Left kick, Right kick |
| Herrerasaurus | Bite, Staggering drop, Knockdown drop |
| Hypsilophodon | Bite |
| Kentrosaurus | Bite, Directional tail strike, Power swing, Running power swing, Defensive stance strike, Shoulder check |
| Maiasaura | Bite, First stomp impact, Second stomp impact, Box, Shove, Sprinting shove, Standing stamp, Walking stamp, Trotting stamp, Sprinting stamp, Crouched bite |
| Omniraptor | Bite, Directional bite, Pinned pounce, Latched pounce, Pounce bite (hold LMB), Pounce bleed (hold RMB) |
| Oviraptor | Bite, Directional bite, Evasive strike |
| Pachycephalosaurus | Bite |
| Pteranodon | Bite, Evasive strike |
| Stegosaurus | Bite, Power swing, Running power swing |
| Tenontosaurus | Bite |
| Triceratops | Bite, Horn thrash, Sprinting flip, Sprinting flip with knockdown, Horn thrash with knockdown |
| Troodon | Bite, Pinned venom pounce, Venom pounce (all stages) |
| Tyrannosaurus | Bite, Crush, Crush and pin, Muscle spasm bite |

Some nonzero balance rows have no verified playable attack to go with them. Allosaurus has generic knockdown and stagger rows. Baryonyx also has those rows plus ambush and pounce entries without corresponding equipped attacks. Diabloceratops has a spar turn row without a granted turn attack. Carnotaurus has a self-stagger amount that would be misleading as damage to an opponent. The guide leaves these out. Pachycephalosaurus has known tap and hold impact values in Capabilities, but I could not verify the full target and wound calculation for a separate Arena ram.

### Evidence for future updates

The [scent ranges](../src/data/raw/native-scent.json) come from the native scent ability and the species constructors in build 27525491. The base radii are 40,000 and 15,000 cm. The shared dinosaur constructor sets both target multipliers to 1. Ceratosaurus sets `CorpseScentRangeMultiplier` to 3 at RVA `0x5C001E9`. Oviraptor sets `NestScentRangeMultiplier` to 3 at RVA `0x5C0981C`. In `TraceForScentables`, the additional corpse and nest searches multiply the current scent radius at RVAs `0x5AF1153` and `0x5AF1589` respectively. Check these separately from the shared `GA_Scent` grant on future builds.

Use the species `DA_*GameplayAbilities` exports and the shared dinosaur grants, then resolve parent classes, effects and the per-species balance file. The capture tool expects `capabilities-audit/ability-row-names.json` inside the combat export and a sibling `core/exports` directory. Check references in the [input snapshot](../src/data/raw/native-combat-inputs.json) against the granted class. Exclude ambiguous stamina rows and continuous drains from fixed percentage costs. The native defaults used for clam handling, stationary kicks, the stationary stamp, defensive lunge, held muzzle swing and stagger release come from the same build's ability fields.

## Updating the evidence

Use the same installed build for the playable ability sets, balance rows, native defaults, effects and input mappings. Run `node tools/game-files/capture-combat-inputs.mjs <combat-export-directory>` to regenerate [the input and timing snapshot](../src/data/raw/native-combat-inputs.json). It follows the parent ability when a subclass omits a value. Kentrosaurus equips the Stegosaurus buck. The game spells the Rex buck class `GA_PounceStruggleTyranosaurus`.

Review the [impact multipliers](../src/data/raw/native-impact-limits.json) and [ability descriptions](../src/lib/species-capabilities.ts) separately when the game changes. The capture script does not derive conditional logic from class names. In particular, a shared ambush binding alone does not establish a Baryonyx speed boost, and Baryonyx lacks the spearing grant in this build.

The main timing checks for this build were `PounceStruggleTimes`, `TraceTimes` and its angle variants, `AbilityChargeRechargeRate`, `TailChargeStartDuration`, `ComboDelay`, `KnockdownStaggerPrimeTime`, `SparChargeCooldown`, `SparRechargeRate`, `GE_BlindEffect`, `CheckAndApplyHallucination`, `RegenHallucinationMeter`, `CheckAndApplyVenom` and `SetVenomStatus`. The hallucination meter recovers one three-hundredth of its maximum per second after the delay. The stage 3 venom timer uses the current remaining time plus one second when already active.
