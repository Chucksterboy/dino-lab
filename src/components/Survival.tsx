import { useState } from 'react';
import { Droplets, Footprints, Heart, Utensils, Wind, Zap } from 'lucide-react';
import { formatDuration, formatMetric, getSample, metrics } from '../data';
import type { Species, State } from '../data';
import { sampleSprintDuration, survivalDuration, travelDistance } from '../lib/calculations';
import { num } from '../lib/ui';

export function Survival({specimen, growth, state}: {specimen: Species; growth: number; state: State}) {
  const [food, setFood] = useState(100);
  const [water, setWater] = useState(100);
  const sample = getSample(specimen, growth, state);
  const values = sample?.values ?? {};
  const sprint = sampleSprintDuration(sample);
  const distance = travelDistance(values.sprint, sprint);
  const reserves = [
    { name: 'Hunger', icon: Utensils, amount: food, set: setFood, duration: values.hunger, color: '#f3ba82' },
    { name: 'Thirst', icon: Droplets, amount: water, set: setWater, duration: values.thirst, color: '#87c9ed' },
  ];

  return <div className="panel-stack">
    <div className="section-heading"><div><h2>Survival systems</h2><p>Reserve and recovery times use the species’ base rates for 100 units.</p></div></div>
    <div className="survival-grid">
      {reserves.map(({name, icon: Icon, amount, set, duration, color}) => <section className="panel reserve-card" key={name}>
        <div className="reserve-top"><span className="metric-icon" style={{color}}><Icon size={19}/></span><span>{name}</span><strong>{amount}<small> units</small></strong></div>
        <input type="range" aria-label={name+' level'} min="0" max="100" value={amount} onChange={event => set(+event.target.value)} style={{accentColor: color}}/>
        <div className="timer-value">{formatDuration(survivalDuration(duration, amount))}<span>remaining at base drain</span></div>
      </section>)}
      <section className="panel reserve-card"><div className="reserve-top"><span className="metric-icon mint-text"><Wind size={20}/></span><span>Oxygen</span></div>
        <div className="timer-value">{formatDuration(values.oxygen)}<span>time to expend 100 oxygen</span></div>
        <div className="data-line"><span>Refill 100 oxygen</span><strong>{formatDuration(values.oxygenRegen)}</strong></div></section>
    </div>
    <div className="two-columns">
      <section className="panel"><div className="panel-heading"><h3><Zap size={17}/> Stamina & movement</h3></div>
        <div className="big-reading lime-text">{formatDuration(sprint)}<span>100 stamina at the 75% growth sprint baseline</span></div>
        <div className="data-line"><span><Footprints size={14}/> Sprint distance at this rate</span><strong>{distance == null ? '—' : num(distance, 0)+' m'}</strong></div>
        {(['fastSwimDuration', 'slowSwimDuration', 'mudDuration'] as const).map((key, i) => <div className="data-line" key={key}><span>{['Fast swim','Slow swim','Mud walking'][i]} · 100 stamina</span><strong>{formatDuration(values[key])}</strong></div>)}
      </section>
      <section className="panel"><div className="panel-heading"><h3><Heart size={17}/> Recovery</h3></div>
        {metrics.filter(metric => metric.group === 'recovery' && !['oxygenRegen', 'staminaRegen'].includes(metric.key)).map(metric =>
          <div className="data-line" key={metric.key}><span>{metric.label}</span><strong>{formatMetric(values[metric.key], metric.key)}</strong></div>)}
      </section>
    </div>
  </div>;
}
