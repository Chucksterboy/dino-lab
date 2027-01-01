import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import type { Species } from '../data';
import { artFor } from '../lib/ui';
import { idleRigs, type Paint } from '../lib/idles';
import { animateIdle } from '../lib/idles/animate';

type Props = { specimen: Species; eager?: boolean; variant?: 'card' | 'hero' };

export function SpeciesArtwork({ specimen, eager = false, variant = 'card' }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const hero = variant === 'hero';
  const rig = idleRigs[specimen.id];
  useEffect(() => {
    if (!rig) return;
    const element = ref.current!;
    const image = element.querySelector('img')!;
    const canvas = element.querySelector('canvas')!;
    const shell = element.closest('.desktop-shell');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, width = 0, failed = false;
    let paint: Paint | undefined;
    let stop: (() => void) | undefined;
    let phase = [...specimen.id].reduce((hash, char) => (hash*31+char.charCodeAt(0))%997, 0)/997;

    const suspend = () => {
      stop?.();
      stop = undefined;
      element.dataset.motionActive = 'false';
    };
    // One bad texture or unavailable canvas must leave the other cards animating.
    const fallback = (error:unknown) => {
      failed = true;
      suspend();
      paint = undefined;
      console.warn('Could not animate '+specimen.id, error);
    };
    const advance = (ms:number) => {
      phase = (phase+ms/(rig.period*1000))%1;
      try { paint?.(phase); } catch(error) { fallback(error); }
    };
    const sync = () => {
      if(failed) return;
      const allowed = !document.hidden && !reduced.matches &&
        !shell?.matches('.reduce-motion, .motion-suspended');
      if (!visible || !allowed || !image.naturalWidth || !image.complete) {
        suspend();
        return;
      }
      const ratio = image.naturalWidth/image.naturalHeight;
      const display = Math.min(image.clientWidth, image.clientHeight*ratio);
      if (!display) return suspend();
      const density = Math.min(hero?2.5:2, Math.max(1.6, devicePixelRatio));
      const target = Math.min(image.naturalWidth,Math.ceil(display*density));
      try {
        if (!paint || Math.abs(target-width)>24) {
          width=target;
          paint=rig.create(canvas,image,width);
          paint(phase);
        }
        canvas.style.width=display+'px';
        canvas.style.height=display/ratio+'px';
        element.dataset.motionActive = 'true';
        stop ??= animateIdle(advance);
      } catch(error) { fallback(error); }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(element);
    const resize = new ResizeObserver(sync);
    resize.observe(image);
    const settings = new MutationObserver(sync);
    if (shell) settings.observe(shell, { attributes:true, attributeFilter:['class'] });
    image.addEventListener('load',sync);
    reduced.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    return () => {
      suspend();
      settings.disconnect();
      observer.disconnect();
      resize.disconnect();
      image.removeEventListener('load',sync);
      reduced.removeEventListener('change',sync);
      document.removeEventListener('visibilitychange',sync);
    };
  }, [specimen.id,hero,rig]);
  return (
    <span key={specimen.id} ref={ref} className={'dino-art-motion'+(hero?' dino-art-motion--hero':'')}
      data-motion-profile={specimen.id} data-motion-active="false" aria-hidden={!hero || undefined}>
      {hero ?
        <motion.img key={specimen.id} src={artFor(specimen)} alt={specimen.name+' species artwork'}
          loading="eager" draggable={false} initial={{opacity:0,scale:.98}} animate={{opacity:1,scale:1}} transition={{duration:.35}}/> :
        <img src={artFor(specimen)} alt="" loading={eager?'eager':'lazy'} draggable={false}/>}
      {rig && <canvas aria-hidden="true" />}
    </span>
  );
}
