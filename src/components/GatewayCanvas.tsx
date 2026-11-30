import { useLayoutEffect, useRef } from 'react';
import { coversView, framePosition, makeFrame } from '../lib/gateway-frame';
import type { AtlasFrame, AtlasReply, AtlasView } from '../lib/gateway-frame';
import { MAP_EDGE, MAP_SPAN, mapScale } from '../lib/gateway-map';

type Props = { view: AtlasView; onError: () => void };

export function GatewayCanvas({ view, onError }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const backdrop = useRef<HTMLImageElement>(null);
  const latest = useRef(view);
  const update = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const target = canvas.current!;
    const context = target.getContext('bitmaprenderer');
    const fallback = context ? null : target.getContext('2d', { alpha: false });
    const worker = new Worker(new URL('../lib/gateway-worker.ts', import.meta.url), { type: 'module' });
    let displayed: AtlasFrame | undefined;
    let requested: AtlasFrame | undefined;
    let busy = false;
    let sequence = 0;
    let lastZoom = latest.current.camera.zoom;
    let zoomChanged = 0;
    let requestTime = 0;
    let zoomTimer: ReturnType<typeof setTimeout> | undefined;

    function present() {
      const view = latest.current;
      const now = performance.now();
      if (view.camera.zoom !== lastZoom) {
        lastZoom = view.camera.zoom;
        zoomChanged = now;
      }
      if (displayed) {
        const { x, y, ratio } = framePosition(displayed, view);
        target.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + ratio + ')';
        const covered = x <= 0 && y <= 0 && x + displayed.width * ratio >= view.width &&
          y + displayed.height * ratio >= view.height;
        backdrop.current!.style.visibility = covered ? 'hidden' : 'visible';
      }
      if (!busy && (!requested || !coversView(requested, view))) {
        // Let the compositor scale the existing detailed frame through a wheel burst.
        // Keep updating during long gestures and request the final zoom after the last tick.
        const delay = Math.min(zoomChanged + 65, requestTime + 150) - now;
        if (requested && requested.camera.zoom !== view.camera.zoom && delay > 0) {
          clearTimeout(zoomTimer);
          zoomTimer = setTimeout(present, Math.ceil(delay));
          return;
        }
        clearTimeout(zoomTimer);
        requested = makeFrame(view, ++sequence);
        requestTime = now;
        busy = true;
        worker.postMessage(requested);
      }
    }

    worker.onmessage = ({ data }: MessageEvent<AtlasReply>) => {
      if (data.type === 'error') {
        onError();
        return;
      }
      const { bitmap, frame } = data;
      if (frame.id === requested?.id) busy = false;
      if (displayed && frame.id < (requested?.id ?? 0)) {
        bitmap.close();
        return;
      }
      if (target.width !== bitmap.width) target.width = bitmap.width;
      if (target.height !== bitmap.height) target.height = bitmap.height;
      if (context) context.transferFromImageBitmap(bitmap);
      else {
        fallback?.drawImage(bitmap, 0, 0);
        bitmap.close();
      }
      target.style.width = frame.width + 'px';
      target.style.height = frame.height + 'px';
      displayed = frame;
      present();
    };
    worker.onerror = onError;
    update.current = present;
    return () => {
      update.current = () => {};
      clearTimeout(zoomTimer);
      worker.terminate();
    };
  }, [onError]);

  // Move the last completed frame in the same commit as the pins. Drawing a new
  // neighbourhood can finish independently, including during a continuous drag.
  useLayoutEffect(() => {
    latest.current = view;
    update.current();
  }, [view]);

  const scale = mapScale(view.width, view.height, view.camera.zoom);
  const left = view.width / 2 - (view.camera.x + MAP_EDGE) * scale;
  const top = view.height / 2 - (view.camera.y + MAP_EDGE) * scale;
  return (
    <>
      <img
        ref={backdrop}
        fetchPriority="high"
        aria-hidden="true"
        alt=""
        draggable={false}
        className="map-base"
        src="/map/atlas/0/0-0.webp"
        style={{
          transform: 'translate3d(' + left + 'px,' + top + 'px,0) scale(' + (MAP_SPAN * scale) / 512 + ')',
        }}
      />
      <canvas ref={canvas} aria-label="Custom relief map of Gateway" />
    </>
  );
}
