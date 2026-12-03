/** Player-facing descriptions for the balance rows and equipped abilities in build 26990233. */
type Move = { name: string; summary: string; unit?: 'tick' | 'impact' };

export const moves: Record<string, Move> = {
  'Damage.Bite': {name:'Bite', summary:'A close-range bite. One successful contact deals the damage shown.'},
  'Damage.AltBite': {name:'Directional bite', summary:'Turn toward the aim direction and bite. One hit uses the directional attack damage.'},
  'Damage.AltBiteSwimming': {name:'Swimming directional bite', summary:'Aim and strike while swimming at the surface.'},
  'Damage.AltBiteUnderwater': {name:'Underwater directional strike', summary:'Aim and strike at a target while submerged.'},
  'Damage.ClawSwipe': {name:'Claw swipe', summary:'Slash a nearby target with the foreclaws.'},
  'Damage.Claw': {name:'Claw strike', summary:'Strike a nearby target with the claws.'},
  'Damage.DirectionalClaw': {name:'Directional claw strike', summary:'Aim a claw strike toward a target on land.'},
  'Damage.DirectionalClawSwimming': {name:'Swimming claw strike', summary:'Aim a claw strike while swimming. This has its own damage value.'},
  'Damage.DirFront': {name:'Front strike', summary:'Strike toward the front with the directional attack.'},
  'Damage.DirTail': {name:'Rear strike', summary:'Attack a target on the tail side using the rear directional strike.'},
  'Damage.AltBiteFront': {name:'Directional strike · front', summary:'Use the forward-facing attack while on all fours.'},
  'Damage.AltBiteSide': {name:'Directional strike · side', summary:'Strike out to the side while on all fours.'},
  'Damage.AltBite135': {name:'Directional strike · rear diagonal', summary:'Strike back at an angle. The game has a separate damage value for the 135° variant.'},
  'Damage.AltBiteBack': {name:'Directional strike · rear', summary:'Use the rear-facing attack while on all fours.'},
  'Damage.AltBiteBiped': {name:'Bipedal directional strike', summary:'Rear up onto two legs and use the directional attack in that stance.'},
  'Damage.Kick': {name:'Kick', summary:'Strike a nearby target with a hind leg.'},
  'Damage.Tail': {name:'Tail strike', summary:'Swing the tail into a nearby target.'},
  'Damage.PowerSwing': {name:'Power swing', summary:'Commit to a heavy tail swing. Use the running entry for a moving power attack at a run.'},
  'Damage.PowerSwingRunning': {name:'Running power swing', summary:'Deliver the heavy tail swing while running. One connecting swing counts as one hit.'},
  'Damage.DefensiveStanceAttack': {name:'Defensive stance strike', summary:'Attack from the defensive stance with the spiked tail.'},
  'Damage.ShoulderCheck': {name:'Shoulder check', summary:'Hit a nearby target with the shoulder.'},
  'Damage.Lunge': {name:'Lunge', summary:'Surge forward to seize prey. This value covers the initial contact. Holding or drowning prey can affect the outcome separately.'},
  'Damage.Stagger': {name:'Charge · stagger', summary:'Ram a target while charging. Use this impact when the collision staggers the target.'},
  'Damage.Knockdown': {name:'Charge · knockdown', summary:'Ram a target while charging. Use this impact when the collision knocks the target down.'},
  'Damage.Flip': {name:'Flip', summary:'Lift and flip an opponent with the horns. This is the contact damage for the flip.'},
  'Damage.SprintFlip': {name:'Sprinting flip', summary:'Catch an opponent on the horns while sprinting and try to flip it.'},
  'Damage.FlipKnockdown': {name:'Flip · knockdown', summary:'Choose this damage outcome when a standing horn flip knocks the target down.'},
  'Damage.SprintFlipKnockdown': {name:'Sprinting flip · knockdown', summary:'Choose this outcome when a sprinting horn flip knocks the target down.'},
  'Damage.ThrashKnockdown': {name:'Horn thrash · knockdown', summary:'A horn thrash with a knockdown outcome has its own contact damage.'},
  'Damage.Engage': {name:'Sparring engagement', summary:'Make contact to engage an opponent in a horn lock. Damage is for the engagement.'},
  'Damage.Thrash': {name:'Horn thrash', summary:'Thrash the horns against a nearby opponent. The displayed value is for one damaging contact.'},
  'Damage.DropStagger': {name:'Drop attack · stagger', summary:'Drop onto prey from above. Use this outcome when the landing staggers the target.'},
  'Damage.DropKnockdown': {name:'Drop attack · knockdown', summary:'Drop onto prey from above. Use this outcome when the landing knocks the target down.'},
  'Spit.Damage': {name:'Blinding spit', summary:'Spit a projectile toward the target’s face to impair its vision. The number covers direct projectile damage.'},
  'Damage.StompFirst': {name:'Stomp · first impact', summary:'The first damaging impact of the stomp. The second impact has its own damage value.', unit:'impact'},
  'Damage.StompSecond': {name:'Stomp · second impact', summary:'The follow-up impact of the stomp if it also connects.', unit:'impact'},
  'Damage.Box': {name:'Box', summary:'Strike with the forelimbs while upright.'},
  'Damage.Shove': {name:'Shove', summary:'Push into a nearby opponent with the body.'},
  'Damage.ForwardSprintShove': {name:'Sprinting shove', summary:'Drive forward into an opponent while sprinting.'},
  'Damage.StampStationary': {name:'Standing stamp', summary:'Stamp down on a target underfoot while stationary.'},
  'Damage.StampWalking': {name:'Walking stamp', summary:'Stamp down on a target underfoot while walking.'},
  'Damage.StampTrotting': {name:'Trotting stamp', summary:'Stamp down on a target underfoot while trotting.'},
  'Damage.StampSprinting': {name:'Sprinting stamp', summary:'Stamp down on a target underfoot while sprinting.'},
  'Damage.Pounce.LatchDismount': {name:'Pounce · dismount', summary:'Deal damage as you release a latched target. This is one dismount.'},
  'Damage.Pounce.LatchLoop': {name:'Pounce · latched', summary:'Stay attached after a pounce. Each time the latch deals damage counts as one tick.', unit:'tick'},
  'Damage.Pounce.PinLoop': {name:'Pounce · pinned', summary:'Hold a target down after a pounce. Each time the pin deals damage counts as one tick.', unit:'tick'},
  'Damage.Pounce.GrappleLoop': {name:'Pounce · grapple', summary:'Grapple with the target after an ambush. Damage repeats while the grapple lasts.', unit:'tick'},
  'Damage.Bite.Latch.Primary': {name:'Pounce · bite (hold LMB)', summary:'Hold left click while latched to bite for direct HP damage. Each successful bite is one hit. Passive latch ticks have their own entry.'},
  'Damage.Bite.Latch.Secondary': {name:'Pounce · bleed (hold RMB)', summary:'Hold right click while latched to open a wound. Each successful bite also deals direct HP damage. Blood loss depends on the wound and the target.'},
  'Damage.Crush': {name:'Crush', summary:'Clamp the jaws around an opponent. The number shows direct HP damage. Fracture buildup is a separate effect.'},
  'Damage.Crush.Pin': {name:'Crush · pin', summary:'Deal damage to the target in the pinned phase of a crush.'},
  'Damage.MuzzleSwing': {name:'Muzzle swing', summary:'Swing the head into a nearby target using the tap attack.'},
  'Damage.DirectionalMuzzleSwing': {name:'Directional muzzle swing', summary:'Aim the head swing toward an opponent.'},
  'Damage.MuzzleSwingHold': {name:'Held muzzle swing', summary:'Use the held version of the muzzle swing for a different impact.'},
};

const hornStrike: Move = {name:'Directional horn strike', summary:'Turn the head and strike toward the aim direction with the horns.'};
export const speciesMoves: Record<string, Record<string, Move>> = {
  allosaurus: {'Damage.ClawSwipe': {name:'Claw swipe',summary:'Hold primary attack while running to step into a swipe with the foreclaws and open a bleeding wound.'}},
  austroraptor: {'Damage.AltBite': {name:'Directional strike', summary:'Aim a close-range strike on land. Surface swimming and underwater strikes have separate entries.'}},
  diabloceratops: {'Damage.AltBite': hornStrike},
  dilophosaurus: {
    'Damage.Bite': {name:'Bite', summary:'Bite the target for direct damage. From 50% growth, qualifying bites can build hallucination. At full hallucination, a clone can attack the target.'},
  },
  gallimimus: {
    'Damage.AltBite': {name:'Directional kick', summary:'Kick toward the aim direction.'},
    'Damage.Kick': {name:'Left kick', summary:'Strike with the left leg. You can also select the right-leg version.'},
  },
  kentrosaurus: {'Damage.Tail':{name:'Directional tail strike', summary:'Aim the spiked tail toward an opponent for a single strike.'}},
  pachycephalosaurus: {'Damage.AltBite':{name:'Directional headbutt',summary:'Swing the domed head toward the aim direction to strike a nearby target.'}},
  tenontosaurus: {'Damage.Tail':{name:'Tail slam',summary:'Bring the tail down on a target behind you.'}, 'Damage.Claw':{name:'Directional claw strike',summary:'Aim a foreclaw strike at a nearby target.'}},
  triceratops: {'Damage.AltBite': hornStrike},
  troodon: {'Damage.Pounce.PinLoop':{name:'Venom pounce · pinned',summary:'Pounce and pin prey. This value covers one direct pin tick. Venom progression is a separate effect.',unit:'tick'}},
  tyrannosaurus: {
    'Damage.Flip':{name:'Jaw flip',summary:'Use the jaws to flip an opponent. The value is the direct damage of the flip.'},
    'Damage.Crush':{name:'Crush',summary:'Hold primary attack to lunge and clamp down. A crush can fracture its target, pin smaller or wounded prey, or stagger a similarly sized opponent.'},
  },
};

// These equipped variants reuse another move's verified direct damage row.
type Variant = Move & {ability:string; row:string};
export const variants: Record<string, Variant[]> = {
  allosaurus: [
    {name:'Swimming directional bite',summary:'Turn and bite while swimming. It uses the same damage row as the land directional bite.',ability:'GA_DirectionalAllosaurusBiteSwimming',row:'Damage.AltBite'},
    {name:'Muscle spasm bite',summary:'A bite triggered by a muscle spasm. The game assigns this attack its own wound strength.',ability:'GA_Bite_AlloSpasm',row:'Damage.Bite'},
  ],
  beipiosaurus: [
    {name:'Swimming bite',summary:'Bite a nearby target while swimming.',ability:'GA_BiteBeipiSwimming',row:'Damage.Bite'},
    {name:'Swimming claw attack',summary:'Strike with the foreclaws while swimming. The aimed swimming strike has its own damage entry.',ability:'GA_BeipiaosaurusClawSwimming',row:'Damage.Claw'},
  ],
  ceratosaurus: [
    {name:'Swimming directional bite',summary:'Turn and bite at the surface. The swimming and land variants use the same damage row.',ability:'GA_DirectionalCeratosaurusBiteSwimming',row:'Damage.AltBite'},
  ],
  gallimimus:[{name:'Right kick',summary:'Strike with the right leg. This variant uses the left kick’s settings with the striking leg reversed.',ability:'GA_GallimimusKickRight',row:'Damage.Kick'}],
  maiasaura:[{name:'Crouched bite',summary:'Bite from a crouch. This attack has a zero bleed chance.',ability:'GA_Bite_Crouched_NoBleed',row:'Damage.Bite'}],
  oviraptor:[{name:'Evasive strike',summary:'Dart in a chosen direction. The damaging contact uses the directional attack row.',ability:'GA_OviraptorEvade',row:'Damage.AltBite'}],
  pteranodon:[{name:'Flying bite',summary:'Strike with the beak while airborne. The flying ability uses the base bite row.',ability:'GA_BiteFlying_NoBleed',row:'Damage.Bite'}],
  tyrannosaurus:[
    {name:'Muscle spasm bite',summary:'A bite triggered by a muscle spasm. This is the direct damage of a single bite.',ability:'GA_BiteTyrannosaurus_Spasm',row:'Damage.Bite'},
  ],
};
