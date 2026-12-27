import { MAP_EDGE } from './gateway-map';

type GravelRing = [west: number, north: number, east: number, south: number, path: string];
export type GravelSurvey = Record<1 | 4 | 8, GravelRing[]>;
export const GRAVEL_CELL_CM = 150;

export async function loadGastroliths(signal: AbortSignal): Promise<GravelSurvey> {
  const response = await fetch('/map/gastroliths.json', { signal });
  if (!response.ok) throw new Error('Missing gravel survey');
  const survey = await response.json();
  for (const step of [1, 4, 8]) {
    const rings = survey?.[step];
    if (!Array.isArray(rings) || !rings.length || !rings.every(ring =>
      Array.isArray(ring) && ring.length === 5 && typeof ring[4] === 'string' &&
      ring[0] >= 0 && ring[1] >= 0 && ring[2] <= 8192 && ring[3] <= 8192
    )) throw new Error('Invalid gravel survey');
  }
  return survey;
}

/** All detail levels use the same 1.5 m grid, including the atlas margin. */
export function gravelPath(survey: GravelSurvey, x: number, y: number, halfWidth: number, halfHeight: number, scale: number) {
  const pixels = scale * GRAVEL_CELL_CM;
  const rings = survey[pixels < .18 ? 8 : pixels < .65 ? 4 : 1];
  const west = (x - halfWidth + MAP_EDGE) / GRAVEL_CELL_CM;
  const east = (x + halfWidth + MAP_EDGE) / GRAVEL_CELL_CM;
  const north = (y - halfHeight + MAP_EDGE) / GRAVEL_CELL_CM;
  const south = (y + halfHeight + MAP_EDGE) / GRAVEL_CELL_CM;
  let path = '';
  for (const [left, top, right, bottom, d] of rings) {
    if (right >= west && left <= east && bottom >= north && top <= south) path += d;
  }
  return path;
}
