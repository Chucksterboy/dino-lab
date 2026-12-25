/** Player-facing descriptions for the balance rows and equipped abilities in build 27525491. */
import sharpening from './raw/native-claw-sharpening.json';

type Move = { name: string; summary: string; unit?: 'tick' | 'impact' };

export const moves: Record<string, Move> = {
  'Damage.Bite': {name:'Bite', summary:'Bite a target at close range.'},
  'Damage.AltBite': {name:'Directional bite', summary:'Turn and bite where you aim.'},
  'Damage.AltBiteSwimming': {name:'Swimming directional bite', summary:'Aim and bite at the surface.'},
  'Damage.AltBiteUnderwater': {name:'Underwater directional strike', summary:'Aim and strike at a target while submerged.'},
  'Damage.ClawSwipe': {name:'Claw swipe', summary:'Slash a nearby target with the foreclaws.'},
  'Damage.Claw': {name:'Claw strike', summary:'Strike a nearby target with the claws.'},
  'Damage.DirectionalClaw': {name:'Directional claw strike', summary:'Aim a claw strike toward a target on land.'},
  'Damage.DirectionalClawSwimming': {name:'Swimming claw strike', summary:'Aim a claw strike while swimming.'},
  'Damage.DirFront': {name:'Front strike', summary:'Strike directly ahead.'},
  'Damage.DirTail': {name:'Rear strike', summary:'Hit a target behind you.'},
  'Damage.AltBiteFront': {name:'Forward strike', summary:'Strike ahead on all fours.'},
  'Damage.AltBiteSide': {name:'Side strike', summary:'Strike to the side on all fours.'},
  'Damage.AltBite135': {name:'Diagonal strike', summary:'Strike back at a 135° angle.'},
  'Damage.AltBiteBack': {name:'Backward strike', summary:'Strike behind you on all fours.'},
  'Damage.AltBiteBiped': {name:'Bipedal directional strike', summary:'Rear up on two legs and strike where you aim.'},
  'Damage.Kick': {name:'Kick', summary:'Strike a nearby target with a hind leg.'},
  'Damage.Tail': {name:'Tail strike', summary:'Swing the tail into a nearby target.'},
  'Damage.PowerSwing': {name:'Power swing', summary:'Swing your tail hard from a standstill.'},
  'Damage.PowerSwingRunning': {name:'Running power swing', summary:'Swing your tail hard while running.'},
  'Damage.DefensiveStanceAttack': {name:'Defensive stance strike', summary:'Attack from the defensive stance with the spiked tail.'},
  'Damage.ShoulderCheck': {name:'Shoulder check', summary:'Hit a nearby target with the shoulder.'},
  'Damage.Lunge': {name:'Lunge', summary:'Surge forward to grab prey. Damage covers the initial grab only, before holding or drowning prey.'},
  'Damage.Stagger': {name:'Staggering charge', summary:'Ram the target hard enough to stagger it.'},
  'Damage.Knockdown': {name:'Knockdown charge', summary:'Ram the target to the ground.'},
  'Damage.Flip': {name:'Flip', summary:'Lift and flip an opponent with your horns.'},
  'Damage.SprintFlip': {name:'Sprinting flip', summary:'Catch an opponent on the horns while sprinting and try to flip it.'},
  'Damage.FlipKnockdown': {name:'Flip with knockdown', summary:'Flip the target to the ground from a standstill.'},
  'Damage.SprintFlipKnockdown': {name:'Sprinting flip with knockdown', summary:'Knock the target down with a running horn flip.'},
  'Damage.ThrashKnockdown': {name:'Horn thrash with knockdown', summary:'Knock the target down with a sweep of your horns.'},
  'Damage.Engage': {name:'Horn lock', summary:'Lock horns with a rival. Damage applies on first contact.'},
  'Damage.Thrash': {name:'Horn thrash', summary:'Swing your horns at a nearby opponent.'},
  'Damage.DropStagger': {name:'Staggering drop', summary:'Land on prey from above and stagger it.'},
  'Damage.DropKnockdown': {name:'Knockdown drop', summary:'Land on prey from above and knock it down.'},
  'Spit.Damage': {name:'Blinding spit', summary:'Spit at the target’s face to impair its vision.'},
  'Damage.StompFirst': {name:'First stomp impact', summary:'Damage when the stomp first connects.', unit:'impact'},
  'Damage.StompSecond': {name:'Second stomp impact', summary:'Extra damage if the follow-up impact connects.', unit:'impact'},
  'Damage.Box': {name:'Box', summary:'Strike with the forelimbs while upright, even with no stamina left.'},
  'Damage.Shove': {name:'Shove', summary:'Push into a nearby opponent with the body.'},
  'Damage.ForwardSprintShove': {name:'Sprinting shove', summary:'Drive forward into an opponent while sprinting.'},
  'Damage.StampStationary': {name:'Standing stamp', summary:'Stamp down on a target underfoot while stationary.'},
  'Damage.StampWalking': {name:'Walking stamp', summary:'Stamp down on a target underfoot while walking.'},
  'Damage.StampTrotting': {name:'Trotting stamp', summary:'Stamp down on a target underfoot while trotting.'},
  'Damage.StampSprinting': {name:'Sprinting stamp', summary:'Stamp down on a target underfoot while sprinting.'},
  'Damage.Pounce.LatchDismount': {name:'Pounce dismount', summary:'Deal damage as you let go of your target.'},
  'Damage.Pounce.LatchLoop': {name:'Latched pounce', summary:'Deal repeated damage while latched onto prey.', unit:'tick'},
  'Damage.Pounce.PinLoop': {name:'Pinned pounce', summary:'Deal repeated damage while holding prey down.', unit:'tick'},
  'Damage.Pounce.GrappleLoop': {name:'Pounce grapple', summary:'Deal repeated damage while grappling after an ambush.', unit:'tick'},
  'Damage.Bite.Latch.Primary': {name:'Pounce bite (hold LMB)', summary:'Hold left click while latched to bite. Each bite deals direct damage in addition to latch ticks.'},
  'Damage.Bite.Latch.Secondary': {name:'Pounce bleed (hold RMB)', summary:'Hold right click while latched to open a wound. Each bite also deals direct damage. Blood loss depends on the wound and the target.'},
  'Damage.Crush': {name:'Crush', summary:'Clamp your jaws around an opponent. Fracture buildup is separate from direct damage.'},
  'Damage.Crush.Pin': {name:'Crush and pin', summary:'Damage while the target is pinned in your jaws.'},
  'Damage.MuzzleSwing': {name:'Muzzle swing', summary:'Tap to swing your head at a nearby target.'},
  'Damage.DirectionalMuzzleSwing': {name:'Directional muzzle swing', summary:'Aim the head swing toward an opponent.'},
  'Damage.MuzzleSwingHold': {name:'Held muzzle swing', summary:'Hold the attack to change the impact of your head swing.'},
};

const hornStrike: Move = {name:'Directional horn strike', summary:'Strike with your horns where you aim.'};
export const speciesMoves: Record<string, Record<string, Move & {ability?: string}>> = {
  allosaurus: {
    'Damage.AltBite': {name:'Directional bite',summary:'Turn and bite where you aim on land.',ability:'GA_DirectionalAllosaurusBite'},
    'Damage.ClawSwipe': {name:'Claw swipe',summary:'Hold primary attack for 0.2 seconds while running to step into a swipe with the foreclaws and open a bleeding wound.'},
  },
  austroraptor: {'Damage.AltBite': {name:'Directional strike', summary:'Aim a close-range strike on land.'}},
  baryonyx: {
    'Damage.DirectionalSwimming': {name:'Swimming bite', summary:'Bite at the surface. Sharpening only affects the underwater strike.', ability:'GA_DirectionalBaryonyxBiteSwimming'},
    'Damage.DefensivePrimary': {name:'Defensive strike', summary:'Press LMB in defensive stance to strike where you aim.'},
    'Damage.DefensiveCounter': {name:'Defensive counter', summary:'Counter an incoming attack from defensive stance.'},
    'Damage.DefensiveLunge': {name:'Defensive lunge', summary:'Press RMB in defensive stance to lunge forward on land.'},
    'Damage.Lunge': {name:'Water lunge', summary:'Press RMB in water to surge forward and hit prey without pinning it.'},
  },
  ceratosaurus: {
    'Damage.Bite': {name:'Bite', summary:'Bite at close range. With bile available, the bite transfers bacteria that can make prey vomit.'},
    'Damage.AltBite': {name:'Directional bite', summary:'Turn and bite where you aim. This transfers bacteria without the charge bonus.',ability:'GA_DirectionalCeratosaurusBite'},
  },
  diabloceratops: {'Damage.AltBite': hornStrike},
  dilophosaurus: {
    'Damage.Bite': {name:'Bite', summary:'From 50% growth, bites can cause hallucinations. At stage 3, you can send a clone to attack.'},
  },
  gallimimus: {
    'Damage.AltBite': {name:'Directional kick', summary:'Kick where you aim.'},
    'Damage.Kick': {name:'Left kick', summary:'Strike with your left leg.'},
  },
  kentrosaurus: {
    'Damage.Tail':{name:'Directional tail strike', summary:'Aim the spiked tail toward an opponent for a single strike.'},
    'Damage.ShoulderCheck':{name:'Shoulder check',summary:'Hit with your shoulder to interrupt a nearby target. The base stamina cost is 2%.'},
  },
  oviraptor: {'Damage.AltBite': {name:'Directional bite',summary:'Turn and bite where you aim.',ability:'GA_DirectionalOviraptorBite'}},
  pachycephalosaurus: {'Damage.AltBite':{name:'Directional headbutt', summary:'Swing your domed head at a nearby target.'}},
  pteranodon: {'Damage.EvadeAttack':{name:'Evasive strike', summary:'Use LMB during an evasive maneuver to strike your target.'}},
  tenontosaurus: {
    'Damage.Kick':{name:'Kick',summary:'Kick behind you with your hind legs. A kick can cause a fracture. A tail slam has a longer cooldown and can knock down heavier targets.'},
    'Damage.Tail':{name:'Tail slam',summary:'Bring your tail down behind you from a standstill. Use Alt + RMB to select the tail directly.'},
    'Damage.Claw':{name:'Directional claw strike',summary:'Aim a foreclaw strike at a nearby target.'},
  },
  triceratops: {'Damage.AltBite': hornStrike},
  troodon: {'Damage.Pounce.PinLoop':{name:'Pinned venom pounce', summary:'Deal repeated damage while holding prey down. Venom buildup is separate.',unit:'tick'}},
  tyrannosaurus: {
    'Damage.Flip':{name:'Jaw flip', summary:'Flip an opponent with your jaws.'},
    'Damage.Crush':{name:'Crush',summary:'Hold primary attack to lunge and clamp down within 55° of the camera center. A crush can fracture its target, pin smaller or wounded prey, or stagger a similarly sized opponent.'},
  },
};

// These equipped variants reuse another move's verified direct damage row.
type Variant = Move & {ability:string; row:string};
export const variants: Record<string, Variant[]> = {
  allosaurus: [
    {name:'Swimming directional bite', summary:'Turn and bite at the surface for the same damage as a directional bite on land.',ability:'GA_DirectionalAllosaurusBiteSwimming',row:'Damage.AltBite'},
    {name:'Muscle spasm bite', summary:'A muscle spasm triggers a bite with its own wound strength.',ability:'GA_Bite_AlloSpasm',row:'Damage.Bite'},
  ],
  baryonyx: [
    {name:'Underwater strike', summary:'Strike while submerged. Sharpened claws boost direct damage while wound strength stays the same.', ability:sharpening.ability, row:'Damage.DirectionalSwimming'},
  ],
  beipiosaurus: [
    {name:'Swimming bite',summary:'Bite a nearby target while swimming.',ability:'GA_BiteBeipiSwimming',row:'Damage.Bite'},
    {name:'Swimming claw attack', summary:'Swipe with your foreclaws while swimming.',ability:'GA_BeipiaosaurusClawSwimming',row:'Damage.Claw'},
  ],
  ceratosaurus: [
    {name:'Swimming directional bite', summary:'Turn and bite at the surface for the same damage as a directional bite on land.',ability:'GA_DirectionalCeratosaurusBiteSwimming',row:'Damage.AltBite'},
  ],
  gallimimus:[{name:'Right kick', summary:'Strike with your right leg.',ability:'GA_GallimimusKickRight',row:'Damage.Kick'}],
  maiasaura:[{name:'Crouched bite', summary:'Bite from a crouch without causing bleeding.',ability:'GA_Bite_Crouched_NoBleed',row:'Damage.Bite'}],
  oviraptor:[{name:'Evasive strike', summary:'Dart in the direction you aim and strike on contact.',ability:'GA_OviraptorEvade',row:'Damage.AltBite'}],
  pteranodon:[{name:'Flying bite', summary:'Strike with your beak in flight.',ability:'GA_BiteFlying_NoBleed',row:'Damage.Bite'}],
  tyrannosaurus:[
    {name:'Muscle spasm bite', summary:'A muscle spasm triggers a bite.',ability:'GA_BiteTyrannosaurus_Spasm',row:'Damage.Bite'},
  ],
};
