import type { CSSProperties } from 'react';
import { ArrowLeft, Check, RotateCcw } from 'lucide-react';
import { themes, themeImage, type Theme } from '../lib/themes';
import { Panorama } from './scenery/Panorama';

export function PaletteIcon() {
  return <svg className="paint-icon" viewBox="0 0 32 32" width="27" height="27" aria-hidden="true">
    <g className="paint-board">
      <path d="M14.7 4.7C7.3 4.7 2 10.3 2 17.2c0 6.7 5.7 12 12.8 12h1.6c2.5-.3 3.2-2.3 2.1-4.1-1.3-2.3-.1-4.4 2.7-4.4h3.2c3.2 0 5-2.2 4.3-5.7C27.4 8.6 21.5 4.7 14.7 4.7Z"
        stroke="currentColor" strokeWidth="1.6" fill="#202632" />
      <circle cx="7.1" cy="17.6" r="2.05" fill="#fe827a"/>
      <circle cx="10.5" cy="11.2" r="2.1" fill="#ffd16c"/>
      <circle cx="17.3" cy="9.1" r="2.05" fill="#9bee82"/>
      <circle cx="10.3" cy="23" r="1.95" fill="#b79bff"/>
      <path d="M13.1 20.4q1.5-3 5.5-2.5" fill="none" stroke="#5ee7dc" strokeWidth="2.8" strokeLinecap="round" className="paint-stroke"/>
    </g>
    <g className="paint-brush" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19.3 13.3 28.7 2.2c.9-1.1 2.5.1 1.8 1.3l-8.1 12.3Z" fill="#efa867" stroke="#ffda88" strokeWidth=".9"/>
      <path d="m19.5 12.9 3.2 2.5-2.1 2.7-3.2-2.3Z" fill="#edfaff" stroke="#86c7ca" strokeWidth=".6"/>
      <path d="M17.7 15.6c-3.7.2-2.2 3.8-4.6 4.8 3 1.1 7.1.6 7.2-2.8Z" fill="#5ee7dc" stroke="#adfff4" strokeWidth=".8"/>
    </g>
  </svg>;
}

interface ThemesViewProps {
  active: Theme | null;
  reducedMotion: boolean;
  onSelect: (theme: Theme | null) => void;
  onBack: () => void;
}

export function ThemesView({active, reducedMotion, onSelect, onBack}: ThemesViewProps) {
  return <div className="themes-page full-page">
    <header className="page-header">
      <div className="themes-heading">
        <button className="btn-icon" aria-label="Back" title="Back" onClick={onBack}><ArrowLeft size={21}/></button>
        <h1>Themes</h1>
      </div>
      <button className="btn theme-reset" disabled={!active} onClick={() => onSelect(null)}>
        <RotateCcw size={15}/> Restore original
      </button>
    </header>
    <div className="theme-feature" aria-live="polite" aria-atomic="true">
      {active
        ? <Panorama theme={active} reducedMotion={reducedMotion} className="theme-feature-art"/>
        : <img className="theme-original-art" src="/backgrounds/emerald-skull.png" alt="" draggable={false}/>}
      <div>
        <span><Check size={16}/> Current theme</span>
        <h2>{active?.name ?? 'Emerald'}</h2>
      </div>
    </div>
    <div className="theme-grid" role="group" aria-label="Choose a theme">
      {themes.map(theme => {
        const selected = active?.id === theme.id;
        return <button key={theme.id} className="theme-choice" aria-pressed={selected} onClick={() => onSelect(theme)}
          style={{'--choice-panel':theme.panel, '--choice-ink':theme.ink, '--choice-accent':theme.accent} as CSSProperties}>
          <img src={themeImage(theme)} alt="" draggable={false} decoding="async" />
          <span className="theme-choice-caption">
            <strong>{theme.name}</strong>
            <span className="theme-swatches" aria-hidden="true">
              {[theme.rail,theme.glow,theme.accent,theme.ink].map(color => <i key={color} style={{background:color}}/>)}
            </span>
          </span>
          {selected && <span className="theme-check" aria-hidden="true"><Check size={17} strokeWidth={3}/></span>}
        </button>;
      })}
    </div>
  </div>;
}
