import { line, mix, oval, part, portrait, ramp, skin, tau, type Point } from './aerialArt'

const { sin, cos } = Math
const between = (a: Point, b: Point, t: number) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) })

export function createFlight(canvas: HTMLCanvasElement, source: HTMLImageElement, width: number) {
  const ctx = portrait(canvas, source, width)
  const membrane = skin(ctx, source, 1010, 320, 120, 80)
  const gold = skin(ctx, source, 286, 432, 56, 55)
  const breast = skin(ctx, source, 729, 450, 60, 66)
  const skull = part(source, 250, 12, 360, 700,
    'M255 708L330 591 413 488 463 399 489 333 501 244 494 78 568 12 605 14 553 206 554 262 592 287 585 341 562 366 528 406 491 454 420 545 324 653Z')
  const jaw = part(source, 345, 340, 270, 450,
    'M350 790L402 665 457 569 493 471 529 389 558 353 581 345 607 397 539 514 462 650Z')
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  return (phase: number) => {
    ctx.clearRect(0, 0, 1600, 900)
    // Three strokes, then the wrists lock and the animal banks into a long glide.
    const turn = phase * tau
    const power = ramp(.08, .195, phase) * (1 - ramp(.595, .74, phase))
    const beat = (phase - .1) * tau * 5
    const stroke = beat + .19 * sin(beat)
    const yaw = .47 + .19 * sin(turn - .8)
    const bank = (.29 - .24 * power) * sin(turn + 1.1)
    const pitch = .51 + .05 * sin(turn) + .049 * power * sin(stroke - .4)
    const x0 = 788 - 31 * sin(turn - .53)
    const y0 = 430 + 34 * cos(turn - 1) - 24 * power * sin(stroke - .64)
    const cy = cos(yaw), sy = sin(yaw), cb = cos(bank), sb = sin(bank)
    const cp = cos(pitch), sp = sin(pitch)
    // Project in body coordinates. Forward points towards the observer and slightly left.
    function project(side: number, forward: number, down: number) {
      const x = side * cb - down * sb
      const v = side * sb + down * cb
      const z = forward * cp + v * sp
      const scale = 5600 / (5600 - x * sy - z * cy)
      return { x: x0 + (x * cy - z * sy) * scale, y: y0 + (v * cp - forward * sp) * scale }
    }
    const hip = project(0, -160, 16)
    const shoulder = project(0, 25, 0)
    function leg(side: number) {
      const knee = project(side * 77, -175, 39)
      const heel = project(side * 55, -280, 11 + 9 * sin(turn * 2 + side))
      line(ctx, hip, knee, 42, '#8d6338')
      line(ctx, knee, heel, 18, '#4b3f35')
      line(ctx, knee, heel, 9, '#92724b')
      for (let t = -1; t <= 1; t++) {
        const toe = project(side * 48 + t * 15, -341 + 7 * Math.abs(t), 15 + t * 6)
        line(ctx, heel, toe, 8, '#51463b')
        line(ctx, heel, toe, 3, '#ad976b')
      }
    }
    function wing(side: number) {
      // Humerus, forearm, then the three long phalanges of the wing finger.
      // Profile and sweep change independently, retaining each bone's length.
      let out = 49, fore = 29, down = 2
      const front = [project(side * out, fore, down)]
      const rear = [project(side * 55, -262, 13)]
      const fold = power * (.5 + .5 * cos(stroke - .7))
      function bone(length: number, sweep: number, elevation: number, chord: number) {
        out += length * cos(sweep) * cos(elevation)
        fore += length * sin(sweep) * cos(elevation)
        down += length * sin(elevation)
        front.push(project(side * out, fore, down))
        rear.push(project(side * out, fore - chord, down + chord * (.07 - .1 * power * cos(stroke))))
      }
      const flex = (lag: number) => power * sin(stroke - lag + side * .046)
      bone(137, -.51 - .33 * fold, -.12 - .75 * flex(.02), 167)
      bone(168, .77 + .24 * fold, -.085 - .62 * flex(.26), 278)
      bone(176, -.13 - .27 * fold, .005 - .56 * flex(.69), 201)
      bone(133, -.29 - .26 * fold, .08 - .51 * flex(1.12), 107)
      bone(94, -.53 - .14 * fold, .17 - .58 * flex(1.49), 0)
      const root = front[0], wrist = front[2], tip = front[5]
      const shape = new Path2D()
      shape.moveTo(root.x, root.y)
      shape.lineTo(front[1].x, front[1].y)
      shape.lineTo(wrist.x, wrist.y)
      for (let j = 3; j <= 5; j++) shape.lineTo(front[j].x, front[j].y)
      for (let j = 4; j >= 1; j--) {
        const next = between(rear[j], rear[j - 1], .5)
        shape.quadraticCurveTo(rear[j].x, rear[j].y, next.x, next.y)
      }
      shape.lineTo(rear[0].x, rear[0].y)
      shape.lineTo(hip.x, hip.y)
      shape.lineTo(shoulder.x, shoulder.y)
      shape.closePath()
      ctx.save()
      ctx.clip(shape)
      const shade = ctx.createLinearGradient(root.x, root.y, tip.x, tip.y)
      shade.addColorStop(0, '#4d352b')
      shade.addColorStop(.27, '#ae7942')
      shade.addColorStop(.56, '#e4ae55')
      shade.addColorStop(.83, '#b58741')
      shade.addColorStop(1, '#473935')
      ctx.fillStyle = shade
      ctx.fill(shape)
      const dx = (tip.x - root.x) / 580, dy = (tip.y - root.y) / 580
      membrane.setTransform(new DOMMatrix([dx, dy, 0, 1, root.x, root.y]))
      ctx.globalAlpha = .59
      ctx.fillStyle = membrane
      ctx.fill(shape)
      ctx.globalAlpha = 1
      const rim = ctx.createLinearGradient(wrist.x, wrist.y, rear[2].x, rear[2].y)
      rim.addColorStop(0, '#311d16c9')
      rim.addColorStop(.33, '#ffce6b36')
      rim.addColorStop(.8, '#f2b55c16')
      rim.addColorStop(1, '#3c322c99')
      ctx.fillStyle = rim
      ctx.fill(shape)
      // Fine radiating tension lines follow the articulated wing rather than the screen.
      for (let i = 0; i < 26; i++) {
        const j = Math.floor(i / 6)
        const t = (i % 6) / 6
        const a = between(front[j], front[j + 1], t)
        const b = between(rear[j], rear[j + 1], t)
        const start = between(a, wrist, .25 + .15 * sin(i))
        line(ctx, start, b, 1 + (i % 3), i % 4 ? '#45231036' : '#fff0b72e')
      }
      if (side < 0 || power > 0) {
        ctx.fillStyle = 'rgba(32,21,17,' + ((side < 0 ? .24 : 0) + .17 * power * (.5 + .5 * sin(stroke))) + ')'
        ctx.fill(shape)
      }
      ctx.strokeStyle = '#f7d7948a'
      ctx.lineWidth = 4
      ctx.stroke(shape)
      ctx.restore()
      // The leading edge carries the spotted yellow skin. Fingers above the wrist stay free.
      gold.setTransform(new DOMMatrix([dx, dy, 0, 1, wrist.x, wrist.y]))
      for (let j = 0; j < 5; j++) {
        const a = front[j], b = front[j + 1]
        const thickness = [39, 25, 23, 15, 8][j]
        line(ctx, a, b, thickness + 4, '#544134')
        line(ctx, a, b, thickness, gold)
        line(ctx, a, b, thickness * .22, '#ffedab9e')
      }
      for (let j = 0; j < 3; j++) {
        const knuckle = { x: wrist.x + side * (j * 7 - 10), y: wrist.y - 10 }
        const claw = { x: knuckle.x - 9 + j * 5, y: knuckle.y - 18 + Math.abs(j - 1) * 5 }
        line(ctx, knuckle, claw, 6, '#a48150')
        line(ctx, claw, { x: claw.x - 5, y: claw.y - 6 }, 3, '#ece4cf')
      }
    }

    leg(-1)
    leg(1)
    wing(-1)
    const axis = Math.atan2(hip.y - shoulder.y, hip.x - shoulder.x)
    const middle = between(shoulder, hip, .45)
    const bodyLight = ctx.createRadialGradient(shoulder.x - 10, shoulder.y + 24, 4, middle.x, middle.y, 168)
    bodyLight.addColorStop(0, '#ffeaaa88')
    bodyLight.addColorStop(.45, '#7c4c2b5a')
    bodyLight.addColorStop(1, '#241717ee')
    breast.setTransform(new DOMMatrix().translate(middle.x, middle.y).rotate(axis * 180 / Math.PI))
    oval(ctx, middle, 163, 83, breast, axis)
    oval(ctx, middle, 163, 83, bodyLight, axis)
    wing(1)
    // Stabilise the gaze as the shoulders rise, then dip the bill during the bank.
    const head = project(-37 - 36 * sin(turn), 232, -7 + 11 * power * sin(stroke - .64))
    const nape = { x: head.x + 27, y: head.y + 13 }
    const neck = new Path2D()
    neck.moveTo(shoulder.x, shoulder.y + 13)
    neck.bezierCurveTo(shoulder.x - 50, shoulder.y + 15, head.x + 116, head.y + 44, nape.x, nape.y)
    const throat = ctx.createLinearGradient(head.x, head.y, shoulder.x, shoulder.y)
    throat.addColorStop(0, '#3f3832')
    throat.addColorStop(.52, '#bd8c43')
    throat.addColorStop(1, '#dfba8040')
    ctx.lineWidth = 82
    ctx.strokeStyle = breast
    ctx.stroke(neck)
    ctx.strokeStyle = throat
    ctx.stroke(neck)
    ctx.save()
    ctx.translate(head.x, head.y)
    ctx.rotate(.68 - .11 * sin(turn + .2) - .04 * sin(2 * turn))
    ctx.scale(.59 - .08 * cos(turn), .57)
    ctx.translate(-552, -338)
    const call = ramp(.74, .81, phase) * (1 - ramp(.83, .94, phase))
    ctx.save()
    ctx.translate(565, 355)
    ctx.rotate(.203 - .177 * call)
    ctx.translate(-565, -355)
    jaw(ctx)
    ctx.restore()
    skull(ctx)
    ctx.restore()
  }
}
