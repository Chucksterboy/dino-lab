/** Gateway has 8,128 landscape quads at 150 cm. The atlas adds a 48 m ocean margin. */
export const MAP_EDGE = 614400;
export const MAP_SPAN = 2 * MAP_EDGE;
export const MAP_MAX_ZOOM = 1024;
export type MapPoint = { x: number; y: number };
export type MapPin = MapPoint & { altitude?: number };
export type PinSet = { you: MapPin | null; friend: MapPin | null };
export type MapCamera = MapPoint & { zoom: number };
export const islandView: MapCamera = { x: 0, y: 0, zoom: 1 };

export function validPin(value: unknown): value is MapPin {
  if (typeof value !== 'object' || !value) return false;
  const p = value as MapPin;
  return (
    Number.isFinite(p.x) &&
    Number.isFinite(p.y) &&
    Math.abs(p.x) <= MAP_EDGE &&
    Math.abs(p.y) <= MAP_EDGE &&
    (p.altitude === undefined || Number.isFinite(p.altitude))
  );
}

function coordinate(text: string) {
  const token = text.trim();
  // Grouping inside a number is distinct from the comma-space between game values.
  if (/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/.test(token)) return Number(token.replaceAll(',', ''));
  if (/^[+-]?(?:\d{1,3}(?:\.\d{3})+|\d+),\d+$/.test(token))
    return Number(token.replaceAll('.', '').replace(',', '.'));
  return NaN;
}

export function parseCoordinates(raw: string): MapPin {
  const fail = () => {
    throw new Error('Paste Asset Location or enter latitude, longitude.');
  };
  const text = raw
    .trim()
    .replace(/^\((.*)\)$/s, '$1')
    .replace(/−/g, '-')
    .replace(/(\d)[\u00a0\u202f](?=\d{3}\b)/g, '$1');
  if (!text || text.length > 240) return fail();
  const labels = [...text.matchAll(/\b(latitude|longitude|altitude|lat|long|lon|alt|x|y|z)\s*[:=]\s*/gi)];
  let x: number, y: number, altitude: number | undefined;
  if (labels.length) {
    if (text.slice(0, labels[0].index).trim()) return fail();
    const values = new Map<string, number>();
    for (const [i, tag] of labels.entries()) {
      const name = tag[1].toLowerCase();
      const axis = ['longitude', 'long', 'lon', 'x'].includes(name)
        ? 'x'
        : ['latitude', 'lat', 'y'].includes(name)
          ? 'y'
          : 'z';
      const segment = text.slice(tag.index! + tag[0].length, labels[i + 1]?.index).trim();
      const token = i + 1 < labels.length ? segment.replace(/[,;]$/, '') : segment;
      if (values.has(axis)) return fail();
      values.set(axis, coordinate(token));
    }
    x = values.get('x') ?? NaN;
    y = values.get('y') ?? NaN;
    altitude = values.get('z');
  } else {
    let parts = text.includes(';') ? text.split(';') : text.split(/,\s+|\s+/);
    if (parts.length === 1) parts = text.split(',');
    if (parts.length < 2 || parts.length > 3) return fail();
    // WBP_MyDinosaurProfile copies PositionY first, then PositionX and PositionZ.
    [y, x, altitude] = parts.map(coordinate);
  }
  if (!Number.isFinite(x) || !Number.isFinite(y) || (altitude !== undefined && !Number.isFinite(altitude)))
    return fail();
  const point = { x, y, ...(altitude === undefined ? {} : { altitude }) };
  if (!validPin(point)) throw new Error('These coordinates are outside the Gateway map.');
  return point;
}

export function mapScale(width: number, height: number, zoom: number) {
  return (Math.min(width - 20, height - 20) * zoom) / MAP_SPAN;
}
export function limitCamera(camera: MapCamera, width: number, height: number): MapCamera {
  const zoom = Math.max(1, Math.min(MAP_MAX_ZOOM, camera.zoom));
  const scale = mapScale(width, height, zoom);
  const bound = (value: number, size: number) => {
    const max = Math.max(0, MAP_EDGE - (size / 2 - 12) / scale);
    return Math.max(-max, Math.min(max, value));
  };
  return { x: bound(camera.x, width), y: bound(camera.y, height), zoom };
}
export function fitPoints(points: MapPoint[], width: number, height: number): MapCamera {
  if (!points.length) return islandView;
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const left = Math.min(...xs),
    right = Math.max(...xs),
    top = Math.min(...ys),
    bottom = Math.max(...ys);
  const padding = Math.min(100, Math.min(width, height) * 0.2);
  const scale = Math.min(
    (width - 2 * padding) / Math.max(1, right - left),
    (height - 2 * padding) / Math.max(1, bottom - top),
  );
  return limitCamera(
    { x: (left + right) / 2, y: (top + bottom) / 2, zoom: Math.min(48, scale / mapScale(width, height, 1)) },
    width,
    height,
  );
}
