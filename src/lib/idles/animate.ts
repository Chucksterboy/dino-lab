import type { IdlePart, IdleRig } from './types';

type Layer = {
  image: HTMLCanvasElement;
  x: number;
  y: number;
  joints: { part: IdlePart; layer: Layer }[];
};

export function sampleAngle(keys: number[], phase: number) {
  const n = keys.length;
  const frame = phase * n;
  const i = Math.floor(frame), t = frame - i;
  const a = keys[(i+n-1)%n], b = keys[i%n], c = keys[(i+1)%n], d = keys[(i+2)%n];
  return b + .5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
}

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d')!;
}

function polygon(points: number[], sx: number, sy: number) {
  const path = new Path2D();
  for (let i=0; i<points.length; i+=2) path.lineTo(points[i]*sx, points[i+1]*sy);
  path.closePath();
  return path;
}

/** Cut the original artwork at the joints once. Each child inherits its parent's pose.
 * Keep a narrow overlap at each hinge so its two surfaces stay connected when rotating. */
function prepare(source: HTMLImageElement, rig: IdleRig, width: number, height: number) {
  const sx = width/360, sy = height/190;
  function cut(parent?: IdlePart): Layer {
    const clip = parent && polygon(parent.outline,sx,sy);
    const x = parent ? Math.floor(Math.min(...parent.outline.filter((_,i)=>!(i%2)))*sx)-1 : 0;
    const y = parent ? Math.floor(Math.min(...parent.outline.filter((_,i)=>i%2))*sy)-1 : 0;
    const right = parent ? Math.ceil(Math.max(...parent.outline.filter((_,i)=>!(i%2)))*sx)+1 : width;
    const bottom = parent ? Math.ceil(Math.max(...parent.outline.filter((_,i)=>i%2))*sy)+1 : height;
    const ctx = surface(right-x,bottom-y);
    ctx.translate(-x,-y);
    if (clip) ctx.clip(clip);
    ctx.imageSmoothingQuality='high';
    const sh = source.naturalHeight - (rig.trimBottom ?? 0);
    ctx.drawImage(source,0,0,source.naturalWidth,sh,0,0,width,height*sh/source.naturalHeight);
    const joints = rig.parts.filter(part=>part.parent===parent?.name).map(part=>{
      const shape = polygon(part.outline,sx,sy);
      const mask = surface(right-x,bottom-y);
      mask.translate(-x,-y);
      mask.fill(shape);
      const overlap = part.overlap ?? 4;
      if(overlap>0){
        mask.globalCompositeOperation='destination-out';
        mask.lineJoin='round';
        mask.lineWidth=2*overlap*Math.min(sx,sy);
        mask.beginPath();
        mask.arc(part.pivot[0]*sx,part.pivot[1]*sy,Math.max(14,overlap*9)*Math.max(sx,sy),0,Math.PI*2);
        mask.clip();
        mask.stroke(shape);
      }
      ctx.globalCompositeOperation='destination-out';
      ctx.drawImage(mask.canvas,x,y);
      return {part,layer:cut(part)};
    });
    return {image:ctx.canvas,x,y,joints};
  }
  return cut();
}

export function createIdle(canvas: HTMLCanvasElement, source: HTMLImageElement, rig: IdleRig, width: number) {
  const height = Math.round(width*source.naturalHeight/source.naturalWidth);
  const sx = width/360, sy = height/190;
  const padX = Math.ceil(width*.09), padY = Math.ceil(height*.15);
  canvas.width=width+2*padX;
  canvas.height=height+2*padY;
  const ctx = canvas.getContext('2d')!;
  const root=prepare(source,rig,width,height);
  function paint(layer: Layer, phase: number) {
    ctx.drawImage(layer.image,layer.x,layer.y);
    for (const {part,layer:child} of layer.joints) {
      const [px,py]=part.pivot, x=px*sx, y=py*sy;
      const angle = sampleAngle(part.angle,phase)*Math.PI/180;
      if (part.mouth) {
        const points=part.mouth;
        const s=Math.sin(angle), c=Math.cos(angle);
        ctx.beginPath();
        for(let i=0;i<points.length;i+=2){
          const dx=points[i]*sx-x,dy=points[i+1]*sy-y;
          if(i<points.length/2) ctx.lineTo(x+dx,y+dy);
          else ctx.lineTo(x+c*dx-s*dy,y+s*dx+c*dy);
        }
        const throat=ctx.createLinearGradient(points[0]*sx,0,x,0);
        throat.addColorStop(0,'#783e38');
        throat.addColorStop(1,'#241314');
        ctx.fillStyle=throat;
        ctx.fill();
        if (part.teeth && angle < 0) {
          ctx.save();
          ctx.scale(sx,sy);
          ctx.globalAlpha=Math.min(.94,-angle*10);
          for (const [u,v,length] of part.teeth) {
            const enamel=ctx.createLinearGradient(u,v,u,v+length);
            enamel.addColorStop(0,'#69523e');
            enamel.addColorStop(.65,'#d3bd91');
            enamel.addColorStop(1,'#efe4ca');
            ctx.fillStyle=enamel;
            ctx.beginPath();
            ctx.moveTo(u-1,v);
            ctx.quadraticCurveTo(u-.9,v+length*.6,u+.6,v+length);
            ctx.lineTo(u+1,v+.25);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      ctx.translate(-x,-y);
      paint(child,phase);
      ctx.restore();
    }
  }
  return (phase:number)=>{
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();
    const breath=.004*(1-Math.cos(phase*4*Math.PI));
    ctx.translate(padX, padY-height*.93*breath);
    ctx.scale(1,1+breath);
    paint(root,phase);
    ctx.restore();
  };
}

// One clock for all visible portraits. No timer remains active on other tabs.
const active = new Set<(step:number)=>void>();
let frame=0, previous=0;
function tick(now:number){
  const elapsed=now-previous;
  if(elapsed>=1000/30-1) {
    for (const pose of active) pose(Math.min(elapsed,70));
    previous=now;
  }
  frame=requestAnimationFrame(tick);
}
export function animateIdle(pose:(step:number)=>void){
  active.add(pose);
  if(active.size===1){previous=performance.now();frame=requestAnimationFrame(tick);}
  return ()=>{
    active.delete(pose);
    if(!active.size) cancelAnimationFrame(frame);
  };
}
