import records from '../data/gateway-ai-spawns.json';
import landmarks from '../data/gateway-landmarks.json';
import type { MapPoint } from './gateway-map';

const species = (name:string) => name.split(' · ')[0];
export const aiAnimals = [...new Set(records.flatMap(r => r.animals.map(species)))].sort();

// Each row holds one world-space knot and the two cubic controls leading to the
// next knot. Build the SVG once, outside the pan and zoom loop.
export const aiZones = records.map(({id, animals, x, y, curve}) => {
  const knots = curve.map(([x,y]) => ({x,y}));
  const path = curve.length ? 'M' + xypair(knots[0]) + curve.map(([, , ax, ay, bx, by], i) =>
    'C' + [ax, ay, bx, by, xypair(knots[(i + 1) % knots.length])].join(' ')).join('') + 'Z' : '';
  const corners = curve.length ? curve.flatMap(([x,y,ax,ay,bx,by]) =>
    [{x,y}, {x:ax,y:ay}, {x:bx,y:by}]) : [{x,y}];
  // Several actor origins sit outside their zone. Place the numbered marker
  // inside the outline and reserve the origin for the two unbounded records.
  const point = knots.length ? interiorPoint(knots) : {x,y};
  const distance = (p:MapPoint) => Math.hypot(p.x-point.x, p.y-point.y);
  const near = landmarks.reduce((best,p) => distance(p) < distance(best) ? p : best);
  return {id, animals, path, corners, ...point, near:near.name};
}).sort((a,b) => a.y-b.y);

export type AiZone = typeof aiZones[number];

function xypair(p:MapPoint) { return p.x+','+p.y; }

function interiorPoint(points:MapPoint[]):MapPoint {
  const y = points.reduce((sum,p) => sum+p.y,0)/points.length;
  const xs:number[] = [];
  points.forEach((p,i) => {
    const q=points[(i+1)%points.length];
    if ((p.y>y)!==(q.y>y)) xs.push(p.x+(q.x-p.x)*(y-p.y)/(q.y-p.y));
  });
  xs.sort((a,b) => a-b);
  let width=0, x=points[0].x;
  for (let i=1;i<xs.length;i+=2) {
    if (xs[i]-xs[i-1]>width) {
      width=xs[i]-xs[i-1];
      x=(xs[i]+xs[i-1])/2;
    }
  }
  return {x,y};
}

export function aiSpawnsFor(animal:string) {
  return animal === 'all' ? aiZones : aiZones.filter(zone => zone.animals.some(name => species(name)===animal));
}
