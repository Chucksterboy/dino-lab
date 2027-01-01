// All measurements are in the 1600 × 900 coordinate space of the original portraits.
export type Point = [number, number];
export const deg = Math.PI / 180;
const turn = 2 * Math.PI;
const { sin, cos, hypot, sqrt } = Math;

export function ramp(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t*t*(3 - 2*t);
}

export type LegRig = {
  hip: Point; knee: Point; hock: Point; ankle: Point; toe: Point;
  // The foot of Carno in the portrait is foreshortened. Use the planted foot
  // from the other leg as the sole, joining at the same point on the ankle.
  soleOrigin: Point;
  femur: number; shin: number; metatarsus: number;
};
type Gait = LegRig & {
  stance: number; travel: number; lift: number; heelRoll: number;
  reach: number; extension: number; tuck: number;
};

const trot: Gait = {
  hip: [739,436], knee: [610,548], hock: [676,742], ankle: [633,827],
  soleOrigin: [633,827], toe: [509,852],
  femur: 170, shin: 206, metatarsus: 96,
  stance: .555, travel: 334, lift: 58, heelRoll: 14,
  reach: 29, extension: 16, tuck: 10,
};
const walk: Gait = {
  hip: [843,365], knee: [811,509], hock: [865,633], ankle: [831,751],
  soleOrigin: [997,808], toe: [934,871],
  femur: 148, shin: 171, metatarsus: 142,
  stance: .62, travel: 214, lift: 34, heelRoll: 12,
  reach: 23, extension: 3, tuck: 33,
};

export function strideGait(id: string) {
  if (id === 'tyrannosaurus') return trot;
  if (id === 'carnotaurus') return walk;
  throw new Error(`Unknown stride rig: ${id}`);
}

// The ball of the foot tracks a line at ground speed through the entire stance.
// The swing connects the endpoints with the same velocity, so the toes continue
// backwards after push-off and reach ahead of the hip before coming down again.
function trotFootfall(g: Gait, hip: Point, p: number, centre: number, far: boolean) {
  const d = g.stance;
  const swing = Math.max(0, (p - d) / (1 - d));
  const flight = Math.sin(Math.PI * swing);
  const forward = p < d
    ? p/d - .5
    : .5*cos(Math.PI*swing) + (1-d)/d * sin(turn*swing) * (1 - .73*flight*flight) / turn;
  const lift = g.lift * flight*flight * (1 + .34*cos(Math.PI*swing));
  const pitch = -deg * (g.heelRoll * ramp(.58*d, d, p) * (1 - ramp(.29,.84,swing))
    + g.tuck * flight*flight);
  const ground = far ? 836 : 854;
  const soleX = g.soleOrigin[0] - g.toe[0], soleY = g.soleOrigin[1] - g.toe[1];
  const x = centre + g.travel*forward - soleX;
  const y = ground - lift;
  const ankle: Point = [x + soleX*cos(pitch) - soleY*sin(pitch),
    y + soleX*sin(pitch) + soleY*cos(pitch)];
  // Rock forward over the metatarsus, straighten through take-off and fold
  // the lower leg up under the thigh during recovery.
  const lean = deg * (g.reach - (g.reach + g.extension) * ramp(0, d, p)
    + (g.reach + g.extension) * ramp(.07, .62, swing)
    + 16*flight*flight * ramp(.2,.56,swing));
  const hock: Point = [ankle[0] + g.metatarsus*sin(lean), ankle[1] - g.metatarsus*cos(lean)];
  return solveLeg(g,hip,hock,ankle,pitch,ground,lift);
}

// Carno carries the knee forward, with the hock trailing behind.
// Start at the toes and the short upper leg. Solve the two rigid segments in
// between so the hock is free to fold up under the tail on the return stroke.
function digitigradeFootfall(g: Gait, hip: Point, p: number, centre: number, far: boolean) {
  const swing = Math.max(0, (p - g.stance)/(1 - g.stance));
  const speed = (1 - g.stance)/g.stance;
  // Match ground speed at both ends of the swing. The toes trail the body
  // briefly after release and reach ahead just before the next contact.
  const release = .155, catchAt = .89;
  const back = 1 + speed*release/2, front = -speed*(1-catchAt)/2;
  const progress = p < g.stance ? p/g.stance
    : swing < release ? back - speed*(swing-release)**2/(2*release)
    : swing > catchAt ? front + speed*(swing-catchAt)**2/(2*(1-catchAt))
    : back + (front-back)*ramp(release,catchAt,swing);
  const crest = .48;
  const lift = g.lift * ramp(0,crest,swing) * (1-ramp(crest,1,swing));
  const pitch = -deg * (g.heelRoll*ramp(.75*g.stance,g.stance,p)
    + 4*ramp(0,.28,swing)) * (1-ramp(.35,.92,swing));
  const ground = far ? 836 : 854;
  const toeX = centre - 58 + g.travel*(progress-.5);
  const sx = g.soleOrigin[0]-g.toe[0], sy = g.soleOrigin[1]-g.toe[1];
  const ankle: Point = [toeX + sx*cos(pitch) - sy*sin(pitch),
    ground - lift + sx*sin(pitch) + sy*cos(pitch)];

  const flex = deg * (g.reach + (g.extension-g.reach)*ramp(0,g.stance,p)
    + (g.tuck-g.extension)*ramp(.08,.585,swing) + (g.reach-g.tuck)*ramp(.77,1,swing));
  const knee: Point = [hip[0]-g.femur*sin(flex),hip[1]+g.femur*cos(flex)];
  const dx = ankle[0]-knee[0], dy = ankle[1]-knee[1];
  const distance = hypot(dx,dy);
  const along = (distance*distance + g.shin**2 - g.metatarsus**2)/(2*distance);
  const bend = sqrt(Math.max(0,g.shin**2 - along*along));
  const hock: Point = [knee[0] + (along*dx + bend*dy)/distance,
    knee[1] + (along*dy - bend*dx)/distance];
  return { hip, knee, hock, ankle, pitch, ground, lift };
}

// Solve the forward knee from the intersection of the hip and hock circles.
export function solveLeg(g: LegRig, hip: Point, hock: Point, ankle: Point, pitch: number,
  ground: number, lift: number) {
  const dx = hock[0] - hip[0], dy = hock[1] - hip[1];
  const distance = hypot(dx,dy);
  const along = (distance*distance + g.femur**2 - g.shin**2) / (2*distance);
  const bend = sqrt(Math.max(0, g.femur**2 - along*along));
  const knee: Point = [hip[0] + (along*dx - bend*dy)/distance,
    hip[1] + (along*dy + bend*dx)/distance];
  return { hip, knee, hock, ankle, pitch, ground, lift };
}

export function stridePose(g: Gait, phase: number) {
  const cycle = phase * turn;
  const step = g === trot ? 5*phase : 3*phase;
  const roll = turn*step;
  const compression = cos(2*roll - turn*g.stance);
  const pelvicTwist = sin(roll - Math.PI*g.stance);
  const x = g.hip[0] + (g === walk ? 8 : 0);
  // At walking speed the pelvis rises over the planted foot and drops as
  // the weight transfers to the other leg.
  const y = g === trot ? 429 + 13*compression : 387 - 6*compression;
  const pitch = deg * (g === walk ? -1.4 + .6*sin(2*roll-.5) + .34*pelvicTwist
    : 1.08*sin(2*roll - 1.4) + .63*pelvicTwist);
  // Keep Carno’s near hip anchored to the torso.
  const hipShift = g === walk ? 0 : 8*pelvicTwist;
  const footfall = g === trot ? trotFootfall : digitigradeFootfall;
  const near = footfall(g,[x + hipShift, y], step % 1, x, false);
  const far = footfall(g,[x - hipShift, y-7], (step + .5) % 1, x, true);
  return { x, y, pitch, cycle, roll, near, far };
}

export type StridePose = ReturnType<typeof stridePose>;
