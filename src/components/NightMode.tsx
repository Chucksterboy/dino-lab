import { usePageState } from '../lib/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { isTauri, invoke } from '@tauri-apps/api/core';
import { Check, Contrast, Power, RotateCcw, Save, SlidersHorizontal, Sun, SunDim, SunMoon, Thermometer } from 'lucide-react';
import { configure, defaults, keys, levels, presetKey, presetsKey, readPreferences, saveSlot, selectedPreset, shades, slots, standardPreview } from '../lib/night-mode';
import type { Controls, Levels, Mode, NightPreferences, Preset, Slot } from '../lib/night-mode';
import { SecretPreset } from './SecretPreset';
import './night-mode.css';

const phases = {
  off: 'Off', starting: 'Starting…', waiting: 'Waiting for The Isle',
  ready: 'Ready in The Isle', paused: 'Paused until you return to The Isle', on: 'On',
  measuring: 'Checking the light…',
};
const modes = [
  {id:'adaptive', name:'Adaptive', key:'adaptiveKey', enabled:'adaptiveShortcut', begin:'Start adaptive mode', stop:'Stop adaptive mode', icon:SunMoon},
  {id:'preset', name:'Manual', key:'key', enabled:'presetShortcut', begin:'Apply selected preset', stop:'Stop preset', icon:SlidersHorizontal},
] as const;
type Reading = Pick<Preset,'brightness'|'contrast'|'gamma'|'warmth'> & {scene:number};
type Status = { phase: keyof typeof phases; mode: Mode | 'off'; settings: Controls | null; reading?:Reading|null; message: string | null };
const off: Status = { phase:'off', mode:'off', settings:null, message:null };

// Order writes and reads even if the user changes tabs during a toggle.
let pending: Promise<void> = Promise.resolve();
function enqueue(operation: () => Promise<Status>) {
  const result = pending.then(operation);
  pending = result.then(() => {}, () => {});
  return result;
}

function command(settings?: Controls | null, start: Mode | null = null) {
  return enqueue(() => settings === undefined
    ? invoke<Status>('night_status') : invoke<Status>('set_night_mode', {settings,start}));
}

const sliders = [
  {id:'gamma',label:'Gamma',min:100,max:220,icon:SunDim},
  {id:'brightness',label:'Brightness',min:0,max:30,icon:Sun},
  {id:'contrast',label:'Contrast',min:-20,max:30,icon:Contrast},
  {id:'warmth',label:'Warmth',min:-20,max:20,icon:Thermometer},
] as const;

function load() {
  try {return readPreferences(localStorage.getItem(presetsKey),localStorage.getItem(presetKey));}
  catch {return readPreferences(null,null);}
}

function formatLevel(id: typeof sliders[number]['id'], n: number) {
  if (id === 'gamma') return (n/100).toFixed(2);
  if (id === 'warmth') return n > 0 ? '+'+n : n === 0 ? 'Neutral' : String(n);
  return n+'%';
}

export function useNightPreferences() {
  const [preferences,setPreferences] = useState(load);
  const [storageError,setStorageError] = useState(false);
  const [shortcutError,setShortcutError] = useState('');

  function persist(next: NightPreferences) {
    setPreferences(next);
    try {
      localStorage.setItem(presetsKey,JSON.stringify(next));
      setStorageError(false);
    } catch {setStorageError(true);}
  }

  async function changeKeys(key: number, adaptiveKey: number) {
    if (key === adaptiveKey || !keys.includes(key) || !keys.includes(adaptiveKey)) return;
    setShortcutError('');
    persist({...preferences,key,adaptiveKey});
    if (!isTauri()) return;
    try {
      // Only rebind an existing session. Editing a shortcut must never arm it,
      // switch modes, or send an unsaved slider draft to the display worker.
      await enqueue(async () => {
        const status = await invoke<Status>('night_status');
        const {settings} = status;
        if (!settings) return status;
        return invoke<Status>('set_night_mode', {
          settings: {...settings,preset:{...settings.preset,key,adaptiveKey}}, start:null,
        });
      });
    } catch {setShortcutError('Open Night mode to reconnect the shortcuts.');}
  }

  return {preferences,persist,storageError,changeKeys,shortcutError};
}
export type NightSettings = ReturnType<typeof useNightPreferences>;

export function NightMode({night}: {night: NightSettings}) {
  const desktop = isTauri();
  const {preferences,persist,storageError} = night;
  const [draft,setDraft] = usePageState<(Levels & {auto:boolean}) | null>('draft', null);
  const [notice,setNotice] = useState('');
  const fixed = useMemo(()=>selectedPreset(preferences),[preferences]);
  const choice = useMemo(()=>draft ? {...fixed,...draft} : fixed,[draft,fixed]);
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

  // A shortcut uses the saved slot even while the user edits a different draft.
  // Never send a start command or feed a live reading back into the sliders.
  useEffect(()=>{
    const current=status.settings;
    if (!current || busy || error) return;
    const {preset} = current;
    if (preset.key!==fixed.key || preset.adaptiveKey!==fixed.adaptiveKey || preset.threshold!==fixed.threshold ||
        current.adaptiveWarmth!==preferences.adaptiveWarmth ||
        (current.presetShortcut && sliders.some(({id})=>fixed[id]!==preset[id]))) {
      update({...current,preset:fixed,adaptiveWarmth:preferences.adaptiveWarmth});
    }
  },[status.settings,fixed,preferences.adaptiveWarmth,busy,error,update]);

  function edit(next:Preset, updateWarmth=false) {
    setNotice('');
    setDraft({...levels(next),auto:next.auto});
    const adaptiveWarmth=updateWarmth ? next.warmth : preferences.adaptiveWarmth;
    if (next.threshold!==preferences.threshold || adaptiveWarmth!==preferences.adaptiveWarmth) {
      persist({...preferences,threshold:next.threshold,adaptiveWarmth});
    }
  }

  function select(slot:Slot) {
    if (!preferences.presets[slot]) return;
    persist({...preferences,selected:slot});
    setDraft(null);
    setNotice('');
  }

  function save(slot:Slot) {
    persist(saveSlot(preferences,slot,picture));
    setDraft(null);
    setNotice('Preset '+(slot+1)+' saved');
  }

  function toggleMode(mode: Mode, enable: boolean, start=false) {
    const settings=configure(fixed,status.settings,mode,enable);
    update(settings && {...settings,adaptiveWarmth:preferences.adaptiveWarmth},true,start && enable ? mode : null);
  }

  const edited=sliders.some(({id})=>picture[id]!==fixed[id]);
  const selectedName='Preset '+(preferences.selected+1);

  return <div className="full-page night-page">
    <header className="page-header">
      <h1>Night mode</h1>
      <div className="night-actions">
        {desktop && <span role="status" data-armed={status.settings!==null}>{status.phase==='on'?
          status.mode==='adaptive'?'Adapting to light':selectedName+' on':phases[status.phase]}</span>}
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
              onChange={e=>persist({...preferences,[key]:Number(e.target.value)})}>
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
          <h2>Adjustments</h2>
          <div className="night-options">
            <button type="button" aria-pressed={choice.auto} disabled={busy} onClick={()=>edit({...picture,auto:true})}>Auto</button>
            <button type="button" aria-pressed={!choice.auto} disabled={busy} onClick={()=>edit({...picture,auto:false})}>Manual</button>
          </div>
          <button type="button" className="night-reset" disabled={busy} onClick={()=>edit(defaults,true)}>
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
              onChange={e=>edit({...picture,auto:id==='warmth'&&choice.auto,[id]:e.target.valueAsNumber},id==='warmth')}/>
            <output>{value}</output>
          </label>;
        })}
      </section>
      <section className="night-shadows">
        <div className="night-heading"><h2>Shadow test</h2></div>
        <p>Choose the darkest square you can see against black. This helps Dino Lab lift shadows on your monitor.</p>
        <div className="night-steps" role="group" aria-label="Darkest visible shade">
          {shades.map(n=><button key={n} aria-pressed={(status.mode==='adaptive'||choice.auto) && choice.threshold===n} disabled={busy}
            aria-label={'Shade '+n} onClick={()=>edit({...choice,threshold:n,auto:status.mode==='adaptive'?choice.auto:true})}>
            <span style={{backgroundColor:'rgb('+n+' '+n+' '+n+')'}}/><b>{n}</b>
          </button>)}
        </div>
      </section>
    </div>
    <section className="night-presets" aria-labelledby="night-presets-heading">
      <div className="night-presets-heading">
        <h2 id="night-presets-heading">Saved presets</h2>
        {storageError ? <span role="alert">Couldn’t save to this device. Changes are temporary.</span> :
          <span role="status">{edited ? 'Unsaved changes. Apply uses '+selectedName+'.' : notice}</span>}
      </div>
      <div className="night-slots">
        {slots.map(slot=>{
          const saved=preferences.presets[slot], selected=slot===preferences.selected;
          const name='Preset '+(slot+1);
          return <div className="night-slot" key={slot} data-selected={selected}>
            {saved ? <button type="button" className="night-pick" aria-pressed={selected}
              aria-label={name} aria-describedby={'preset-values-'+slot} disabled={busy} onClick={()=>select(slot)}>
              <span className="night-slot-name">{name}{selected && <span><Check size={14}/>Selected</span>}</span>
              <span className="night-values" id={'preset-values-'+slot}>
                {sliders.map(({id,label})=><span key={id}>{label}<b>{formatLevel(id,saved[id])}</b></span>)}
              </span>
            </button> : <div className="night-empty">
              <span className="night-slot-name">{name}</span>
              <span>No settings saved</span>
            </div>}
            <button type="button" className="night-save" disabled={busy} onClick={()=>save(slot)}>
              <Save size={14}/>{saved?'Update ':'Save to '}{name}
            </button>
          </div>;
        })}
      </div>
    </section>
    <p className="night-note">{desktop?
      'Affects the whole SDR monitor while The Isle is in front. Pauses when you switch away.':
      'Both modes and their shortcuts are available in Dino Lab for Windows.'}</p>
    <SecretPreset/>
  </div>;
}
