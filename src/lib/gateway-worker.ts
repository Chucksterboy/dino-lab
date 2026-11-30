import { GatewayRenderer } from './gateway-renderer';
import { GatewayPanCache } from './gateway-pan-cache';
import labelFont from '@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2?url';
import type { AtlasFrame, AtlasReply } from './gateway-frame';

const target = new OffscreenCanvas(1, 1);
let frame: AtlasFrame | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

function report(message: AtlasReply) {
  self.postMessage(message, { transfer: message.type === 'frame' ? [message.bitmap] : [] });
}
const cache = new GatewayPanCache();
const painter = new GatewayRenderer((key) => {
  cache.assetReady(key);
  schedule(32);
}, () => report({ type: 'error' }));
// A worker has its own font set. Use the application's existing map lettering.
const font = new FontFace('DM Sans Variable', 'url(' + labelFont + ')', { weight: '100 1000' });
void font
  .load()
  .then((face) => {
    (self as unknown as { fonts: FontFaceSet }).fonts.add(face);
    schedule();
  })
  .catch(() => {});

// Batch decoded layers and camera requests into a single snapshot of the newest view.
function schedule(delay = 0) {
  if (!frame) return;
  if (timer !== undefined) {
    if (delay) return;
    clearTimeout(timer);
  }
  timer = setTimeout(() => {
    timer = undefined;
    if (!painter.overviewReady()) return;
    const current = frame!;
    // The offline survey provides two screen pixels per metre before upscaling.
    if (current.camera.zoom < 3.5 || current.scale * current.pixelRatio <= .024)
      painter.drawOverview(target, current);
    else cache.draw(target, current, painter);
    report({ type: 'frame', frame: frame!, bitmap: target.transferToImageBitmap() });
  }, delay);
}

self.onmessage = ({ data }: MessageEvent<AtlasFrame>) => {
  frame = data;
  schedule();
};
