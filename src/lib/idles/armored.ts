import {
  beat, cutout, draw, place, plant, radians, rise, step, tile, turn, wave,
  type Context, type Joint, type Limb, type Matrix, type Point, type Tile,
} from './portraitRig';

// The five quadrupeds share a contact solver, but each has its own skeleton,
// footfalls and display. Landmarks are measured on a 360 × 190 registration grid.
type Skeleton = {
  size: number;
  offset: Point;
  neck: Joint;
  head?: Joint;
  tail: Joint;
  tip: Joint;
  legs: [Limb, Limb, Limb, Limb];
};

export const armoredPeriods: Record<string, number> = {
  kentrosaurus: 7.4, stegosaurus: 9.6, diabloceratops: 6.8,
  triceratops: 8.4, maiasaura: 9.2,
};

// The first edge on each cut crosses a joint. Leave an underlap only
// along that edge so adjacent horns, plates and feet never leave ghosts.
const skeletons: Record<string, Skeleton> = {
  kentrosaurus: {
    size: .94, offset: [-4, 0],
    neck: [[69, 101], [69, 69, 67, 124, 0, 126, 0, 65], [-5, 0]],
    tail: [[229, 84], [235, 52, 221, 114, 244, 157, 360, 160, 360, 15, 235, 15], [11, 0]],
    tip: [[268, 114], [287, 96, 245, 139, 270, 161, 360, 156, 360, 70, 320, 75], [5, 4]],
    legs: [
      [[80, 103, 131], [79, 102, 145], [63, 95, 170]],
      [[103, 127, 131], [102, 124, 145], [95, 128, 171]],
      [[137, 171, 125], [137, 167, 148], [127, 169, 171]],
      [[181, 215, 117], [192, 222, 143], [197, 236, 170]],
    ],
  },
  stegosaurus: {
    size: .98, offset: [-1, 1],
    neck: [[72, 108], [76, 70, 68, 139, 0, 139, 0, 70], [-6, 0]],
    tail: [[227, 97], [222, 37, 232, 136, 360, 140, 360, 24], [8, 0]],
    tip: [[287, 107], [288, 82, 286, 131, 360, 136, 360, 28, 288, 28], [5, 0]],
    legs: [
      [[73, 104, 132], [68, 103, 150], [57, 89, 166]],
      [[117, 141, 135], [116, 141, 151], [109, 130, 167]],
      [[141, 161, 135], [141, 163, 151], [130, 163, 163]],
      [[156, 192, 123], [171, 199, 144], [170, 206, 164]],
    ],
  },
  diabloceratops: {
    size: .93, offset: [0, 0],
    neck: [[131, 101], [147, 48, 114, 138, 33, 145, 31, 0, 146, 0], [-9, -3]],
    tail: [[262, 107], [275, 80, 252, 128, 281, 147, 360, 143, 360, 64], [6, 3]],
    tip: [[296, 124], [300, 104, 291, 146, 360, 151, 360, 90], [3, 0]],
    legs: [
      [[117, 151, 140], [116, 147, 158], [100, 136, 183]],
      [[151, 191, 140], [157, 190, 158], [139, 183, 186]],
      [[192, 223, 140], [199, 225, 158], [188, 226, 177]],
      [[223, 261, 134], [232, 265, 153], [228, 267, 181]],
    ],
  },
  triceratops: {
    size: .91, offset: [2, 2],
    neck: [[139, 88], [158, 41, 123, 127, 71, 149, 0, 151, 0, 0, 166, 0], [-11, -4]],
    tail: [[285, 95], [304, 69, 266, 117, 359, 165, 360, 77], [6, 4]],
    tip: [[314, 118], [328, 94, 297, 136, 358, 165, 360, 91], [3, 2]],
    legs: [
      [[132, 166, 124], [131, 165, 142], [122, 156, 163]],
      [[166, 210, 124], [175, 208, 142], [170, 212, 163]],
      [[214, 243, 123], [220, 245, 143], [211, 234, 160]],
      [[243, 269, 123], [245, 272, 143], [234, 271, 163]],
    ],
  },
  maiasaura: {
    size: .95, offset: [1, 1],
    neck: [[71, 84], [82, 49, 60, 115, 0, 122, 0, 43], [-9, -3]],
    head: [[46, 81], [48, 53, 44, 109, 0, 110, 0, 52], [-5, 0]],
    tail: [[211, 44], [198, 4, 222, 88, 360, 108, 360, 4], [8, -2]],
    tip: [[286, 48], [285, 19, 285, 77, 360, 109, 360, 11], [5, 0]],
    legs: [
      [[62, 92, 115], [68, 92, 142], [58, 86, 175]],
      [[92, 118, 115], [92, 117, 142], [86, 113, 175]],
      [[125, 157, 113], [137, 166, 144], [126, 164, 173]],
      [[157, 190, 113], [166, 196, 144], [164, 198, 173]],
    ],
  },
};

type Pose = {
  x: number;
  y: number;
  pitch: number;
  neck: number;
  head?: number;
  jaw?: number;
  yaw?: number;
  tail: number;
  tip: number;
  reach: number;
  feet: Point[];
};

function kentro(t: number, phase: number): Pose {
  // Back into a guard, flick the outermost spines twice and skip clear.
  const sidestep = beat(t, .8, 1.87, 4.17, 5.42);
  const cock = beat(t, 1.22, 2.25, 2.46, 2.79);
  const slash = (delay: number) => beat(t - delay, 2.3, 2.72, 2.8, 3.25)
    + .8 * beat(t - delay, 3.13, 3.55, 3.68, 4.46);
  const brace = slash(0);
  const glance = beat(t, .1, .66, 1.4, 2.32) + .6 * beat(t, 4.2, 4.62, 5.12, 5.68);
  return {
    x: 8 * sidestep - 4.2 * brace,
    y: 3.4 * brace - 1.8 * cock - 1.4 * glance,
    pitch: -1.5 * brace + 1.2 * cock + .4 * wave(phase * 3),
    neck: 16 * glance - 14 * brace + 3 * wave(phase * 2),
    tail: -7 + 3.5 * wave(phase * 3) - 15 * cock - 28 * brace,
    tip: 4 * wave(phase * 4 - .1) + 11 * cock - 19 * slash(.14),
    reach: 1 - .13 * cock - .19 * slash(.18),
    feet: [
      step(t, 1.1, 4.16, .4, 9, 6), step(t, 1.55, 4.91, .4, 8, 6),
      step(t, .76, 4.57, .38, 10, 5), step(t, 1.3, 5.22, .34, 9, 4),
    ],
  };
}

function stego(t: number, phase: number): Pose {
  // A heavy wind-up across the far side of the hips. The thagomizer
  // comes around last and stays extended while the trunk recoils.
  const sink = beat(t, .42, 2.31, 5.14, 7.68);
  const coil = beat(t, 1.62, 3.56, 3.93, 4.66);
  const swing = beat(t, 3.98, 4.65, 4.95, 6.98);
  const tip = beat(t, 4.18, 4.79, 5.06, 7.46);
  const stamp = beat(t, 1.23, 1.38, 1.42, 1.78);
  return {
    x: 3.2 * coil - 5 * swing,
    y: 2.6 * sink + 1.5 * stamp - 1.2 * wave(phase * 2),
    pitch: -1.3 * sink + 1.8 * swing - .8 * stamp,
    neck: -17 * sink + 12 * swing + 2 * wave(phase * 2),
    tail: 3.1 * wave(phase * 2) + 8 * coil - 20 * swing,
    tip: 5 * wave(phase * 2 - .12) + 19 * coil - 24 * tip,
    reach: 1 - .27 * coil - .12 * beat(t, 4.64, 5.33, 5.74, 7.52),
    feet: [step(t, .65, 6.86, .71, -8, 6), [0, 0], [0, 0], step(t, 2.2, 6.01, .62, 6, 3)],
  };
}

function diablo(t: number, phase: number): Pose {
  // Turn the frill out towards the viewer, lift and rock it twice.
  const lift = beat(t, .34, 1.26, 3.76, 4.85);
  const turn = beat(t, .64, 1.45, 3.88, 4.52);
  const rattle = beat(t, 1.24, 1.68, 3.37, 3.84);
  const toss = rattle * wave((t - 1.37) / .92);
  return {
    x: -4.2 * lift + 2.5 * toss,
    y: -1.4 * lift + 1 * toss + .7 * wave(phase * 2),
    pitch: 1.5 * lift + .85 * toss,
    neck: 11 * lift + 7.6 * toss - 6 * beat(t, 4.07, 4.72, 4.95, 5.8),
    yaw: .11 * turn + .085 * rattle * wave((t - 1.21) / .92),
    tail: -9 * lift - 5 * toss + 3.8 * wave(phase * 3),
    tip: 8 * wave(phase * 3 - .15) - 11 * toss,
    reach: 1 - .12 * turn,
    feet: [step(t, .44, 4.11, .59, -10, 7), step(t, 1.06, 4.76, .54, -4, 5), [0, 0], [0, 0]],
  };
}

function trike(t: number, phase: number): Pose {
  const scrape = rise(t, .37, .97) - rise(t, .97, 1.39);
  const drag = beat(t, .98, 1.43, 2.08, 2.64);
  const brace = beat(t, 1.25, 2.94, 3.3, 3.87);
  const lower = beat(t, .77, 2.85, 3.78, 4.28);
  const drive = beat(t, 3.25, 3.82, 4.03, 5.7);
  const hook = beat(t, 3.79, 4.29, 4.56, 6.05);
  return {
    x: 6 * brace - 10 * drive,
    y: 3 * lower + 1.2 * brace - 2.2 * hook,
    pitch: -1.8 * lower + 1.6 * hook + .44 * wave(phase * 2),
    neck: -20 * lower + 11 * hook - 4 * scrape + 1.3 * wave(phase * 2),
    tail: -8 * brace - 11 * drive + 2.6 * wave(phase * 2),
    tip: -6 * brace + 9 * hook + 5.5 * wave(phase * 2 - .16),
    reach: 1 - .11 * brace,
    feet: [
      step(t, 3.21, 5.29, .48, -13, 4.5),
      [-10 * scrape + 9 * drag, -7 * beat(t, .37, .71, .79, 1.02) - 4 * beat(t, 2.08, 2.33, 2.39, 2.64)],
      [0, 0], step(t, 1.83, 5.21, .65, 6, 4),
    ],
  };
}

function maia(t: number, phase: number): Pose {
  // Reach down to select a frond, nip it off, then chew in short bursts.
  const reach = beat(t, .29, 2.05, 2.42, 3.86);
  const tug = beat(t, 2.21, 2.67, 2.76, 3.18);
  const chew = beat(t, 3, 3.59, 5.99, 6.83);
  const grind = chew * (.5 + .5 * wave((t - 3.43) / .56));
  const listen = beat(t, 5.24, 6.49, 6.97, 8.32);
  return {
    x: -4 * reach + 3 * tug,
    y: 3 * reach - 2 * listen,
    pitch: -1.81 * reach + 1.1 * listen + .33 * wave(phase * 2),
    neck: -29 * reach + 9 * tug + 12 * listen + 2.5 * wave(phase * 2),
    head: -6 * reach + 4 * tug - 2.5 * grind + 3 * listen,
    jaw: -12 * beat(t, 1.57, 1.98, 2.03, 2.24) - 7 * grind,
    tail: -4 * reach + 2.3 * wave(phase * 2) + 5.6 * listen,
    tip: 4.9 * wave(phase * 2 - .17) + 5 * tug,
    reach: 1 - .09 * reach - .04 * listen,
    feet: [step(t, .54, 4.18, .71, -6, 6), [0, 0], [0, 0], [0, 0]],
  };
}

const displays: Record<string, (time: number, phase: number) => Pose> = {
  kentrosaurus: kentro, stegosaurus: stego, diabloceratops: diablo,
  triceratops: trike, maiasaura: maia,
};

function prepare(source: HTMLImageElement, skel: Skeleton, width: number, height: number) {
  const { body, cut, leg } = cutout(source, width, height);
  const neck = cut(body, skel.neck);
  const head = skel.head && cut(neck, skel.head);
  const jaw = head && cut(head, [[31, 89], [3, 92, 32, 87, 35, 101, 3, 101], [0, 1]]);
  const tail = cut(body, skel.tail);
  const tip = cut(tail, skel.tip);

  const legs = skel.legs.map(leg);
  return { body, neck, head, jaw, tail, tip, legs };
}

// The undergrowth is drawn once in the same coordinate system as the portrait.
// Let the stems bend during the bite and spring back when the beak rises.
function fern(width: number, height: number) {
  const sx = width / 360, sy = height / 190;
  const bed = tile(Math.ceil(70 * sx), Math.ceil(66 * sy), -5 * sx, 116 * sy, sx, sy);
  const ctx = bed.ctx;
  function frond(degrees: number, length: number, bend: number, color: string) {
    ctx.save();
    ctx.translate(29, 175);
    ctx.rotate(degrees * radians);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0, -length / 2, bend, -length);
    ctx.strokeStyle = '#a4a65f';
    ctx.lineWidth = .9;
    ctx.stroke();
    for (let row = 1; row < 10; row++) {
      const f = .09 * row;
      const x = bend * f * f, y = -length * f;
      const span = 1.6 + length * .16 * Math.sin(Math.PI * (f + .11));
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + dir * span * .68, y - 1, x + dir * span, y - 5.3);
        ctx.quadraticCurveTo(x + dir * span * .29, y - 5.5, x, y - 1.4);
        ctx.fillStyle = dir === -1 ? color : '#6c8439';
        ctx.fill();
        ctx.strokeStyle = '#d4cf7440';
        ctx.lineWidth = .36;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  frond(33, 38, 7, '#728d43');
  frond(-37, 34, -6, '#829f47');
  frond(-7, 44, -3, '#aabd5d');
  frond(13, 30, 5, '#648239');
  frond(-14, 24, -7, '#496b36');
  return bed;
}

function browse(ctx: Context, bed: Tile, head: Matrix, t: number, phase: number) {
  const pull = beat(t, 2.1, 2.54, 2.6, 2.78);
  const spring = beat(t, 2.62, 2.91, 2.93, 3.45);
  const tilt = wave(phase * 3) - 5 * pull + 3 * spring;
  draw(ctx, bed, turn([1, 0, 0, 1, 0, 0], [29, 175], tilt, 1, 1 + .055 * pull));
  // Only the bitten leaf comes away. It shortens at the close of each chew.
  const grip = beat(t, 2.09, 2.22, 5, 6);
  const [x, y] = place(head, [11, 92]);
  const bites = rise(t, 3.53, 3.8) + rise(t, 4.09, 4.36) + rise(t, 4.65, 4.92);
  const length = 11 - 3.55 * bites * grip;
  ctx.save();
  ctx.translate(20 + grip * (x - 20), 130 + grip * (y - 130));
  ctx.rotate((-.23 + .18 * wave(phase * 7)) * grip);
  ctx.globalAlpha = 1 - rise(t, 4.53, 4.91) + rise(t, 6.3, 8.8);
  ctx.fillStyle = '#adbf5b';
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.quadraticCurveTo(6, length * .27, 2, length);
  ctx.quadraticCurveTo(-4, length * .6, 0, -1);
  ctx.fill();
  ctx.restore();
}

function dust(ctx: Context, elapsed: number, x: number, y: number, spread: number) {
  if (elapsed <= 0 || elapsed > .85) return;
  ctx.save();
  for (let i = 0; i < 12; i++) {
    const f = elapsed / (.56 + .25 * Math.sin(2 * i));
    if (f >= 1) continue;
    const u = x + spread * (.15 + .13 * Math.cos(i) + (.38 + (i % 3) * .18) * f);
    const v = y - (7 + i % 5 * 2) * 4 * f * (1 - f);
    const r = i % 2 ? 1 + 7 * f : 1.2;
    ctx.globalAlpha = (1 - f) * (i % 2 ? .2 : .57);
    ctx.fillStyle = i % 2 ? '#c6a27b' : '#8e6847';
    ctx.beginPath();
    ctx.ellipse(u, v, r * 1.45, r * .75, .1 * i, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

function highlight(ctx: Context, frame: Matrix, x: number, y: number, w: number, h: number, tint: string, strength: number) {
  if (strength < .01) return;
  ctx.save();
  ctx.transform(...frame);
  ctx.translate(x, y);
  ctx.scale(w, h);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = strength;
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  light.addColorStop(0, tint);
  light.addColorStop(1, tint + '00');
  ctx.fillStyle = light;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function chew(ctx: Context, head: Matrix, jaw: Tile, angle: number) {
  const lower = turn(head, [31, 89], angle);
  if (angle < -.3) {
    ctx.beginPath();
    ctx.moveTo(...place(head, [8, 91]));
    ctx.lineTo(...place(head, [32, 86]));
    ctx.lineTo(...place(lower, [32, 90]));
    ctx.lineTo(...place(lower, [10, 94]));
    ctx.fillStyle = '#301b1b';
    ctx.fill();
  }
  draw(ctx, jaw, lower);
}

export function createArmored(canvas: HTMLCanvasElement, source: HTMLImageElement, width: number, id: string) {
  const height = Math.round(width * source.naturalHeight / source.naturalWidth);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const skel = skeletons[id];
  const rig = prepare(source, skel, width, height);
  const bed = id === 'maiasaura' ? fern(width, height) : undefined;
  const pose = displays[id];

  return (phase: number) => {
    const t = phase * armoredPeriods[id];
    const p = pose(t, phase);
    const breath = 1 + .008 * wave(phase * 3);
    const body = turn([1, 0, 0, 1, p.x, p.y], [165, 92], p.pitch, 1, breath);
    const neck = turn(body, skel.neck[0], p.neck, 1 - (p.yaw ?? 0));
    const head = skel.head ? turn(neck, skel.head[0], p.head ?? 0) : neck;
    const tail = turn(body, skel.tail[0], p.tail, p.reach);
    const tip = turn(tail, skel.tip[0], p.tip);

    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.scale(width / 360, height / 190);
    ctx.translate(180 + skel.offset[0], 95 + skel.offset[1]);
    ctx.scale(skel.size, skel.size);
    ctx.translate(-180, -95);

    if (bed) browse(ctx, bed, head, t, phase);
    for (let i = 0; i < rig.legs.length; i++) plant(ctx, rig.legs[i], body, p.feet[i], i < 2);
    draw(ctx, rig.tip, tip);
    draw(ctx, rig.tail, tail);
    draw(ctx, rig.body, body);
    draw(ctx, rig.neck, neck);
    if (rig.jaw) chew(ctx, head, rig.jaw, p.jaw ?? 0);
    if (rig.head) draw(ctx, rig.head, head);

    if (id === 'triceratops') {
      dust(ctx, t - 1.12, 185, 162, 27);
      dust(ctx, t - 3.69, 123, 162, -18);
    } else if (id === 'stegosaurus') {
      dust(ctx, t - 1.36, 69, 165, -19);
      const flush = beat(t, .74, 3.84, 5, 8.43);
      highlight(ctx, body, 148, 39, 106, 36, '#fa501e', .29 * flush);
      highlight(ctx, tip, 325, 77, 32, 27, '#ffddb1', .28 * beat(t, 4.23, 4.68, 4.77, 5.2));
    } else if (id === 'diabloceratops') {
      highlight(ctx, neck, 109, 51, 48, 50, '#ffcf72', p.yaw ?? 0);
    } else if (id === 'kentrosaurus') {
      highlight(ctx, tail, 267, 59, 55, 42, '#fff2ce', .1 + (1 - p.reach));
      highlight(ctx, tip, 316, 105, 49, 27, '#fff2ce', .13 + (1 - p.reach));
    }
    ctx.restore();
  };
}
