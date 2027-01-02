// Joint rig for the quadrupeds, ground birds and hunters. Landmarks are
// expressed in a 360 × 190 registration grid over each original portrait.
export type Point = [number, number];
export type Band = [left: number, right: number, height: number];
export type Limb = [hip: Band, knee: Band, hoof: Band];
export type Joint = [pivot: Point, edge: number[], overlap: Point];

export const radians = Math.PI / 180;
export const wave = (t: number) => Math.sin(t * 2 * Math.PI);
export function rise(t: number, start: number, end: number) {
  const f = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return f * f * (3 - 2 * f);
}
export function beat(t: number, start: number, peak: number, hold: number, end: number) {
  return rise(t, start, peak) - rise(t, hold, end);
}

// A grounded limb must enter and leave its arc at rest. Squaring the
// parabola keeps its full height while zeroing velocity at both contacts.
export function contactArc(u: number) {
  if (u <= 0 || u >= 1) return 0;
  const arc = 4 * u * (1 - u);
  return arc * arc;
}

// Transfer the foot while unloaded. Between steps the hoof is fixed in
// world space, irrespective of how far the animal's weight shifts.
export function step(t: number, start: number, back: number, duration: number, stride: number, lift: number): Point {
  const a = rise(t, start, start + duration), b = rise(t, back, back + duration);
  const height = contactArc((t - start) / duration) + contactArc((t - back) / duration);
  return [stride * (a - b), -lift * height];
}

export type Context = CanvasRenderingContext2D;
export type Matrix = [number, number, number, number, number, number];
const identity: Matrix = [1, 0, 0, 1, 0, 0];

export function place([a, b, c, d, e, f]: Matrix, [x, y]: Point): Point {
  return [a * x + c * y + e, b * x + d * y + f];
}

// Rotate about a point in the parent bone's local frame. Scale along the
// long axis is the side view of a swing into or out of the picture plane.
export function turn(parent: Matrix, pivot: Point, degrees: number, sx = 1, sy = 1): Matrix {
  const [a, b, c, d] = parent, [x, y] = pivot, [u, v] = place(parent, pivot);
  const cs = Math.cos(degrees * radians), sn = Math.sin(degrees * radians);
  const aa = (a * cs + c * sn) * sx, bb = (b * cs + d * sn) * sx;
  const cc = (c * cs - a * sn) * sy, dd = (d * cs - b * sn) * sy;
  return [aa, bb, cc, dd, u - aa * x - cc * y, v - bb * x - dd * y];
}

// Fit a projected bone between two landmarks. The component perpendicular
// to the bone retains its original width as the endpoints move.
export function link(from: Point, to: Point, p: Point, q: Point): Matrix {
  const x = to[0] - from[0], y = to[1] - from[1], length = Math.hypot(x, y);
  const u = q[0] - p[0], v = q[1] - p[1], ratio = length / Math.hypot(u, v);
  const a = (u * x + v * y * ratio) / (length * length);
  const b = (v * x - u * y * ratio) / (length * length);
  const c = (u * y - v * x * ratio) / (length * length);
  const d = (v * y + u * x * ratio) / (length * length);
  return [a, b, c, d, p[0] - a * from[0] - c * from[1], p[1] - b * from[0] - d * from[1]];
}

export type Tile = { ctx: Context; x: number; y: number; w: number; h: number };

export function tile(width: number, height: number, x: number, y: number, sx: number, sy: number): Tile {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  const ctx = surface.getContext('2d')!;
  ctx.setTransform(sx, 0, 0, sy, -x, -y);
  return { ctx, x: x / sx, y: y / sy, w: width / sx, h: height / sy };
}

function mask(points: number[]) {
  const path = new Path2D();
  path.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) path.lineTo(points[i], points[i + 1]);
  path.closePath();
  return path;
}

export function draw(ctx: Context, layer: Tile, frame: Matrix) {
  ctx.save();
  ctx.transform(...frame);
  ctx.drawImage(layer.ctx.canvas, layer.x, layer.y, layer.w, layer.h);
  ctx.restore();
}

export function cutout(source: HTMLImageElement, width: number, height: number) {
  const sx = width / 360, sy = height / 190;
  const body = tile(width, height, 0, 0, sx, sy);
  body.ctx.imageSmoothingQuality = 'high';
  body.ctx.drawImage(source, 0, 0, 360, 190);
  const contact = body.ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  contact.addColorStop(0, '#090704b3');
  contact.addColorStop(1, '#09070400');

  // All silhouettes and texture crops are prepared once, never per frame.
  function cut(parent: Tile, [, points, [dx, dy]]: Joint) {
    const xs = points.filter((_, i) => i % 2 === 0), ys = points.filter((_, i) => i % 2 === 1);
    const x = Math.floor(Math.min(...xs) * sx) - 1, y = Math.floor(Math.min(...ys) * sy) - 1;
    const w = Math.ceil(Math.max(...xs) * sx) - x + 1, h = Math.ceil(Math.max(...ys) * sy) - y + 1;
    const part = tile(w, h, x, y, sx, sy);
    const shape = mask(points);
    part.ctx.save();
    part.ctx.clip(shape);
    draw(part.ctx, parent, identity);
    part.ctx.restore();
    // Fade along the normal to the cut. Moving the entire polygon would
    // leave thin duplicates of angled shins and the tips of adjacent spikes.
    const [x0, y0, x1, y1] = points;
    const nx = y0 - y1, ny = x1 - x0;
    const n = (nx * dx + ny * dy) / (nx * nx + ny * ny);
    const seam = parent.ctx.createLinearGradient(x0, y0, x0 + n * nx, y0 + n * ny);
    seam.addColorStop(.65, 'transparent');
    seam.addColorStop(1, '#000');
    parent.ctx.save();
    parent.ctx.globalCompositeOperation = 'destination-out';
    parent.ctx.fillStyle = seam;
    parent.ctx.fill(shape);
    parent.ctx.restore();
    return part;
  }
  function leg([top, mid, bot]: Limb) {
    const base = [bot[1], 191, bot[0], 191];
    const lower = [mid[0], mid[2], mid[1], mid[2], ...base];
    const thigh = cut(body, [[0, 0], [top[0], top[2], top[1], top[2], mid[1], mid[2],
      ...base, mid[0], mid[2]], [0, 4]]);
    const calf = cut(thigh, [[0, 0], lower, [0, 3]]);
    const ankleY = bot[2] - 6;
    const l = Math.min(mid[0], bot[0]) - 2, r = Math.max(mid[1], bot[1]) + 2;
    const hoof = cut(calf, [[0, 0], [l, ankleY - 1, r, ankleY - 1, r, 192, l, 192], [0, 3]]);
    const root: Point = [(top[0] + top[1]) / 2, top[2] + 1];
    const knee: Point = [(mid[0] + mid[1]) / 2, mid[2] + 1];
    const ankle: Point = [(bot[0] + bot[1]) / 2, ankleY];
    return { thigh, calf, hoof, root, knee, ankle, contact };
  }
  return { body, cut, leg };
}

type Leg = ReturnType<ReturnType<typeof cutout>['leg']>;
export function plant(ctx: Context, leg: Leg, torso: Matrix, [dx, dy]: Point, front: boolean) {
  const { thigh, calf, hoof, root, knee, ankle } = leg;
  const hip = place(torso, root);
  const joint: Point = [ankle[0] + dx, ankle[1] + dy];
  // Follow the hip-to-ankle axis as the animal leans. Bending horizontally
  // in screen space used to stretch the calf when a foot was planted ahead.
  const rx = ankle[0] - root[0], ry = ankle[1] - root[1];
  const rest = Math.hypot(rx, ry);
  const kx = knee[0] - root[0], ky = knee[1] - root[1];
  const k = (kx * rx + ky * ry) / (rest * rest);
  const offset = (kx * ry - ky * rx) / rest;
  const x = joint[0] - hip[0], y = joint[1] - hip[1];
  const length = Math.hypot(x, y);
  const compression = Math.max(0, rest - length);
  const flex = Math.tanh(compression * .16) * Math.tanh(compression);
  const bend = offset + (front ? 3.7 : -3.2) * flex;
  const mid: Point = [hip[0] + k * x + y * bend / length, hip[1] + k * y - x * bend / length];
  const foot = turn([1, 0, 0, 1, dx, dy], ankle, -dy * (front ? 1 : -.6));
  // The toe shadow stays on the ground and softens as the foot lifts.
  ctx.save();
  ctx.translate(joint[0], ankle[1] + 6);
  ctx.scale(Math.min(21, hoof.w * .57), 2.7 - dy * .12);
  ctx.globalAlpha = Math.max(0, 1 + dy / 10);
  ctx.fillStyle = leg.contact;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  draw(ctx, hoof, foot);
  draw(ctx, calf, link(knee, ankle, mid, joint));
  draw(ctx, thigh, link(root, knee, hip, mid));
}
