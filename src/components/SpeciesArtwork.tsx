import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import type { Species } from '../data';
import { artFor } from '../lib/ui';
import { idleRigs } from '../lib/idles';
import { animateIdle, createIdle } from '../lib/idles/animate';

type Props = { specimen: Species; eager?: boolean; variant?: 'card' | 'hero' };

export function SpeciesArtwork({ specimen, eager = false, variant = 'card' }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const hero = variant === 'hero';
  useEffect(() => {
    const element = ref.current!;
    const image = element.querySelector('img')!;
    const canvas = element.querySelector('canvas')!;
    const rig = idleRigs[specimen.id];
    if (!rig) return;
    const shell = element.closest('.desktop-shell');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, width = 0;
    let paint: ((phase: number) => void) | undefined;
    let stop: (() => void) | undefined;
    let phase = [...specimen.id].reduce((hash, char) => (hash*31+char.charCodeAt(0))%997, 0)/997;

    const sync = () => {
      const allowed = !document.hidden && !reduced.matches &&
        !shell?.matches('.reduce-motion, .motion-suspended');
      if (!visible || !allowed || !image.naturalWidth || !image.complete) {
        stop?.();
        stop = undefined;
        element.dataset.motionActive = 'false';
        return;
      }
      const ratio = image.naturalWidth/image.naturalHeight;
      const display = Math.min(image.clientWidth, image.clientHeight*ratio);
      if (!display) return;
      // Keep the feet aligned with the original contain-fit image. The transparent
      // canvas extends beyond it to leave room for a raised wing or swinging tail.
      const target = Math.min(image.naturalWidth, Math.ceil(display*Math.min(2.5, Math.max(1.6, devicePixelRatio))));
      if (!paint || Math.abs(target-width)>24) {
        width=target;
        paint=createIdle(canvas,image,rig,width);
      }
      canvas.style.width=display*canvas.width/width+'px';
      canvas.style.height=display*canvas.height/width+'px';
      paint(phase);
      element.dataset.motionActive = 'true';
      stop ??= animateIdle(ms=>{
        phase = (phase+ms/(rig.period*1000))%1;
        paint!(phase);
      });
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
      stop?.();
      settings.disconnect();
      observer.disconnect();
      resize.disconnect();
      image.removeEventListener('load',sync);
      reduced.removeEventListener('change',sync);
      document.removeEventListener('visibilitychange',sync);
    };
  }, [specimen.id]);
  return (
    <span ref={ref} className={'dino-art-motion'+(hero?' dino-art-motion--hero':'')}
      data-motion-profile={specimen.id} data-motion-active="false" aria-hidden={!hero || undefined}>
      {hero ?
        <motion.img key={specimen.id} src={artFor(specimen)} alt={specimen.name+' species artwork'}
          loading="eager" draggable={false} initial={{opacity:0,scale:.98}} animate={{opacity:1,scale:1}} transition={{duration:.35}}/> :
        <img src={artFor(specimen)} alt="" loading={eager?'eager':'lazy'} draggable={false}/>}
      <canvas aria-hidden="true" />
    </span>
  );
}
