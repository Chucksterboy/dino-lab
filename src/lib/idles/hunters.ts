import { anatomy, type HindLeg } from './anatomy';
import { actions, actionPeriods, type Hunter, type Step } from './behaviour';
import {
  cutout, draw, link, place, tile, turn,
  type Context, type Matrix, type Point, type Tile,
} from './portraitRig';
import { surroundings } from './surroundings';

const identity:Matrix = [1,0,0,1,0,0];
const distance = (a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const tau = 2*Math.PI;
type Skin = ReturnType<typeof cutout>;

// Fit the shin and metatarsus to the planted ankle. The hock bends backward
// as the animal crouches. The two sides of the animal face opposite directions
// in different source illustrations, so the bend sign is species-specific.
export function hindPose({root,hock,ankle}:HindLeg, torso:Matrix, direction:number, step:Step) {
  const [dx,lift,roll] = step;
  const origin = place(torso,root);
  const joint:Point = [ankle[0]+dx,ankle[1]-lift];
  const length = Math.max(.001,distance(origin,joint));
  const shin = distance(root,hock), foot = distance(ankle,hock);
  const u=(joint[0]-origin[0])/length, v=(joint[1]-origin[1])/length;
  // Ease into full extension. A soft limit avoids a visible knee pop when
  // the projected chain briefly straightens at the top of a breath.
  const rest = distance(root,ankle);
  const shift = Math.max(0,rest-length);
  const offset = (hock[0]-root[0])*(ankle[1]-root[1])/rest -
    (hock[1]-root[1])*(ankle[0]-root[0])/rest;
  // Blend from extension to compression without switching abruptly at
  // the end of the bend. Both segments share the same moving hinge.
  const reach = Math.max(Math.abs(shin-foot)+.25,rest-shift*Math.tanh(shift/2));
  const along = (reach*reach+shin*shin-foot*foot)/(2*reach);
  const extra = Math.max(0,shin*shin-along*along-offset*offset);
  const bend = offset+direction*(Math.sqrt(extra+36)-6)*Math.tanh(shift/5);
  const span = length*along/reach;
  const hinge:Point = [origin[0]+u*span+v*bend,origin[1]+v*span-u*bend];
  return {
    upper:link(root,hock,origin,hinge),
    lower:link(hock,ankle,hinge,joint),
    toes:turn([1,0,0,1,dx,-lift],ankle,roll),
  };
}

// Keep the skin at the joint on both bones. The circular overlap stays
// centred as the two bones rotate, even with Allo's foot fully raised.
function splitJoint(parent:Tile, [x,y]:Point, radius:number, claw?:Point) {
  const {width,height}=parent.ctx.canvas;
  const sx=width/parent.w, sy=height/parent.h;
  const child=tile(width,height,parent.x*sx,parent.y*sy,sx,sy);
  draw(child.ctx,parent,identity);
  const left=parent.x-1, right=parent.x+parent.w+1, top=parent.y-1;
  const upper=new Path2D(), lower=new Path2D();
  upper.rect(left,top,right-left,y-top);
  lower.rect(left,y,right-left,parent.y+parent.h+1-y);
  if(claw) {
    // Troodon's sickle claw curls up beside the ankle, clear of the shin.
    const [cx,cy]=claw;
    parent.ctx.clearRect(cx,cy,right-cx,y-cy);
    lower.rect(cx,cy,right-cx,y-cy);
  }
  function keep(ctx:Context, mask:Path2D) {
    mask.moveTo(x+radius,y);
    mask.arc(x,y,radius,0,tau);
    ctx.save();
    ctx.globalCompositeOperation='destination-in';
    ctx.fill(mask);
    ctx.restore();
  }
  keep(parent.ctx,upper);
  keep(child.ctx,lower);
  return child;
}

function leg(skin:Skin, spec:HindLeg, direction:number) {
  const {root,hock,ankle,outline,radii}=spec;
  const upper=skin.cut(skin.body,[root,outline,[0,6]]);
  const lower=splitJoint(upper,hock,radii[0]);
  const toes=splitJoint(lower,ankle,radii[1],spec.raisedClaw);
  return (ctx:Context,torso:Matrix,step:Step=[0,0,0])=>{
    const pose=hindPose(spec,torso,direction,step);
    draw(ctx,toes,pose.toes);
    draw(ctx,lower,pose.lower);
    draw(ctx,upper,pose.upper);
  };
}

function jaw(head:Tile,id:Hunter,width:number,height:number) {
  const {gums,chin,eye,radius}=anatomy[id].skull;
  const hinge=gums[gums.length-1];
  const sx=width/360, sy=height/190;
  const shape=new Path2D();
  for(const [x,y] of gums) shape.lineTo(x,y);
  for(let i=0;i<chin.length;i+=2) shape.lineTo(chin[i],chin[i+1]);
  shape.closePath();
  const jaw=tile(head.ctx.canvas.width,head.ctx.canvas.height,head.x*sx,head.y*sy,sx,sy);
  jaw.ctx.save();
  jaw.ctx.clip(shape);
  draw(jaw.ctx,head,identity);
  jaw.ctx.restore();
  head.ctx.save();
  head.ctx.globalCompositeOperation='destination-out';
  head.ctx.fill(shape);
  head.ctx.restore();
  const direction=hinge[0]>gums[0][0] ? -1 : 1;
  const teeth=new Path2D();
  for(let i=1;i<gums.length-1;i++) {
    const [x,y]=gums[i-1], [ex,ey]=gums[i];
    const count=Math.max(1,Math.round(Math.abs(ex-x)/2.6));
    for(let j=0;j<count;j++){
      const f=(j+.5)/count, u=x+(ex-x)*f, v=y+(ey-y)*f;
      const length=(id==='troodon'?1.4:2.5)+.6*Math.cos(u*2);
      teeth.moveTo(u-.88,v-.45);
      teeth.lineTo(u-.57*direction,v+length);
      teeth.lineTo(u+.88,v-.45);
    }
  }
  return (ctx:Context,frame:Matrix,opening:number,blink=0)=>{
    const lower=turn(identity,hinge,opening*direction);
    ctx.save();
    ctx.transform(...frame);
    if(opening>.01) {
      // Fill only the back of the mouth so the silhouette opens to daylight.
      const i=Math.floor(gums.length*.48);
      const throat=ctx.createLinearGradient(gums[i][0],0,hinge[0],0);
      throat.addColorStop(0,'#88413a');
      throat.addColorStop(1,'#201114');
      ctx.fillStyle=throat;
      ctx.beginPath();
      for(let j=i;j<gums.length;j++) ctx.lineTo(gums[j][0],gums[j][1]-1);
      for(let j=gums.length-1;j>=i-1;j--) {
        const [x,y]=place(lower,gums[j]);
        ctx.lineTo(x,y+1);
      }
      ctx.fill();
      ctx.save();
      ctx.globalAlpha*=Math.min(1,opening*.25);
      ctx.fillStyle='#ddc399';
      ctx.fill(teeth);
      ctx.restore();
    }
    draw(ctx,jaw,lower);
    draw(ctx,head,identity);
    if(blink>0){
      ctx.fillStyle='#45342a';
      ctx.beginPath();
      ctx.ellipse(eye[0],eye[1]-radius*(1-blink),radius,radius*blink,0,0,tau);
      ctx.fill();
    }
    ctx.restore();
  };
}

export function createHunter(canvas:HTMLCanvasElement, source:HTMLImageElement, width:number, id:Hunter) {
  const height=Math.round(width*source.naturalHeight/source.naturalWidth);
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d')!;
  const rig=anatomy[id], skin=cutout(source,width,height);
  const head=skin.cut(skin.body,rig.head);
  const face=jaw(head,id,width,height);
  const tail=skin.cut(skin.body,rig.tail), tip=skin.cut(tail,rig.tip);
  const far=rig.far && skin.cut(skin.body,rig.far);
  const near=skin.cut(skin.body,rig.near);
  const facing=id==='ceratosaurus'||id==='troodon' ? -1 : 1;
  const left=leg(skin,rig.legs[0],facing), right=leg(skin,rig.legs[1],facing);
  const scene=surroundings(ctx,id,source,width,height);
  const move=actions[id];
  const floor=(leg:HindLeg,step:Step=[0,0,0])=>{
    const strength=Math.max(.1,1-step[1]/46);
    ctx.save();
    ctx.translate(leg.ankle[0]+step[0]-facing*7,leg.sole);
    ctx.scale(33*strength,4*strength);
    ctx.globalAlpha=.68*strength;
    ctx.beginPath();
    ctx.arc(0,0,1,0,tau);
    ctx.fillStyle=shadow;
    ctx.fill();
    ctx.restore();
  };
  const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,'#080706');
  shadow.addColorStop(1,'#08070600');
  return (phase:number)=>{
    const t=phase*actionPeriods[id], a=move(t,phase);
    const torso=turn([1,0,0,1,a.x,a.y],rig.pivot,a.pitch);
    const neck=turn(torso,rig.head[0],a.neck,1-a.turn);
    const base=turn(torso,rig.tail[0],a.tail,1-.05*a.turn);
    const hand=turn(torso,rig.near[0],a.near);
    ctx.clearRect(0,0,width,height);
    ctx.save();
    ctx.scale(width/360,height/190);
    ctx.translate(180+rig.shift[0],95+rig.shift[1]);
    ctx.scale(rig.size,rig.size);
    ctx.translate(-180,-95);
    scene(t,phase,a,neck,hand);
    floor(rig.legs[0],a.left);
    floor(rig.legs[1],a.right);
    left(ctx,torso,a.left);
    if(far && rig.far) draw(ctx,far,turn(torso,rig.far[0],a.far));
    draw(ctx,tip,turn(base,rig.tip[0],a.tip));
    draw(ctx,tail,base);
    draw(ctx,skin.body,torso);
    face(ctx,neck,a.jaw,a.blink);
    right(ctx,torso,a.right);
    draw(ctx,near,hand);
    ctx.restore();
  };
}
