import { memo, type CSSProperties } from 'react';
import type { Theme } from '../lib/themes';
import { Amber, Blueprint, Journal } from './scenery/Archive';
import { Tide, Glacier, Aurora } from './scenery/Polar';
import { Canopy, Caldera, Horizon } from './scenery/Wild';
import { Predator } from './scenery/Predator';
import { Panorama } from './scenery/Panorama';
import './theme-scene.css';

const scenery = {
  amber: Amber, blueprint: Blueprint, journal: Journal, tide: Tide, glacier: Glacier,
  aurora: Aurora, canopy: Canopy, caldera: Caldera, horizon: Horizon, predator: Predator,
} satisfies Record<Theme['id'], () => React.JSX.Element>;

interface ThemeSceneProps {
  theme: Theme;
  reducedMotion: boolean;
  mode: 'library' | 'startup' | 'page' | 'themes';
}

// Stable positions keep the atmospheric details in place across filter and page changes.
// Concentrate some in the visible header, then scatter the rest behind the card grid.
const particles = Array.from({ length: 36 }, (_, i) => (
  <i key={i} style={{
    left: (i * 61.8034 % 100) + '%',
    top: i < 18 ? (i * 83 % 196) + 'px' : (i * 42.19 % 100) + '%',
    '--diameter': (1 + i % 3) + 'px',
    '--strength': .28 + (i * 7 % 9) * .065,
    '--sway': (i * 31 % 83 - 41) + 'px',
    animationDelay: -(i * 3.53 % 13) + 's',
    animationDuration: (6 + i * 5 % 11) + 's',
  } as CSSProperties} />
));

export const ThemeScene = memo(function ThemeScene({ theme, reducedMotion, mode }: ThemeSceneProps) {
  const Scenery = scenery[theme.id];
  return (
    <div className="theme-scene" data-scene={mode} data-paused={reducedMotion} aria-hidden="true">
      <Scenery/>
      {mode !== 'themes' && <Panorama className="scene-panorama" theme={theme} reducedMotion={reducedMotion}/>}
      <div className="scene-atmosphere">{particles}</div>
    </div>
  );
});
