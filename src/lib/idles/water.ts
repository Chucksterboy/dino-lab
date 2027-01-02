import { line, mix, oval, part, portrait, ramp, skin, tau, type Point } from './aerialArt'

type Context = CanvasRenderingContext2D
type Sprite = ReturnType<typeof part>
const { cos, sin } = Math
const p = (x: number, y: number) => ({ x, y })
const pulse = (phase: number, a: number, b: number, c: number, d: number) =>
  ramp(a, b, phase) - ramp(c, d, phase)

// Local coordinates on a rotating bone. Next joints and contact effects use
// the same transform as the corresponding piece of portrait artwork.
function joint(pivot: Point, at: Point, angle: number) {
  const c = cos(angle), s = sin(angle)
  function point(x: number, y: number) {
    return p(at.x + c * (x - pivot.x) - s * (y - pivot.y), at.y + s * (x - pivot.x) + c * (y - pivot.y))
  }
  function paint(ctx: Context, sprite: Sprite) {
    ctx.save()
    ctx.transform(c, s, -s, c, at.x, at.y)
    ctx.translate(-pivot.x, -pivot.y)
    sprite(ctx)
    ctx.restore()
  }
  return { point, paint }
}

function wet(ctx: Context, y: number) {
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  const blue = ctx.createLinearGradient(0, y, 0, y + 352)
  blue.addColorStop(0, '#b5f4e675')
  blue.addColorStop(.03, '#1a969738')
  blue.addColorStop(.5, '#11627263')
  blue.addColorStop(1, '#1033449b')
  ctx.fillStyle = blue
  ctx.fillRect(0, y, 1600, 900 - y)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = '#0003'
  ctx.fillRect(0, y, 1600, 900 - y)
  ctx.restore()
}

function wake(ctx: Context, x: number, y: number, t: number, span: number) {
  ctx.save()
  const strength = ctx.globalAlpha
  for (let j = 0; j < 3; j++) {
    const u = (t + j / 3) % 1
    ctx.globalAlpha = sin(Math.PI * u) * .68 * strength
    ctx.strokeStyle = j === 1 ? '#a6f2e8' : '#64b1b6'
    ctx.lineWidth = 5 - 3 * u
    ctx.beginPath()
    ctx.ellipse(x, y, span * (.21 + .79 * u), (6 + span * .07) * u, 0, .24 + .14 * j, 2.95)
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(x, y, span * (.16 + .84 * u), (6 + span * .06) * u, 0, 3.22, 4.5 + .31 * j)
    ctx.stroke()
  }
  ctx.restore()
}

function splash(ctx: Context, x: number, y: number, time: number, height: number) {
  if (time < 0 || time > 1) return
  ctx.save()
  for (let j = 0; j < 17; j++) {
    const u = time * (1 + .35 * sin(j * 3) ** 2)
    if (u >= 1) continue
    ctx.globalAlpha = .85 * (1 - u ** 3)
    const dx = ((j % 2 ? -1 : 1) * 61 + 122 * sin(j * 2.87)) * u
    const dy = height * 4 * u * (1 - u) * (.48 + .52 * cos(j * .66) ** 2)
    oval(ctx, p(x + dx, y - dy), 3 + j % 3, 5 + j % 7, '#b3efed', Math.atan2(dx, height * (1 - 2 * u)))
  }
  ctx.restore()
}

function crocodile(ctx: Context, source: HTMLImageElement) {
  const body = part(source, 345, 195, 638, 384,
    'M363 218L615 199 967 277 965 504 850 542 786 560 714 558 552 532 481 495 414 446Z')
  const arm = part(source, 405, 387, 186, 246, 'M476 402L521 412 559 447 582 505 552 591 522 631 407 632 409 572 468 562 503 499 472 463Z')
  const leg = part(source, 831, 389, 183, 244, 'M843 478Q837 399 899 397L966 478 1013 577 987 631 868 628 880 579 931 576 854 544Z')
  const head = part(source, 113, 194, 383, 157,
    'M116 202L460 197 494 309 423 321 368 295 330 297 272 316 223 306 195 318 188 298 161 318 154 303 143 315 141 295 127 307 115 293Z')
  const jaw = part(source, 112, 280, 360, 161,
    'M115 304L131 289 141 304 156 299 170 309 195 299 209 307 218 297 225 313 242 308 249 300 257 312 267 303 279 313 360 293 434 313 448 390 398 427 120 367Z')
  const scutes = skin(ctx, source, 414, 264, 79, 79)
  const tail = part(source, 915, 298, 604, 276, 'M918 310L1517 346 1516 529 1415 506 1305 556 1230 565 1110 571 1030 562 923 516Z')
  const root = p(839, 407)
  return (phase: number) => {
    const t = tau * phase
    const rush = pulse(phase, .301, .372, .449, .725)
    const rise = pulse(phase, .305, .401, .466, .59)
    const bite = pulse(phase, .288, .361, .375, .41) + .37 * pulse(phase, .427, .454, .461, .49)
    const plane = 462
    const at = p(846 - 68 * rush + 13 * sin(t * 2), 554 - 86 * rise + 7 * sin(t * 3))
    const angle = .029 * sin(t * 2) + rise * .191
    const trunk = joint(root, at, angle)
    // A lateral travelling wave drives the tail. Looking across its length,
    // the tip foreshortens as it sweeps towards or away from the viewer.
    let origin = trunk.point(934, 443)
    const back = [443, 465, 488, 493, 493, 465, 444, 488]
    for (let i = 0; i < 7; i++) {
      const x = 934 + i * 84
      const wave = 3 * t - .58 * i + .86 * rush
      const yaw = (.13 + .107 * i) * sin(wave) * (1 + .29 * rush)
      const side = cos(yaw)
      const bend = angle * (1 - i / 7) + sin(yaw) * .4
      const dy = back[i + 1] - back[i]
      ctx.save()
      ctx.translate(origin.x, origin.y)
      ctx.rotate(bend)
      ctx.scale(side, 1)
      ctx.translate(-x, -back[i])
      ctx.beginPath()
      ctx.rect(x - 11, 300, 106, 278)
      ctx.clip()
      tail(ctx)
      ctx.restore()
      origin = p(origin.x + 84 * side * cos(bend) - dy * sin(bend), origin.y + 84 * side * sin(bend) + dy * cos(bend))
    }
    trunk.paint(ctx, body)
    joint(p(512, 431), trunk.point(512, 431), -.84 + .18 * sin(3 * t) - .46 * rush).paint(ctx, arm)
    joint(p(883, 438), trunk.point(883, 438), -.75 - .21 * cos(t * 3) - .34 * rush).paint(ctx, leg)
    const hinge = trunk.point(406, 311)
    const pitch = angle + .05 * cos(2 * t) + .31 * bite
    const mandible = pitch - .91 * bite
    oval(ctx, hinge, 84, 86, scutes, angle)
    if (bite > .01) {
      const rim = joint(p(406, 311), hinge, pitch).point(189, 304)
      const tongue = joint(p(406, 311), hinge, mandible).point(207, 307)
      ctx.beginPath()
      ctx.moveTo(rim.x, rim.y)
      ctx.quadraticCurveTo(hinge.x - 53, hinge.y + 11, tongue.x, tongue.y)
      ctx.lineTo(hinge.x + 18, hinge.y)
      ctx.fillStyle = '#4d1e20'
      ctx.fill()
      line(ctx, hinge, tongue, 16, '#a96250')
    }
    joint(p(406, 311), hinge, mandible).paint(ctx, jaw)
    joint(p(406, 311), hinge, pitch).paint(ctx, head)
    wet(ctx, plane)
    wake(ctx, 382, plane + 12, phase * 4, 348)
    wake(ctx, 911, plane, phase * 3, 376)
    splash(ctx, 220, plane, (phase - .32) / .152, 194)
    splash(ctx, 480, plane, (phase - .546) / .134, 80)
  }
}

function minnow(ctx: Context, center: Point, rotation: number, length: number, t: number) {
  if (length < .015) return
  ctx.save()
  ctx.translate(center.x, center.y)
  ctx.rotate(rotation)
  ctx.scale(length, length)
  const silver = ctx.createLinearGradient(0, -24, 0, 22)
  silver.addColorStop(0, '#214958')
  silver.addColorStop(.49, '#7db8c2')
  silver.addColorStop(.74, '#e4f1da')
  silver.addColorStop(1, '#a8c6b3')
  ctx.fillStyle = silver
  ctx.beginPath()
  ctx.moveTo(-86, 0)
  ctx.quadraticCurveTo(-55, -40, 58, -6)
  const wag = 18 * sin(21 * t)
  ctx.lineTo(90, wag - 23)
  ctx.lineTo(78, wag)
  ctx.lineTo(90, wag + 23)
  ctx.lineTo(58, 6)
  ctx.quadraticCurveTo(-56, 40, -86, 0)
  ctx.fill()
  oval(ctx, p(-63, -4), 6, 6, '#142927')
  oval(ctx, p(-64, -5), 2, 2, '#effddf')
  line(ctx, p(-42, -5), p(12, -3), 3, '#fffde18f')
  ctx.restore()
}

function fisher(ctx: Context, source: HTMLImageElement) {
  const legs = part(source, 462, 300, 469, 566,
    'M651 364L686 417 660 487 676 638 665 724 651 851 465 853 463 720 588 668 584 439Z M801 475L855 443 926 647 907 858 768 860 773 720 865 685 848 594 802 539Z')
  const body = part(source, 431, 173, 467, 313,
    'M452 328L549 213 761 183 879 212 873 328 775 429 587 445 480 431Z')
  const tail = part(source, 803, 151, 793, 215, 'M809 203L1593 154 1594 361 988 354 841 337Z')
  const farArm = part(source, 450, 387, 129, 219, 'M459 392L561 426 574 601 459 604Z')
  const fan = part(source, 589, 274, 270, 392,
    'M592 391L677 274 688 301 675 369 795 390 842 470 810 546 853 656 710 665 669 532 686 458 605 451Z')
  const neck = part(source, 357, 45, 233, 383, 'M369 64L508 53 526 260 581 337 548 424 430 387 394 220 373 180Z')
  const skull = part(source, 24, 35, 461, 224,
    'M26 198L359 38 430 38 478 95 453 170 364 137 254 175 107 238 33 253Z')
  const jaw = part(source, 31, 126, 390, 143, 'M32 247L117 222 291 150 376 127 416 182 361 221 80 266Z')
  const plumage = skin(ctx, source, 426, 174, 65, 89)
  return (phase: number) => {
    const t = phase * tau
    const poise = pulse(phase, .103, .264, .275, .338)
    const strike = pulse(phase, .27, .353, .381, .508)
    const scoop = pulse(phase, .36, .402, .45, .58)
    const swallow = pulse(phase, .636, .718, .749, .867)
    const snatch = pulse(phase, .303, .345, .352, .397)
    const gulp = ramp(.657, .742, phase)
    const rock = .018 * sin(t * 2) - .341 * strike - .08 * poise + .046 * swallow
    const torso = joint(p(767, 327), p(767, 327), rock)
    const neckTurn = -.04 * sin(t * 3) - .32 * poise - 1.32 * strike - .096 * scoop + .055 * swallow
    const throat = joint(p(504, 344), torso.point(504, 344), neckTurn)
    const hinge = throat.point(376, 133)
    const pitch = -.045 * cos(t * 3) - .225 * poise - .84 * strike - .09 * scoop + .32 * swallow
    const head = joint(p(376, 133), hinge, pitch)
    const plane = 751
    ctx.save()
    ctx.translate(71, 47)
    ctx.scale(.92, .92)
    if (phase <= .365 || phase > .78) {
      // Reset the path while the fish is in the bill. The next fish
      // swims in from the same place on both sides of the loop.
      const swim = pulse(phase, 0, .36, .41, .77)
      const approach = phase > .78 ? ramp(.78, 1, phase) : 1
      const grip = head.point(88, 236)
      const catchUp = pulse(phase, .35, .365, .41, .77)
      const x = mix(429, 186, swim) + (1 - approach) * 43
      const y = mix(817 + 10 * sin(4 * t), 804, swim)
      minnow(ctx, p(mix(x, grip.x, catchUp), mix(y, grip.y, catchUp)),
        mix(.077 * sin(6 * t), .06, catchUp), approach, t)
    }
    legs(ctx)
    joint(p(826, 268), torso.point(826, 268), rock * .61 + .065 * sin(2 * t)).paint(ctx, tail)
    joint(p(502, 407), torso.point(502, 407), .32 * strike + .06 * sin(t)).paint(ctx, farArm)
    torso.paint(ctx, body)
    throat.paint(ctx, neck)
    joint(p(643, 409), torso.point(643, 409), -.41 * strike + .1 * scoop + .058 * sin(2 * t)).paint(ctx, fan)
    oval(ctx, hinge, 61, 59, plumage, neckTurn)
    joint(p(376, 133), hinge, pitch - .24 * snatch - .092 * scoop - .19 * swallow).paint(ctx, jaw)
    if (phase > .365 && gulp < 1) {
      const catchPoint = head.point(88 + 254 * gulp, 236 - 93 * gulp)
      const flick = ramp(.365, .526, phase)
      minnow(ctx, catchPoint, flick * (1.22 + .34 * sin(15 * t)) + .06, 1 - gulp ** 3, t)
    }
    head.paint(ctx, skull)
    wet(ctx, plane)
    wake(ctx, 704, plane, phase * 3, 326)
    if (phase > .28 && phase < .67) {
      ctx.save()
      ctx.globalAlpha = pulse(phase, .28, .35, .468, .67)
      wake(ctx, 205, plane, phase * 6, 205)
      ctx.restore()
    }
    splash(ctx, 179, plane, (phase - .344) / .138, 132)
    ctx.restore()
  }
}

function swimmer(ctx: Context, source: HTMLImageElement) {
  const torso = part(source, 451, 230, 457, 362, 'M459 331L527 233 682 247 848 344 903 468 868 566 734 565 690 494 582 448 478 398Z')
  const tail = part(source, 750, 361, 731, 248, 'M765 425L861 370 1077 423 1469 453 1468 602 957 608 754 577Z')
  const neck = part(source, 441, 86, 153, 322,
    'M453 181Q479 92 540 92L579 136 584 232 581 329 537 383 478 377 443 241Z')
  const skull = part(source, 315, 6, 274, 185,
    'M320 94L503 8 574 45 573 139Q562 188 508 181L467 149 481 98 444 107 328 152Z')
  const jaw = part(source, 335, 91, 193, 119, 'M339 196L397 124 459 101 520 94 500 143 473 168 384 209Z')
  const arm = part(source, 473, 327, 197, 213,
    'M516 391L571 351 635 390 655 447 628 483 540 517 515 534 481 509Z')
  const claws = part(source, 300, 480, 276, 253,
    'M490 505L530 492 563 510 516 593 480 733 305 735 301 629Z')
  const farClaws = part(source, 464, 470, 172, 282, 'M614 491L629 510 602 564 616 726 501 751 467 668 531 607Z')
  const thigh = part(source, 620, 354, 202, 263,
    'M621 518Q667 322 774 376L813 453 751 544 737 589 665 606 628 563Z')
  const shin = part(source, 623, 494, 164, 270,
    'M629 534Q653 501 729 516L751 566 758 656 781 719 750 749 704 700 617 594Z')
  const foot = part(source, 637, 684, 151, 179,
    'M700 700L755 694 781 719 748 795 712 856 648 857 647 814Z')
  const down = skin(ctx, source, 695, 398, 77, 83)
  const scales = skin(ctx, source, 733, 691, 30, 33)
  const plane = 440
  const step = (a: Point, length: number, angle: number, depth = 0) => {
    const projected = length * cos(depth)
    return p(a.x + projected * cos(angle), a.y + projected * sin(angle))
  }
  // Use the atlas landmarks as bone lengths. Rotation out of the portrait
  // plane changes the projected length but preserves the width of each joint.
  function bone(sprite: Sprite, a: Point, b: Point) {
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    const rest = Math.atan2(b.y - a.y, b.x - a.x)
    return (from: Point, to: Point) => {
      ctx.save()
      ctx.translate(from.x, from.y)
      ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x))
      ctx.scale(Math.hypot(to.x - from.x, to.y - from.y) / length, 1)
      ctx.rotate(-rest)
      ctx.translate(-a.x, -a.y)
      sprite(ctx)
      ctx.restore()
    }
  }
  const femur = bone(thigh, p(726, 445), p(684, 550))
  const tibia = bone(shin, p(684, 550), p(747, 724))
  const shank = bone(foot, p(747, 724), p(678, 833))
  const fingers = bone(claws, p(518, 511), p(407, 696))

  return (phase: number) => {
    const t = tau * phase
    const dive = pulse(phase, .249, .397, .503, .668)
    const dip = pulse(phase, .223, .337, .501, .602)
    const look = pulse(phase, .69, .764, .822, .97)
    // A pair of faster strokes during the dive. The feet sweep together,
    // followed by a glide with both hocks high under the feathered rump.
    const clock = 3 * phase + 2 * ramp(.155, .731, phase)
    const cycle = clock % 1
    const surge = pulse(cycle, .16, .51, .57, .99)
    const pitch = -.48 - .225 * dive + .028 * surge
    const chest = p(741 - 51 * dive - 23 * surge + 13 * sin(t + .69), 453 + 24 * dive - 6 * surge)
    const trunk = joint(p(721, 459), chest, pitch)
    const shoulder = trunk.point(537, 335)
    // Extend the neck into the water while stabilising the bill.
    const throat = joint(p(537, 335), shoulder, -.5 - .93 * dip + .24 * look + .052 * sin(3 * t))
    const gaze = -.24 - .15 * dip + .12 * look + .025 * sin(2 * t)
    const head = joint(p(522, 126), throat.point(522, 126), gaze)
    const beak = head.point(451, 107)
    const tip = head.point(329, 138)

    function paddle(far: boolean) {
      const u = (clock + (far ? .104 - .072 * dive : 0)) % 1
      // Unfold the web before the power stroke, then turn it edge-on
      // gradually. Stagger these changes so the ankle never snaps back.
      const load = pulse(u, 0, .234, .246, .528)
      const drive = pulse(u, .15, .543, .56, .934)
      const web = pulse(u, .033, .265, .393, .662)
      const hip = trunk.point(far ? 792 : 722, far ? 440 : 450)
      // Knee tucked near the body. The tarsus sweeps aft and the toes
      // pitch edge-on before the folded leg returns in the body's wake.
      const knee = step(hip, 113, .91 - .24 * drive, .63 + .07 * load)
      const hock = step(knee, 185, .21 + .12 * load - .068 * drive, .76 - .54 * drive)
      const base = step(hock, 129, .32 + .51 * load - .17 * drive, .89 - .7 * drive - .3 * load)
      const pitchFoot = .18 + .78 * load + .43 * web
      const fan = .072 + .52 * web
      const flex = .82 - .67 * web
      const middle = step(base, 118, pitchFoot, flex)
      const rear = step(base, 106, pitchFoot - fan, flex)
      const front = step(base, 104, pitchFoot + fan, flex)
      ctx.save()
      ctx.globalAlpha = (far ? .45 : .76) + web * .22
      // A scalloped membrane spans three distinct digits. Keep the heel
      // overlapped with the ankle texture through the entire stroke.
      ctx.fillStyle = '#927463'
      ctx.beginPath()
      ctx.moveTo(base.x, base.y)
      ctx.lineTo(rear.x, rear.y)
      ctx.quadraticCurveTo(mix(base.x, middle.x, .67), mix(base.y, middle.y, .67), middle.x, middle.y)
      ctx.quadraticCurveTo(mix(base.x, middle.x, .67), mix(base.y, middle.y, .67), front.x, front.y)
      ctx.closePath()
      ctx.fill()
      for (const digit of [rear, middle, front]) {
        line(ctx, base, digit, 13, '#423b39')
        line(ctx, base, digit, 8, scales)
      }
      shank(hock, base)
      tibia(knee, hock)
      ctx.restore()
      femur(hip, knee)
      return middle
    }
    paddle(true)
    // Both forelimbs stay folded in a fixed pose relative to the ribcage.
    joint(p(616, 493), trunk.point(560, 415), pitch - 1.25).paint(ctx, farClaws)
    joint(p(802, 475), trunk.point(802, 475), .036 + .026 * sin(2 * t - .65) - .1 * dive).paint(ctx, tail)
    trunk.paint(ctx, torso)
    const blade = paddle(false)
    oval(ctx, shoulder, 62, 63, down, pitch)
    throat.paint(ctx, neck)
    head.paint(ctx, skull)
    joint(p(451, 107), beak, gaze + .23 + .17 * dip - .2 * look).paint(ctx, jaw)
    const elbow = joint(p(577, 391), trunk.point(577, 391), pitch - .53)
    const wrist = elbow.point(518, 511)
    fingers(wrist, step(wrist, 216, pitch + .78, .69))
    elbow.paint(ctx, arm)
    wet(ctx, plane)
    wake(ctx, 532, plane, phase * 4, 306)
    wake(ctx, 1085, plane + 5, clock, 245 + 54 * surge)
    // The jet leaves the trailing edge and carries small bubbles aft.
    if (cycle > .22 && cycle < .85) {
      const age = (cycle - .22) / .63
      ctx.save()
      ctx.globalAlpha = .66 * sin(Math.PI * age)
      for (let i = 0; i < 7; i++) {
        const free = ramp(.21, .53, age)
        const x = mix(blade.x + 28, 1150, free) + age * (150 + i * 20)
        const y = mix(blade.y, 615, free) + 10 * sin(i * 2) + age * (48 - i * 12)
        oval(ctx, p(x, y), 4 + i % 4, 2 + i % 3, '#bfe9d8')
      }
      ctx.restore()
    }
    if (phase > .292 && phase < .664) {
      for (let i = 0; i < 12; i++) {
        const u = (phase - .292 - i * .018) * 6.4
        if (u < 0 || u > 1) continue
        const y = mix(mix(tip.y, 548, u) + 9 * cos(i * 4), plane, u)
        const x = mix(tip.x, 114, u) - 17 + 16 * sin(i + u * 6)
        const r = 4 + (i % 4) * 2
        ctx.save()
        ctx.globalAlpha = sin(u * Math.PI)
        ctx.beginPath()
        ctx.arc(x, y, r, 0, tau)
        ctx.strokeStyle = '#b6f3f6'
        ctx.lineWidth = 2.5
        ctx.stroke()
        oval(ctx, p(x - r * .3, y - r * .4), 2.4, 2, '#d9ffff')
        ctx.restore()
      }
    }
    splash(ctx, 88, plane, (phase - .554) / .119, 57)
  }
}

export function createWater(canvas: HTMLCanvasElement, source: HTMLImageElement, width: number, id: string) {
  const ctx = portrait(canvas, source, width)
  ctx.lineCap = 'round'
  const draw = id === 'deinosuchus' ? crocodile(ctx, source)
    : id === 'austroraptor' ? fisher(ctx, source) : swimmer(ctx, source)
  return (phase: number) => {
    ctx.clearRect(0, 0, 1600, 900)
    draw(phase)
  }
}
