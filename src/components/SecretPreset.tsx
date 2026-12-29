import { useEffect, useRef, useState } from 'react';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { LockKeyhole, MoonStar, Undo2 } from 'lucide-react';

type PresetState = { applied: boolean; canRemove: boolean };

export function SecretPreset() {
  const desktop = isTauri();
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<PresetState>();
  const [apply, setApply] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!desktop || busy) return;
    let active = true;
    const refresh = () => {
      invoke<PresetState>('secret_preset_status').then(next => {
        if (active) setState(next);
      }).catch(e => {
        if (active) setError(String(e));
      });
    };
    refresh();
    window.addEventListener('focus', refresh);
    return () => { active = false; window.removeEventListener('focus', refresh); };
  }, [desktop, busy]);

  function confirm(enable: boolean) {
    setError('');
    setMessage('');
    setApply(enable);
    dialog.current?.showModal();
  }
  async function change() {
    if (busy) return;
    dialog.current?.close();
    setBusy(true);
    try {
      const result = await invoke<PresetState>('change_secret_preset', { apply });
      setState(result);
      setMessage(apply ? 'Applied. Both files are read-only.' : 'Previous settings restored. Both files are writable.');
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="secret-preset" aria-labelledby="secret-title">
      <div>
        <h2 id="secret-title"><MoonStar size={19}/>Secret Preset</h2>
        <p>Brightens nights in The Isle and sets DLSS to Performance. The files stay read-only until you remove the preset.</p>
        {error ? <p role="alert">{error}</p> : <p role="status">
          {!desktop ? 'Available in Dino Lab for Windows.' : busy ? 'Updating settings…' : message ||
            (state?.applied ? 'Applied · Read-only' : state?.canRemove ? 'Previous settings backed up' : '')}
        </p>}
      </div>
      <div className="secret-actions">
        <button type="button" className="btn secret-apply" disabled={!desktop || busy || state?.applied} onClick={() => confirm(true)}>
          <LockKeyhole size={15}/>Apply
        </button>
        <button type="button" className="btn secret-remove" disabled={!desktop || busy || !state?.canRemove} onClick={() => confirm(false)}>
          <Undo2 size={16}/>Remove
        </button>
      </div>
      <dialog ref={dialog} aria-labelledby="secret-question" aria-describedby="secret-warning secret-details">
        <h2 id="secret-question">{apply ? 'Apply' : 'Remove'} Secret Preset?</h2>
        <p id="secret-warning">{apply ? 'Please make sure The Isle is closed before applying.' :
          'Please make sure The Isle is closed before removing the preset.'}</p>
        <p id="secret-details">{apply ?
          'Dino Lab will back up your settings, set DLSS to Performance, set resolution quality to 85% and remove the FPS limit. Both files will become read-only.' :
          'Dino Lab will restore your previous graphics settings, including your DLSS mode and FPS limit, and make both files writable.'}</p>
        <div className="secret-actions">
          <button type="button" className="btn" onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="button" className={'btn ' + (apply ? 'secret-apply' : 'secret-remove')} onClick={change}>
            {apply ? 'Apply' : 'Remove'}
          </button>
        </div>
      </dialog>
    </section>
  );
}
