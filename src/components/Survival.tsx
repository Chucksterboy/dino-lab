import { useState } from 'react';
import { Droplets, Footprints, Heart, Utensils, Wind, Zap } from 'lucide-react';
import { formatDuration, formatMetric, getSample, metrics } from '../data';
import type { Species, State } from '../data';
import { sampleSprintDuration, survivalDuration, travelDistance } from '../lib/calculations';
import { num } from '../lib/ui';

const recoveryRows = [
  ['Stamina', 'staminaRest', 'staminaStand'],
  ['Blood', 'bloodRest', 'bloodStand'],
  ['Health', 'healthRest', 'healthStand'],
];

export function Survival({specimen, growth, state}: {specimen: Species; growth: number; state: State}) {
  const [food, setFood] = useState(100);
  const [water, setWater] = useState(100);
  const sample = getSample(specimen, growth, state);
  const values = sample?.values ?? {};
  if (!metrics.some(metric => (metric.group === 'survival' || metric.group === 'recovery') && values[metric.key] != null)) {
    return <section className="panel"><p>Survival times are unavailable for {specimen.name}.</p></section>;
  }
  const sprint = sampleSprintDuration(sample);
  const distance = travelDistance(values.sprint, sprint);
  const reserves = [
    { name: 'Hunger', icon: Utensils, amount: food, set: setFood, duration: values.hunger, color: '#f3ba82' },
    { name: 'Thirst', icon: Droplets, amount: water, set: setWater, duration: values.thirst, color: '#87c9ed' },
  ];

  return <div className="panel-stack">
    <div className="survival-grid">
      {reserves.map(({name, icon: Icon, amount, set, duration, color}) => <section className="panel reserve-card" key={name}>
        <div className="reserve-top"><span className="metric-icon" style={{color}}><Icon size={19}/></span><span>{name}</span><strong>{amount}<small> units</small></strong></div>
        <input type="range" aria-label={name+' level'} min="0" max="100" value={amount} onChange={event => set(+event.target.value)} style={{accentColor: color}}/>
        <div className="timer-value">{formatDuration(survivalDuration(duration, amount))}<span>left at the base rate</span></div>
      </section>)}
      <section className="panel reserve-card"><div className="reserve-top"><span className="metric-icon mint-text"><Wind size={20}/></span><span>Oxygen</span><strong>100<small> units</small></strong></div>
        <div className="timer-value">{formatDuration(values.oxygen)}<span>underwater</span></div>
        <div className="data-line"><span>Refill time</span><strong>{formatDuration(values.oxygenRegen)}</strong></div></section>
    </div>
    <div className="two-columns">
      <section className="panel"><div className="panel-heading"><h3><Zap size={17}/> Stamina</h3><span className="muted">Per 100 units</span></div>
        <div className="big-reading lime-text">{formatDuration(sprint)}<span>Sprint time at 75% growth</span></div>
        <div className="data-line"><span><Footprints size={14}/> Sprint distance</span><strong>{distance == null ? '—' : num(distance, 0)+' m'}</strong></div>
        {(['fastSwimDuration', 'slowSwimDuration', 'mudDuration'] as const).map((key, i) => <div className="data-line" key={key}><span>{['Fast swim','Slow swim','Walking in mud'][i]}</span><strong>{formatDuration(values[key])}</strong></div>)}
      </section>
      <section className="panel">
        <div className="panel-heading"><h3><Heart size={17}/> Recovery</h3><span className="muted">Per 100 units</span></div>
        <div className="table-wrap">
          <table aria-label="Time to recover 100 units">
            <thead><tr><th scope="col">Stat</th><th scope="col">Resting</th><th scope="col">Standing</th></tr></thead>
            <tbody>{recoveryRows.map(([name, rest, stand])=><tr key={name}>
              <th scope="row">{name}</th><td>{formatDuration(values[rest])}</td><td>{formatDuration(values[stand])}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <div className="data-line"><span>Rest bonus starts after</span><strong>{formatDuration(values.restFlatUntil)}</strong></div>
        <div className="data-line"><span>Maximum rest bonus</span><strong>{formatMetric(values.restCeiling, 'restCeiling')}</strong></div>
        <div className="data-line"><span>Full bonus after</span><strong>{formatDuration(values.restCeilingAt)}</strong></div>
      </section>
    </div>
  </div>;
}
