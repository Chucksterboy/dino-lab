import { dryo, dryoPose, pachy, pachyPose, tenonto, tenontoPose } from './leapPose';
import { deg, ramp, type LegRig, type Point } from './stridePose';
import { drawLeg, groundShadows, limb, pivot, portrait, type Cut, type Ctx, type LegLayers } from './strideArt';

const { sin, cos, hypot, sqrt } = Math;

function dryoLeg(cut: Cut, shade: boolean): LegLayers {
  return {
    thigh: cut([543,296,224,296],
      'M561 485 Q582 303 644 315 C774 324 783 419 671 509 Q643 597 577 551Z',
      shade,[610,502,211]),
    shin: cut([557,463,126,275],
      'M565 517 Q587 458 650 503 L658 547 Q675 557 661 611 L681 710 Q657 752 629 712 Q623 649 592 611Z',shade),
    heel: cut([570,664,121,169],
      'M624 710 Q644 659 680 696 L684 739 L639 808 Q612 846 582 794Z',shade),
    sole: shade ? [754,787] : undefined,
    foot: shade
      ? cut([649,747,152,96], 'M652 838 V795 L713 789 Q754 731 793 771 L793 839Z')
      : cut([479,772,179,85], 'M480 855 V810 H563 Q596 775 640 787 L651 855Z'),
  };
}

function pachyLeg(cut: Cut, shade: boolean): LegLayers {
  return {
    thigh: cut([817,211,236,355],
      'M843 240 Q935 211 1013 299 Q1047 355 1013 483 Q1001 569 916 551 Q869 467 843 240Z',
      shade,[934,470,247]),
    shin: cut([859,414,211,330],
      'M877 485 Q908 407 999 458 Q1051 543 1030 583 L1067 678 Q1031 746 978 690 Q979 647 918 579Z',shade),
    heel: cut([952,633,124,146],
      'M966 677 Q1013 626 1064 660 L1070 742 Q1031 782 963 757Z',shade),
    sole: shade ? [810,746] : undefined,
    foot: shade
      ? cut([652,686,226,156], 'M654 838 V766 L757 741 Q816 674 874 710 V835Z')
      : cut([881,705,237,139], 'M886 837 V767 L956 748 Q986 706 1059 733 L1104 840Z'),
  };
}

function tenontoLeg(cut: Cut, shade: boolean): LegLayers {
  return {
    thigh: cut([442,256,215,268],
      'M466 317 Q569 253 633 324 Q617 389 555 464 Q549 525 489 507 Q444 439 466 317Z',
      shade,[516,453,191]),
    shin: cut([454,419,133,195],
      'M468 467 Q481 418 551 458 L567 494 L564 538 L580 581 Q556 625 527 576 Q530 553 493 526Z',shade),
    heel: cut([495,546,97,107],
      'M524 572 Q549 536 580 566 L561 636 Q529 661 511 623Z',shade),
    sole: shade ? [681,625] : undefined,
    foot: shade
      ? cut([609,593,114,74], 'M611 666 V620 L647 617 Q683 581 720 611 V666Z')
      : cut([450,603,127,69], 'M454 668 V625 H503 Q521 600 563 617 L566 670Z'),
  };
}

type Pose = {
  x: number; y: number; pitch: number;
  near: ReturnType<typeof dryoPose>['near'];
  far: ReturnType<typeof dryoPose>['far'];
};

// Forelimbs are part of the body pose on the bipeds. Tenonto has its own
// ground-locked wrist and elbow chain, drawn on both sides of the ribcage.
function stage<T extends Pose>(ctx: Ctx, cut: Cut, rig: LegRig, legs: typeof dryoLeg,
  size: number, sample: (phase: number) => T, upper: (pose: T) => void,
  arm?: (pose: T, far: boolean) => void, effects?: (phase: number) => void) {
  const near = legs(cut,false), far = legs(cut,true);
  const shadows = groundShadows(ctx,rig);
  return (t: number) => {
    const pose = sample(t);
    ctx.save();
    ctx.translate((1-size)*800,854 - size*pose.near.ground);
    ctx.scale(size,size);
    shadows(pose);
    arm?.(pose,true);
    drawLeg(ctx,rig,far,pose.far);
    ctx.save();
    ctx.translate(pose.x,pose.y);
    ctx.rotate(pose.pitch*deg);
    ctx.translate(-rig.hip[0],-rig.hip[1]);
    upper(pose);
    ctx.restore();
    arm?.(pose,false);
    drawLeg(ctx,rig,near,pose.near);
    effects?.(t);
    ctx.restore();
  };
}

function dryosaurus(ctx: Ctx, cut: Cut) {
  const head = cut([169,30,207,196], 'M177 32 H370 L354 221 L177 200Z');
  const neck = cut([214,167,169,162], 'M219 173 H374 L353 305 L248 322Z');
  const torso = cut([225,217,739,338],
    'M234 284 L955 223 L953 529 L795 522 L594 518 Q535 472 390 461 L302 408 L241 364Z');
  const forearm = cut([281,322,130,254],
    'M300 364 Q317 319 348 353 L398 408 L381 561 L336 562 L340 472 L349 422Z');
  const backArm = cut([269,383,89,175],
    'M298 406 L350 429 L326 478 L338 554 H271Z');
  const tail = cut([875,335,339,261], 'M891 341 H1202 L1207 587 H878Z');
  const tip = cut([1165,409,420,165], 'M1178 413 H1583 V572 H1168Z');
  return stage(ctx,cut,dryo,dryoLeg,.88,dryoPose,pose => {
    const {air,cycle,glance,land,brace} = pose;
    pivot(ctx,922,450,3*brace - 2*land + 4*air + 1.5*sin(2*cycle),() => {
      tail();
      pivot(ctx,1190,513,8*sin(2*cycle - 1.1) + 4*land,tip);
    });
    pivot(ctx,331,418,12*air-7*land + 3*cos(3*cycle),backArm);
    torso();
    pivot(ctx,307,294,-8*glance - 13*air - 4*land + 2*sin(3*cycle),() => {
      neck();
      pivot(ctx,310,194,14*glance + 10*air - 7*land - 4*brace,head);
    });
    pivot(ctx,320,364,-16*air + 12*land + 6*brace - 4*cos(3*cycle),forearm);
  });
}

// Each spray starts at a pushing foot. Small stones leave the ground with
// different launch velocities and settle under a common gravitational pull.
function gravel(ctx: Ctx, t: number, x: number, y: number, direction: number) {
  if (t <= 0 || t > .5) return;
  ctx.save();
  ctx.translate(x + direction*196*t,y - 52*t);
  ctx.scale(44 + 210*t,13 + 84*t);
  const dust = ctx.createRadialGradient(0,0,0,0,0,1);
  dust.addColorStop(0,'#a98864');
  dust.addColorStop(1,'transparent');
  ctx.globalAlpha = .46*sin(t*2*Math.PI);
  ctx.fillStyle = dust;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
  for (let i=0; i<13; i++) {
    const age = t - (i%4)*.017;
    const speed = 140 + (i*79 % 240);
    const height = speed*age - 975*age*age;
    if (age < 0 || height < 0) continue;
    const size = 3 + (i*23 % 6);
    ctx.save();
    ctx.translate(x + direction*(age*(185 + i*37) + i*3), y - height);
    ctx.rotate(i + age*16);
    ctx.globalAlpha = .69*(1-ramp(.06,.41,age));
    ctx.fillStyle = i%2 ? '#c5a486' : '#8e7664';
    ctx.beginPath();
    ctx.moveTo(-size,0);
    ctx.lineTo(-size*.1,-size*.64);
    ctx.lineTo(size*.74,0);
    ctx.lineTo(0,size*.72);
    ctx.fill();
    ctx.restore();
  }
}

function pachycephalosaurus(ctx: Ctx, cut: Cut) {
  const head = cut([75,39,439,407], 'M79 43 H503 L491 369 L387 442 L78 420Z');
  const torso = cut([377,87,747,503],
    'M423 96 H1117 V562 L904 564 L680 528 Q557 506 459 454 L391 385Z');
  const forelimb = cut([465,412,110,131], 'M471 422 L570 461 L563 537 L481 538Z');
  const tail = cut([1063,310,490,308], 'M1082 320 H1550 V593 H1066Z');
  return stage(ctx,cut,pachy,pachyLeg,.88,pachyPose,pose => {
    const {cycle,gather,lower,rush,hit} = pose;
    pivot(ctx,1096,456,6*lower - 4*hit + 2*sin(cycle*2),tail);
    pivot(ctx,510,467,-13*gather + 7*rush,forelimb);
    torso();
    pivot(ctx,451,258,-14*lower + 5*gather + 8*rush - 4*hit + 1.8*sin(3*cycle),head);
  },undefined,t => {
    gravel(ctx,(t-.343)*6.4,1030,826,1);
    gravel(ctx,(t-.408)*6.4,651,814,-1);
  });
}

function tenontoArms(ctx: Ctx, cut: Cut) {
  function pieces(shade: boolean) {
    return {
      upper: cut([229,376,124,171],
        'M236 452 Q250 383 303 403 L343 507 Q315 556 275 511Z',shade,[289,472,89]),
      fore: cut([253,468,98,174],
        'M290 489 Q321 468 345 500 L320 558 L303 618 Q282 651 266 617Z',shade),
      hand: cut([217,598,101,67], 'M220 660 V626 L259 618 Q279 596 307 611 L316 660Z',shade),
    };
  }
  const nearArm = pieces(false), rearArm = pieces(true);
  const contact = ctx.createRadialGradient(0,0,0,0,0,1);
  contact.addColorStop(0,'#080505');
  contact.addColorStop(1,'transparent');
  return ({shoulder,rear}: ReturnType<typeof tenontoPose>, far: boolean) => {
    const arm = far ? rearArm : nearArm;
    const dx = far ? 42 : 0, dy = far ? -7 : 0;
    const wrist: Point = [286+dx,620+dy];
    const joint: Point = [shoulder[0]+dx,shoulder[1]+dy];
    const x = wrist[0]-joint[0], y = wrist[1]-joint[1], d = hypot(x,y);
    const a = (d*d + 83*83 - 119*119)/(2*d);
    const b = sqrt(Math.max(0,83*83-a*a));
    const elbow: Point = [joint[0]+(a*x + b*y)/d,joint[1]+(a*y - b*x)/d];
    ctx.save();
    ctx.translate(270+dx,654+dy);
    ctx.scale(84,12);
    ctx.fillStyle = contact;
    ctx.globalAlpha = .36 + .28*rear;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
    ctx.save();
    ctx.translate(dx,dy);
    arm.hand();
    ctx.restore();
    limb(ctx,arm.fore,[317,509],[286,620],elbow,wrist);
    limb(ctx,arm.upper,[275,439],[317,509],joint,elbow);
  };
}

function tenontosaurus(ctx: Ctx, cut: Cut) {
  const head = cut([0,251,274,237], 'M0 259 H269 L267 478 L0 468Z');
  const torso = cut([196,189,637,343],
    'M212 339 L424 193 H823 L814 431 L623 489 Q468 504 342 506 L269 486 L205 448Z');
  const tail = cut([774,196,488,272], 'M787 201 H1258 L1256 455 H779Z');
  const tip = cut([1211,270,389,232], 'M1223 275 H1599 V499 H1214Z');
  const arms = tenontoArms(ctx,cut);
  return stage(ctx,cut,tenonto,tenontoLeg,.927,tenontoPose,pose => {
    const {cycle,load,rear,kick,settle} = pose;
    pivot(ctx,804,345,1.6*sin(cycle*2) + 2*load - 6*rear + 8*kick,() => {
      tail();
      pivot(ctx,1234,378,5*sin(cycle*2 - 1.1) - 7*kick + 3*settle,tip);
    });
    torso();
    pivot(ctx,239,404,-7*load + 11*rear - 3*kick + 2*sin(3*cycle),head);
  },arms);
}

export function createLeaps(canvas: HTMLCanvasElement, source: HTMLImageElement, width: number, id: string) {
  if (id !== 'dryosaurus' && id !== 'pachycephalosaurus' && id !== 'tenontosaurus') {
    throw new Error(`Unknown leap rig: ${id}`);
  }
  canvas.width = width;
  canvas.height = Math.round(width*source.naturalHeight/source.naturalWidth);
  const ctx = canvas.getContext('2d')!;
  const cut = portrait(ctx,source,width);
  const render = id === 'dryosaurus' ? dryosaurus(ctx,cut)
    : id === 'pachycephalosaurus' ? pachycephalosaurus(ctx,cut) : tenontosaurus(ctx,cut);
  return (phase: number) => {
    ctx.clearRect(0,0,width,canvas.height);
    ctx.save();
    ctx.scale(width/1600,canvas.height/900);
    render(phase);
    ctx.restore();
  };
}
