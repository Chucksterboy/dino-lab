import { useLayoutEffect, useRef } from 'react';
import { startBackgroundMotion } from '../../lib/background-motion';
import type { Theme } from '../../lib/themes';
import { panoramaPaint } from './panorama-motion';

interface PanoramaProps {
  theme: Theme;
  reducedMotion: boolean;
  className: string;
}

// The artwork and its animated details share the same 3:1 coordinate system.
// No part of the original picture is deformed or resampled per frame.
export function Panorama({ theme, reducedMotion, className }: PanoramaProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const paint = panoramaPaint[theme.id];
    return startBackgroundMotion(canvas, (ctx, w, h, time) => {
      ctx.save();
      ctx.scale(w / 2172, h / 724);
      paint(ctx, time);
      ctx.restore();
    }, reducedMotion, 4);
  }, [theme, reducedMotion]);

  return <div className={`painted-panorama ${className}`} aria-hidden="true">
    <canvas ref={ref} />
  </div>;
}
