import { MAP_EDGE, MAP_SPAN } from './gateway-map';
import { spawnsFor } from './gateway-spawns';
import type { AtlasFrame } from './gateway-frame';
import { grassInk, paintGrass, paperGrain } from './gateway-art';

type Region = { name: string; x: number; y: number };
const ROOT = '/map/';
const radii = Float64Array.from({ length: 256 }, (_, n) => 2 ** (n / 16));
const RECORD_SIZE = 10;
type CanopySprite = [page: number, x: number, y: number, width: number, height: number];
type TileRange = { x1: number; x2: number; y1: number; y2: number };
type SurfaceLayer = 'geology' | 'structures';
const BLOCK_BYTES = 96 * RECORD_SIZE;
type GeometryBlock = { end: number; xMin: number; xMax: number; yMin: number; yMax: number };

// Group consecutive records so offscreen forest patches can be skipped in their original paint order.
function indexGeometry(data: DataView) {
  const blocks: GeometryBlock[] = [];
  const unitsPerCm = 65535 / (MAP_SPAN / 16);
  for (let start = 0; start < data.byteLength; start += BLOCK_BYTES) {
    const block = {
      end: Math.min(start + BLOCK_BYTES, data.byteLength),
      xMin: Infinity,
      xMax: -Infinity,
      yMin: Infinity,
      yMax: -Infinity,
    };
    for (let p = start; p < block.end; p += RECORD_SIZE) {
      const extent = Math.max(radii[data.getUint8(p + 5)], radii[data.getUint8(p + 6)]) * 1.415 * unitsPerCm;
      const x = data.getUint16(p, true),
        y = data.getUint16(p + 2, true);
      block.xMin = Math.min(block.xMin, x - extent);
      block.xMax = Math.max(block.xMax, x + extent);
      block.yMin = Math.min(block.yMin, y - extent);
      block.yMax = Math.max(block.yMax, y + extent);
    }
    blocks.push(block);
  }
  return { data, blocks };
}

export class GatewayRenderer {
  private terrain = new Map<string, ImageBitmap>();
  private overviewTiles = new Map<string, ImageBitmap>();
  private surfaceImages = {
    geology: new Map<string, ImageBitmap>(),
    structures: new Map<string, ImageBitmap>(),
  };
  private surfaceTiles: Partial<Record<SurfaceLayer, Set<number>[]>> = {};
  private rockGroups = new Map<string, Promise<ArrayBuffer>>();
  private uplands?: Set<number>;
  private shore?: { units: number; tiles: (boolean | Path2D)[] };
  private featureReach = 0;
  private sheets = new Map<string, ImageBitmap>();
  private canopies?: (CanopySprite | null)[];
  private surface: OffscreenCanvas | undefined;
  private stitched?: OffscreenCanvas;
  private materials = new Map<number, CanvasPattern>();
  private grain: CanvasPattern | null = null;
  private detail = new Map<number, ReturnType<typeof indexGeometry>>();
  private active = new Set<string>();
  private failed = new Set<string>();
  private cells: Set<number> | undefined;
  private regions: Region[] = [];
  private dependencies?: Set<string>;

  constructor(
    private refresh: (key: string) => void,
    private assetError: () => void,
  ) {
    void this.load('survey', async () => {
      const survey = await this.json<{ detailTiles: number[]; maxFeatureReachCm: number }>('survey.json');
      this.featureReach = survey.maxFeatureReachCm;
      this.cells = new Set(survey.detailTiles);
    });
    void this.load('regions', async () => {
      this.regions = await this.json<Region[]>('regions.json');
    });
  }
  private async json<T>(path: string): Promise<T> {
    const res = await fetch(ROOT + path);
    if (!res.ok) throw new Error(path);
    return res.json();
  }
  private async load(key: string, run: () => Promise<void>) {
    this.dependencies?.add(key);
    if (this.active.has(key) || this.failed.has(key)) return;
    this.active.add(key);
    try {
      await run();
    } catch {
      this.failed.add(key);
      this.assetError();
    } finally {
      this.active.delete(key);
      this.refresh(key);
    }
  }
  private async bitmap(path: string) {
    const response = await fetch(ROOT + path);
    if (!response.ok) throw new Error(path);
    return createImageBitmap(await response.blob());
  }
  private art(path: string) {
    const existing = this.sheets.get(path);
    if (existing) return existing;
    if (this.active.has(path) || this.failed.has(path)) {
      this.dependencies?.add(path);
      return;
    }
    void this.load(path, async () => {
      const img = await this.bitmap(path);
      this.sheets.set(path, img);
    });
  }
  private ground(
    ctx: OffscreenCanvasRenderingContext2D,
    width: number,
    height: number,
    left: number,
    top: number,
    size: number,
    scale: number,
    zoom: number,
  ) {
    if (zoom < 24) return;
    const x = Math.max(0, left),
      y = Math.max(0, top);
    const w = Math.min(width, left + size) - x,
      h = Math.min(height, top + size) - y;
    if (w <= 0 || h <= 0) return;
    const surface = (this.surface ??= new OffscreenCanvas(Math.ceil(width), Math.ceil(height)));
    if (surface.width !== Math.ceil(width) || surface.height !== Math.ceil(height)) {
      surface.width = Math.ceil(width);
      surface.height = Math.ceil(height);
    }
    const brush = surface.getContext('2d')!;
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    // Avoid a repeating crosshatch when a 4 m patch is only a handful of pixels.
    ctx.globalAlpha = Math.min(0.78, (zoom - 24) / 70, scale * 6);
    for (let i = 0; i < 4; i++) {
      const mask = this.art('cover-' + i + '.png');
      const texture = this.art('ground-' + i + '.webp');
      if (!mask || !texture) continue;
      const pattern = this.materials.get(i) ?? brush.createPattern(texture, 'repeat');
      if (!pattern) continue;
      this.materials.set(i, pattern);
      const period = 400 * scale;
      pattern.setTransform(
        new DOMMatrix().translate(left % period, top % period).scale(period / texture.width),
      );
      brush.globalCompositeOperation = 'source-over';
      brush.clearRect(0, 0, width, height);
      brush.fillStyle = pattern;
      brush.fillRect(x, y, w, h);
      brush.globalCompositeOperation = 'destination-in';
      const factor = mask.width / size;
      brush.drawImage(mask, (x - left) * factor, (y - top) * factor, w * factor, h * factor, x, y, w, h);
      ctx.drawImage(surface, 0, 0);
    }
    ctx.restore();
  }
  private async rockImage(z: number, x: number, y: number) {
    const path = 'geology/' + z + '/' + Math.floor(x / 4) + '-' + Math.floor(y / 4) + '.bin';
    let group = this.rockGroups.get(path);
    if (!group) {
      group = fetch(ROOT + path).then((response) => {
        if (!response.ok) throw new Error(path);
        return response.arrayBuffer();
      });
      if (this.rockGroups.size >= 24) this.rockGroups.delete(this.rockGroups.keys().next().value!);
      this.rockGroups.set(path, group);
    }
    const data = await group;
    const header = new DataView(data);
    const offset = ((y % 4) * 4 + (x % 4)) * 4;
    const start = header.getUint32(offset, true),
      end = header.getUint32(offset + 4, true);
    if (start < 68 || end <= start || end > data.byteLength) throw new Error(path);
    return createImageBitmap(new Blob([new Uint8Array(data, start, end - start)], { type: 'image/webp' }));
  }
  private image(z: number, x: number, y: number, layer: 'terrain' | 'uplands' | 'atlas' | SurfaceLayer = 'terrain') {
    const key = layer + '/' + z + '/' + x + '-' + y;
    const cache = layer === 'atlas' ? this.overviewTiles :
      layer === 'terrain' || layer === 'uplands' ? this.terrain : this.surfaceImages[layer];
    const existing = cache.get(key);
    if (existing) {
      cache.delete(key);
      cache.set(key, existing);
      return existing;
    }
    void this.load(key, async () => {
      const img = layer === 'geology' ? await this.rockImage(z, x, y) : await this.bitmap(key + '.webp');
      if (cache.size >= (layer === 'atlas' ? 48 : 112)) {
        const oldest = cache.keys().next().value!;
        cache.get(oldest)!.close();
        cache.delete(oldest);
      }
      cache.set(key, img);
    });
  }
  private clipLand(
    ctx: OffscreenCanvasRenderingContext2D,
    left: number,
    top: number,
    side: number,
    r: TileRange,
  ) {
    if (!this.shore) {
      void this.load('shoreline', async () => {
        const source = await this.json<{ units: number; tiles: (boolean | string)[] }>('shoreline.json');
        this.shore = {
          units: source.units,
          tiles: source.tiles.map((t) => (typeof t === 'string' ? new Path2D(t) : t)),
        };
      });
      return false;
    }
    const land = new Path2D(),
      unit = side / this.shore.units;
    let anyLand = false;
    for (let j = r.y1; j <= r.y2; j++)
      for (let i = r.x1; i <= r.x2; i++) {
        const tile = this.shore.tiles[i + j * 16];
        if (!tile) continue;
        const x = left + i * side,
          y = top + j * side;
        if (tile === true) land.rect(x, y, side, side);
        else land.addPath(tile, new DOMMatrix([unit, 0, 0, unit, x, y]));
        anyLand = true;
      }
    if (anyLand) ctx.clip(land);
    return anyLand;
  }
  private drawSurface(
    layer: SurfaceLayer,
    ctx: OffscreenCanvasRenderingContext2D,
    left: number,
    top: number,
    size: number,
    z: number,
    r: TileRange,
  ) {
    const levels = this.surfaceTiles[layer];
    if (!levels) {
      void this.load(layer + '-manifest', async () => {
        const manifest = layer === 'structures' ? 'structure-tiles.json' : 'geology-tiles.json';
        this.surfaceTiles[layer] = (await this.json<number[][]>(manifest)).map((tiles) => new Set(tiles));
      });
      return;
    }
    const n = 2 ** z,
      side = size / n;
    if(this.joinTiles(ctx,left,top,ctx.canvas.width/ctx.getTransform().a,ctx.canvas.height/ctx.getTransform().d,
      size,z,layer)) return;
    // Both sides of a tile boundary must reach the same device pixel. A fractional
    // transparent edge otherwise leaves a thin grid across a continuous cliff.
    const transform = ctx.getTransform();
    const snapX = (x: number) => Math.round(x * transform.a) / transform.a;
    const snapY = (y: number) => Math.round(y * transform.d) / transform.d;
    for (let y = r.y1; y <= r.y2; y++)
      for (let x = r.x1; x <= r.x2; x++) {
        if (!levels[z].has(y * n + x)) continue;
        // Use one available resolution per area so transparent roofs and passages never double up.
        for (let parent = z; parent >= 0; parent--) {
          const div = 2 ** (z - parent),
            i = Math.floor(x / div),
            j = Math.floor(y / div);
          if (!levels[parent].has(j * 2 ** parent + i)) continue;
          const image = this.image(parent, i, j, layer);
          if (!image) continue;
          const crop = image.width / div;
          const l = snapX(left + x * side),
            t = snapY(top + y * side);
          ctx.drawImage(
            image,
            (x % div) * crop,
            (y % div) * crop,
            crop,
            crop,
            l,
            t,
            snapX(left + (x + 1) * side) - l,
            snapY(top + (y + 1) * side) - t,
          );
          break;
        }
      }
  }
  private geometry(x: number, y: number) {
    const id = x + y * 16;
    if (!this.cells?.has(id)) return;
    const existing = this.detail.get(id);
    if (existing) return existing;
    void this.load('detail' + id, async () => {
      const res = await fetch(ROOT + 'detail/' + x + '-' + y + '.bin');
      if (!res.ok) throw new Error('detail');
      const data = await res.arrayBuffer();
      if (data.byteLength % RECORD_SIZE) throw new Error('detail format');
      this.detail.set(id, indexGeometry(new DataView(data)));
    });
  }
  /** Interpolate across neighbouring tiles when a texel covers several
   * screen pixels. Use only the visible source rectangle plus a one-texel gutter. */
  private joinTiles(ctx: OffscreenCanvasRenderingContext2D, left: number, top: number,
    width: number, height: number, size: number, z: number, layer?: SurfaceLayer) {
    const tile=layer?384:512, n=2**z, extent=n*tile, unit=size/extent;
    if (unit<=1 || (!layer && !this.uplands)) return false;
    const x0=Math.max(0,Math.floor(-left/unit)-1), y0=Math.max(0,Math.floor(-top/unit)-1);
    const x1=Math.min(extent,Math.ceil((width-left)/unit)+1), y1=Math.min(extent,Math.ceil((height-top)/unit)+1);
    if(x1<=x0 || y1<=y0) return false;
    const firstX=Math.floor(x0/tile), firstY=Math.floor(y0/tile);
    const lastX=Math.floor((x1-1)/tile), lastY=Math.floor((y1-1)/tile);
    if(firstX===lastX && firstY===lastY) return false;
    const w=x1-x0,h=y1-y0;
    if(!this.stitched || this.stitched.width<w || this.stitched.height<h)
      this.stitched=new OffscreenCanvas(Math.max(256,w),Math.max(256,h));
    const composite=this.stitched.getContext('2d')!;
    composite.clearRect(0,0,w,h);
    for(let y=firstY;y<=lastY;y++) for(let x=firstX;x<=lastX;x++){
      if(layer && !this.surfaceTiles[layer]![z].has(y*n+x)) continue;
      const image=this.image(z,x,y,layer ?? (this.uplands!.has(y*n+x)?'uplands':'terrain'));
      if(!image) return false;
      composite.drawImage(image,x*tile-x0,y*tile-y0);
    }
    ctx.drawImage(this.stitched,0,0,w,h,left+x0*unit,top+y0*unit,w*unit,h*unit);
    return true;
  }
  overviewReady() {
    return !!this.art('atlas/0/0-0.webp');
  }
  drawOverview(canvas: OffscreenCanvas, frame: AtlasFrame, dependencies?: Set<string>) {
    const { width, height, scale, pixelRatio, camera } = frame;
    const dw = Math.round(width * pixelRatio), dh = Math.round(height * pixelRatio);
    if (canvas.width !== dw) canvas.width = dw;
    if (canvas.height !== dh) canvas.height = dh;
    const ctx = canvas.getContext('2d', { alpha: false })!;
    ctx.setTransform(dw / width, 0, 0, dh / height, 0, 0);
    ctx.fillStyle = '#173c51';
    ctx.fillRect(0, 0, width, height);
    const size = MAP_SPAN * scale;
    const left = width / 2 - (camera.x + MAP_EDGE) * scale;
    const top = height / 2 - (camera.y + MAP_EDGE) * scale;
    const level = Math.min(5, Math.max(1, Math.ceil(Math.log2(size * pixelRatio / 768))));
    const count = 2 ** level;
    const side = size / count;
    const root = this.sheets.get('atlas/0/0-0.webp')!;
    this.dependencies = dependencies;
    try {
      for (let j = Math.max(0, Math.floor(-top / side)); j < count && top + j * side < height; j++) {
        for (let i = Math.max(0, Math.floor(-left / side)); i < count && left + i * side < width; i++) {
          let image = root, divisor = count;
          for (let z = level; z >= 2; z--) {
            const step = 2 ** (level - z);
            const tile = this.image(z, Math.floor(i / step), Math.floor(j / step), 'atlas');
            if (tile) { image = tile; divisor = step; break; }
          }
          const crop = image.width / divisor;
          const x = Math.round((left + i * side) * dw / width) * width / dw;
          const y = Math.round((top + j * side) * dh / height) * height / dh;
          const right = Math.round((left + (i+1) * side) * dw / width) * width / dw;
          const bottom = Math.round((top + (j+1) * side) * dh / height) * height / dh;
          ctx.drawImage(image, (i % divisor) * crop, (j % divisor) * crop, crop, crop,
            x, y, right-x, bottom-y);
        }
      }
    } finally {
      this.dependencies = undefined;
    }
    if (camera.zoom <= 2) this.drawOverviewLabels(ctx, frame);
  }
  draw(canvas: OffscreenCanvas, frame: AtlasFrame, dependencies?: Set<string>) {
    this.dependencies = dependencies;
    try {
      this.drawMap(canvas, frame);
    } finally {
      this.dependencies = undefined;
    }
  }
  private drawMap(canvas: OffscreenCanvas, frame: AtlasFrame) {
    const { width, height, camera, scale, pixelRatio } = frame;
    const dw = Math.round(width * pixelRatio),
      dh = Math.round(height * pixelRatio);
    if (canvas.width !== dw || canvas.height !== dh) {
      canvas.width = dw;
      canvas.height = dh;
    }
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    ctx.setTransform(dw / width, 0, 0, dh / height, 0, 0);
    ctx.fillStyle = '#173c51';
    ctx.fillRect(0, 0, width, height);
    const size = scale * MAP_SPAN;
    if (!this.cells) this.dependencies?.add('survey');
    const left = width / 2 - (camera.x + MAP_EDGE) * scale,
      top = height / 2 - (camera.y + MAP_EDGE) * scale;
    const ranges = (n: number, extra = 0) => ({
      x1: Math.max(0, Math.floor(((-left - extra) * n) / size)),
      x2: Math.min(n - 1, Math.floor(((width - left + extra) * n) / size)),
      y1: Math.max(0, Math.floor(((-top - extra) * n) / size)),
      y2: Math.min(n - 1, Math.floor(((height - top + extra) * n) / size)),
    });
    const lod = Math.min(4, Math.max(0, Math.ceil(Math.log2((size * pixelRatio) / 512))));
    if (camera.zoom >= 3.5 && !this.uplands) {
      void this.load('uplands', async () => {
        this.uplands = new Set(await this.json<number[]>('uplands.json'));
      });
    }
    if (camera.zoom >= 3.5 && !this.canopies) {
      void this.load('canopy-manifest', async () => {
        this.canopies = await this.json<(CanopySprite | null)[]>('canopies.json');
      });
    }
    // Parent tiles stay visible while the native-detail children decode.
    for (let z = 0; z <= lod; z++) {
      if(z===4 && this.joinTiles(ctx,left,top,width,height,size,z)) break;
      const n = 2 ** z,
        side = size / n,
        r = ranges(n);
      for (let j = r.y1; j <= r.y2; j++)
        for (let i = r.x1; i <= r.x2; i++) {
          const alpine = camera.zoom >= 3.5 && z === 4 && this.uplands?.has(j * n + i);
          const img = this.image(z, i, j, alpine ? 'uplands' : 'terrain');
          if (!img) continue;
          const x = left + i * side,
            y = top + j * side;
          const l = Math.max(0, x),
            t = Math.max(0, y),
            w = Math.min(width, x + side) - l,
            h = Math.min(height, y + side) - t;
          if (w > 0 && h > 0)
            ctx.drawImage(
              img,
              ((l - x) * 512) / side,
              ((t - y) * 512) / side,
              (w * 512) / side,
              (h * 512) / side,
              l,
              t,
              w + 0.28,
              h + 0.28,
            );
        }
    }
    // At island scale this subpixel texture becomes noise in the offline overview.
    if (camera.zoom > 8 && scale * pixelRatio > .024) {
      this.grain ??= paperGrain(ctx);
      if (this.grain) {
        const period = Math.min(3, Math.max(0.25, 1.5 * scale));
        ctx.save();
        ctx.translate(left % (256 * period), top % (256 * period));
        ctx.scale(period, period);
        ctx.globalCompositeOperation = 'soft-light';
        ctx.globalAlpha = Math.min(0.18, (camera.zoom - 8) * 0.008);
        ctx.fillStyle = this.grain;
        ctx.fillRect(-256, -256, width / period + 512, height / period + 512);
        ctx.restore();
      }
    }
    if (camera.zoom < 3.5) return;
    const surfaceLevel = Math.max(0, Math.ceil(Math.log2((size * pixelRatio) / 384)));
    ctx.save();
    if (this.clipLand(ctx, left, top, size / 16, ranges(16))) {
      this.ground(ctx, width, height, left, top, size, scale, camera.zoom);
      const rockLevel = Math.min(7, surfaceLevel);
      this.drawSurface('geology', ctx, left, top, size, rockLevel, ranges(2 ** rockLevel));
      // Include neighbouring cells containing large meshes whose centres are off screen.
      const side = size / 16,
        r = ranges(16, this.featureReach * scale);
      for (let j = r.y1; j <= r.y2; j++)
        for (let i = r.x1; i <= r.x2; i++) {
          const geometry = this.geometry(i, j);
          if (!geometry) continue;
          const originX = left + i * side,
            originY = top + j * side;
          const toLocal = 65535 / side;
          const minX = -originX * toLocal,
            maxX = (width - originX) * toLocal;
          const minY = -originY * toLocal,
            maxY = (height - originY) * toLocal;
          const data = geometry.data;
          for (const [index, block] of geometry.blocks.entries()) {
            if (block.xMax < minX || block.yMax < minY || block.xMin > maxX || block.yMin > maxY) continue;
            for (let p = index * BLOCK_BYTES; p < block.end; p += RECORD_SIZE) {
              const role = data.getUint8(p + 4),
                w = radii[data.getUint8(p + 5)] * scale,
                h = radii[data.getUint8(p + 6)] * scale;
              const radius = Math.max(w, h);
              if (radius < (camera.zoom < 16 ? 1.85 : 0.75) || (role === 0 && camera.zoom < 36)) continue;
              const x = left + (i + data.getUint16(p, true) / 65535) * side,
                y = top + (j + data.getUint16(p + 2, true) / 65535) * side;
              const margin = radius * 1.415;
              if (x + margin < 0 || x - margin > width || y + margin < 0 || y - margin > height) continue;
              const view = data.getUint16(p + 8, true);
              if (view) {
                const sprite = this.canopies?.[view];
                if (!sprite) continue;
                const [page, sx, sy, sw, sh] = sprite;
                const image = this.art('canopies/' + page + '.webp');
                if (!image) continue;
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate((data.getUint8(p + 7) * Math.PI) / 128);
                ctx.drawImage(image, sx, sy, sw, sh, -w, -h, 2 * w, 2 * h);
                ctx.restore();
              } else if (role === 0) {
                if (radius < 2.75) {
                  ctx.fillStyle = grassInk;
                  ctx.fillRect(x - w * 0.7, y - h * 0.7, Math.max(0.8, w * 1.4), Math.max(0.8, h * 1.4));
                } else {
                  paintGrass(ctx, x, y, w, h, (data.getUint8(p + 7) * Math.PI) / 128, this.art('botany.webp'));
                }
              }
            }
          }
        }
    }
    ctx.restore();
    // Architecture tiles already test terrain and water elevation, including raised bridge decks.
    const buildingLevel = Math.min(8, surfaceLevel);
    this.drawSurface('structures', ctx, left, top, size, buildingLevel, ranges(2 ** buildingLevel));
  }
  private drawOverviewLabels(ctx: OffscreenCanvasRenderingContext2D, frame: AtlasFrame) {
    const { camera, width, height, scale } = frame;
    if (camera.zoom <= 2) {
      ctx.lineWidth = 0.65;
      ctx.textAlign = 'center';
      ctx.font = '10px monospace';
      for (let n = -600000; n <= 600000; n += 100000) {
        const x = width / 2 + (n - camera.x) * scale,
          y = height / 2 + (n - camera.y) * scale;
        ctx.strokeStyle = 'rgba(215,235,209,.15)';
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(220,238,216,.68)';
        if (x > 60 && x < width - 60) ctx.fillText(String(n / 1000) + 'k', x, 13);
      }
    }
    if (camera.zoom < 2) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.font = '600 ' + (camera.zoom < 1.5 ? 11 : 13) + 'px "DM Sans Variable", sans-serif';
      const used: { x: number; y: number; w: number }[] = [];
      const spawns = frame.spawnSpecies ? spawnsFor(frame.spawnSpecies) : [];
      for (const p of this.regions) {
        const x = width / 2 + (p.x - camera.x) * scale,
          y = height / 2 + (p.y - camera.y) * scale;
        const label = p.name.replace('Jungle I Sector', 'Jungle Sector I'),
          w = ctx.measureText(label).width;
        if (spawns.some(z=>Math.abs(p.x-z.x)*scale < w/2+16 && Math.abs(p.y-z.y)*scale<23)) continue;
        if (
          x - w / 2 < 6 ||
          x + w / 2 > width - 6 ||
          y < 20 ||
          y > height - 20 ||
          used.some((a) => Math.abs(a.x - x) < (a.w + w) / 2 + 12 && Math.abs(a.y - y) < 18)
        )
          continue;
        used.push({ x, y, w });
        ctx.lineWidth = 3.3;
        ctx.strokeStyle = '#254a41';
        ctx.strokeText(label, x, y);
        ctx.fillStyle = '#fff0c4';
        ctx.fillText(label, x, y);
      }
    }
  }
}
