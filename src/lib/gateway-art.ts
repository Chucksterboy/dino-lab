/** The atlas paints native footprints in local mesh coordinates, with X pointing east. */
export const featureInk = [
  '#81924a',
  '#8e8974',
  '#afa995',
  '#898c79',
  '#699354',
  '#75a653',
  '#71994f',
  '#568451',
  '#49744c',
  '#a47b62',
  '#67746f',
  '#eac487',
  '#82938a',
  '#847451',
];

export function paintFeature(
  ctx: OffscreenCanvasRenderingContext2D,
  role: number,
  x: number,
  y: number,
  w: number,
  h: number,
  angle: number,
  sheet?: ImageBitmap,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (sheet && role === 0) {
    const unit = sheet.width / 3;
    ctx.drawImage(sheet, 0, 2 * unit, unit, unit, -w, -h, w * 2, h * 2);
  } else {
    ctx.fillStyle = featureInk[role];
    if (role === 13 || role === 0) {
      ctx.beginPath();
      ctx.ellipse(0, 0, w, role === 13 ? h * 0.55 : h, 0, 0, Math.PI * 2);
      ctx.fill();
      if (role === 13 && w > 5) {
        ctx.beginPath();
        ctx.moveTo(-w * 0.8, h * 0.13);
        ctx.quadraticCurveTo(0, -h * 0.21, w * 0.8, 0);
        ctx.strokeStyle = '#b1a07a';
        ctx.lineWidth = Math.min(2, h * 0.15);
        ctx.stroke();
      }
    } else {
      ctx.fillRect(-w, -h, w * 2, h * 2);
    }
  }
  ctx.restore();
}

/** Fine paper grain repeats in world space so it stays fixed when the camera moves. */
export function paperGrain(ctx: OffscreenCanvasRenderingContext2D) {
  const tile = new OffscreenCanvas(256, 256);
  const ink = tile.getContext('2d')!;
  const field = ink.createImageData(tile.width, tile.height);
  let seed = 473;
  for (let i = 0; i < field.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const value = seed >>> 24;
    field.data[i] = field.data[i + 1] = field.data[i + 2] = value;
    field.data[i + 3] = 255;
  }
  ink.putImageData(field, 0, 0);
  return ctx.createPattern(tile, 'repeat');
}
