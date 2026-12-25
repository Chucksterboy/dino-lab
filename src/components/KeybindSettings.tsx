import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { RotateCcw } from 'lucide-react';
import { actions, chord, conflict, defaults, keyLabel, saveKeybinds } from '../lib/keybinds';
import type { Action, Keybinds } from '../lib/keybinds';
import { defaults as nightDefaults, keys as nightKeys } from '../lib/night-mode';
import type { NightSettings } from './NightMode';
import './keybinds.css';

type Props = { bindings: Keybinds; onChange: (next: Keybinds) => void; night: NightSettings };

export function KeybindSettings({bindings, onChange, night}: Props) {
  const [recording, setRecording] = useState<Action | null>(null);
  const [error, setError] = useState('');
  const [temporary, setTemporary] = useState(false);
  const {key, adaptiveKey} = night.preferences;

  function save(next: Keybinds) {
    onChange(next);
    try { saveKeybinds(next); setTemporary(false); }
    catch { setTemporary(true); }
    cancel();
  }

  function cancel() {
    setRecording(null);
    setError('');
  }

  function record(event: KeyboardEvent<HTMLButtonElement>, id: Action) {
    if (recording !== id || event.key === 'Tab') return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') return cancel();
    const value = chord(event.nativeEvent);
    if (!value || event.repeat) return;
    const problem = conflict(bindings, id, value);
    if (problem) return setError(problem);
    save({...bindings, [id]:value});
  }

  function row(id: Action, alternate?: Action) {
    const label = actions[id][1];
    const ids = alternate ? [id, alternate] : [id];
    return <div className="binding-row">
      <span>{label}</span>
      <div className="binding-buttons">
        {ids.map(action => {
          const active = action === recording;
          const value = keyLabel(bindings[action]);
          return <button key={action} type="button" className="binding-key"
            aria-label={`${label}${action === alternate ? ' alternate' : ''}, ${value}`}
            aria-pressed={active} data-key-capture={active ? '' : undefined}
            title={'Default key · ' + keyLabel(defaults[action])}
            onClick={() => active ? cancel() : setRecording(action)}
            onBlur={() => { if (active) cancel(); }}
            onKeyDown={event => record(event,action)}>
            {active ? 'Press a key…' : value}
          </button>;
        })}
      </div>
      {recording && ids.includes(recording) && error && <span className="binding-error" role="alert">{error}</span>}
    </div>;
  }

  function nightRow(manual: boolean) {
    const label = manual ? 'Selected preset' : 'Adaptive mode';
    return <label className="binding-row">
      <span>{label}</span>
      <span className="binding-buttons">Ctrl + Shift +
        <select aria-label={label + ' hotkey'} value={manual ? key : adaptiveKey}
          onChange={event => {
            const n = Number(event.target.value);
            void night.changeKeys(manual ? n : key, manual ? adaptiveKey : n);
          }}>
          {nightKeys.map(n => <option key={n} value={n} disabled={n === (manual ? adaptiveKey : key)}>F{n}</option>)}
        </select>
      </span>
    </label>;
  }

  return <div className="binding-settings">
    <p>Click a shortcut, then press the new key or combination. Esc cancels.</p>
    {temporary && <p className="binding-error" role="alert">Couldn’t save to this device. Changes are temporary.</p>}
    <section>
      <h3>Navigation</h3>
      {row('search')}{row('back')}{row('forward')}{row('dismiss')}{row('confirm')}
      <p>The side buttons on your mouse also go back and forward.</p>
    </section>
    <section>
      <h3>Sliders</h3>
      <p>Click a slider or use Tab to focus it. Either key works for a single step.</p>
      {row('decrease','decreaseAlt')}{row('increase','increaseAlt')}
      {row('largeDecrease')}{row('largeIncrease')}{row('minimum')}{row('maximum')}
    </section>
    <section>
      <h3>Map</h3>
      <p>These keys work while the map has focus.</p>
      {row('panLeft')}{row('panRight')}{row('panUp')}{row('panDown')}
      {row('zoomIn')}{row('zoomOut')}{row('resetMap')}
    </section>
    <section>
      <h3>Night mode</h3>
      <p>Enable these shortcuts in Night mode to use them while playing.</p>
      {nightRow(true)}{nightRow(false)}
      {(night.storageError || night.shortcutError) && <p className="binding-error" role="alert">
        {night.storageError ? 'Night mode changes are temporary.' : night.shortcutError}
      </p>}
    </section>
    <button type="button" className="btn" onClick={() => {
      save(defaults);
      if (key !== nightDefaults.key || adaptiveKey !== nightDefaults.adaptiveKey)
        void night.changeKeys(nightDefaults.key,nightDefaults.adaptiveKey);
    }}><RotateCcw size={14}/> Restore default keybinds</button>
  </div>;
}
