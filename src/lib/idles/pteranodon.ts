import { beat, cutout, draw, turn, type Joint, type Matrix } from './portraitRig';

// Work in the standing portrait's original frame. The crest, upper bill,
// torso and feet stay together, even where the head overlaps the far wing.
const standing: Matrix = [1,0,0,1,0,0];
const farWing: Joint = [[90,79], [77,68, 101,87, 75,111, 46,146, 22,146, 22,68], [-4,5]];
const nearWing: Joint = [[208,103], [195,61, 218,150, 218,186, 354,186, 354,24, 219,24], [7,0]];
const finger: Joint = [[278,68], [275,40, 275,186, 354,186, 354,40], [6,0]];
const bill: Joint = [[119,97], [110,97, 136,97, 120,170, 72,170, 95,130, 106,106], [0,5]];

export function pteranodonPose(phase: number) {
  // A light flex, then a longer stretch. The outer wing finger follows
  // the wrist a little later. Both tips lift away from the ground.
  const lift = (p:number) => .38*beat(p,.03,.15,.17,.32) + beat(p,.51,.64,.68,.91);
  const near = turn(standing,nearWing[0],-3.6*lift(phase));
  const close = beat(phase,.22,.31,.36,.46) + .45*beat(phase,.67,.73,.75,.84);
  return {
    body:standing,
    far:turn(standing,farWing[0],4.4*lift(phase-.016)),
    near,
    tip:turn(near,finger[0],-2.9*lift(phase-.034)),
    bill:turn(standing,bill[0],6*close),
  };
}

export function createPteranodon(canvas: HTMLCanvasElement, source: HTMLImageElement, width: number) {
  const height = Math.round(width*source.naturalHeight/source.naturalWidth);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const {body,cut} = cutout(source,width,height);
  const far = cut(body,farWing), near = cut(body,nearWing);
  const tip = cut(near,finger), lowerBill = cut(body,bill);
  ctx.setTransform(width/360,0,0,height/190,0,0);
  return (phase:number) => {
    const pose = pteranodonPose(phase);
    ctx.clearRect(0,0,360,190);
    draw(ctx,far,pose.far);
    draw(ctx,tip,pose.tip);
    draw(ctx,near,pose.near);
    draw(ctx,lowerBill,pose.bill);
    draw(ctx,body,pose.body);
  };
}
