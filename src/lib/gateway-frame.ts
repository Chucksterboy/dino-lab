import { mapScale } from './gateway-map';
import type { MapCamera } from './gateway-map';

export type AtlasView = { camera: MapCamera; width: number; height: number; pixelRatio: number; spawnSpecies?: string };
export type AtlasFrame = AtlasView & { scale: number; padding: number; id: number };
export type AtlasReply = { type: 'frame'; frame: AtlasFrame; bitmap: ImageBitmap } | { type: 'error' };

/** Draw past the viewport so a drag can reveal already-rendered scenery immediately. */
export function makeFrame(view: AtlasView, id: number): AtlasFrame {
  const padding =
    view.camera.zoom >= 3.5
      ? Math.min(320, Math.ceil(Math.min(view.width, view.height) * 0.42), Math.ceil(440 / view.pixelRatio))
      : 0;
  return {
    ...view,
    scale: mapScale(view.width, view.height, view.camera.zoom),
    padding,
    id,
    width: view.width + padding * 2,
    height: view.height + padding * 2,
  };
}

/** Start the next frame before the current frame's outer edge reaches the screen. */
export function coversView(frame: AtlasFrame, view: AtlasView) {
  if (
    view.camera.zoom !== frame.camera.zoom ||
    view.spawnSpecies !== frame.spawnSpecies ||
    view.pixelRatio !== frame.pixelRatio ||
    view.width !== frame.width - 2 * frame.padding ||
    view.height !== frame.height - 2 * frame.padding
  )
    return false;
  return (
    Math.max(Math.abs(frame.camera.x - view.camera.x), Math.abs(frame.camera.y - view.camera.y)) *
      frame.scale <=
    frame.padding * 0.65
  );
}

export function framePosition(frame: AtlasFrame, view: AtlasView) {
  const scale = mapScale(view.width, view.height, view.camera.zoom);
  const ratio = scale / frame.scale;
  return {
    x: (view.width - frame.width * ratio) / 2 + (frame.camera.x - view.camera.x) * scale,
    y: (view.height - frame.height * ratio) / 2 + (frame.camera.y - view.camera.y) * scale,
    ratio,
  };
}
