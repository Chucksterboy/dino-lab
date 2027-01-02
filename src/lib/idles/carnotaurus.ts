import { cutout, draw, turn, wave, type Joint, type Matrix } from './portraitRig';

// Keep the full standing portrait intact behind the base of the skull.
const standing: Matrix = [1,0,0,1,0,0];
const skull: Joint = [[72,57], [86,22,58,92,0,92,0,0,86,0], [-3,-1]];

export function carnotaurusPose(phase: number) {
  // Vary the pace gently while keeping the tilt under two degrees.
  const drift = wave(phase);
  const tilt = 1.35*wave(2*phase - .07*drift) + .6*drift;
  return { body: standing, head: turn(standing,skull[0],tilt) };
}

export function createCarnotaurus(canvas: HTMLCanvasElement, source: HTMLImageElement, width: number) {
  const height = Math.round(width*source.naturalHeight/source.naturalWidth);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const {body,cut} = cutout(source,width,height);
  const head = cut(body,skull);
  ctx.setTransform(width/360,0,0,height/190,0,0);
  return (phase:number) => {
    const pose = carnotaurusPose(phase);
    ctx.clearRect(0,0,360,190);
    draw(ctx,body,pose.body);
    draw(ctx,head,pose.head);
  };
}
