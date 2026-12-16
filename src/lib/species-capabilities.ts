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
    summary:'Start running from a crouch. Press Jump once you’re moving over 10% faster than a trot. The boost lasts up to 15 seconds and ends if you’re knocked down. A leg fracture, stun, grapple or spar prevents it.'},
  {grant:'GA_Ambush', name:'Ambush pounce', control:'Hold RMB, then release',
    summary:'Aim and release to leap at prey. You can latch on, grapple or pin it.'},
  {grant:'GA_AustroPounce', name:'Pounce and latch',
    summary:'Latch onto larger prey and shift position, or pin smaller prey.'},
  {grant:'GA_SpearAttack', name:'Spearing strike', control:'LMB in spearing stance',
    summary:'Strike at highlighted prey with your snout or beak while in the spearing stance.'},
  {grant:'GA_Pounce', name:'Pounce and latch',
    summary:'Leap onto prey to latch or pin. While latched, hold LMB to bite or RMB to cause bleeding.'},
  {grant:'GA_PounceVenom', name:'Envenomating pounce',
    summary:'From 50% growth, time your pounces to build venom. Each stage makes the next pounce hit harder.'},
  {grant:'GA_HallucinationSpawn', name:'Hallucination venom',
    summary:'From 50% growth, bites can cause hallucinations. At stage 3, use your secondary attack to send a clone to bite the target.'},
  {grant:'GA_Throw', name:'Throw after crush',
    summary:'Once you have prey in your jaws, aim and use your secondary attack to throw it.'},
  {grant:'GA_ChargeHeadbutt', name:'Charged headbutt', control:'Hold RMB and press LMB',
    summary:'Charge from a standstill or while running. Charge time and the size difference determine whether the target staggers or falls.'},
  {grant:'GA_CeratoMouth', name:'Charged bite', control:'Hold RMB, then release',
    summary:'Hold the jaws open to charge, then release a heavier bite. Ceratosaurus bites transfer bacteria to susceptible prey and can make them vomit.'},
  {grant:'GA_VocalThreatenCeratoAuto', name:'Carcass defense', control:'Near a carcass',
    summary:'Guard a carcass to take less damage. You’ll chuff when a rival approaches. The size difference determines the reduction.',
    facts:[{label:'Incoming damage reduction',value:'25% or 50%'}]},
  {grant:'GA_HeadButt', name:'Ramming headbutt', control:'Tap or hold RMB',
    summary:'Tap for a quick ram or hold for a harder hit. A head fracture cuts impact by 25%. Fracturing a target requires an impact of at least 5% of its maximum HP. Impact values exclude hit location and mutations.'},
  {grant:'GA_DryosaurusEvade', name:'Directional dodge',
    summary:'Dart to one side to evade an incoming hit. A leg fracture prevents this move.'},
  {grant:'GA_VocalBroadcastGallimimus', name:'Mobilize',
    summary:'Call while running with other Gallimimus to speed up the flock. Growth scales the speed bonus.',
    facts:[{label:'Base sprint bonus',value:'+14.4 km/h'}, {label:'Boost duration',value:'3 s'}, {label:'Mobilize cooldown',value:'3 s'}]},
  {grant:'GA_WaterSense', name:'Water sense',
    summary:'Use scent in the water to detect nearby disturbances and line up a lunge on moving prey.'},
  {grant:'TIGameplayAbilityTryWaterLatch', name:'Underwater latch',
    summary:'Use crouch near a suitable underwater surface to cling in place and interrupt your swim.'},
  {grant:'GA_ClimberAim', name:'Climbing leap', control:`Aim with ${key.SecondaryAttack}, jump with ${key.Jump}`,
    summary:'Aim for a climbable surface to reposition above a threat or prey. Use Jump to spring away from your perch.'},
  {grant:'TIGameplayAbilityReleaseLatch', name:'Drop from perch',
    summary:'Release your grip to drop from a climbable surface without aiming a leap.'},
  {grant:'GA_StartFlight', name:'Aerial evasion', control:`Double-tap ${key.Crouch}, brake with ${key.AirBrake}`,
    summary:'Roll into a dive. Brake while steering for a slower, tighter turn.'},
  {grant:'GA_PowerSwingChargeTail', name:'Charge a tail swing', control:'Hold RMB',
    summary:'Press primary attack to swing your tail. Damage depends on whether you’re standing or running.'},
  {grant:'GA_DefenseStance', name:'Defensive stance',
    summary:'Brace with your spikes toward the threat. The stance improves stability and lets you retaliate with a defensive tail strike.'},
  {grant:'TIGameplayAbilityToggleSparring', name:'Sparring stance',
    summary:'Enter the sparring stance to face a rival and engage with your horns. Use crouch again to leave the stance.'},
  {grant:'GA_Block', name:'Block',
    summary:'Brace to block during a spar. A successful block can stop the opponent’s attack and give you an opening to counter.'},
  {grant:'GA_Block_LockedOnly', name:'Block in a lock',
    summary:'Use secondary attack while locked with an opponent to block its next sparring move.'},
  {grant:'TIGameplayAbilitySparringSidestep', name:'Sparring sidestep',
    summary:'Press Jump to sidestep during a spar.'},
  {grant:'GA_SparPushCancel', name:'Cancel a sparring push',
    summary:'Use your primary attack to stop pushing.'},
  {grant:'GA_ImpalePickUp', name:'Impale and carry', control:'On a successful impale',
    summary:'Carry prey that gets caught on your horns or spikes.'},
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
