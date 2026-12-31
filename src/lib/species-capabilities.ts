import capture from '../data/raw/native-combat-inputs.json';
import impact from '../data/raw/native-impact-limits.json';
import cerato from '../data/raw/native-ceratosaurus.json';
import scentRanges from '../data/raw/native-scent.json';
import sharpening from '../data/raw/native-claw-sharpening.json';
import { getSample } from '../data';
import type { Sample, Species, State } from '../data';
import { num } from './ui';
import type { SpeciesAttack } from './species-attacks';

type Command = keyof typeof capture.keys;
type Grants = Partial<Record<Command | 'None', string[]>>;
const grantsBySpecies: Record<string, Grants | undefined> = capture.species;
const scentBonuses: Record<string, {target: string; multiplier: number} | undefined> = scentRanges.bonuses;
const key = capture.keys;

type Fact = {label: string; value: string};
type Ability = { name: string; attackId?: string; summary: string; control?: string; facts?: Fact[]; details?: { title: string; paragraphs: string[] } };
type Entry = Ability & { grant: string };

function evadeCharges(): Fact[] {
  return [{label:'Charges',value:'2'}, {label:'Per charge',value:'10 s'}];
}

// Each entry requires a grant from the playable's ability set. Passive traits
// and species-specific variations are handled separately below.
const entries: Entry[] = [
  {grant:'GA_ApexAmbush', name:'Ambush sprint', control:`${key.Jump} while running`,
    summary:'Start running from a crouch. Press Jump once you’re moving over 10% faster than a trot. The boost lasts up to 15 seconds and ends if you’re knocked down. A leg fracture, stun, grapple or spar prevents it.'},
  {grant:'GA_Ambush', name:'Ambush pounce', control:'Hold RMB, then release',
    summary:'Aim and release to leap at prey. Press R to cancel while aiming. A successful pounce can lead to a latch, grapple or pin.',
    details:{title:'What happens after contact?', paragraphs:[
      'While latched, you deal damage repeatedly. A grapple and a pin each use their own damage values.',
      'Letting go has a separate dismount hit. Count it once when you detach.',
    ]}},
  {grant:'GA_CorpseShake', name:'Shake a carcass', control:'LMB while holding a carcass',
    summary:'Shaking interrupts calls and keeps you from attacking or using scent until you finish. You can’t start a shake while pounced or grabbed.'},
  {grant:'GA_ToggleDefensiveStance', name:'Defensive stance', control:`${key.Jump} on land`,
    summary:'Use LMB to strike or RMB to lunge. You can counter an incoming attack even at zero stamina. Press Space again, crouch or sprint to leave the stance.',
    details:{title:'Countering and lunging', paragraphs:[
      'Your counter checks for contact from 0.12 to 0.24 seconds into the move. A defensive lunge moves you for 0.5 seconds and checks for contact from 0.12 to 0.36 seconds.',
      'In water, RMB gives you a separate lunge that hits without pinning prey. Sharpening your claws boosts the underwater strike only.',
    ]}},
  {grant:'GA_SharpenClaws', name:'Sharpen claws',
    summary:`Hold E at a redwood, a kapok or the largest type of acacia. The underwater strike gains up to ${sharpening.bonusFraction * 100}% damage. The bonus fades as the claws dull.`,
    facts:[{label:'Time to sharpen', value:sharpening.sharpenSeconds+' s'}, {label:'Time to dull', value:sharpening.dullMinutes+' min'}]},
  {grant:'GA_AustroPounce', name:'Pounce and latch',
    summary:'Latch onto larger prey and shift position, or pin smaller prey. A pin deals more damage each tick. The target can buck to drain your stamina.'},
  {grant:'GA_SpearAttack', name:'Spearing strike', control:`${key.PickupBody} then ${key.PrimaryAttack}`,
    summary:'Enter the spearing stance and wait for prey to appear. Press LMB to strike at a highlighted target. You stay still while spearing.',
    facts:[{label:'Enter stance',value:'2.2 s'}, {label:'Strike delay',value:'0.2 s'}, {label:'Leave stance',value:'1.8 s'}],
    details:{title:'Waiting for prey', paragraphs:[
      'The initial wait for a spawn ranges from 30 to 90 seconds. Repeated attempts can change the delay. The delay resets after 5 minutes.',
    ]}},
  {grant:'GA_ClamBreak', name:'Crack a clam', control:'LMB with a clam',
    summary:'Drop a clam and strike it to break the shell. It can take several attempts.',
    facts:[{label:'Drop delay',value:'0.2 s'}, {label:'Break delay',value:'0.25 s'}, {label:'Break chance per attempt',value:'25%'}]},
  {grant:'GA_BeipiForage', name:'Underwater foraging',
    summary:'Use scent to find a foraging spot underwater. Swim to it and use E to search for food. A spot needs suitable terrain to appear.',
    facts:[{label:'Spawn distance',value:'10–30 m'}, {label:'Spawn interval',value:'1 min'}]},
  {grant:'GA_Forage', name:'Foraging',
    summary:'Follow the scent of a foraging spot and press E when you reach it. A new spot needs suitable terrain and can take longer to appear.',
    facts:[{label:'Spawn distance',value:'30–60 m'}, {label:'Spawn interval',value:'1 min'}]},
  {grant:'GA_EggBreak', name:'Crack an egg', control:'LMB with an egg',
    summary:'Drop the egg and break it open to eat what’s inside.',
    facts:[{label:'Drop delay',value:'0.15 s'}, {label:'Break delay',value:'0.2 s'}]},
  {grant:'GA_Pounce', name:'Pounce and latch',
    summary:'Leap onto prey to latch or pin. While latched, hold LMB for direct damage or RMB for a stronger wound. Both attacks cost stamina.',
    facts:[{label:'Bite cost',value:'2%'}, {label:'Bleed bite cost',value:'6%'}],
    details:{title:'Managing stamina', paragraphs:[
      'These are the base costs per attack. The bleed bite costs three times as much as a normal latch bite. Losing blood increases both costs, and your target can buck while you’re attached.',
      'Latch damage continues separately from your bites. A pin replaces the latch with a stronger damage tick.',
    ]}},
  {grant:'GA_PounceVenom', name:'Envenomating pounce',
    summary:'From 50% growth, wait for the venom to build before pouncing again. The stage already on the target determines the damage of each pounce.',
    facts:[{label:'Buildup',value:'5 s'}, {label:'Stages 1 and 2',value:'25 s each'}, {label:'Stage 3',value:'45 s'}],
    details:{title:'Timing the next pounce', paragraphs:[
      'During buildup, venom can deal 2 HP once a second for up to five ticks. Listen for the distinct calls at stage 1, stage 2 and full envenomation before pouncing again.',
      'Stage 3 starts with 45 seconds. Each qualifying pounce adds 1 second to the time left. For example, a hit with 10 seconds left gives you 11 seconds.',
      'Below 50% growth you can benefit from venom already on prey, but you can’t raise the stage. Other Troodons are immune.',
    ]}},
  {grant:'GA_HallucinationSpawn', name:'Hallucination venom',
    summary:'From 50% growth, bite prey to build venom. At stage 3, press RMB to send a clone. Other Dilophosaurus are immune.',
    facts:[{label:'Clone charges',value:'3'}, {label:'Recharge',value:'10 s'}, {label:'Recovery delay',value:'1 min'}],
    details:{title:'Venom stages and recovery', paragraphs:[
      'The target reaches stage 1 at 10% buildup, stage 2 at 25% and stage 3 at 50%. A heavier target takes more effort to envenom.',
      'Once a stage is active, another dose restarts the 60-second wait. After that, the target recovers one percentage point every 3 seconds. As buildup falls, the stages drop in reverse order.',
      'At 60% buildup with no further bites, the target falls below stage 3 after about 90 seconds. Clones require stage 3 even if you have charges left.',
    ]}},
  {grant:'GA_Throw', name:'Throw after crush',
    summary:'Once you have prey in your jaws, aim and use your secondary attack to throw it.'},
  {grant:'GA_ChargeHeadbutt', name:'Charged headbutt', control:'Hold RMB and press LMB',
    summary:'Start charging from a standstill or while running. Give the charge 2.5 seconds to build before trying to knock a target down. You can’t jump while charging.',
    details:{title:'What determines the impact?', paragraphs:[
      'Relative speed, weight and how long you’ve charged affect the outcome. A fully primed charge can still stagger a heavier target instead of knocking it down.',
      'When you press LMB, the forward headbutt checks for contact from 0.12 to 0.48 seconds. The side hit stops checking at 0.30 seconds.',
    ]}},
  {grant:'GA_VocalThreatenCeratoAuto', name:'Carcass defense', control:'Near a carcass',
    summary:'Guard a carcass to take less damage. You’ll chuff when a rival approaches. The size difference determines the reduction.',
    facts:[{label:'Incoming damage reduction',value:'25% or 50%'}, {label:'Defense duration',value:'30 s'}],
    details:{title:'When does chuffing start?', paragraphs:[
      'Stay within 20 m of a carcass that has been undisturbed for at least 15 seconds. The game checks for a rival within 10 m of that body. Another nearby player alone won’t trigger the bonus.',
    ]}},
  {grant:'GA_HeadButt', name:'Ramming headbutt', control:'Tap or hold RMB',
    summary:'Release before 0.24 seconds for a quick ram. Hold for at least 0.24 seconds to hit harder. A head fracture cuts your impact by 25%.',
    details:{title:'Causing a fracture', paragraphs:[
      'A hit must deal at least 5% of the target’s maximum HP to qualify for a fracture. The impacts shown here are before hit location and mutations.',
    ]}},
  {grant:'GA_DryosaurusEvade', name:'Directional dodge',
    summary:'Dart in the direction you aim, even while sprinting. A leg fracture prevents this move. Each spent charge has its own recharge timer.',
    facts:evadeCharges()},
  {grant:'GA_OviraptorEvade', name:'Dodge and strike',
    summary:'Dart away or aim through a target to hit it as you dodge. You can dodge while sprinting. A leg fracture prevents the move. Each charge recovers separately.',
    facts:evadeCharges()},
  {grant:'GA_VocalBroadcastGallimimus', name:'Mobilize',
    summary:'Call while running with other Gallimimus to speed up the flock. Growth scales the speed bonus.',
    facts:[{label:'Base sprint bonus',value:'+14.4 km/h'}, {label:'Boost duration',value:'3 s'}, {label:'Mobilize cooldown',value:'3 s'}]},
  {grant:'GA_WaterSense', name:'Water sense',
    summary:'Use scent in the water to detect nearby disturbances. Keep still for 5 seconds to extend your range.',
    facts:[{label:'Short range',value:'25 m'}, {label:'Full range',value:'200 m'}],
    details:{title:'How often can I sense movement?', paragraphs:[
      'The minimum interval between detections is 1 second. The full-range effect can appear once every 5 seconds. Moving prey can give away their location without being in sight.',
    ]}},
  {grant:'GA_Lunge', name:'Grabbing prey', control:'RMB on land or in water',
    summary:'Lunge to seize prey. Starting on land costs three times as much stamina as starting in water. Holding a struggling target keeps draining stamina.',
    facts:[{label:'Water launch',value:'5%'}, {label:'Land launch',value:'15%'}, {label:'Launch time',value:'0.9 s'}],
    details:{title:'Crossing the bank', paragraphs:[
      'When you leave the water mid-lunge, the extra forward carry is limited to 6 m or 1 second, whichever comes first. Hitting an obstacle can stop you sooner.',
      'The Lunge damage below covers the initial contact. How long you can hold prey and whether it drowns depend on what happens after the grab.',
    ]}},
  {grant:'TIGameplayAbilityTryWaterLatch', name:'Underwater latch',
    summary:'Use crouch near a suitable underwater surface to cling in place and interrupt your swim.'},
  {grant:'GA_ClimberAim', name:'Climbing leap', control:`Aim with ${key.SecondaryAttack}, jump with ${key.Jump}`,
    summary:'Aim for a climbable surface to latch on. From a perch you can aim another leap to move between surfaces.'},
  {grant:'GA_Signal', name:'Signal', control:`Hold ${key.Vocalize} and press ${key.SecondaryAttack}`,
    summary:'Holding the vocal key changes what your secondary attack does. Finish signalling before you bite, aim a leap or use scent.'},
  {grant:'GA_Bite_Herrerasaurus', name:'Drop attack', control:'LMB while dropping onto prey',
    summary:'Drop onto prey from a height to stagger it or knock it down. The size difference affects the result. The drop opens a stronger wound than a normal bite.',
    facts:[{label:'Drop wound strength',value:'3×'}]},
  {grant:'TIGameplayAbilityReleaseLatch', name:'Drop from perch',
    summary:'Release your grip to drop without aiming a leap. Jumping away from a perch costs 6% stamina before other modifiers.'},
  {grant:'GA_DirectionalHypsilophodonSpit', name:'Blinding a target', control:'Release LMB to spit',
    summary:'You can spit while sprinting. Aim for the face to obscure vision. The target can use E to clear its eyes or go underwater to wash the spit off.',
    facts:[{label:'Food cost',value:'10%'}, {label:'Blind duration',value:'15 s'}]},
  {grant:'GA_StartFlight', name:'Aerial evasion', control:`Double-tap ${key.Crouch}, brake with ${key.AirBrake}`,
    summary:'Tap crouch twice within 0.4 seconds to roll into a dive. Brake while steering for a tighter turn.',
    facts:[{label:'Dive roll',value:'0.8–2.5 s'}, {label:'Roll cooldown',value:'1 s'}],
    details:{title:'Taking off and recovering', paragraphs:[
      'Use RMB to latch onto a suitable surface in flight. Taking off from a perch has a 0.35-second launch delay. A crash landing lasts 3 seconds. Recovering in the air takes 1.5 seconds.',
      'Rain cuts flight speed by 10%. In a thunderstorm the reduction is 20%.',
    ]}},
  {grant:'GA_Skim', name:'Skim for fish', control:'Hold RMB over water',
    summary:'Fly low enough to skim the surface. Fishing starts after 1 second. You have a short window to react when a fish is detected.',
    facts:[{label:'Fish detection window',value:'1.5 s'}]},
  {grant:'TIGameplayAbilityHelixFlight', name:'Circling flight', control:'G in flight',
    summary:'Circle in the air to stay above an area. In a thermal, you can gain altitude while gliding.'},
  {grant:'GA_PteranodonEvade', name:'Evade',
    summary:'Dodge an incoming attack. Use LMB during the maneuver for an evasive strike. Landing briefly locks movement for 0.25 seconds.',
    facts:[...evadeCharges(), {label:'Maximum evade',value:'3 s'}]},
  {grant:'GA_PowerSwingChargeTail', name:'Charge a tail swing', control:'Hold RMB',
    summary:'Wait for your tail to charge, then press LMB. Standing and running swings deal different damage.'},
  {grant:'GA_DefenseStance', name:'Defensive stance',
    summary:'Brace with your spikes toward the threat to retaliate with a defensive tail strike. Finish charging a power swing before entering the stance.'},
  {grant:'GA_ToggleSpar', name:'Sparring stance',
    summary:'Face a rival and use LMB to lock horns. You can push, block or sidestep during a spar. Press crouch again to leave the stance.',
    facts:[{label:'Stance cooldown',value:'1 s'}, {label:'Charge recovery',value:'30 s'}],
    details:{title:'What happens in a lock?', paragraphs:[
      'A lock allows a weight difference of up to 2.5 times the lighter dinosaur’s weight. Position and angle still matter.',
      'Spending a spar charge starts a 2-second cooldown. If you’re pushing, wait at least 2 seconds before trying a flip.',
    ]}},
  {grant:'GA_Block', name:'Block',
    summary:'Brace to block during a spar. A successful block can stop the opponent’s attack and give you an opening to counter.'},
  {grant:'GA_Block_LockedOnly', name:'Block in a lock',
    summary:'Use secondary attack while locked with an opponent to block its next sparring move.'},
  {grant:'TIGameplayAbilitySparringSidestep', name:'Sparring sidestep',
    summary:'Press Jump to sidestep during a spar.', facts:[{label:'Sidestep duration',value:'1.25 s'}]},
  {grant:'GA_SparPushCancel', name:'Cancel a sparring push',
    summary:'Use your primary attack to stop pushing.'},
  {grant:'GA_ImpalePickUp', name:'Impale and carry', control:'On a successful impale',
    summary:'Carry prey that gets caught on your horns or spikes.'},
  {grant:'GA_Crush', name:'Pinning weakened prey', control:'Hold LMB to crush',
    summary:'A crush can turn into a grapple if you weigh at least a quarter of the target’s weight and it meets one of the three limits below.',
    facts:[{label:'Health',value:'25% or less'}, {label:'Stamina',value:'20% or less'}, {label:'Blood',value:'20% or less'}],
    details:{title:'How the grab works', paragraphs:[
      'Only one of those resources needs to be low. Size and the way you make contact still determine whether you can grab the target in the first place.',
      'The crush launch lasts up to 0.6 seconds. Attaching a pin takes 0.7 seconds. A pinned target takes separate damage from the initial crush.',
      'The stagger release timer is 5.3 seconds. This timer only applies to the staggered release, so it doesn’t tell you how long every pin will last.',
    ]}},
];

// The bile reserve belongs to the attacker. Bacteria, sickness and the repeat
// cooldown belong to the target. A quick tap uses a separate self-vomit effect.
function ceratoAbilities(growth: number, sample: Sample | undefined): Ability[] {
  const { bile, sickness, manual, fullChargeSeconds, holdThresholdSeconds, hatchlingEndPercent } = cerato;
  const { bite, speed, weight } = sample?.values ?? {};
  const pct = (fraction: number) => num(fraction * 100, 2) + '%';
  const mouth = key.SecondaryAttack;
  const unlock = growth < hatchlingEndPercent ? `Available at ${hatchlingEndPercent}% growth` : undefined;
  // The manual action checks current hunger in units. The capacity changes
  // with weight, including the different Prime and Frail weight curves.
  const capacity = weight == null ? null : weight * manual.foodUnitsPerKg;
  const tooSmall = capacity != null && capacity < manual.minimumFoodUnits;
  const minimumWeight = manual.minimumFoodUnits / manual.foodUnitsPerKg;
  // Round up so the displayed minimum never recommends too little food.
  const minimumFood = capacity != null && capacity >= manual.minimumFoodUnits
    ? num(Math.ceil(1000 * manual.minimumFoodUnits / capacity) / 10, 1) + '%'
    : `${manual.minimumFoodUnits} units`;
  // Both weight curves cross the minimum at 50.202% growth in this build.
  const sizeRequirement = `With a full stomach, you can first vomit at about ${num(minimumWeight, 1)} kg (50.2% growth).`;
  return [
    {
      name: 'Bile and bacterial bite', control: 'Bites and directional bites',
      summary: 'Eat rotten flesh to refill your bile. Bites transfer bacteria to prey. When the bacteria level rises above the target’s food percentage, they can vomit. Hungry prey are easier to overwhelm.',
      facts: [
        {label:'Rotten food', value:`+${bile.refillPoints} bile`},
        {label:'Per bite', value:`−${bile.costPoints} bile`},
        {label:'Full meter', value:`${100 / bile.costPoints} bites`},
      ],
      details: {title:'How much bile does it take?', paragraphs:[
        `Your meter holds 100 points. You can refill it at ${bile.maxFoodPercentToRefill}% food or less. Eat from a rotten carcass or swallow a piece of meat that’s over ${bile.looseMeatRotThresholdPercent}% rotten. Below ${bile.costPoints} bile, bites deal damage without adding bacteria.`,
        `A heavier Cerato, a fuller bile meter and a longer charge all increase the dose. At equal weight and full bile, a normal bite adds ${pct(bile.baseTransfer)} bacteria and a fully charged bite adds 100%. Each successful transfer is at least ${pct(bile.minimumTransfer)}.`,
        `For example, a first dose of ${pct(bile.baseTransfer)} can make a target at 40% food vomit. At 60% food, they need more bacteria. Crossing the threshold clears the buildup, even during the cooldown.`,
        `Other Ceratosaurus are immune. Hatchlings below ${hatchlingEndPercent}% growth can’t be forced to vomit.`,
      ]},
    },
    {
      name:'Vomit sickness', control:'Effect on your target',
      summary:`Vomiting cuts maximum food, water and stamina by ${pct(1 - sickness.maxStatMultiplier)}. The target can’t gain nutrients from food while sick. A salt lick speeds recovery.`,
      facts:[
        {label:'First sickness', value:`${sickness.seconds / 60} min`},
        {label:'Between forced vomits', value:`${sickness.cooldownSeconds.join('–')} s`},
      ],
      details:{title:'Losses and repeat vomiting', paragraphs:[
        `Food drops to at most ${pct(sickness.foodAndWaterCapFraction)} of the original capacity. Water drops to at most ${pct(sickness.foodAndWaterCapFraction)} of its current capacity. The target also loses ${pct(sickness.nutrientLossFraction)} of stored nutrients.`,
        `Eating while sick can trigger another vomit. Each repeat adds time to the remaining sickness. The second vomit adds ${sickness.repeatSecondsPerPriorVomit} seconds, the third adds ${2 * sickness.repeatSecondsPerPriorVomit} seconds, and so on. The count resets when sickness ends.`,
      ]},
    },
    {
      name:'Charged bite', attackId:'cerato-charged-bite', control:unlock ?? `Hold ${mouth}, then release`,
      summary:`Hold ${mouth} for about ${num(fullChargeSeconds + holdThresholdSeconds, 1)} seconds from the first press. Your jaws open after ${holdThresholdSeconds} s, slowing you by ${pct(1 - cerato.speedMultiplier)} until you release. Damage and bacteria peak ${fullChargeSeconds} s after opening. Holding past ${cerato.extraStaminaAfterSeconds} s costs extra stamina.`,
      facts:[
        {label:'From first press', value:`${num(fullChargeSeconds + holdThresholdSeconds, 1)} s`},
        {label:'Once jaws open', value:`${fullChargeSeconds} s`},
        {label:'Full damage', value:`${cerato.fullDamageMultiplier}×${bite == null ? '' : ' · ' + num(bite * cerato.fullDamageMultiplier, 4) + ' HP'}`},
        ...(speed == null ? [] : [{label:'Sprint while charging', value:num(speed * cerato.speedMultiplier, 2) + ' km/h'}]),
      ],
    },
    {
      name:'Manual vomit', control:tooSmall ? 'Too small at this growth' : 'Near a carcass',
      summary:(tooSmall ? sizeRequirement + ' ' : '') +
        `Aim at a fresh carcass to speed up decay. Tap ${mouth} ${manual.taps} times within ${manual.windowSeconds} s, each tap under ${holdThresholdSeconds} s. You vomit ${manual.delaySeconds} s after the third tap and lose ${pct(manual.foodAndWaterCostFraction)} of your current food and water without getting vomit sickness.`,
      facts:[
        tooSmall ? {label:'Minimum weight', value:num(minimumWeight, 1) + ' kg'} : {label:'Minimum food', value:minimumFood},
        {label:'Cooldown', value:`${manual.cooldownSeconds} s`},
      ],
      details:{title:'How much food do I need?', paragraphs:[
        `You need at least ${manual.minimumFoodUnits} food units. Your stomach holds ${manual.foodUnitsPerKg} units per kilogram, so the percentage you need drops as you grow.`,
        ...(capacity == null ? [] : [`At ${num(weight, 2)} kg, a full stomach holds ${num(capacity, 2)} units.`]),
        ...(tooSmall ? [] : [sizeRequirement]),
      ]},
    },
  ];
}

function boundControl(grants: Grants, abilities: readonly string[]): string | undefined {
  for (const [command, assigned] of Object.entries(grants)) {
    if (command !== 'None' && assigned.some(name => abilities.includes(name))) return key[command as Command];
  }
}

const cooldowns: Record<string, number | undefined> = capture.cooldowns;
function cooldownFacts(abilities: string[]): Fact[] {
  const first = cooldowns[abilities[0]];
  return first != null && abilities.every(a => cooldowns[a] === first) ? [{label:'Base cooldown', value:num(first, 2) + ' s'}] : [];
}

function ambushFacts(growth: number, sample: Sample | undefined): Fact[] {
  if (growth < 50) return [{label:'Unlocks at', value:'50% growth'}];
  const multiplier = growth < 75 ? 1.30 : 1.20;
  const sprint = sample?.values.speed;
  const trot = sample?.values.trot;
  return [
    ...(sprint != null ? [{label:'Ambush sprint', value:num(sprint * multiplier, 2) + ' km/h'}] : []),
    {label:'Sprint boost', value:growth < 75 ? '+30%' : '+20%'},
    ...(trot != null ? [{label:'Activate above', value:num(trot * 1.10, 2) + ' km/h'}] : []),
  ];
}

function moveFacts(entry: Entry, id: string, growth: number, sample: Sample | undefined): Fact[] {
  if (entry.grant === 'GA_ApexAmbush') return ambushFacts(growth, sample);
  if (entry.grant === 'GA_ChargeHeadbutt') {
    const sprint = sample?.values.speed;
    return [
      {label:'Time to prime',value:'2.5 s'},
      {label:'Speed boost',value:'+20%'},
      ...(sprint == null ? [] : [{label:'Charge speed',value:num(sprint * 1.2, 2) + ' km/h'}]),
    ];
  }
  if (entry.grant === 'GA_PowerSwingChargeTail') {
    const stego = id === 'stegosaurus';
    return [
      {label:'Charge time',value:stego ? '0.5 s' : '1 s'},
      {label:'Combo delay',value:'0.8 s'},
      {label:'Wind down',value:'1 s'},
      {label:'Standing cost',value:stego ? '5% stamina' : '7.5% stamina'},
      {label:'Running cost',value:stego ? '10% stamina' : '7.5% stamina'},
    ];
  }
  if (entry.grant === 'GA_HeadButt') {
    const power = sample?.attackPower;
    if (power != null) return [
      {label:'Tap impact',value:num(75 * power, 2) + ' HP'},
      {label:'Held impact',value:num(125 * power, 2) + ' HP'},
    ];
  }
  return entry.facts ?? [];
}

export function combatAbilities(specimen: Species, growth: number, state: State, sample = getSample(specimen, growth, state)): Ability[] {
  const grants = grantsBySpecies[specimen.id];
  if (!grants) return [];
  const equipped = new Set(Object.values(grants).flat());
  // Baryonyx also has the shared grant on Space. Only Rex has a verified sprint boost.
  const abilities: Ability[] = entries.filter(entry => equipped.has(entry.grant) &&
    (entry.grant !== 'GA_ApexAmbush' || specimen.id === 'tyrannosaurus')).map(entry => ({
    name:entry.name, summary:entry.summary, control:entry.control ?? boundControl(grants, [entry.grant]),
    details:entry.details,
    facts:[...moveFacts(entry, specimen.id, growth, sample),
      ...(entry.grant === 'GA_VocalBroadcastGallimimus' ? [] : cooldownFacts([entry.grant]))],
  }));
  if (specimen.id === cerato.species && equipped.has(cerato.mouthAbility) && equipped.has(cerato.biteAbility)) {
    abilities.unshift(...ceratoAbilities(growth, sample));
  }
  if (specimen.id === 'maiasaura') {
    abilities.unshift({name:'Family bond', control:'Passive',
      summary:growth <= 50 ? 'Stay close to a family member in your group who has reached 50% growth to recover health and stamina faster.'
        : 'You can help young family members in your group recover health and stamina faster by staying close to them.',
      facts:[{label:'Bond range',value:'20 m'}, {label:'Health regen',value:'+5%'}, {label:'Stamina regen',value:'+5%'}],
      details:{title:'Who gets the bonus?', paragraphs:[
        'A young Maiasaura can receive the bonus through 50% growth. Its relative must be at least 50% grown. Standing next to an unrelated Maiasaura won’t activate the bond.',
      ]},
    });
  }
  if (equipped.has('GA_ToggleSpar')) {
    abilities.push({name:'Head reflection', control:'Passive',
      summary:'Bites, lunges, crushes and pounces to the head reflect damage. Blocking in a spar reflects the full hit. Other ceratopsians and a Tyrannosaurus entering a spar are immune.',
      facts:[{label:'Reflection while blocking', value:'1×'}]});
  }
  const flip = [...equipped].find(name => name.startsWith('GA_SparringFlip'));
  if (flip) {
    abilities.push({name:'Sparring flip', control:key.PrimaryAttack,
      summary:'Attempt to flip your opponent while locked together in a spar. If you’re pushing, wait at least 2 seconds before trying to flip.',
      facts:endTiming(flip)});
  }
  const buck = grants.Buck?.find(name => name.startsWith('GA_PounceStruggle'));
  if (buck) {
    const schedules: Record<string, number[] | undefined> = capture.buckTimes;
    const damage: Record<string, number | undefined> = capture.buckDamage;
    const times = schedules[buck];
    abilities.push({name:'Buck off a pouncer', control:key.Buck,
      summary:'When a pouncer latches onto you, buck to wear down its stamina and shake it loose.',
      facts:[...cooldownFacts([buck]), {label:'Base stamina damage',value:num(damage[buck], 2)}],
      details:times && {title:'When does each buck take effect?', paragraphs:[
        `From the start of the animation, ${specimen.name} makes ${times.length} attempts at ${times.map(t => num(t, 2) + ' s').join(', ')}. The last attempt is separate from the cooldown. Detaching early ends the sequence.`,
        'Base stamina damage lets you compare buck strength between species. Multiplying it by the number of attempts won’t tell you how much stamina the pouncer loses.',
      ]},
    });
  }
  const scents: Record<string, {linger:number; swimming:boolean} | undefined> = capture.scent;
  const scent = grants.Scent?.map(name => scents[name]).find(Boolean);
  if (scent) {
    const footprints = equipped.has('GA_FootprintScent') && equipped.has('TIGameplayAbilityToggleFootprintScent');
    const bonus = scentBonuses[specimen.id];
    const {stationaryMetres, movingMetres, fullRangeSeconds} = scentRanges;
    const summary = bonus
      ? `You can smell ${bonus.target} at ${bonus.multiplier}× the usual range. Other scents reach up to ${num(stationaryMetres)} m standing still and ${num(movingMetres)} m while moving.`
      : 'Stand still to pick up scents from farther away. Hold until you reach full range.';
    const target = bonus && (bonus.target[0].toUpperCase() + bonus.target.slice(1));
    const multiplier = bonus?.multiplier ?? 1;
    abilities.push({name:'Scent', control:`Hold ${key.Scent}`,
      summary:summary + (scent.swimming ? ' You can also scent while swimming.' : ''),
      facts:[{label:'Full range after',value:num(fullRangeSeconds) + ' s'}, {label:'Scents linger for',value:num(scent.linger, 2) + ' s'},
        {label:target ? `${target} while still` : 'Standing still',value:num(stationaryMetres * multiplier) + ' m'},
        {label:target ? `${target} while moving` : 'Moving',value:num(movingMetres * multiplier) + ' m'}],
      details:footprints ? {title:'Track footprints', paragraphs:[
        `Press ${key.TogglePrints} to toggle tracks. Footprints have a shorter detection range of 20 m while standing still and 15 m while moving. The search refreshes every 0.2 seconds.`,
      ]} : undefined});
  }
  return abilities;
}

type AttackGuide = {control?: string; facts: Fact[]; timing?: Fact[]; end?: Fact[]; movement?: Fact[]; limits?: Fact[]; conditions?: string[]};
const windows: Record<string, Record<string, number[]> | undefined> = capture.hitChecks;
const endDelays: Record<string, Record<string, number> | undefined> = capture.delays;
const durations: Record<string, Record<string, number> | undefined> = capture.movement;
const costs: Record<string, string[] | undefined> = capture.attackCosts;
const stamina: Record<string, Record<string, number> | undefined> = capture.stamina;
const fractures: Record<string, {base?:number;curve?:string} | undefined> = capture.fractures;
const ratios: Record<string, {knockdown:number; stagger?:number} | undefined> = impact.limits;

// One ability can spend different amounts depending on which attack was
// triggered. A scheduled damage tick must never inherit a new activation cost.
function staminaFacts(id:string, name:string, move:SpeciesAttack): Fact[] {
  const pool = stamina[id];
  if (!pool || move.unit === 'tick') return [];
  if (name === 'GA_Lunge') return [
    {label:'Land launch',value:'15% stamina'}, {label:'Water launch',value:'5% stamina'},
  ];
  const row = move.row;
  let [cost, swim] = costs[name] ?? [];
  if (name === 'GA_Bite_Herrerasaurus' && row?.startsWith('Damage.Drop')) cost = 'Drop';
  if (row === 'Damage.PowerSwing') cost = 'PowerSwing';
  if (row === 'Damage.PowerSwingRunning') cost = 'PowerSwingSprinting';
  if (name === 'GA_PounceLatchAttack1') cost = 'Bite.Latch.Primary';
  if (name === 'GA_PounceLatchAttack2') cost = 'Bite.Latch.Secondary';
  if (name === 'GA_TyrannosaurusMuzzleSwingHold') cost = 'MuzzleSwingHold';
  if (pool[cost] == null) return [];
  const fact = (label:string, key:string) => ({label, value:num(pool[key], 2) + '%'});
  if (pool[swim] != null) return [fact('Stamina on land',cost),fact('Stamina in water',swim)];
  const label = cost === 'Stomp' ? 'Stamina for both impacts' :
    cost === 'KickStationary' ? 'Stamina standing still' : 'Base stamina cost';
  return [fact(label, cost)];
}

function actionTiming(id:string, name:string, move:SpeciesAttack): Fact[] {
  if (move.id === 'cerato-charged-bite') return [{label:'Full charge from press', value:num(cerato.holdThresholdSeconds + cerato.fullChargeSeconds, 2) + ' s'}];
  if (name === 'GA_ChargeHeadbutt') return [{label:'Time to prime',value:'2.5 s'}];
  if (move.row === 'Damage.PowerSwing' || move.row === 'Damage.PowerSwingRunning')
    return [{label:'Charge time',value:id === 'stegosaurus' ? '0.5 s' : '1 s'}];
  if (name === 'GA_MaiasauraStamp' && move.row === 'Damage.StampStationary')
    return [{label:'Movement duration', value:'0.4 s'}];
  if (name === 'GA_TyrannosaurusMuzzleSwingHold') return [{label:'Movement duration',value:'1.15 s'}];
  if (name === 'GA_BaryonyxDefensiveLunge') return [{label:'Lunge movement',value:'0.5 s'}];
  if (name === 'GA_GallimimusKickLeft' || name === 'GA_GallimimusKickRight')
    return [{label:'Movement delay',value:'0.5 s'}];
  if (name === 'GA_AllosaurusSwipe') return [{label:'Hold while running',value:'0.2 s'}];
  if (name === 'GA_DirectionalHypsilophodonSpit') return [{label:'Food cost',value:'10%'},{label:'Blindness',value:'Up to 15 s'}];
  if (name === 'GA_Lunge') return [{label:'Launch time',value:'0.9 s'}];
  return [];
}

function targetWeights(ability: string, weight: number | null | undefined): Fact[] | undefined {
  const ratio = ratios[ability];
  if (!ratio || weight == null || weight <= 0) return;
  const limit = (factor: number) => num(weight * factor, 2) + ' kg (' + num(factor * 100, 1) + '%)';
  return [
    {label:'Knockdown', value:limit(ratio.knockdown)},
    ...(ratio.stagger != null ? [{label:'Stagger', value:limit(ratio.stagger)}] : []),
  ];
}
const directions = [
  ['F','Forward'], ['45','45°'], ['90','Side'], ['135','135°'], ['180','Behind'],
] as const;

function directionTimes(values?:Record<string,number>) {
  if (!values) return;
  return directions.flatMap(([key,label]) => values[key] ? [{label,value:num(values[key], 4) + ' s'}] : []);
}

function endTiming(name:string): Fact[] | undefined {
  const delays = endDelays[name];
  if (delays?.all) return [{label:'End delay',value:num(delays.all, 3) + ' s'}];
  return directionTimes(delays);
}

function hitTiming(name: string): Fact[] | undefined {
  const checks = windows[name];
  if (!checks) return;
  const format = ([first,last]: number[]) => first === last ? num(first, 2) + ' s' : num(first, 2) + '–' + num(last, 2) + ' s';
  if (checks.F) return directions.flatMap(([key,label]) => checks[key] ? [{label,value:format(checks[key])}] : []);
  if (checks.Forward && checks.Side) return [
    {label:'Forward',value:format(checks.Forward)}, {label:'Side',value:format(checks.Side)},
  ];
  if (checks.hit) return [{label:'Contact check',value:format(checks.hit)}];
}

export function attackInputs(id: string, move: SpeciesAttack, weight?: number | null): AttackGuide {
  const grants = grantsBySpecies[id];
  if (!grants || !move.abilities?.length) return {facts:[]};
  // A balance row can cover multiple actions. Resolve the actual class used by
  // this card before showing its controls, restrictions or animation timings.
  const equipped = new Set(Object.values(grants).flat());
  const abilities = move.abilities.map(name => {
    if (name === 'GA_Charge') return 'GA_ChargeHeadbutt';
    if (['GA_CeratopsianFlip','GA_CeratopsianSprintingFlip','GA_SparEngage'].includes(name)) {
      return [...equipped].find(grant => grant.startsWith(name)) ?? name;
    }
    return name;
  }).filter(name => equipped.has(name));
  if (!abilities.length) return {facts:[]};
  const conditions: string[] = [];
  if (abilities.every(name => capture.zeroStamina.includes(name))) conditions.push('You can use this attack at zero stamina.');
  if (abilities.every(name => capture.needsHealthyLegs.includes(name))) conditions.push('A leg fracture prevents this attack.');
  let control = move.abilities.includes('GA_Charge') ? 'LMB while charging' : boundControl(grants, abilities);
  const single = abilities.length === 1 ? abilities[0] : undefined;
  if (move.id === 'cerato-charged-bite') {
    control = 'Hold RMB, then release';
    conditions.push('Opening your jaws slows you by 10%. Holding them open beyond 6 seconds costs extra stamina.');
  }
  if (single === 'GA_DirectionalHypsilophodonSpit') control = 'Release LMB to spit';
  if (single === 'GA_DirectionalStegosaurusTail') conditions.push('This strike ignores reflected damage.');
  if (single === 'GA_Bite_Diablo' || single === 'GA_DirectionalDiabloceratopsAttack') conditions.push('This attack can impale prey.');
  if (single === 'GA_DirectionalBaryonyxBiteSwimming' || single === 'GA_DirectionalBaryonyxBiteUnderwater')
    conditions.push('You can use this strike at a sprint in water.');
  if (single === 'GA_BiteTyrannosaurus') conditions.push('You can’t use this bite in mud.');
  if (equipped.has('GA_SignalHoldVocalKey_Tyranossaurus') && control)
    conditions.push('Release the vocal key before using a primary or secondary attack.');
  if (move.row === 'Damage.PowerSwing' || move.row === 'Damage.PowerSwingRunning') control = 'Hold RMB, then press LMB';
  if (single === 'GA_MaiasauraStomp') conditions.push('One stomp can hit twice. The stamina cost covers both impacts.');
  const facts = single ? [...actionTiming(id, single, move), ...staminaFacts(id, single, move)] : [];
  const fracture = single && fractures[single];
  if (fracture) {
    conditions.push('This attack can cause a fracture on a qualifying hit.');
    if (fracture.base != null) {
      facts.push({label:'Base fracture strength',value:num(fracture.base, 2) + '×'});
      if (fracture.curve) conditions.push('The game scales fracture strength further. The multiplier describes the strength of the effect, not the odds of a fracture.');
    }
  }
  return {control, facts:[...cooldownFacts(abilities), ...facts], conditions,
    timing:single ? hitTiming(single) : undefined,
    end:single ? endTiming(single) : undefined,
    movement:single ? directionTimes(durations[single]) : undefined,
    limits:single ? targetWeights(single, weight) : undefined};
}
