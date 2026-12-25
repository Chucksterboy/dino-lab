import { useEffect, useEffectEvent } from 'react';

const storageKey = 'dinolab-keybinds-v1';

export const actions = {
  search: ['General', 'Search species', 'Ctrl+K'],
  back: ['General', 'Back', 'Alt+ArrowLeft'],
  forward: ['General', 'Forward', 'Alt+ArrowRight'],
  dismiss: ['General', 'Close dialog or clear species search', 'Escape'],
  confirm: ['Numbers', 'Confirm a number', 'Enter'],
  decrease: ['Sliders', 'Decrease', 'ArrowLeft'],
  decreaseAlt: ['Sliders', 'Decrease', 'ArrowDown'],
  increase: ['Sliders', 'Increase', 'ArrowRight'],
  increaseAlt: ['Sliders', 'Increase', 'ArrowUp'],
  largeDecrease: ['Sliders', 'Decrease by 10%', 'PageDown'],
  largeIncrease: ['Sliders', 'Increase by 10%', 'PageUp'],
  minimum: ['Sliders', 'Minimum', 'Home'],
  maximum: ['Sliders', 'Maximum', 'End'],
  panLeft: ['Map', 'Pan left', 'ArrowLeft'],
  panRight: ['Map', 'Pan right', 'ArrowRight'],
  panUp: ['Map', 'Pan up', 'ArrowUp'],
  panDown: ['Map', 'Pan down', 'ArrowDown'],
  zoomIn: ['Map', 'Zoom in', 'Plus'],
  zoomOut: ['Map', 'Zoom out', '-'],
  resetMap: ['Map', 'Show the whole map', 'Home'],
} as const;

export type Action = keyof typeof actions;
export type Keybinds = Record<Action, string>;
export const actionIds = Object.keys(actions) as Action[];
export const defaults = Object.fromEntries(actionIds.map(id => [id, actions[id][2]])) as Keybinds;

type Key = Pick<KeyboardEvent,'key'|'ctrlKey'|'altKey'|'shiftKey'|'metaKey'|'isComposing'>;
export function chord(event: Key) {
  if (event.isComposing || ['Alt','AltGraph','Control','Meta','Shift','Dead','Process','Unidentified'].includes(event.key)) return '';
  // Both the main keyboard and the numeric keypad can zoom the map.
  const plus = event.key === '+' || event.key === '=';
  const key = plus ? 'Plus' : event.key === ' ' ? 'Space' :
    event.key.length === 1 ? event.key.toUpperCase() : event.key;
  return (event.ctrlKey || event.metaKey ? 'Ctrl+' : '') + (event.altKey ? 'Alt+' : '') +
    (event.shiftKey && !plus ? 'Shift+' : '') + key;
}

const labels: Record<string,string> = {
  ArrowLeft:'←', ArrowRight:'→', ArrowUp:'↑', ArrowDown:'↓',
  Escape:'Esc', PageDown:'Page Down', PageUp:'Page Up', Plus:'+',
};
export function keyLabel(binding: string) {
  return binding.split('+').map(part => labels[part] ?? part).join(' + ');
}

export function conflict(bindings: Keybinds, id: Action, value: string) {
  if (/^Ctrl\+Shift\+F(6|7|8|9|10|11)$/.test(value)) return 'Reserved for Night Mode.';
  if (id === 'confirm' && /^(Shift\+)?([0-9.,E-]|Plus|Delete|Backspace|Home|End|Arrow\w+)$/.test(value))
    return 'Choose a key that leaves number editing available.';
  if (!/^(Ctrl\+)?(Alt\+)?(Shift\+)?(F([1-9]|1[0-2])|Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown|Escape|Enter|Plus|Space|Insert|Delete|Backspace|[^+\s])$/u.test(value) ||
      ['Alt+F4','Ctrl+R','Ctrl+Shift+R','Ctrl+W','Ctrl+Tab','F5','F12','Ctrl+F4','Alt+Space','Space'].includes(value) ||
      (value === 'Enter' && id !== 'confirm') || (value === 'Escape' && id !== 'dismiss')) {
    return 'Choose a different key. This one is reserved.';
  }
  const scope = actions[id][0];
  const other = actionIds.find(key => key !== id && bindings[key] === value &&
    (scope === 'General' || actions[key][0] === 'General' || actions[key][0] === scope));
  if (other) return 'Already used for ' + actions[other][1].toLowerCase() + '.';
  return '';
}

export function loadKeybinds(): Keybinds {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (saved) {
      const keys = { ...defaults };
      for (const id of actionIds) if (typeof saved[id] === 'string') keys[id] = saved[id];
      if (actionIds.every(id => !conflict(keys,id,keys[id]))) return keys;
    }
  } catch { /* Broken or unavailable storage shouldn't prevent startup. */ }
  return defaults;
}

export function saveKeybinds(keys: Keybinds) {
  localStorage.setItem(storageKey, JSON.stringify(keys));
}

export function shortcutFor(keys: Keybinds, scope: typeof actions[Action][0], binding: string) {
  return actionIds.find(id => actions[id][0] === scope && keys[id] === binding);
}

function adjustSlider(slider: HTMLInputElement, keys: Keybinds, binding: string) {
  const id = shortcutFor(keys, 'Sliders', binding);
  if (!id) return !!shortcutFor(defaults, 'Sliders', binding);
  if (defaults[id] === binding) return false; // Keep the browser's native range behaviour.
  const range = (Number(slider.max || 100) - Number(slider.min || 0)) / Number(slider.step || 1);
  const steps = id === 'minimum' || id === 'maximum' ? Math.ceil(range) :
    id === 'largeDecrease' || id === 'largeIncrease' ? Math.max(1, Math.round(range / 10)) : 1;
  const before = slider.value;
  if (id === 'decrease' || id === 'decreaseAlt' || id === 'largeDecrease' || id === 'minimum') slider.stepDown(steps);
  else slider.stepUp(steps);
  if (before !== slider.value) slider.dispatchEvent(new Event('input', { bubbles:true }));
  return true;
}

export function useAppKeys(keys: Keybinds, move: (direction: -1 | 1) => void, search: () => void, clear: () => void) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target;
    if (event.defaultPrevented || !(target instanceof Element) || target.closest('[data-key-capture]')) return;
    const binding = chord(event);
    if (!binding) return;
    const consume = () => { event.preventDefault(); event.stopImmediatePropagation(); };
    const dialog = document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]');
    const action = shortcutFor(keys, 'General', binding);
    const input = target instanceof HTMLInputElement;
    const slider = input && target.type === 'range';
    const number = input && target.type === 'number';
    const typing = (target instanceof HTMLElement && target.isContentEditable) || target.matches('textarea,select') ||
      (input && !slider && target.type !== 'checkbox');

    if (typing && /^(Ctrl\+(Shift\+)?(A|C|X|V|Z|Y|Arrow\w+|Backspace|Delete)|Shift\+Insert)$/.test(binding)) return;
    if (!dialog && number && binding === keys.confirm) {
      consume();
      target.blur();
      return;
    }
    // Letters assigned as shortcuts should still type normally in edit fields.
    if (typing && !event.ctrlKey && !event.metaKey && !event.altKey &&
        (event.key.length === 1 || /^(Arrow|Home|End|Page|Delete|Backspace)/.test(event.key))) return;

    if (binding === 'BrowserBack' || binding === 'BrowserForward' || action === 'back' || action === 'forward') {
      consume();
      if (!event.repeat) move(binding === 'BrowserBack' || action === 'back' ? -1 : 1);
    } else if (dialog) {
      if (action === 'dismiss' || event.key === 'Escape') {
        consume();
        if (!event.repeat) move(-1);
      } else if (action === 'search' || binding === defaults.back || binding === defaults.forward) consume();
    } else if (action === 'search') {
      consume();
      if (!event.repeat) search();
    } else if (action === 'dismiss' && !(number && event.key === 'Escape')) {
      consume();
      if (!event.repeat) clear();
    } else if (slider && !target.disabled && adjustSlider(target, keys, binding)) {
      consume();
    } else if (binding === defaults.back || binding === defaults.forward) {
      // Suppress the WebView's native shortcut after it has been reassigned.
      event.preventDefault();
    }
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handle(event);
    window.addEventListener('keydown', listener, true);
    return () => window.removeEventListener('keydown', listener, true);
  }, []);
}
