import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { isTauri, invoke } from '@tauri-apps/api/core';
import { Contrast, Power, RotateCcw, SlidersHorizontal, Sun, SunDim, SunMoon, Thermometer } from 'lucide-react';
import { configure, defaults, keys, presetKey, savedPreset, shades, standardPreview } from '../lib/night-mode';
import type { Controls, Mode, Preset } from '../lib/night-mode';
import './night-mode.css';

const phases = {
  off: 'Off', starting: 'Starting…', waiting: 'Waiting for The Isle',
  ready: 'Ready in The Isle', paused: 'Paused until you return to The Isle', on: 'On',
  measuring: 'Checking the light…',
};
const modes = [
  {id:'adaptive', name:'Adaptive', key:'adaptiveKey', enabled:'adaptiveShortcut', begin:'Start adaptive mode', stop:'Stop adaptive mode', icon:SunMoon},
  {id:'preset', name:'Manual', key:'key', enabled:'presetShortcut', begin:'Apply manual preset', stop:'Stop manual preset', icon:SlidersHorizontal},
] as const;
type Reading = Pick<Preset,'brightness'|'contrast'|'gamma'|'warmth'> & {scene:number};
type Status = { phase: keyof typeof phases; mode: Mode | 'off'; settings: Controls | null; reading?:Reading|null; message: string | null };
const off: Status = { phase:'off', mode:'off', settings:null, message:null };

// Order writes and reads even if the user changes tabs during a toggle.
let pending: Promise<void> = Promise.resolve();
function command(settings?: Controls | null, start: Mode | null = null) {
  const result = pending.then(() => settings === undefined
    ? invoke<Status>('night_status') : invoke<Status>('set_night_mode', {settings,start}));
  pending = result.then(() => {}, () => {});
  return result;
}

const sliders = [
  {id:'gamma',label:'Gamma',min:100,max:220,icon:SunDim},
  {id:'brightness',label:'Brightness',min:0,max:30,icon:Sun},
  {id:'contrast',label:'Contrast',min:-20,max:30,icon:Contrast},
  {id:'warmth',label:'Warmth',min:-20,max:20,icon:Thermometer},
] as const;

function load() {
  try {return savedPreset(localStorage.getItem(presetKey));} catch {return defaults;}
}

function formatLevel(id: typeof sliders[number]['id'], n: number) {
  if (id === 'gamma') return (n/100).toFixed(2);
  if (id === 'warmth') return n > 0 ? '+'+n : n === 0 ? 'Neutral' : String(n);
  return n+'%';
}

export function NightMode() {
  const desktop = isTauri();
  const [choice,setChoice] = useState(load);
  const [status,setStatus] = useState<Status>(off);
  const [busy,setBusy] = useState(desktop);
  const [error,setError] = useState('');
  const [display,setDisplay] = useState('');
  const [fit,setFit] = useState<Preset | null>(null);
  const version = useRef(0);
  const reading = status.mode === 'adaptive' ? status.reading : null;
  const picture = useMemo(() => {
    if (choice.auto && fit && fit.threshold === choice.threshold && fit.warmth === choice.warmth && fit.contrast === choice.contrast) {
      return {...choice,gamma:fit.gamma,brightness:fit.brightness};
    }
    return standardPreview(choice);
  },[choice,fit]);

  useEffect(()=>{
    if(!desktop) return;
    let live = true, timer = 0;
    async function poll(first: boolean) {
      const v = version.current;
      try {
        const next = await command();
        if (live && v===version.current) {
          setStatus(next);
          if(first && next.settings) setChoice(next.settings.preset);
        }
      } catch { if(live) setError('Couldn’t check night mode. Reopen Dino Lab to try again.'); }
      finally {
        if(live) {
          if(first) setBusy(false);
          timer = window.setTimeout(()=>void poll(false),1200);
        }
      }
    }
    void poll(true);
    return ()=>{live=false;window.clearTimeout(timer);};
  },[desktop]);

  useEffect(()=>{
    if(!desktop || !choice.auto) return;
    let live=true, timer=0;
    // Give the game worker time to restore the desktop before reading calibration.
    function onFocus() {
      window.clearTimeout(timer);
      timer=window.setTimeout(measure,200);
    }
    function measure() {
      if (!document.hasFocus()) return;
      void invoke<Preset>('night_preview',{settings: choice}).then(p=>{
        if(live){setFit(p);setDisplay('');}
      }).catch(reason=>{
        if(live){setFit(null);setDisplay(String(reason));}
      });
    }
    onFocus();
    window.addEventListener('focus',onFocus);
    return ()=>{live=false;window.clearTimeout(timer);window.removeEventListener('focus',onFocus);};
  },[desktop,choice]);

  const update = useCallback((settings: Controls | null, toggle=false, start: Mode | null=null) => {
    const v=++version.current;
    if(toggle) setBusy(true);
    setError('');
    void command(settings,start).then(s=>{
      if(version.current===v) setStatus(s);
    }).catch(reason=>{
      if(version.current===v) setError(String(reason));
    }).finally(()=>{if(toggle) setBusy(false);});
  },[]);

  // Keep the shortcut's fixed values in sync without starting either mode.
  useEffect(()=>{
    const current=status.settings;
    if (!current || busy || error) return;
    if ((Object.keys(defaults) as (keyof Preset)[]).some(key=>picture[key]!==current.preset[key])) {
      update({...current,preset:picture});
    }
  },[status.settings,picture,busy,error,update]);

  function change(next: Preset) {
    setChoice(next);
    try {localStorage.setItem(presetKey,JSON.stringify(next));} catch { /* Keep session settings. */ }
  }

  function toggleMode(mode: Mode, enable: boolean, start=false) {
    const preset = mode==='preset' && enable ? {...picture,auto:false} : picture;
    if (preset !== picture) change(preset);
    update(configure(preset,status.settings,mode,enable),true,start && enable ? mode : null);
  }

  return <div className="full-page night-page">
    <header className="page-header">
      <h1>Night mode</h1>
      <div className="night-actions">
        {desktop && <span role="status" data-armed={status.settings!==null}>{status.phase==='on'?
          status.mode==='adaptive'?'Adapting to light':'Manual preset on':phases[status.phase]}</span>}
        <div className="night-buttons">
          {modes.map(({id,begin,stop,icon:Icon})=>{
            const active=status.mode===id;
            return <button key={id} className={'btn '+(active?'night-stop':id==='preset'?'btn-primary':'night-adaptive')}
              disabled={!desktop||busy} aria-describedby={id==='adaptive'?'adaptive-info':undefined}
              aria-pressed={active} onClick={()=>toggleMode(id,!active,true)}>
              {active?<Power size={16}/>:<Icon size={17}/>}{active?stop:begin}
            </button>;
          })}
        </div>
      </div>
    </header>
    <div className="night-dock">
      {modes.map(({id,name,key,enabled})=>
        <div key={id} className="night-binding">
          <label><input type="checkbox" checked={!!status.settings?.[enabled]} disabled={!desktop||busy}
            aria-describedby={id==='adaptive'?'adaptive-info':undefined}
            onChange={e=>toggleMode(id,e.target.checked)}/>{name} shortcut</label>
          <div className="night-keys">
            <kbd>Ctrl</kbd> + <kbd>Shift</kbd> +
            <select aria-label={name+' shortcut function key'} value={choice[key]} disabled={busy}
              onChange={e=>change({...choice,[key]:Number(e.target.value)})}>
              {keys.map(n=><option key={n} value={n} disabled={n===(id==='preset'?choice.adaptiveKey:choice.key)}>F{n}</option>)}
            </select>
          </div>
        </div>
      )}
    </div>
    <p className="night-privacy" id="adaptive-info">Only adaptive mode samples The Isle’s window once a second. Images stay in memory and are never saved or sent.</p>
    {reading && <div className="night-meter">
      <strong>{status.phase==='on'?'Live adjustments':'Last adjustments'}</strong>
      <span>Scene brightness {reading.scene}%</span>
      {sliders.map(({id,label})=><span key={id}>{label} {formatLevel(id,reading[id])}</span>)}
    </div>}
    {(error || status.message || (choice.auto && display)) &&
      <p className="night-error" role="alert">{error || status.message || (display+' Using standard calibration.')}</p>}
    <div className="night-settings">
      <section>
        <div className="night-heading">
          <h2>Preset</h2>
          <div className="night-options">
            <button type="button" aria-pressed={choice.auto} disabled={busy} onClick={()=>change({...picture,auto:true})}>Auto</button>
            <button type="button" aria-pressed={!choice.auto} disabled={busy} onClick={()=>change({...picture,auto:false})}>Manual</button>
          </div>
          <button type="button" className="night-reset" disabled={busy} onClick={()=>change({...defaults,key:choice.key,adaptiveKey:choice.adaptiveKey})}>
            <RotateCcw size={14}/>Reset
          </button>
        </div>
        {sliders.map(({id,label,min,max,icon:Icon})=>{
          const n=picture[id];
          const value=formatLevel(id,n);
          return <label className={'night-slider '+id} key={id}>
            <Icon size={17}/>{label}
            <input aria-label={label} type="range" min={min} max={max} step="1" value={n} disabled={busy}
              aria-valuetext={value} style={{'--progress':(n-min)/(max-min)*100+'%'} as CSSProperties}
              onChange={e=>change({...picture,auto:id==='warmth'&&choice.auto,[id]:e.target.valueAsNumber})}/>
            <output>{value}</output>
          </label>;
        })}
      </section>
      <section className="night-shadows">
        <div className="night-heading"><h2>Shadow test</h2></div>
        <p>Choose the darkest square you can see against black. This helps Dino Lab lift shadows on your monitor.</p>
        <div className="night-steps" role="group" aria-label="Darkest visible shade">
          {shades.map(n=><button key={n} aria-pressed={(status.mode==='adaptive'||choice.auto) && choice.threshold===n} disabled={busy}
            aria-label={'Shade '+n} onClick={()=>change({...choice,threshold:n,auto:status.mode==='adaptive'?choice.auto:true})}>
            <span style={{backgroundColor:'rgb('+n+' '+n+' '+n+')'}}/><b>{n}</b>
          </button>)}
        </div>
      </section>
    </div>
    <p className="night-note">{desktop?
      'Affects the whole SDR monitor while The Isle is in front. Pauses when you switch away.':
      'Both modes and their shortcuts are available in Dino Lab for Windows.'}</p>
  </div>;
}
