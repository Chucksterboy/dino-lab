import { MAP_EDGE } from './gateway-map';
import type { AtlasFrame } from './gateway-frame';
import type { GatewayRenderer } from './gateway-renderer';

const TILE_PIXELS = 512;
const RETAINED_TILES = 96;
type Tile = { canvas: OffscreenCanvas; dependencies: Set<string>; dirty: boolean };

/** Cache the finished cartography on a world-aligned grid at the current detail scale. */
export class GatewayPanCache {
  private tiles = new Map<string, Tile>();
  private scale = 0;
  private ratio = 0;
  private zoom = 0;

  assetReady(key: string) {
    for (const tile of this.tiles.values()) {
      if (tile.dependencies.delete(key)) tile.dirty = true;
    }
  }

  draw(target: OffscreenCanvas, frame: AtlasFrame, painter: GatewayRenderer) {
    const { width, height, scale, pixelRatio, camera } = frame;
    if (this.scale !== scale || this.ratio !== pixelRatio || this.zoom !== camera.zoom) {
      // Keep the allocated tile canvases for eviction and reuse at the next scale.
      for (const tile of this.tiles.values()) tile.dirty = true;
      this.scale = scale;
      this.ratio = pixelRatio;
      this.zoom = camera.zoom;
    }
    const w = Math.round(width * pixelRatio);
    const h = Math.round(height * pixelRatio);
    if (target.width !== w) target.width = w;
    if (target.height !== h) target.height = h;
    const ctx = target.getContext('2d', { alpha: false })!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const worldScale = scale * pixelRatio;
    const left = Math.round((camera.x + MAP_EDGE) * worldScale - w / 2);
    const top = Math.round((camera.y + MAP_EDGE) * worldScale - h / 2);
    const tileSpan = TILE_PIXELS / worldScale;
    const tileSize = TILE_PIXELS / pixelRatio;
    for (let row = Math.floor(top / TILE_PIXELS); row * TILE_PIXELS < top + h; row++) {
      for (let col = Math.floor(left / TILE_PIXELS); col * TILE_PIXELS < left + w; col++) {
        const key = col + ',' + row;
        let tile = this.tiles.get(key);
        if (tile) this.tiles.delete(key);
        else if (this.tiles.size >= RETAINED_TILES) {
          const oldest = this.tiles.keys().next().value!;
          tile = this.tiles.get(oldest)!;
          this.tiles.delete(oldest);
          tile.dirty = true;
        } else {
          tile = { canvas: new OffscreenCanvas(TILE_PIXELS, TILE_PIXELS), dependencies: new Set(), dirty: true };
        }
        this.tiles.set(key, tile);
        if (tile.dirty) {
          tile.dependencies.clear();
          const tileFrame = {
            ...frame, width: tileSize, height: tileSize,
            camera: { zoom: camera.zoom, x: (col+.5)*tileSpan-MAP_EDGE, y: (row+.5)*tileSpan-MAP_EDGE },
          };
          painter.draw(tile.canvas, tileFrame, tile.dependencies);
          if (tile.dependencies.size) painter.drawOverview(tile.canvas, tileFrame, tile.dependencies);
          tile.dirty = false;
        }
        ctx.drawImage(tile.canvas, col * TILE_PIXELS - left, row * TILE_PIXELS - top);
      }
    }
  }
}
