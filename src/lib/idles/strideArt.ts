import { deg, type Point, type LegRig, type StridePose } from './stridePose';

export type Ctx = CanvasRenderingContext2D;
type Piece = () => void;
type Box = [number, number, number, number];
export type Cut = (bounds: Box, outline: string, shade?: boolean, fade?: [number,number,number]) => Piece;
type Leg = StridePose['near'];
export type LegLayers = {
  thigh: Piece; shin: Piece; heel: Piece; foot: Piece;
  // Where the far foot is visible in the portrait, preserve its separate
  // toe spread and foreshortening. The rear leg itself is usually occluded.
  sole?: Point;
};
const { hypot, atan2 } = Math;

// Cache tightly cropped pieces at portrait resolution. The same articulated leg
// is used on the sheltered side of the body with a baked-in occlusion tint.
export function portrait(ctx: Ctx, source: HTMLImageElement, width: number): Cut {
  const scale = Math.min(1, width/1120);
  return ([x,y,w,h], outline, shade, fade) => {
    const surface = document.createElement('canvas');
    surface.width = Math.ceil(w*scale);
    surface.height = Math.ceil(h*scale);
    const c = surface.getContext('2d')!;
    c.scale(surface.width/w, surface.height/h);
    c.translate(-x, -y);
    c.clip(new Path2D(outline));
    c.imageSmoothingQuality = 'high';
    c.drawImage(source, x,y,w,h, x,y,w,h);
    if (shade) {
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = 'rgba(24,15,13,.40)';
      c.fillRect(x,y,w,h);
    }
    if (fade) {
      // Feather the muscle into the flank without fading the knee cap.
      const [cx,cy,r] = fade;
      const edge = c.createRadialGradient(cx,cy,.62*r,cx,cy,r);
      edge.addColorStop(0,'#000');
      edge.addColorStop(1,'transparent');
      c.globalCompositeOperation = 'destination-in';
      c.fillStyle = edge;
      c.fillRect(x,y,w,h);
    }
    return () => ctx.drawImage(surface, x,y,w,h);
  };
}

export function pivot(ctx: Ctx, x: number, y: number, angle: number, paint: Piece) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle * deg);
  ctx.translate(-x,-y);
  paint();
  ctx.restore();
}

export function limb(ctx: Ctx, layer: Piece, a: Point, b: Point, from: Point, to: Point) {
  const dx = b[0]-a[0], dy = b[1]-a[1];
  const tx = to[0]-from[0], ty = to[1]-from[1];
  const initial = atan2(dy,dx);
  ctx.save();
  ctx.translate(...from);
  ctx.rotate(atan2(ty,tx));
  ctx.scale(hypot(tx,ty)/hypot(dx,dy), 1);
  ctx.rotate(-initial);
  ctx.translate(-a[0],-a[1]);
  layer();
  ctx.restore();
}

export function drawLeg(ctx: Ctx, g: LegRig, layers: LegLayers, leg: Leg) {
  const [x,y] = layers.sole ?? g.soleOrigin;
  ctx.save();
  ctx.translate(...leg.ankle);
  ctx.rotate(leg.pitch);
  ctx.translate(-x,-y);
  layers.foot();
  ctx.restore();
  limb(ctx,layers.heel,g.hock,g.ankle,leg.hock,leg.ankle);
  limb(ctx,layers.shin,g.knee,g.hock,leg.knee,leg.hock);
  limb(ctx,layers.thigh,g.hip,g.knee,leg.hip,leg.knee);
}

export function groundShadows(ctx: Ctx, g: LegRig) {
  const shade = ctx.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'#080505');
  shade.addColorStop(1,'transparent');
  function shadow(x: number, y: number, w: number, h: number, opacity: number) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(w,h);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = shade;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  function contact(leg: Leg) {
    if (leg.lift > 65) return;
    const centre = leg.ankle[0] + (g.toe[0]-g.soleOrigin[0])*.45;
    shadow(centre,leg.ground,114,13,.56*(1-leg.lift/65));
  }
  return (pose: Pick<StridePose, 'x' | 'near' | 'far'>) => {
    const air = Math.min(1,pose.near.lift/100,pose.far.lift/100);
    shadow(pose.x-44,(pose.near.ground+pose.far.ground)/2,540,27,.25-.16*air);
    contact(pose.far);
    contact(pose.near);
  };
}
