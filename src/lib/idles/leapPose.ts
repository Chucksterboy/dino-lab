import { deg, ramp, solveLeg, type LegRig, type Point } from './stridePose';

const { sin, cos, PI } = Math;

export const dryo: LegRig = {
  hip:[656,401], knee:[609,527], hock:[655,708], ankle:[608,802],
  soleOrigin:[608,802], toe:[507,844], femur:144, shin:188, metatarsus:106,
};
export const pachy: LegRig = {
  hip:[928,340], knee:[936,498], hock:[1018,677], ankle:[1017,750],
  soleOrigin:[1017,750], toe:[901,831], femur:175, shin:207, metatarsus:84,
};
export const tenonto: LegRig = {
  hip:[541,350], knee:[504,470], hock:[555,578], ankle:[536,630],
  soleOrigin:[536,630], toe:[466,660], femur:135, shin:126, metatarsus:57,
};

// A planted sole is an independent anchor. The hip can travel and compress
// without either foot sliding with the body.
function plant(rig: LegRig, hip: Point, x: number, floor: number, lean: number,
  lift: number, pitch: number) {
  const y = floor + rig.ankle[1] - rig.toe[1] - lift;
  const hock: Point = [x + rig.metatarsus*sin(lean*deg), y - rig.metatarsus*cos(lean*deg)];
  return solveLeg(rig,hip,hock,[x,y],pitch*deg,floor,lift);
}

function arc(start: number, end: number, time: number) {
  const t = Math.min(1,Math.max(0,(time-start)/(end-start)));
  return 4*t*(1-t);
}

export function dryoPose(t: number) {
  const cycle = 2*PI*t;
  const glance = ramp(.03,.095,t) - ramp(.37,.45,t);
  const first = arc(.2,.337,t);
  const second = arc(.5,.65,t);
  const rise = 103*first + 124*second;
  const brace = ramp(.115,.17,t) - ramp(.17,.2,t) + ramp(.45,.482,t) - ramp(.482,.50,t);
  const land = ramp(.337,.374,t) - ramp(.374,.427,t) + ramp(.65,.692,t) - ramp(.692,.775,t);
  const side = 104*ramp(.2,.337,t) - 197*ramp(.5,.65,t);
  const x = 656 + side + 93*ramp(.73,.937,t) + 13*brace - 17*land;
  const y = 404 + 52*brace - rise + 49*land + 4*sin(cycle*3);
  const pitch = -6*first - 8*second + 4*brace - 3.5*land + .75*sin(cycle*2);
  const air = first + second;
  function foot(far: boolean) {
    const step = ramp(.749,.86,t-(far ? .086 : 0));
    const pickUp = sin(PI*step);
    const ground = far ? 829 : 844;
    const fx = (far ? 743 : 609) + side + 93*step + (far ? 42 : -32)*first
      + (far ? -116 : 73)*second;
    return plant(dryo,[x + (far ? 21 : 0),y],fx,ground,
      (far ? 1 : 23) + 16*air - 8*land, rise + (far ? 47 : 70)*air + 43*pickUp,
      -(far ? 14 : 26)*air - 11*pickUp);
  }
  return { x,y,pitch,cycle,glance,air,brace,land,near:foot(false),far:foot(true) };
}

export function pachyPose(t: number) {
  const cycle = 2*PI*t;
  const gather = ramp(.11,.29,t) - ramp(.328,.385,t);
  const lower = ramp(.11,.27,t) - ramp(.49,.68,t);
  const rush = ramp(.326,.381,t) - ramp(.523,.812,t);
  const hit = arc(.381,.446,t);
  const x = 928 + 82*gather - 119*rush + 36*hit;
  const y = 350 + 48*gather + 18*lower - 10*rush + 21*hit + 5*sin(cycle*3);
  const pitch = -10*lower - 3.8*rush + 2*hit + .85*sin(cycle*2);
  function foot(far: boolean) {
    const step = ramp(far ? .333 : .395,far ? .41 : .487,t);
    const reset = ramp(far ? .53 : .684,far ? .657 : .82,t);
    const pickUp = sin(PI*step) + sin(PI*reset);
    const fx = (far ? 815 : 1020) - (far ? 169 : 110)*(step - reset);
    return plant(pachy,[x + (far ? -17 : 0),y],fx,far ? 820 : 832,
      (far ? 22 : -7) - 17*rush + 12*pickUp, 58*pickUp, -16*pickUp);
  }
  return { x,y,pitch,cycle,lower,gather,rush,hit,near:foot(false),far:foot(true) };
}

export function rotateAbout([x,y]: Point, [cx,cy]: Point, angle: number): Point {
  const c = cos(angle*deg), s = sin(angle*deg);
  return [cx + (x-cx)*c - (y-cy)*s, cy + (x-cx)*s + (y-cy)*c];
}

export function tenontoPose(t: number) {
  const cycle = 2*PI*t;
  const load = ramp(.108,.21,t) - ramp(.213,.303,t);
  const rear = ramp(.228,.316,t) - ramp(.452,.554,t);
  const settle = ramp(.554,.59,t) - ramp(.59,.694,t);
  const kick = ramp(.303,.347,t) - ramp(.399,.493,t);
  const pitch = 4.1*load - 17*rear - 3*kick + 3*settle + .75*sin(2*cycle);
  // During the kick the shoulders take the weight. Rotate the pelvis about the
  // loaded shoulder, then solve the forelimbs back down to the planted hands.
  const shoulder: Point = [275 - 26*rear + 16*load,439 + 17*load + 21*rear + 12*settle];
  function bodyPoint(point: Point): Point {
    const [x,y] = rotateAbout(point,[275,439],pitch);
    return [x + shoulder[0]-275,y + shoulder[1]-439];
  }
  const [x,y] = bodyPoint(tenonto.hip);
  function foot(far: boolean) {
    const hip = far ? bodyPoint([587,349]) : [x,y] as Point;
    const ground = far ? 652 : 660;
    const start = far ? 681 : 536;
    const timing = t - (far ? .012 : 0);
    const reach = ramp(.303,.347,timing) - ramp(.399,.493,timing);
    const angle = (far ? 88 : 110) - 34*rear - (far ? 42 : 87)*reach;
    const length = tenonto.metatarsus;
    const hx = start - length*cos((far ? 88 : 110)*deg);
    const hy = ground - 30 - length*sin((far ? 88 : 110)*deg);
    const hock: Point = [
      hx + rear*(hip[0] + (far ? 76 : 17) - hx) + (far ? 132 : 222)*reach,
      hy + rear*(hip[1] + 159 - hy) - (far ? 35 : 98)*reach,
    ];
    const ankle: Point = [hock[0]+length*cos(angle*deg),hock[1]+length*sin(angle*deg)];
    return solveLeg(tenonto,hip,hock,ankle,(-19*rear - 97*reach)*deg,
      ground,Math.max(0,ground-30-ankle[1]));
  }
  return { x,y,pitch,cycle,shoulder,load,rear,kick,settle,near:foot(false),far:foot(true) };
}
