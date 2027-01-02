import {
  beat, contactArc, draw, link, place, radians, rise, tile, turn, wave,
  type Context, type Point,
} from './portraitRig';

// The Omni artwork is registered directly in the 1600 × 900 source frame.
// Keep the upturned second digit on the foot, entirely clear of the hock.
type Leg = { hip: Point; knee: Point; hock: Point; toes: Point; sole: number };
type Arm = { shoulder: Point; elbow: Point; wrist: Point };
const near: Leg = { hip: [708, 415], knee: [684, 528], hock: [763, 682], toes: [734, 824], sole: 868 };
const far: Leg = { hip: [625, 426], knee: [558, 536], hock: [617, 681], toes: [568, 801], sole: 839 };
const left: Arm = { shoulder: [420, 354], elbow: [438, 430], wrist: [344, 486] };
const right: Arm = { shoulder: [486, 343], elbow: [548, 421], wrist: [447, 505] };
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const clamp = (u: number) => Math.max(0, Math.min(1, u));

function artwork(source: HTMLImageElement, width: number, height: number) {
  const sx = width / 1600, sy = height / 900;
  function part(bounds: [number, number, number, number], outline: string, shade = 0) {
    const [x, y, w, h] = bounds;
    const piece = tile(Math.ceil(w * sx), Math.ceil(h * sy), x * sx, y * sy, sx, sy);
    const ctx = piece.ctx;
    ctx.save();
    ctx.clip(new Path2D(outline));
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, 1600, 900);
    if (shade) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = shade;
      ctx.fillStyle = '#100905';
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
    return piece;
  }

  const torso = part([359, 212, 573, 338],
    'M360 246 L489 214 H924 V511 L811 541 Q712 558 638 521 L522 462 Q419 425 377 360Z');
  // Continue the flank scales behind the shoulder and hip. A soft edge
  // hides the old elbow and knee when the limbs fold up past the chest.
  function underlay(x: number, y: number, w: number, h: number) {
    const patch = tile(Math.ceil(w * sx), Math.ceil(h * sy), x * sx, y * sy, sx, sy);
    const c = patch.ctx;
    const px = source.naturalWidth / 1600, py = source.naturalHeight / 900;
    c.drawImage(source, 581 * px, 306 * py, 68 * px, 102 * py, x, y, w, h);
    const shade = c.createLinearGradient(x, y, x, y + h);
    shade.addColorStop(0, 'transparent');
    shade.addColorStop(1, '#1c1009c9');
    c.fillStyle = shade;
    c.fillRect(x, y, w, h);
    c.translate(x + w / 2, y + h / 2);
    c.scale(w / 2, h / 2);
    const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    fade.addColorStop(.56, '#000');
    fade.addColorStop(1, 'transparent');
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = fade;
    c.fillRect(-1, -1, 2, 2);
    torso.ctx.save();
    torso.ctx.globalCompositeOperation = 'source-atop';
    torso.ctx.drawImage(patch.ctx.canvas, x, y, w, h);
    torso.ctx.restore();
  }
  underlay(397, 269, 230, 240);
  underlay(597, 327, 227, 258);

  const thigh = (shade = 0) => part([633, 340, 160, 231],
    'M643 527 Q637 440 661 385 Q683 338 737 364 C816 396 779 467 731 520 Q716 561 674 559 Q644 559 643 527Z', shade);
  return {
    torso,
    neck: part([344, 122, 173, 228],
      'M345 151 L483 125 Q464 203 510 258 Q491 324 396 345 L346 260Z'),
    skull: part([176, 18, 314, 210],
      'M179 31 H484 V171 Q461 229 390 180 L369 124 L328 131 L286 151 L251 163 L186 175Z'),
    jaw: part([176, 115, 243, 86],
      'M178 170 L246 162 L284 150 L323 130 L368 122 Q419 122 394 164 L349 191 L190 199Z'),
    tail: part([819, 285, 408, 240],
      'M820 316 H1226 V435 L850 525 Q884 447 820 316Z'),
    tip: part([1144, 280, 444, 174],
      'M1147 287 H1587 V448 H1175Z'),
    nearLeg: {
      thigh: thigh(),
      shin: part([632, 484, 174, 227],
        'M641 509 Q677 472 730 515 L753 548 L801 670 L777 702 Q746 720 719 668 L635 566Z'),
      shank: part([687, 650, 122, 186],
        'M728 667 Q780 632 801 681 L761 831 L705 826 L705 779 L726 719Z'),
      foot: part([608, 778, 173, 106],
        'M614 805 L656 784 H703 L710 792 L769 791 L759 880 H613Z'),
      sickle: part([626, 735, 84, 66], 'M630 740 H705 V797 H630Z'),
    },
    farLeg: {
      // This hip is hidden by the body in the rest pose. Its newly visible
      // outer edge uses the same thigh texture in the shadow of the belly.
      thigh: thigh(.28),
      shin: part([496, 479, 167, 235],
        'M501 505 Q536 471 615 512 L637 603 L658 684 Q638 711 595 700 L501 575Z'),
      shank: part([541, 648, 120, 178],
        'M582 670 Q615 639 655 672 L605 818 L551 812 L566 761Z'),
      foot: part([416, 756, 206, 99],
        'M420 780 L506 764 H560 L566 765 L619 768 L610 854 H420Z'),
      sickle: part([483, 716, 84, 62], 'M485 719 H562 V776 H485Z'),
    },
    nearArm: {
      upper: part([435, 281, 157, 180],
        'M445 350 C433 289 496 280 525 322 L584 407 Q599 443 551 456 L525 433Z'),
      lower: part([419, 386, 178, 146],
        'M428 494 L511 419 Q557 380 589 419 Q594 447 541 467 L457 524Z'),
      hand: part([365, 462, 120, 147],
        'M368 520 L453 463 L480 493 L442 609 H368Z'),
    },
    farArm: {
      upper: part([384, 315, 106, 152],
        'M389 354 Q404 319 434 343 L472 426 Q459 462 412 458Z'),
      lower: part([299, 406, 175, 100],
        'M303 482 L401 411 Q453 396 465 435 L349 505Z'),
      hand: part([257, 448, 124, 153],
        'M259 487 L350 451 L380 487 L347 595 H259Z'),
    },
  };
}

// The short push on either side of free flight shares the velocity of the
// ballistic arc. This keeps the hips moving through toe-off and touchdown.
const off = 2.1, down = 2.75, heightGain = 82;
function heave(t: number, phase: number) {
  const rest = 42 + 4 * wave(3 * phase);
  const speed = 4 * heightGain / (down - off);
  if (t < 1.9) return rest + (125 - rest) * rise(t, .79, 1.84);
  if (t < off) {
    const u = (t - 1.9) / (off - 1.9);
    return 125 - 110 * rise(u, 0, 1) + speed * (off - 1.9) * u * u * (1 - u);
  }
  if (t < down) {
    const u = (t - off) / (down - off);
    return 15 - 4 * heightGain * u * (1 - u);
  }
  if (t < 2.96) {
    const u = (t - down) / (2.96 - down);
    return 15 + 119 * rise(u, 0, 1) + speed * (2.96 - down) * u * (1 - u) * (1 - u);
  }
  return 134 + (rest - 134) * rise(t, 3.18, 4.56) - 21 * beat(t, 2.97, 3.24, 3.26, 3.81);
}

function pose(phase: number) {
  const t = 5.7 * phase;
  const fix = beat(t, .16, .72, .94, 1.44);
  const load = beat(t, .79, 1.84, 1.9, 2.17);
  const air = beat(t, 1.96, 2.27, 2.56, 2.91);
  const land = beat(t, 2.58, 2.95, 3.32, 4.32);
  const reach = beat(t, 1.89, 2.24, 2.57, 2.89);
  const x = 61 * rise(t, .9, 1.83) - 153 * rise(t, 1.91, 2.93) + 92 * rise(t, 3.27, 4.61);
  const pitch = -9 - 8 * load - 10 * air - 10 * land + wave(phase * 2);
  const torso = turn([1, 0, 0, 1, x, heave(t, phase)], [698, 415], pitch);
  const neckTilt = -7 - 12 * fix - 14 * load - 36 * air - 15 * land + 2 * wave(phase * 3);
  const neck = turn(torso, [442, 265], neckTilt);
  const gaze = -2 * fix - 6 * load + 3 * reach - 8 * land + 3 * wave(phase * 2);
  const head = turn(neck, [406, 145], gaze - pitch - neckTilt);
  const tail = turn(torso, [868, 448], -pitch + 3 * wave(phase * 2) + 5 * load - 4 * reach + 4 * land);
  const tip = turn(tail, [1185, 358], 4.5 * wave(phase * 2 - .19) - 8 * load + 7 * air - 9 * land);
  const gape = 16 * beat(t, 1.87, 2.31, 2.58, 2.92) + 4 * beat(t, 3, 3.21, 3.3, 3.78);
  return { t, torso, neck, head, tail, tip, pitch, load, land, reach, gape };
}

type Pose = ReturnType<typeof pose>;
type Limb = ReturnType<typeof artwork>;

// Solve a digitigrade chain. The femur folds forward towards the ribs,
// the hock folds back, and the long metatarsus runs down to the toes.
// Both legs gather under the hips in flight, with the far foot leading.
function hindleg(p: Pose, spec: Leg) {
  const { hip, knee, hock, toes } = spec;
  const close = spec === near;
  const u = clamp((p.t - off + (close ? 0 : .046)) / (down - off));
  const arc = contactArc(u);
  // The feet kick off 46 ms apart before the talons sweep forward to grip.
  const push = contactArc(u / .51);
  const lift = arc * (close ? 264 : 230);
  const target: Point = [toes[0] + 81 * push - arc * ((close ? 46 : 53) + 90 * u), toes[1] - lift];
  const origin = place(p.torso, hip);
  const thigh = distance(hip, knee), shin = distance(knee, hock), shank = distance(hock, toes);
  const extension = distance(origin, target);
  const axis = Math.atan2(target[1] - origin[1], target[0] - origin[0]);
  // Ease into both ends of the knee's travel. A hard bend limit used to
  // stop the far thigh abruptly while the shank was still rotating.
  const folded = distance(hip, toes) - extension;
  const flex = (folded + Math.hypot(folded, 14)) / (2 * 213);
  const bendAngle = axis / radians + (close ? 15 : 24) + 55 * flex;
  const angle = radians * (bendAngle <= 142 ? bendAngle : 142 + 24 * Math.tanh((bendAngle - 142) / 24));
  const bend: Point = [origin[0] + Math.cos(angle) * thigh, origin[1] + Math.sin(angle) * thigh];

  const d = distance(bend, target);
  const along = (shin * shin - shank * shank + d * d) / (2 * d);
  const side = Math.sqrt(Math.max(0, shin * shin - along * along));
  const x = (target[0] - bend[0]) / d, y = (target[1] - bend[1]) / d;
  const heel: Point = [bend[0] + x * along + y * side, bend[1] + y * along - x * side];
  const toePitch = arc * (32 * u - (close ? 6 : 3)) - 19 * push;
  const foot = turn([1, 0, 0, 1, target[0] - toes[0], -lift], toes, toePitch);
  const hook = beat(u, .18, .51, .61, .94);
  return {
    thigh: link(near.hip, near.knee, origin, bend),
    shin: link(knee, hock, bend, heel),
    shank: link(hock, toes, heel, target),
    foot, sickle: turn(foot, close ? [685, 791] : [545, 770], 18 * hook - 9 * p.load),
    lift, target,
  };
}

export function pouncePose(phase: number) {
  const body = pose(phase);
  return { body, back: hindleg(body, far), front: hindleg(body, near) };
}

function paintLeg(ctx: Context, art: Limb['nearLeg'], leg: ReturnType<typeof hindleg>) {
  draw(ctx, art.sickle, leg.sickle);
  draw(ctx, art.foot, leg.foot);
  draw(ctx, art.shank, leg.shank);
  draw(ctx, art.shin, leg.shin);
  draw(ctx, art.thigh, leg.thigh);
}

function forelimb(ctx: Context, art: Limb['nearArm'], arm: Arm, p: Pose) {
  const close = arm === right;
  const reach = close ? p.reach : beat(p.t, 1.82, 2.18, 2.46, 2.81);
  const swing = 8 - 21 * p.load + (close ? 78 : 62) * reach - 7 * p.land;
  const elbow = 5 + 9 * p.load + (close ? 34 : 41) * reach - 12 * p.land;
  const fingers = 3 - 22 * p.load + 42 * reach + 6 * wave(3 * p.t / 5.7);
  const upper = turn(p.torso, arm.shoulder, swing);
  const lower = turn(upper, arm.elbow, elbow - p.pitch - swing);
  const hand = turn(lower, arm.wrist, fingers - elbow);
  draw(ctx, art.hand, hand);
  draw(ctx, art.lower, lower);
  draw(ctx, art.upper, upper);
}

function face(ctx: Context, art: Limb, p: Pose) {
  const jaw = turn(p.head, [371, 126], -p.gape);
  if (p.gape > .01) {
    ctx.beginPath();
    ctx.moveTo(...place(p.head, [231, 159]));
    ctx.lineTo(...place(p.head, [370, 116]));
    ctx.lineTo(...place(jaw, [366, 148]));
    ctx.lineTo(...place(jaw, [233, 170]));
    ctx.fillStyle = '#421e1a';
    ctx.fill();
    ctx.save();
    ctx.transform(...p.head);
    ctx.globalAlpha = clamp(p.gape / 5);
    ctx.fillStyle = '#d4bfa4';
    for (let i = 0; i < 11; i++) {
      const x = 205 + i * 12, y = 168 - .2 * (x - 205) - .17 * Math.max(0, x - 259);
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x + 6, y + 10);
      ctx.lineTo(x + 8, y - 5);
      ctx.fill();
    }
    ctx.restore();
  }
  draw(ctx, art.jaw, jaw);
  draw(ctx, art.skull, p.head);
  const blink = beat(p.t, 2.74, 2.8, 2.85, 2.92) + beat(p.t, 4.58, 4.64, 4.67, 4.74);
  if (blink > 0) {
    ctx.save();
    ctx.transform(...p.head);
    ctx.fillStyle = '#573d2d';
    ctx.beginPath();
    ctx.ellipse(331, 86 - 9 * (1 - blink), 12, 10 * blink, -.15, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
  }
}

function grit(ctx: Context, time: number, x: number, y: number, drift: number) {
  if (time <= 0 || time >= .52) return;
  ctx.save();
  ctx.fillStyle = '#d8b785';
  for (let i = 0; i < 12; i++) {
    const u = time / (.3 + (i % 4) * .07);
    if (u >= 1) continue;
    ctx.globalAlpha = .56 * (1 - u);
    ctx.beginPath();
    ctx.ellipse(x + drift * u * (.4 + (i % 5) * .18), y - 4 * u * (1 - u) * (21 + i * 6),
      5 + i % 4, 3.5, i * u, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

export function createPounce(canvas: HTMLCanvasElement, source: HTMLImageElement, width: number) {
  const height = Math.round(width * source.naturalHeight / source.naturalWidth);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const art = artwork(source, width, height);
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, '#120d07be');
  shade.addColorStop(1, '#120d0700');
  function shadow(spec: Leg, leg: ReturnType<typeof hindleg>) {
    ctx.save();
    ctx.translate(leg.target[0] - 47, spec.sole);
    ctx.scale(115 + leg.lift * .22, 14);
    ctx.globalAlpha = Math.max(.08, 1 - leg.lift / 284);
    ctx.fillStyle = shade;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  return (phase: number) => {
    const { body: p, back, front } = pouncePose(phase);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.scale(width / 1600, height / 900);
    ctx.translate(804, 475);
    ctx.scale(.93, .93);
    ctx.translate(-800, -450);
    shadow(far, back);
    shadow(near, front);
    grit(ctx, p.t - off, near.toes[0], near.sole, 187);
    grit(ctx, p.t - down + .046, far.toes[0] - 86, far.sole, -165);
    paintLeg(ctx, art.farLeg, back);
    forelimb(ctx, art.farArm, left, p);
    draw(ctx, art.tip, p.tip);
    draw(ctx, art.tail, p.tail);
    draw(ctx, art.torso, p.torso);
    draw(ctx, art.neck, p.neck);
    face(ctx, art, p);
    paintLeg(ctx, art.nearLeg, front);
    forelimb(ctx, art.nearArm, right, p);
    ctx.restore();
  };
}
