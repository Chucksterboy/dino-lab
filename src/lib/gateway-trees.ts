import { MAP_EDGE, MAP_SPAN } from './gateway-map';

export const treeNames = ['Redwoods', 'Kapoks', 'Elder acacias'] as const;
const stride = 5;
const step = MAP_SPAN / 65535;

export async function loadTrees(signal: AbortSignal) {
  const response = await fetch('/map/sharpening.bin', { signal });
  if (!response.ok) throw new Error('Missing tree locations');
  const trees = new DataView(await response.arrayBuffer());
  if (!trees.byteLength || trees.byteLength % stride) throw new Error('Invalid tree locations');
  return trees;
}

/** A single SVG path per species keeps the number of elements independent of forest density. */
export function treePaths(trees: DataView, x: number, y: number, halfWidth: number, halfHeight: number, scale: number) {
  const paths = treeNames.map(() => '');
  const west = (x - halfWidth + MAP_EDGE) / step;
  const east = (x + halfWidth + MAP_EDGE) / step;
  const north = (y - halfHeight + MAP_EDGE) / step;
  const south = (y + halfHeight + MAP_EDGE) / step;
  let lo = 0, hi = trees.byteLength / stride;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (trees.getUint16(mid * stride, true) < west) lo = mid + 1;
    else hi = mid;
  }
  // For overview zooms, group neighbours on a world-fixed grid. Always mark a
  // real trunk, even when the centre of a group falls in water.
  const cell = scale < .03 ? 22 / (scale * step) : 0;
  const groups = new Map<number, number>();
  function mark(i: number) {
    const u = trees.getUint16(i, true);
    const v = trees.getUint16(i + 2, true);
    const species = trees.getUint8(i + 4) - 1;
    paths[species] += 'M' + Math.round(u * step - MAP_EDGE) + ' ' + Math.round(v * step - MAP_EDGE) + 'h.01';
  }
  // A stable sample avoids picking the westernmost tree in every dense group.
  const rank = (i: number) => Math.imul(trees.getUint32(i, true), 0x9e3779b1);
  for (let i = lo * stride; i < trees.byteLength; i += stride) {
    const u = trees.getUint16(i, true);
    if (u > east) break;
    const v = trees.getUint16(i + 2, true);
    if (v < north || v > south) continue;
    if (cell) {
      const key = Math.floor(u / cell) * 65536 + Math.floor(v / cell);
      const previous = groups.get(key);
      if (previous === undefined || rank(i) < rank(previous)) groups.set(key, i);
    } else mark(i);
  }
  groups.forEach(mark);
  return paths;
}
