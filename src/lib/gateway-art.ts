export const grassInk = '#81924a';

export function paintGrass(
  ctx: OffscreenCanvasRenderingContext2D,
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
  if (sheet) {
    const unit = sheet.width / 3;
    ctx.drawImage(sheet, 0, 2 * unit, unit, unit, -w, -h, w * 2, h * 2);
  } else {
    ctx.fillStyle = grassInk;
    ctx.beginPath();
    ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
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
