import { beat, cutout, draw, turn, wave, type Joint, type Matrix } from './portraitRig';

// The standing portrait keeps the chest, arms and both feet on one fixed layer.
const body: Matrix = [1,0,0,1,0,0];
const neck: Joint = [[82,55], [54,58, 106,58, 106,0, 54,0], [0,-6]];
const head: Joint = [[86,31], [54,34, 103,34, 103,0, 54,0], [0,-5]];
const tail: Joint = [[215,89], [211,67, 211,109, 322,109, 322,67], [7,0]];
const tip: Joint = [[264,82], [261,67, 261,109, 322,109, 322,67], [5,0]];

export function gallimimusPose(phase: number) {
  // Briefly dip the beak, pause, then lift it to listen. The neck follows
  // more slowly than the head, keeping the base of the neck in place.
  const dip = beat(phase,.10,.18,.225,.32);
  const listen = beat(phase,.53,.59,.69,.80);
  const lean = -3.2*beat(phase,.115,.21,.24,.35) + 1.25*listen + .6*wave(phase*2);
  const n = turn(body,neck[0],lean);
  const h = turn(n,head[0],-lean - 7*dip + 4*listen + .95*wave(phase*3));
  // Let the lighter tip trail the base, independently of the head movements.
  const sway = 2*phase + .065*wave(phase);
  const root = turn(body,tail[0],1.45*wave(sway));
  const end = turn(root,tip[0],2.3*wave(sway-.13) + .7*wave(phase*3-.2));
  return { body, neck:n, head:h, tail:root, tip:end };
}

export function createGallimimus(canvas: HTMLCanvasElement, source: HTMLImageElement, width: number) {
  const height = Math.round(width*source.naturalHeight/source.naturalWidth);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const {body:standing,cut} = cutout(source,width,height);
  const n = cut(standing,neck);
  const h = cut(n,head);
  const root = cut(standing,tail);
  const end = cut(root,tip);
  ctx.setTransform(width/360,0,0,height/190,0,0);
  return (phase: number) => {
    const pose = gallimimusPose(phase);
    ctx.clearRect(0,0,360,190);
    draw(ctx,end,pose.tip);
    draw(ctx,root,pose.tail);
    draw(ctx,h,pose.head);
    draw(ctx,n,pose.neck);
    draw(ctx,standing,pose.body);
  };
}
