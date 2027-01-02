import { beat, contactArc, wave, type Point } from './portraitRig';

// Angles are local to each joint. Distances use the portrait's 360 by 190 grid.
// Foot targets remain in world space so the hips can shift over planted feet.
export type Step = [forward: number, lift: number, roll: number];
export type Action = {
  x: number; y: number; pitch: number;
  neck: number; jaw: number; turn: number;
  far: number; near: number;
  tail: number; tip: number;
  left?: Step; right?: Step;
  blink?: number;
  echo?: number;
};

// The far arm leads the first rake. A weight transfer to the front foot
// frees the near hand, with the head and tail following the second swipe.
function allosaurus(t:number,p:number):Action {
  const watch = beat(t,.3,.78,1.35,1.86), draw = beat(t,1.46,2.3,2.36,2.74);
  const rake = beat(t,2.29,2.55,2.61,3.04), rake2 = beat(t,2.72,2.97,3.08,3.69);
  const drive = beat(t,2.34,2.84,3.12,4.29), call = beat(t,4.14,4.97,5.68,6.99);
  const step = beat(t,1.77,2.36,4.09,4.84);
  const lift = contactArc((t-1.77)/.59) + contactArc((t-4.09)/.75);
  return {
    x:6*draw-11*drive+3*call, y:1.6*wave(2*p)+5*draw+7*drive-2*call,
    pitch:-7*drive+4*call, neck:6*watch-8*draw-6*drive+10*call+2*wave(3*p),
    turn:.14*watch+.1*call, jaw:6*drive+21*beat(t,4.49,4.89,5.51,6.3)*(1+.05*wave(17*p)),
    far:-11*draw+61*rake-9*rake2+6*call, near:-17*rake+57*rake2+15*call,
    tail:4*wave(p)-4*drive-7*call, tip:5*wave(2*p-.18)+10*rake2,
    left:[-14*step,8*lift,-8*lift], blink:beat(t,3.68,3.74,3.78,3.87),
  };
}

// Successive claw passes use a quick cutting stroke and a longer retrieval.
export const scratches = [1.48,2.46,3.55];
function baryonyx(t:number,p:number):Action {
  const lean = beat(t,.14,1.3,4.39,5.33), check = beat(t,5.27,5.95,6.45,7.77);
  let reach=0, pull=0;
  for(const at of scratches) {
    reach+=beat(t,at-.57,at,at+.06,at+.39);
    pull+=beat(t,at+.04,at+.38,at+.44,at+.74);
  }
  return {
    x:-6*lean-2*pull, y:2*wave(2*p)+3*lean+3*pull, pitch:-3*lean-2*pull,
    neck:-12*lean+5*reach+4*check, turn:.2*check, jaw:4*pull,
    far:18*lean+8*reach, near:14*lean+44*reach-19*pull,
    tail:3*wave(2*p)-3*lean, tip:3*wave(3*p-.18)+4*reach-4*pull,
    blink:beat(t,4.73,4.8,4.82,4.91),
  };
}

// The horn points up the second time the animal catches the scent.
// The head turns back down as the jaw opens for a short, rough huff.
function ceratosaurus(t:number,p:number):Action {
  const trail = beat(t,.24,1.12,1.59,2.43), scent = beat(t,1.85,2.76,4.45,5.34);
  const sniff = beat(t,2.64,2.93,3.06,3.31)+1.42*beat(t,3.35,3.72,3.89,4.28);
  const huff = beat(t,4.56,4.95,5.03,5.55), look = beat(t,5.59,6.17,6.57,7.57);
  return {
    x:6*trail-4*scent+7*huff, y:2*wave(3*p)+4*trail-1.6*scent+5*huff,
    pitch:8*trail-3*scent+5*huff, neck:17*trail-4*scent-5*sniff+10*huff-4*look,
    turn:.23*look+.07*trail, jaw:1.7*sniff+18*huff+3*look,
    far:0, near:-16*trail+11*sniff-17*huff, tail:-6*trail+5*wave(2*p)-5*huff,
    tip:7*wave(2*p-.14)-5*sniff, blink:beat(t,4.8,4.9,4.94,5.01),
  };
}

function dilophosaurus(t:number,p:number):Action {
  const crouch = beat(t,.32,1.36,1.85,2.61), rise = beat(t,1.73,2.45,3.09,4.62);
  const cry = beat(t,2.14,2.38,2.78,3.17)+.74*beat(t,3.25,3.44,3.55,3.96);
  const snap = beat(t,4.76,5.1,5.16,5.71);
  return {
    x:5*crouch-10*snap, y:1.5*wave(3*p)+9*crouch-1*rise+6*snap,
    pitch:-5*crouch+6*rise-6*snap, neck:-5*crouch+12*cry-8*snap+4*wave(2*p),
    turn:.15*crouch, jaw:25*cry+13*snap, far:22*crouch-18*cry+29*snap,
    near:-19*crouch+24*cry+30*snap, tail:-6*rise+6*wave(p), tip:9*wave(2*p-.22),
    echo:beat(t,2.38,3.28,3.91,4.98), blink:beat(t,.25,.31,.33,.42),
  };
}

export function moth(p:number):Point {
  return [318+17*wave(p+.3)+8*wave(4*p),65+43*wave(p)+10*wave(3*p-.1)];
}
function troodon(t:number,p:number):Action {
  const [x,y]=moth(p);
  const track=beat(t,.04,.55,2.44,3.25), stand=beat(t,3.19,3.87,4.43,5.44);
  const chirp=beat(t,3.33,3.51,3.55,3.73)+beat(t,3.75,3.92,3.96,4.14)+beat(t,4.16,4.34,4.42,4.63);
  const toe=contactArc((t-1.38)/.56)+contactArc((t-1.98)/.49);
  return {
    x:(x-308)*.24+7*track, y:6*track-1.7*chirp+1.6*wave(4*p),
    pitch:6*track-3*stand, neck:(y-56)*.39-5*chirp, turn:.26*beat(t,2.08,2.42,2.91,3.6),
    jaw:22*chirp, far:14*track-18*chirp, near:-25*track+11*chirp,
    tail:5*wave(2*p)-4*track, tip:10*wave(3*p-.2),
    left:[2*toe,5*toe,-8*toe], blink:beat(t,2.1,2.15,2.18,2.26)+beat(t,4.7,4.74,4.78,4.85),
  };
}
export const actions = {
  allosaurus, baryonyx, ceratosaurus, dilophosaurus, troodon,
};
export type Hunter = keyof typeof actions;
export const actionPeriods:Record<Hunter,number> = {
  allosaurus:7.3, baryonyx:8, ceratosaurus:7.8, dilophosaurus:6.8, troodon:5.6,
};
