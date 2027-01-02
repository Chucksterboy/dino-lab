import {
  beat, cutout, draw, place, plant, rise, step, tile, turn, wave,
  type Context, type Point,
} from './portraitRig';

export const plumagePeriods: Record<string, number> = { hypsilophodon: 6.2, oviraptor: 8.1 };

// A mature Hypsi's two fine quills trail the crown independently. Draw
// variable-curvature shafts so the tips can lag behind a very fast head dart.
function quill(ctx: Context, base: Point, a: Point, b: Point, end: Point, color: string) {
  const shaft = new Path2D();
  shaft.moveTo(...base);
  shaft.bezierCurveTo(...a, ...b, ...end);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#473524';
  ctx.stroke(shaft);
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = color;
  ctx.stroke(shaft);
  ctx.setLineDash([3, 3.5]);
  ctx.strokeStyle = '#4b392b';
  ctx.stroke(shaft);
  ctx.restore();
}

function hypsiPose(t: number) {
  const phase = t / plumagePeriods.hypsilophodon;
  const watch = beat(t, .23, .67, .91, 1.23);
  const retreat = beat(t, .96, 1.64, 3.26, 4.2);
  const drawBack = beat(t, 1.35, 1.94, 2.03, 2.28);
  const dart = beat(t, 2.04, 2.25, 2.29, 2.55);
  const recoil = beat(t, 2.24, 2.48, 2.56, 3.13);
  const shake = beat(t, 3.04, 3.25, 3.77, 4.01) * wave((t - 3.12) / .36);
  const body = turn([
    1, 0, 0, 1, 16 * retreat + 3.5 * drawBack - 4 * dart + 4 * recoil,
    3.5 * drawBack - 1.4 * recoil + .95 * wave(phase * 4),
  ], [123, 125], 3 * watch - 4 * drawBack - 3 * dart + 5 * recoil + .55 * wave(phase * 3));
  const head = turn(body, [60, 87], 8 * watch + 8 * drawBack - 4 * dart + 9 * recoil + 6 * shake + 3 * wave(phase * 2));
  return { phase, body, head, watch, retreat, drawBack, dart, recoil, shake };
}

// A short, directed spray followed by slower droplets. Each particle
// originates at the beak at release, not at the head as it recoils.
function spit(ctx: Context, t: number, origins: Point[]) {
  if (t < 2.21 || t > 2.91) return;
  ctx.save();
  for (let i = 0; i < origins.length; i++) {
    const [x, y] = origins[i];
    const flight = t - (2.21 + i * .008);
    const progress = flight / (.35 + .017 * (i % 7));
    if (progress <= 0 || progress >= 1) continue;
    const vx = -1 * (x + 20 - i * .92);
    const vy = -24 + Math.sin(i * 5.2) * 15;
    const cx = x + vx * progress, cy = y + vy * progress + 31 * progress ** 2;
    const radius = i < 5 ? 2.4 - i * .14 : 1 + .45 * Math.sin(i);
    ctx.globalAlpha = 1 - rise(progress, .63, .99);
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius * (i < 5 ? 2.7 : 1.4), radius, Math.atan2(vy + 62 * progress, vx), 0, 2 * Math.PI);
    ctx.fillStyle = i % 2 ? '#e29e22' : '#ffcb40';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - radius * .44, cy - radius * .46, radius * .4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff0ac';
    ctx.fill();
  }
  ctx.restore();
}

function hypsi(ctx: Context, source: HTMLImageElement, width: number, height: number) {
  const { body, cut, leg } = cutout(source, width, height);
  // The original rigid filaments extend across most of the image. Remove
  // both completely before cutting out the much smaller head silhouette.
  body.ctx.clearRect(0, 0, 210, 57);
  const head = cut(body, [[60, 87], [71, 70, 48, 106, 0, 109, 0, 53, 71, 53], [-7, -4]]);
  const beak = cut(head, [[39, 78], [17, 77, 39, 76, 39, 85, 17, 85], [0, 1]]);
  const wrist = cut(body, [[84, 116], [77, 114, 94, 114, 93, 140, 76, 140], [0, 2]]);
  const tail = cut(body, [[173, 127], [190, 83, 154, 162, 358, 183, 358, 6, 255, 7], [8, 4]]);
  const fan = cut(tail, [[241, 133], [225, 97, 246, 173, 358, 173, 358, 8, 220, 8], [7, -2]]);
  const feet = [
    leg([[102, 125, 143], [103, 125, 155], [82, 122, 172]]),
    leg([[125, 144, 143], [125, 145, 155], [122, 144, 170]]),
  ];
  const spray = Array.from({ length: 16 }, (_, i) => place(hypsiPose(2.21 + i * .008).head, [22, 78]));

  return (phase: number) => {
    const t = phase * plumagePeriods.hypsilophodon;
    const p = hypsiPose(t);
    const lag = beat(t, 2.31, 2.58, 2.66, 3.32);
    const display = beat(t, .29, .92, 1.28, 1.99) + beat(t, 4.21, 4.87, 5.08, 5.88);
    const root = turn(p.body, [173, 127], -6 * display + 7 * p.drawBack + 3 * wave(phase * 2), 1 - .23 * p.retreat);
    const tip = turn(root, [241, 133], -5 * display + 9 * p.retreat - 17 * lag + 4 * wave(phase * 2 - .18), 1, 1 - .18 * p.retreat);
    const gape = beat(t, 1.99, 2.17, 2.36, 2.52);
    const lower = turn(p.head, [39, 78], -21 * gape);
    ctx.translate(190, 98);
    ctx.scale(.89, .89);
    ctx.translate(-180, -95);
    // Transfer the weight to the planted foot before lifting its partner.
    plant(ctx, feet[1], p.body, step(t, .91, 3.75, .41, 17, 5), false);
    plant(ctx, feet[0], p.body, step(t, 1.33, 3.28, .44, 16, 4.5), false);
    draw(ctx, fan, tip);
    draw(ctx, tail, root);
    draw(ctx, wrist, turn(p.body, [84, 116], -24 * p.watch + 22 * p.dart - 36 * p.recoil + 6 * wave(phase * 3)));
    draw(ctx, body, p.body);

    const rear = place(p.head, [48, 60]);
    const front = place(p.head, [33, 61]);
    const whip = 12 * lag - 7 * p.dart + 6 * p.shake;
    quill(ctx, rear, [rear[0] + 52, rear[1] - 27 + whip], [141 + p.retreat * 34, 2 + whip],
      [193 + 13 * p.retreat, 20 + 9 * wave(phase * 3 - .25) + 19 * lag], '#e9d7aa');
    quill(ctx, front, [front[0] + 18, front[1] - 49], [front[0] + 41, front[1] - 28 + whip],
      [front[0] + 61, 46 + 8 * wave(phase * 3) + whip], '#d1b892');
    if (gape) {
      ctx.beginPath();
      ctx.moveTo(...place(p.head, [22, 75]));
      ctx.lineTo(...place(p.head, [39, 75]));
      ctx.lineTo(...place(lower, [38, 80]));
      ctx.lineTo(...place(lower, [24, 80]));
      ctx.fillStyle = '#582a20';
      ctx.fill();
    }
    draw(ctx, beak, lower);
    draw(ctx, head, p.head);
    spit(ctx, t, spray);
  };
}

function speckledEgg(width: number, height: number) {
  const sx = width / 360, sy = height / 190;
  const egg = tile(Math.ceil(40 * sx), Math.ceil(45 * sy), 7 * sx, 141 * sy, sx, sy);
  const ctx = egg.ctx;
  const shell = new Path2D();
  shell.moveTo(26, 147);
  shell.bezierCurveTo(13, 147, 5, 182, 26, 182);
  shell.bezierCurveTo(47, 182, 39, 147, 26, 147);
  const shade = ctx.createRadialGradient(20, 156, 0, 19, 155, 28);
  shade.addColorStop(0, '#fff4cf');
  shade.addColorStop(.45, '#d6c59b');
  shade.addColorStop(.84, '#948067');
  shade.addColorStop(1, '#65534a');
  ctx.fillStyle = shade;
  ctx.fill(shell);
  ctx.clip(shell);
  for (let i = 0; i < 91; i++) {
    const x = 26 + 14 * Math.cos(3.41 * i), y = 166 + 17 * Math.sin(.5 * i);
    const r = .36 + Math.abs(.68 * Math.sin(i));
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.34, r, i, 0, 2 * Math.PI);
    ctx.fillStyle = i % 2 ? '#70472873' : '#48342759';
    ctx.fill();
  }
  return egg;
}

function ovi(ctx: Context, source: HTMLImageElement, width: number, height: number) {
  const { body, cut, leg } = cutout(source, width, height);
  const neck = cut(body, [[78, 69], [91, 44, 73, 114, 68, 130, 0, 130, 0, 0, 91, 0], [-10, -3]]);
  const head = cut(neck, [[68, 46], [41, 47, 94, 47, 94, 0, 0, 0, 0, 47], [0, -8]]);
  neck.ctx.clearRect(0, 0, 54, 47);
  const bib = cut(neck, [[64, 99], [51, 96, 71, 99, 71, 130, 51, 130], [0, 3]]);
  const tail = cut(body, [[192, 67], [190, 24, 194, 113, 360, 165, 360, 24], [7, 0]]);
  const feet = [
    leg([[114, 143, 126], [113, 150, 148], [80, 133, 178]]),
    leg([[143, 171, 126], [150, 193, 148], [133, 188, 189]]),
  ];
  const egg = speckledEgg(width, height);
  // Trace an individual blue secondary feather. During the display each
  // one unfurls from the same base at a different angle and depth.
  const feather = new Path2D();
  feather.moveTo(192, 68);
  feather.bezierCurveTo(238, 48, 320, 35, 343, 156);
  feather.bezierCurveTo(313, 126, 316, 58, 196, 76);
  feather.closePath();
  return (phase: number) => {
    const t = phase * plumagePeriods.oviraptor;
    const curious = beat(t, .22, .66, .85, 1.36);
    const dip = beat(t, .69, 1.86, 2.04, 3.86) - .15 * beat(t, 1.91, 2.16, 2.2, 2.49);
    const surprise = beat(t, 3.38, 3.98, 4.18, 4.96);
    const display = beat(t, 4.06, 4.87, 6.27, 7.52);
    const ruffle = wave((t - 4.15) / .38) * beat(t, 4.41, 4.8, 6.07, 6.64);
    const look = beat(t, 5.21, 5.68, 5.91, 6.65);
    const torso = turn([1, 0, 0, 1, 10 * dip, 8 * dip - 1.8 * surprise + 1.1 * wave(phase * 3)],
      [145, 116], -32 * dip + 2 * surprise - 3.5 * look + .51 * wave(phase * 3));
    const n = turn(torso, [78, 69], -21 * dip - 6 * curious + 2 * surprise - 4 * look);
    const h = turn(n, [68, 46], -23 * dip - 8 * curious - 9 * look - 3 + 2 * wave(phase * 3));
    const breast = turn(n, [64, 99], 25 * dip - 12 * surprise + 10 * ruffle + 4 * wave(phase * 3));
    const fan = turn(torso, [192, 67], 26 * dip - 24 * display + 2.1 * ruffle + 3.4 * wave(phase * 2),
      1 - .09 * dip - .16 * display, 1 - .06 * dip);

    ctx.translate(187, 95);
    ctx.scale(.915, .915);
    ctx.translate(-180, -95);
    const rock = beat(t, 1.82, 2.03, 2.04, 2.38) * 8 - beat(t, 2.17, 2.45, 2.48, 2.82) * 4;
    ctx.fillStyle = '#130f0b50';
    ctx.beginPath();
    ctx.ellipse(26, 182, 19, 2, 0, 0, 2 * Math.PI);
    ctx.fill();
    draw(ctx, egg, turn([1, 0, 0, 1, 0, 0], [26, 182], rock));
    plant(ctx, feet[1], torso, [0, 0], false);
    plant(ctx, feet[0], torso, step(t, .84, 3.25, .58, 9, 5), false);
    if (display > 0) {
      for (let i = 4; i > 0; i--) {
        const f = turn(fan, [192, 67], i * (8.1 * display - .7 * ruffle), 1 - i * .035, 1 - i * .022);
        ctx.save();
        ctx.globalAlpha = rise(display, 0, .38);
        ctx.transform(...f);
        ctx.clip(feather);
        ctx.drawImage(tail.ctx.canvas, tail.x, tail.y, tail.w, tail.h);
        ctx.restore();
      }
    }
    draw(ctx, tail, fan);
    draw(ctx, body, torso);
    draw(ctx, bib, breast);
    draw(ctx, neck, n);
    draw(ctx, head, h);
  };
}

export function createPlumage(canvas: HTMLCanvasElement, source: HTMLImageElement, width: number, id: string) {
  const height = Math.round(width * source.naturalHeight / source.naturalWidth);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const pose = (id === 'oviraptor' ? ovi : hypsi)(ctx, source, width, height);
  return (phase: number) => {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.scale(width / 360, height / 190);
    pose(phase);
    ctx.restore();
  };
}
