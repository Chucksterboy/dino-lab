// Flight, tree and water poses use the original cutout as a skin atlas.
export type Point = { x: number; y: number }
export type Paint = string | CanvasGradient | CanvasPattern
export const tau = Math.PI * 2
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function ramp(a: number, b: number, t: number) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

export function portrait(canvas: HTMLCanvasElement, source: HTMLImageElement, width: number) {
  canvas.width = width
  canvas.height = Math.round(width * source.naturalHeight / source.naturalWidth)
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(width / 1600, 0, 0, canvas.height / 900, 0, 0)
  return ctx
}

// Mirror the edges of a small patch to avoid seams on longer surfaces.
export function skin(ctx: CanvasRenderingContext2D, source: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const tile = document.createElement('canvas')
  tile.width = w * 2
  tile.height = h * 2
  const s = tile.getContext('2d')!
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
    s.setTransform(dx, 0, 0, dy, w, h)
    s.drawImage(source, x, y, w, h, 0, 0, w, h)
  }
  return ctx.createPattern(tile, 'repeat')!
}

// Cut out a rigid anatomical part once, retaining the source's alpha.
export function part(source: HTMLImageElement, x: number, y: number, w: number, h: number, path: string) {
  const tile = document.createElement('canvas')
  tile.width = w
  tile.height = h
  const s = tile.getContext('2d')!
  s.translate(-x, -y)
  s.clip(new Path2D(path))
  // Paths are in source pixels. Deinosuchus has a 783px-high atlas.
  s.drawImage(source, x, y, w, h, x, y, w, h)
  return (ctx: CanvasRenderingContext2D) => ctx.drawImage(tile, x, y)
}

export function line(ctx: CanvasRenderingContext2D, a: Point, b: Point, width: number, paint: Paint) {
  ctx.lineWidth = width
  ctx.strokeStyle = paint
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.stroke()
}

export function oval(ctx: CanvasRenderingContext2D, p: Point, w: number, h: number, paint: Paint, angle = 0) {
  ctx.fillStyle = paint
  ctx.beginPath()
  ctx.ellipse(p.x, p.y, w, h, angle, 0, tau)
  ctx.fill()
}
