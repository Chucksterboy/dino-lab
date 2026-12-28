import { useRef, useState } from 'react';
import { Droplets, Timer, Utensils } from 'lucide-react';
import { growthSpeed, validSpeed, type GrowthEstimate } from '../lib/growth';
import { num } from '../lib/ui';
import { elapsed } from './AgeControl';

export function GrowthMultiplier({value, onChange}: {value: number; onChange: (speed: number) => void}) {
  const [draft, setDraft] = useState<string | null>(null);
  const initial = useRef(value);
  return <div className="library-speed" role="group" aria-label="Growth speed">
    <label htmlFor="growth-multiplier">Growth multiplier</label>
    <div className="segmented">
      {[1, 1.25, 2].map(speed =>
        <button key={speed} type="button" className={speed===value ? 'active' : ''}
          aria-pressed={speed===value} onClick={() => onChange(speed)}>{speed}×</button>)}
    </div>
    <input id="growth-multiplier" type="range" {...growthSpeed} value={value}
      aria-valuetext={value+'×'} onChange={event => onChange(event.currentTarget.valueAsNumber)} />
    <label className="growth-number" title="Enter a growth multiplier from 0.1 to 5">
      <input type="number" inputMode="decimal" {...growthSpeed} aria-label="Exact growth multiplier"
        value={draft ?? String(value)}
        onFocus={event => { initial.current = value; event.currentTarget.select(); }}
        onChange={event => {
          setDraft(event.currentTarget.value);
          const speed = event.currentTarget.valueAsNumber;
          if (validSpeed(speed)) onChange(Math.round(speed * 100) / 100);
        }}
        onKeyDown={event => {
          if (event.key === 'Escape') {
            event.preventDefault();
            onChange(initial.current);
            event.currentTarget.blur();
          }
        }}
        onBlur={event => {
          if (!validSpeed(event.currentTarget.valueAsNumber)) onChange(initial.current);
          setDraft(null);
        }} />
      <span>×</span>
    </label>
  </div>;
}

export function GrowthSummary({estimate}: {estimate: GrowthEstimate}) {
  const {growth, totalMinutes, elapsedMinutes, remainingMinutes, hunger, thirst} = estimate;
  return <dl className="library-growth-summary" aria-label="Estimated growth and supplies">
    <div><dt>Total growth time</dt><dd>{elapsed(totalMinutes)}</dd></div>
    {growth > 0 && growth < 100 && <div><dt>Time to {growth}%</dt><dd>{elapsed(elapsedMinutes)}</dd></div>}
    <div><dt><Timer size={14}/>Time left</dt><dd className="lime-text">{elapsed(remainingMinutes)}</dd></div>
    <div title="Estimated from the base hunger rate"><dt><Utensils size={14}/>Food to 100%</dt>
      <dd>{hunger == null ? '—' : num(hunger, 1)+' units'}</dd></div>
    <div title="Estimated from the base thirst rate"><dt><Droplets size={14}/>Water to 100%</dt>
      <dd>{thirst == null ? '—' : num(thirst, 1)+' units'}</dd></div>
  </dl>;
}
