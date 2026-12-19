import { Clock3 } from 'lucide-react';
import { formatDuration, type Species, type State } from '../data';
import { ageProgress, ageTimeline, agingFactors } from '../lib/aging';
import { num } from '../lib/ui';

type AgeProps = {specimen: Species; state: State; minutes: number; onChange: (minutes: number) => void};
const labels: Record<string, string> = {
  SprintSpeed: 'Sprint speed', Acceleration: 'Acceleration', TurnRate: 'Turn rate',
  MaxStamina: 'Stamina', StaminaRecovery: 'Stamina recovery', StaminaConsumption: 'Stamina cost',
  Attack: 'Attack power', MaxHealth: 'Health', Healing: 'Healing', Defense: 'Defense',
  BleedResistance: 'Bleed resistance', FractureResistance: 'Fracture resistance',
};
export function elapsed(minutes: number) {
  return formatDuration(minutes * 60).replace(/m 0s$/, 'm').replace(/h 0m$/, 'h');
}

export function AgeControl({specimen, state, minutes, onChange}: AgeProps) {
  const time = ageTimeline(specimen, state);
  if (!time) return null;
  const progress = ageProgress(specimen, state, minutes);
  return <div className="age-control">
    <div><span>Time at 100% growth</span><strong>{elapsed(minutes)}</strong></div>
    <input type="range" aria-label={specimen.name + ' time at full growth'} min={0}
      max={Math.round(time.end * 60)} step={1} value={Math.round(minutes * 60)}
      aria-valuetext={elapsed(minutes)} onChange={event => onChange(+event.target.value / 60)} />
    <div className="age-markers">
      <button onClick={() => onChange(0)}>Reset</button>
      <button onClick={() => onChange(time.plateau)}>Decay starts · {elapsed(time.plateau)}</button>
      <button onClick={() => onChange(time.end)}>Full decay · {elapsed(time.end)}</button>
    </div>
    {progress > 0 && <small>{num(progress * 100, 1)}% through decay</small>}
  </div>;
}

export function AgingDetails({specimen, state, minutes, onChange, growth}: AgeProps & {growth: number}) {
  const time = ageTimeline(specimen, state);
  if (!time) return null;
  const progress = ageProgress(specimen, state, minutes);
  const factors = agingFactors(state, progress);
  const final = agingFactors(state, 1);
  return <section className="panel age-details">
    <div className="panel-heading">
      <h3><Clock3 size={17}/> Aging after 100%</h3>
      {growth < 100 && <button className="text-button" onClick={() => onChange(0)}>Set growth to 100%</button>}
    </div>
    <div className="age-stages">
      <div><span>Full stats</span><strong>{elapsed(time.plateau)}</strong></div>
      <div><span>Gradual decline</span><strong>{elapsed(time.decline)}</strong></div>
      <div><span>Full decay after</span><strong>{elapsed(time.end)}</strong></div>
    </div>
    <p className="muted">
      {state === 'Prime' ? 'Qualify for Prime by 75% growth to reach full Prime stats and unlock the fourth mutation at 100%.' :
        'Without Prime, adulthood begins at 75% and aging begins after 100%.'}
      {' '}You can entomb at 100%. Fertility ends at full decay.
    </p>
    <details>
      <summary>How aging changes your stats</summary>
      <p>Times use {specimen.name}’s default growth time of {elapsed(time.base)}. Full stats last {num(time.plateauFraction * 100)}% of that time. Decay takes another {num(time.declineFraction * 100)}%. The game updates age about once a minute. Server settings can change these defaults.</p>
      {state==='Frail' && <p>The installed game uses a 20% hold by default for non-Prime adults. The patch notes list 25%.</p>}
      <div className="age-factors">
        {Object.entries(final).map(([key, multiplier]) => <div key={key}>
          <span>{labels[key]}</span>
          {progress>0 && progress<1 && <strong>{signed(factors[key])} now</strong>}
          <span>{signed(multiplier)} at full decay</span>
        </div>)}
      </div>
    </details>
  </section>;
}

function signed(factor: number) {
  return (factor > 1 ? '+' : '') + num((factor - 1) * 100, 2) + '%';
}
