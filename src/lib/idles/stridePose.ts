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
  soleOrigin: Point;
  femur: number; shin: number; metatarsus: number;
};
type Gait = LegRig & {
  stance: number; travel: number; lift: number; heelRoll: number;
  reach: number; extension: number; tuck: number;
};

export const rexGait: Gait = {
  hip: [739,436], knee: [610,548], hock: [676,742], ankle: [633,827],
  soleOrigin: [633,827], toe: [509,852],
  femur: 170, shin: 206, metatarsus: 96,
  stance: .555, travel: 334, lift: 58, heelRoll: 14,
  reach: 29, extension: 16, tuck: 10,
};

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
    + (g.reach + g.extension) * ramp(.035, .67, swing)
    + 16*flight*flight * ramp(.2,.56,swing));
  const hock: Point = [ankle[0] + g.metatarsus*sin(lean), ankle[1] - g.metatarsus*cos(lean)];
  return solveLeg(g,hip,hock,ankle,pitch,ground,lift);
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
  const step = 5*phase;
  const roll = turn*step;
  const compression = cos(2*roll - turn*g.stance);
  const pelvicTwist = sin(roll - Math.PI*g.stance);
  const x = g.hip[0];
  const y = 429 + 13*compression;
  const pitch = deg * (1.08*sin(2*roll - 1.4) + .63*pelvicTwist);
  const hipShift = 8*pelvicTwist;
  const near = trotFootfall(g,[x + hipShift, y], step % 1, x, false);
  const far = trotFootfall(g,[x - hipShift, y-7], (step + .5) % 1, x, true);
  return { x, y, pitch, cycle, roll, near, far };
}

export type StridePose = ReturnType<typeof stridePose>;
