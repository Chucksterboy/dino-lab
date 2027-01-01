import { line, oval, part, portrait, ramp, skin, tau, type Point } from './aerialArt'

const { sin, cos, atan2 } = Math
const p = (x: number, y: number) => ({ x, y })
const direction = (a: Point, b: Point) => atan2(b.y - a.y, b.x - a.x)
const offset = (a: Point, length: number, angle: number) =>
  p(a.x + length * cos(angle), a.y + length * sin(angle))

// Paint an irregular, mossy trunk once per portrait. Its lit edge is the contact
// surface for the four feet. Keep the ends soft against any of the app themes.
function makeTrunk(width: number) {
  const tree = document.createElement('canvas')
  tree.width = Math.ceil(width / 2)
  tree.height = Math.round(width * 9 / 16)
  const ctx = tree.getContext('2d')!
  ctx.scale(tree.width / 800, tree.height / 900)
  ctx.lineCap = 'round'
  let seed = 741
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const bark = new Path2D('M154 -20L333 -20Q333 52 368 111L391 147 387 170Q429 255 445 289L450 307 508 403 514 440 566 531 581 592 629 677Q694 800 766 924L461 924Q398 785 346 712L356 690 302 559 274 446 235 357 214 287 195 164Z')
  const cut = new Path2D('M322 573Q198 525 184 452L141 410 139 363 171 399 173 364 207 405Q241 453 311 457Z')
  ctx.fillStyle = '#412e24'
  ctx.fill(cut)
  for (let j = 0; j < 25; j++) {
    const pos = rand() * 27
    line(ctx, p(172 + pos, 385 + pos * 2), p(298, 480 + pos * 2), rand() * 8, j % 3 ? '#b69a7059' : '#160f0fa8')
  }
  ctx.save()
  ctx.clip(bark)
  const light = ctx.createLinearGradient(190, 60, 345, -4)
  light.addColorStop(0, '#241a18')
  light.addColorStop(.29, '#493227')
  light.addColorStop(.75, '#8c6e4c')
  light.addColorStop(1, '#af9368')
  ctx.fillStyle = light
  ctx.fill(bark)
  for (let i = 0; i < 470; i++) {
    const y = rand() * 1060 - 160
    const x = 99 + rand() * 270 + y * .4
    const size = rand() * 123 + 32
    const thick = 2 + rand() * 13
    const bend = rand() * 28 - 14
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.bezierCurveTo(x + bend, y + size * .38, x + size * .25 - bend, y + size * .51, x + size * .41, y + size)
    ctx.lineWidth = thick
    ctx.strokeStyle = i % 4 ? '#27171069' : '#eadeac50'
    ctx.stroke()
    ctx.translate(thick * .54, 0)
    ctx.lineWidth = thick * .23
    ctx.strokeStyle = i % 5 ? '#d0ae764c' : '#14141488'
    ctx.stroke()
    ctx.translate(-thick * .54, 0)
  }
  for (const [x, y] of [[318, 264], [527, 736], [384, 490]]) {
    for (let j = 6; j > 0; j--) {
      oval(ctx, p(x, y), j * 4, j * 8, j % 2 ? '#201511cc' : '#ae8b5666', -.42)
    }
  }
  for (let i = 0; i < 215; i++) {
    const y = rand() * 900
    const x = 303 + y * .43 - 30 * sin(y * .034) + 65 * rand()
    oval(ctx, p(x, y), 2 + rand() * 8, 1 + rand() * 12, ['#a4b45195', '#445827af', '#222e17ad'][i % 3], -.45)
  }
  ctx.restore()
  function fern(x: number, y: number, a: number, len: number) {
    let prev = p(x, y)
    for (let j = 1; j <= 10; j++) {
      const angle = a - j * .095
      const next = offset(prev, len * .1, angle)
      line(ctx, prev, next, 5 - j * .36, '#7a8c41')
      for (const k of [-1, 1]) {
        const r = len * (.044 + .084 * sin(j * .31))
        const yaw = angle + k * .86
        oval(ctx, offset(next, r * .76, yaw), r, r * .25, k > 0 ? '#6c8538' : '#425928', yaw)
        line(ctx, next, offset(next, r * 1.4, yaw), 1.6, '#c2db775e')
      }
      prev = next
    }
  }
  fern(402, 722, -2.04, 285)
  fern(411, 739, -2.63, 300)
  fern(399, 712, -3.14, 185)
  fern(258, 270, -2.18, 165)
  fern(229, 250, -2.68, 116)
  const fade = ctx.createLinearGradient(0, 0, 0, 900)
  fade.addColorStop(0, 'transparent')
  fade.addColorStop(.17, '#000')
  fade.addColorStop(.83, '#000')
  fade.addColorStop(1, 'transparent')
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 800, 900)
  return tree
}

// Solve the joint against a planted wrist or ankle, keeping the two limb
// lengths fixed as the chest rises and the hips coil back.
function hinge(a: Point, b: Point, upper: number, lower: number, sign: number) {
  const d = Math.hypot(b.x - a.x, b.y - a.y)
  const c = (upper * upper + d * d - lower * lower) / (2 * d * upper)
  return offset(a, upper, direction(a, b) + sign * Math.acos(Math.max(-1, Math.min(1, c))))
}

export function createPerch(canvas: HTMLCanvasElement, source: HTMLImageElement, width: number) {
  const ctx = portrait(canvas, source, width)
  const tree = makeTrunk(width)
  const scales = skin(ctx, source, 691, 420, 75, 59)
  const torso = part(source, 426, 230, 412, 311,
    'M430 399Q452 325 501 255L673 267 835 364 826 486 728 525 633 508 458 441Z')
  const skull = part(source, 18, 136, 325, 194,
    'M19 246Q78 184 152 181L168 138 263 139 324 194 338 255 303 286 258 297 192 301 152 325 16 322Z')
  const throat = part(source, 188, 286, 178, 145, 'M192 298L278 287 356 364 305 424 194 415Z')
  const arm = part(source, 450, 346, 164, 127, 'M453 407Q464 326 543 365L537 392 599 422 609 452 575 461 520 438 465 434Z')
  const forearm = part(source, 523, 416, 94, 137, 'M575 432Q607 415 612 451L569 548 533 545Z')
  const hand = part(source, 505, 512, 93, 155, 'M541 513L568 518 598 604 582 660 505 659 506 558Z')
  const thigh = part(source, 648, 364, 163, 218, 'M663 458Q690 343 753 371L806 412 786 489 729 553 687 571 652 540Z')
  const shin = part(source, 676, 504, 167, 149, 'M681 542Q704 499 743 518L841 617 823 647 779 619 706 578Z')
  const foot = part(source, 683, 594, 167, 197, 'M795 608L839 615 820 749 810 789 684 787 710 743 753 727Z')
  ctx.lineCap = 'round'
  const base = p(720, 418)
  function place(draw: typeof torso, pivot: Point, at: Point, angle: number, sx = 1, sy = sx) {
    ctx.save()
    ctx.translate(at.x, at.y)
    ctx.rotate(angle)
    ctx.scale(sx, sy)
    ctx.translate(-pivot.x, -pivot.y)
    draw(ctx)
    ctx.restore()
  }
  function limb(draw: typeof torso, start: Point, end: Point, a: Point, b: Point) {
    const length = Math.hypot(b.x - a.x, b.y - a.y) / Math.hypot(end.x - start.x, end.y - start.y)
    place(draw, start, a, direction(a, b) - direction(start, end), length)
  }

  return (phase: number) => {
    ctx.clearRect(0, 0, 1600, 900)
    const t = tau * phase
    const breath = sin(3 * t + .22 * sin(t))
    const coil = ramp(.315, .395, phase) - ramp(.445, .555, phase)
    const lean = ramp(.73, .816, phase) - ramp(.864, .988, phase)
    const angle = .944 - .038 * coil + .045 * lean + .012 * breath
    const hip = p(802 - coil * 47 - lean * 15, 447 + 6 * breath + 23 * coil - 17 * lean)
    const bodyPoint = (x: number, y: number) => p(hip.x + (x - base.x) * cos(angle) - (y - base.y) * sin(angle),
      hip.y + (x - base.x) * sin(angle) + (y - base.y) * cos(angle))
    const shoulder = bodyPoint(503, 392)
    // Each tail section follows the body with a little more delay at the tip.
    const spine = [p(790, 433), p(952, 470), p(1075, 467), p(1190, 424), p(1321, 343), p(1447, 286), p(1581, 276)]
    let pivot = bodyPoint(spine[0].x, spine[0].y)
    for (let i = 0; i < spine.length - 1; i++) {
      const a = spine[i], b = spine[i + 1]
      const q = i / (spine.length - 2)
      const bend = angle * (1 - q) + q * (-.32 + .31 * sin(2 * t - q * 2.6) + .14 * sin(t * 4 - 2.1 * q))
      const x = a.x - 10
      ctx.save()
      ctx.translate(pivot.x, pivot.y)
      ctx.rotate(bend)
      ctx.drawImage(source, x, 250, b.x - x + 8, 277, -10, 250 - a.y, b.x - x + 8, 277)
      ctx.restore()
      pivot = offset(pivot, Math.hypot(b.x - a.x, b.y - a.y), direction(a, b) + bend)
    }
    scales.setTransform(new DOMMatrix().translate(hip.x, hip.y).rotate(angle * 180 / Math.PI))
    const farElbow = p(582 + 6 * breath, 333 + coil * 24)
    const farKnee = p(607 + 9 * breath, 450 - lean * 18)
    for (const [a, b, size] of [
      [shoulder, farElbow, 48], [farElbow, p(470, 306), 34],
      [hip, farKnee, 98], [farKnee, p(653, 565), 56], [p(653, 565), p(578, 556), 40],
    ] as const) {
      line(ctx, a, b, size, scales)
      line(ctx, a, b, size, '#18210f8f')
    }
    ctx.drawImage(tree, 0, 0, 800, 900)
    place(hand, p(552, 533), p(477, 313), 1.14, .84)
    place(foot, p(817, 621), p(667, 558), 1.04, .81)
    place(torso, base, hip, angle)
    const ankle = p(716, 650)
    const knee = hinge(hip, ankle, 123, 155, 1)
    limb(thigh, p(727, 419), p(699, 530), hip, knee)
    limb(shin, p(706, 537), p(816, 619), knee, ankle)
    place(foot, p(817, 621), ankle, .85)
    const wrist = p(598, 429)
    const elbow = hinge(shoulder, wrist, 109, 109, -1)
    limb(arm, p(498, 390), p(584, 438), shoulder, elbow)
    limb(forearm, p(585, 440), p(553, 533), elbow, wrist)
    place(hand, p(553, 533), wrist, 1.02)

    // Hold the right-facing profile while the chest moves under the neck.
    const head = p(751, 127 + 3 * breath + 12 * coil)
    const neck = new Path2D()
    neck.moveTo(shoulder.x - 9, shoulder.y + 4)
    neck.quadraticCurveTo(shoulder.x - 44, head.y + 37, head.x - 57, head.y + 47)
    ctx.lineWidth = 124
    ctx.strokeStyle = scales
    ctx.stroke(neck)
    const neckLight = ctx.createLinearGradient(head.x, head.y, shoulder.x, shoulder.y + 10)
    neckLight.addColorStop(0, '#0e1c0da8')
    neckLight.addColorStop(.6, '#50612434')
    neckLight.addColorStop(1, '#16211200')
    ctx.strokeStyle = neckLight
    ctx.stroke(neck)
    ctx.save()
    ctx.translate(head.x, head.y)
    ctx.rotate(.1)
    place(throat, p(264, 298), p(-48, 65), .16, .89, .56 + .1 * breath + .19 * coil)
    place(skull, p(193, 209), p(0, 0), 0, -1, 1)
    const blink = [ .081, .487, .825 ].reduce((s, x) => s * ramp(0, .009, Math.abs(phase - x)), 1)
    if (blink < 1) oval(ctx, p(0, 2), 13, 13 * (1 - blink), '#46472c')
    ctx.restore()
  }
}
