import capture from '../data/raw/native-combat-inputs.json';
import { getSample } from '../data';
import type { Species, State } from '../data';
import { num } from './ui';
import type { SpeciesAttack } from './species-attacks';

type Command = keyof typeof capture.keys;
type Grants = Partial<Record<Command | 'None', string[]>>;
const grantsBySpecies: Record<string, Grants | undefined> = capture.species;
const key = capture.keys;

type Fact = {label: string; value: string};
type Ability = { name: string; summary: string; control?: string; facts?: Fact[] };
type Entry = Ability & { grant: string };

// Each entry requires a combat ability actually equipped by this species. A single
// card can describe several steps of a move, including its contextual follow-up.
const entries: Entry[] = [
  {grant:'GA_ApexAmbush', name:'Ambush sprint', control:`${key.Jump} while running`,
    summary:'From a crouched approach, start running and press Jump once you exceed 1.10× trot speed. Ambush boosts your sprint for up to 15 seconds. A knockdown ends it early. A leg fracture, stun, grapple or spar prevents activation.'},
  {grant:'GA_Ambush', name:'Ambush pounce', control:'Hold RMB, then release',
    summary:'Aim at prey and release to leap. A successful pounce can latch, grapple or pin the target. The damage cards show the individual phases.'},
  {grant:'GA_AustroPounce', name:'Pounce and latch',
    summary:'Leap onto prey. On a larger target you can latch on and shift position. Against smaller prey the pounce can become a pin.'},
  {grant:'GA_SpearAttack', name:'Spearing strike', control:'LMB in spearing stance',
    summary:'Strike at highlighted prey with your snout or beak while in the spearing stance.'},
  {grant:'GA_Pounce', name:'Pounce and latch',
    summary:'Leap at the target to latch or pin. While latched, hold LMB for direct bites or RMB to tear a bleeding wound. Each bite and latch tick has its own damage entry.'},
  {grant:'GA_PounceVenom', name:'Envenomating pounce',
    summary:'Land successive pounces to build venom. From 50% growth you can advance the target’s stage. Time the next pounce for the next stage to increase damage.'},
  {grant:'GA_HallucinationSpawn', name:'Hallucination venom',
    summary:'From 50% growth, bites build hallucination in susceptible prey. At stage 3, use secondary attack to send a clone. Each successful clone bite deals its own damage.'},
  {grant:'GA_Throw', name:'Throw after crush',
    summary:'After crushing and securing a target in your jaws, aim and use secondary attack to throw it in that direction. This is a finishing move on the captured target.'},
  {grant:'GA_ChargeHeadbutt', name:'Charged headbutt', control:'Hold RMB + press LMB',
    summary:'Hold secondary attack to prepare the ram, then press primary attack while holding it. You can start standing or running. Charge time and relative size affect whether the target staggers or falls.'},
  {grant:'GA_CeratoMouth', name:'Charged bite', control:'Hold RMB, then release',
    summary:'Hold the jaws open to charge, then release a heavier bite. Ceratosaurus bites transfer bacteria to susceptible prey and can make them vomit.'},
  {grant:'GA_VocalThreatenCeratoAuto', name:'Carcass defense', control:'Near a carcass',
    summary:'Guard a carcass to gain damage resistance. Ceratosaurus chuffs when a rival comes close. The size comparison determines which reduction applies.',
    facts:[{label:'Incoming damage reduction',value:'25% or 50%'}]},
  {grant:'GA_HeadButt', name:'Ramming headbutt', control:'Tap or hold RMB',
    summary:'Tap for a quick ram or hold for a harder impact. The values below use your attack power before hit location and mutations. A fractured head reduces this move’s impact by 25%. The fracture check requires an impact of at least 5% of the target’s maximum HP.'},
  {grant:'GA_DryosaurusEvade', name:'Directional dodge',
    summary:'Dart to one side to evade an incoming hit. A leg fracture prevents this move.'},
  {grant:'GA_VocalBroadcastGallimimus', name:'Mobilize',
    summary:'Use the mobilize call while running with other Gallimimus to boost the flock’s speed and escape a pursuer. The speed bonus is added before growth scaling.',
    facts:[{label:'Base sprint bonus',value:'+14.4 km/h'}, {label:'Boost duration',value:'3 s'}, {label:'Mobilize cooldown',value:'3 s'}]},
  {grant:'GA_WaterSense', name:'Water sense',
    summary:'Use scent in the water to detect nearby disturbances and line up a lunge on moving prey.'},
  {grant:'TIGameplayAbilityTryWaterLatch', name:'Underwater latch',
    summary:'Use crouch near a suitable underwater surface to cling in place and interrupt your swim.'},
  {grant:'GA_ClimberAim', name:'Climbing leap', control:`${key.SecondaryAttack} to aim · ${key.Jump} to jump`,
    summary:'Aim for a climbable surface to reposition above a threat or prey. Use Jump to spring away from your perch.'},
  {grant:'TIGameplayAbilityReleaseLatch', name:'Drop from perch',
    summary:'Release your grip to drop from a climbable surface without aiming a leap.'},
  {grant:'GA_StartFlight', name:'Aerial evasion', control:`Double-tap ${key.Crouch} · ${key.AirBrake} to brake`,
    summary:'In flight, double-tap crouch to barrel roll into a dive. Use the air brake while steering to trade speed for a tighter turn.'},
  {grant:'GA_PowerSwingChargeTail', name:'Charge a tail swing', control:'Hold RMB',
    summary:'Ready the spiked tail with secondary attack, then use primary attack for a power swing. The standing and running impacts have their own damage entries.'},
  {grant:'GA_DefenseStance', name:'Defensive stance',
    summary:'Brace with your spikes toward the threat. The stance improves stability and lets you retaliate with a defensive tail strike.'},
  {grant:'TIGameplayAbilityToggleSparring', name:'Sparring stance',
    summary:'Enter the sparring stance to face a rival and engage with your horns. Use crouch again to leave the stance.'},
  {grant:'GA_Block', name:'Block',
    summary:'Brace to block during a spar. A successful block can stop the opponent’s attack and give you an opening to counter.'},
  {grant:'GA_Block_LockedOnly', name:'Block in a lock',
    summary:'Use secondary attack while locked with an opponent to block its next sparring move.'},
  {grant:'TIGameplayAbilitySparringSidestep', name:'Sparring sidestep',
    summary:'Use Jump during a spar to step sideways and change your position relative to the opponent.'},
  {grant:'GA_SparPushCancel', name:'Cancel a sparring push',
    summary:'Use primary attack during a sparring push to break off the push.'},
  {grant:'GA_ImpalePickUp', name:'Impale and carry', control:'On a successful impale',
    summary:'An impaling strike can leave eligible prey caught on your spikes or horns and carried with you.'},
];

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

function ambushFacts(specimen: Species, growth: number, state: State): Fact[] {
  if (growth < 50) return [{label:'Unlocks at', value:'50% growth'}];
  const sample = getSample(specimen, growth, state);
  const multiplier = growth < 75 ? 1.30 : 1.20;
  const sprint = sample?.values.speed;
  const trot = sample?.values.trot;
  return [
    ...(sprint != null ? [{label:'Ambush sprint', value:num(sprint * multiplier, 2) + ' km/h'}] : []),
    {label:'Sprint boost', value:growth < 75 ? '+30%' : '+20%'},
    ...(trot != null ? [{label:'Activate above', value:num(trot * 1.10, 2) + ' km/h'}] : []),
  ];
}

function moveFacts(entry: Entry, specimen: Species, growth: number, state: State): Fact[] {
  if (entry.grant === 'GA_ApexAmbush') return ambushFacts(specimen, growth, state);
  if (entry.grant === 'GA_HeadButt') {
    const power = getSample(specimen, growth, state)?.attackPower;
    if (power != null) return [
      {label:'Tap impact',value:num(75 * power, 2) + ' HP'},
      {label:'Held impact',value:num(125 * power, 2) + ' HP'},
    ];
  }
  return entry.facts ?? [];
}

export function combatAbilities(specimen: Species, growth: number, state: State): Ability[] {
  const grants = grantsBySpecies[specimen.id];
  if (!grants) return [];
  const equipped = new Set(Object.values(grants).flat());
  const abilities: Ability[] = entries.filter(entry => equipped.has(entry.grant)).map(entry => ({
    name:entry.name, summary:entry.summary, control:entry.control ?? boundControl(grants, [entry.grant]),
    facts:[...moveFacts(entry, specimen, growth, state),
      ...(entry.grant === 'GA_VocalBroadcastGallimimus' ? [] : cooldownFacts([entry.grant]))],
  }));
  if ([...equipped].some(name => name.startsWith('GA_SparringFlip'))) {
    abilities.push({name:'Sparring flip', control:key.PrimaryAttack, summary:'Attempt to flip your opponent while you are locked together in a spar.'});
  }
  if (grants.Buck?.some(name => name.startsWith('GA_PounceStruggle'))) {
    abilities.push({name:'Buck off a pouncer', control:key.Buck, summary:'When a pouncer latches onto you, buck to wear down its stamina and shake it loose.', facts:cooldownFacts(grants.Buck)});
  }
  return abilities;
}

export function attackInputs(id: string, move: SpeciesAttack): {control?: string; facts: Fact[]} {
  const grants = grantsBySpecies[id];
  if (!grants || !move.abilities?.length) return {facts:[]};
  return {control:boundControl(grants, move.abilities), facts:cooldownFacts(move.abilities)};
}
