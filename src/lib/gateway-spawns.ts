import records from '../data/gateway-spawns.json';
import { fitPoints, limitCamera, mapScale } from './gateway-map';

export const spawnAreas = records.map(area => {
  const a = area.yaw * Math.PI/180;
  const corners = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) => ({
    x: area.x + (i*area.width*Math.cos(a) - j*area.height*Math.sin(a))/2,
    y: area.y + (i*area.width*Math.sin(a) + j*area.height*Math.cos(a))/2,
  }));
  return { ...area, corners };
});
export type SpawnArea = typeof spawnAreas[number];

export function spawnsFor(id: string) {
  return spawnAreas.filter(area => area.species.includes(id));
}

/** Allow for the open selector at left and the tool strip at right. */
export function fitSpawns(areas: Pick<SpawnArea,'corners'>[], width: number, height: number) {
  const reserved = Math.min(208,width*.3);
  const view = fitPoints(areas.flatMap(z=>z.corners),width-reserved,height);
  const scale = mapScale(width-reserved,height,view.zoom);
  return limitCamera({x:view.x-reserved/(2*scale),y:view.y,zoom:scale/mapScale(width,height,1)},width,height);
}
