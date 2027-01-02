import { deg, ramp, rexGait, stridePose, type StridePose } from './stridePose';

import { portrait, pivot, drawLeg, groundShadows, type Ctx, type Cut, type LegLayers } from './strideArt';

const { sin, cos } = Math;

// Overlapping, rounded surfaces at the knee, hock and toe allow each joint to
// flex without opening gaps. The outlines follow the original skin markings.
function legPieces(cut: Cut, shade: boolean): LegLayers {
  return {
    thigh: cut([546,318,306,295], 'M566 563 Q567 511 606 460 C628 414 604 355 718 337 C841 326 881 466 770 516 Q717 538 665 541 Q656 607 607 598 Q565 588 566 563Z',
      shade, [619,545,241]),
    shin: cut([550,484,169,300], 'M560 564 Q582 472 651 518 Q653 547 661 560 Q721 582 695 680 L716 738 Q685 799 639 748 Q650 694 592 651 Q554 617 560 564Z', shade),
    heel: cut([575,694,149,158], 'M643 720 Q675 688 708 720 L720 786 L657 814 Q643 849 604 822 Q634 776 643 720Z', shade),
    sole: shade ? [884,820] : undefined,
    foot: shade
      ? cut([765,765,177,99], 'M768 860 V806 L854 800 Q895 757 936 799 V859Z')
      : cut([488,792,191,82], 'M490 863 V816 L601 813 Q626 783 665 807 L674 863Z'),
  };
}

function rexHead(ctx: Ctx, cut: Cut) {
  const maxilla = cut([47,138,360,276],
    'M49 145 H398 L400 265 L298 411 L281 342 Q336 335 335 281 L295 276 L273 280 Q245 263 206 272 Q165 286 133 274 L79 257 L49 265Z');
  const jaw = cut([52,240,304,168],
    'M55 249 L83 252 L128 266 Q165 281 206 268 Q246 255 273 274 L295 271 L338 275 Q348 347 276 384 L54 393Z');
  const tongue = new Path2D('M101 270 Q165 263 208 256 Q248 249 294 274 L267 289 L126 282Z');
  const cheek = ctx.createLinearGradient(200,0,340,0);
  cheek.addColorStop(0,'#954b46');
  cheek.addColorStop(.28,'#4f2224');
  cheek.addColorStop(1,'#1f0d0a');
  const enamel = ctx.createLinearGradient(0,252,0,295);
  enamel.addColorStop(0,'#78593d');
  enamel.addColorStop(.55,'#c9af7e');
  enamel.addColorStop(1,'#f3e2bf');
  const teeth = new Path2D();
  for (const [x,y,h] of [[86,253,10],[97,256,14],[109,260,16],[122,264,19],
    [135,268,22],[148,272,23],[161,274,20],[174,274,19],[187,272,18],
    [200,270,16],[213,267,15],[225,266,13],[237,266,11],[249,267,9]]) {
    teeth.moveTo(x-5,y);
    teeth.quadraticCurveTo(x-4,y+h*.58,x+3,y+h);
    teeth.quadraticCurveTo(x+3,y+h*.33,x+5,y);
    teeth.closePath();
  }
  const lowerTeeth = new Path2D();
  for (const [x,y] of [[94,258],[105,261],[117,264],[129,268],[143,271],[157,274],[171,275]]) {
    lowerTeeth.moveTo(x-4,y);
    lowerTeeth.quadraticCurveTo(x-4,y-6,x+2,y-10);
    lowerTeeth.lineTo(x+4,y);
    lowerTeeth.closePath();
  }
  return (open: number) => {
    const angle = -21*open;
    // Stretch the cheek membrane between the upper and lower tooth rows.
    const a = angle*deg;
    const ox = 332 - 122*cos(a) + 16*sin(a), oy = 282 - 122*sin(a) - 16*cos(a);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(203,260);
    ctx.lineTo(345,261);
    ctx.lineTo(346,333);
    ctx.lineTo(ox,oy+9);
    ctx.quadraticCurveTo(ox+28,(oy+261)/2,203,260);
    ctx.fillStyle = cheek;
    ctx.fill();
    ctx.globalAlpha = ramp(.03,.3,open);
    ctx.fillStyle = enamel;
    ctx.fill(teeth);
    ctx.restore();
    pivot(ctx,332,282,angle,() => {
      ctx.globalAlpha = ramp(.15,.53,open);
      ctx.fillStyle = '#9a514d';
      ctx.fill(tongue);
      ctx.fillStyle = '#b9a37c';
      ctx.fill(lowerTeeth);
      ctx.globalAlpha = 1;
      jaw();
    });
    maxilla();
  };
}

function tyrannosaurus(ctx: Ctx, cut: Cut) {
  const head = rexHead(ctx,cut);
  const torso = cut([260,165,731,504],
    'M369 190 H989 L977 655 Q856 619 759 565 Q720 582 691 584 L547 553 L460 534 L349 513 L266 382Z');
  const farArm = cut([451,512,52,95], 'M457 523 L489 529 L498 603 H454Z');
  const nearArm = cut([438,439,113,148], 'M443 461 Q484 444 519 468 L545 551 L547 580 H504 L491 501 L452 495Z');
  const tail = cut([921,302,403,396], 'M938 307 H1319 L1322 690 H922Z');
  const tip = cut([1281,335,315,325], 'M1296 340 H1592 V651 H1284Z');
  return ({roll,cycle}: StridePose, phase: number) => {
    const lift = ramp(.24,.415,phase) * (1-ramp(.47,.66,phase));
    const gape = ramp(.31,.431,phase) * (1-ramp(.49,.548,phase));
    const breath = ramp(.73,.796,phase) * (1-ramp(.81,.88,phase));
    pivot(ctx,956,534,-2.1*sin(roll-.5)-3*lift, () => {
      tail();
      pivot(ctx,1302,493,3.7*sin(roll-2.1)+3.1*sin(cycle),tip);
    });
    pivot(ctx,475,535,7*cos(roll),farArm);
    torso();
    pivot(ctx,483,478,-5.2*cos(roll) - 6*lift,nearArm);
    pivot(ctx,336,316,10*lift + 1.38*sin(roll*2-1.6) + 1.8*sin(cycle), () => {
      head(.045 + .93*gape + .22*breath + .025*sin(roll*2));
    });
  };
}

export function createStride(canvas: HTMLCanvasElement, source: HTMLImageElement, width: number) {
  const g = rexGait;
  canvas.width = width;
  canvas.height = Math.round(width*source.naturalHeight/source.naturalWidth);
  const ctx = canvas.getContext('2d')!;
  const cut = portrait(ctx,source,width);
  const front = legPieces(cut,false);
  const back = legPieces(cut,true);
  const floor = groundShadows(ctx,g);
  const upper = tyrannosaurus(ctx,cut);
  return (phase: number) => {
    const pose = stridePose(g,phase);
    ctx.clearRect(0,0,width,canvas.height);
    ctx.save();
    ctx.scale(width/1600,canvas.height/900);
    floor(pose);
    drawLeg(ctx,g,back,pose.far);
    ctx.save();
    ctx.translate(pose.x,pose.y);
    ctx.rotate(pose.pitch);
    ctx.translate(-g.hip[0],-g.hip[1]);
    upper(pose,phase);
    ctx.restore();
    drawLeg(ctx,g,front,pose.near);
    ctx.restore();
  };
}
