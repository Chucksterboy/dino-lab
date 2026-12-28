import { usePageState } from '../lib/navigation';
import { Droplets, Footprints, Heart, Utensils, Wind, Zap } from 'lucide-react';
import { formatDuration, formatMetric, getSample, metrics } from '../data';
import type { Species, State } from '../data';
import { sampleSprintDuration, survivalDuration, travelDistance } from '../lib/calculations';
import { num } from '../lib/ui';
import { agedSample, bloodAdjustedTime } from '../lib/aging';
import type { GrowthEstimate } from '../lib/growth';
import { BloodControl } from './BloodControl';
import { healthAfterBleeding, BLEED_HP_FRACTION, MAX_WOUNDED_BLEED_BONUS, MAX_BLOOD_LOSS_STAMINA_MULTIPLIER } from '../lib/bleeding';

const recoveryRows = [
  ['Stamina', 'staminaRest', 'staminaStand'],
  ['Blood', 'bloodRest', 'bloodStand'],
  ['Health', 'healthRest', 'healthStand'],
];

export function Survival({specimen, growth, state, ageMinutes=0, estimate}: {specimen: Species; growth: number; state: State; ageMinutes?: number; estimate?: GrowthEstimate | null}) {
  const [food, setFood] = usePageState('food', 100);
  const [water, setWater] = usePageState('water', 100);
  const [bloodPercent, setBloodPercent] = usePageState('bloodPercent', 100);
  const base = getSample(specimen, growth, state);
  const sample = base && agedSample(specimen, base, ageMinutes);
  const values = sample?.values ?? {};
  if (!metrics.some(metric => (metric.group === 'survival' || metric.group === 'recovery') && values[metric.key] != null)) {
    return <section className="panel"><p>Survival times are unavailable for {specimen.name}.</p></section>;
  }
  const sprint = bloodAdjustedTime('staminaDrain', sampleSprintDuration(sample), bloodPercent);
  const loss = healthAfterBleeding(values.hp, 100, 100 - bloodPercent);
  const distance = travelDistance(values.sprint, sprint);
  const reserves = [
    { name: 'Hunger', icon: Utensils, amount: food, set: setFood, duration: values.hunger, needed: estimate?.hunger, color: '#f3ba82' },
    { name: 'Thirst', icon: Droplets, amount: water, set: setWater, duration: values.thirst, needed: estimate?.thirst, color: '#87c9ed' },
  ];

  return <div className="panel-stack">
    <div className="survival-grid">
      {reserves.map(({name, icon: Icon, amount, set, duration, needed, color}) => <section className="panel reserve-card" key={name}>
        <div className="reserve-top"><span className="metric-icon" style={{color}}><Icon size={19}/></span><span>{name}</span><strong>{amount}<small> units</small></strong></div>
        <input type="range" aria-label={name+' level'} min="0" max="100" value={amount} onChange={event => set(+event.target.value)} style={{accentColor: color}}/>
        <div className="timer-value">{formatDuration(survivalDuration(duration, amount))}<span>left at the base rate</span></div>
        {needed != null && growth < 100 && <div className="data-line">
          <span>Extra needed by 100% growth</span>
          <strong>{needed - amount >= 0.05 ? num(Math.round((needed - amount) * 10) / 10, 1)+' units' : 'None'}</strong>
        </div>}
      </section>)}
      <section className="panel reserve-card"><div className="reserve-top"><span className="metric-icon mint-text"><Wind size={20}/></span><span>Oxygen</span><strong>100<small> units</small></strong></div>
        <div className="timer-value">{formatDuration(values.oxygen)}<span>underwater</span></div>
        <div className="data-line"><span>Refill time</span><strong>{formatDuration(values.oxygenRegen)}</strong></div></section>
    </div>
    {estimate && growth < 100 && <p className="growth-rate-note">
      Estimates use base hunger and thirst rates. Diet bonuses, mutations and server settings can change how much you need.
    </p>}
    {specimen.kind==='playable' && <section className="panel blood-loss">
      <div>
        <h3><Droplets size={17}/> Blood loss</h3>
        <p>Losing all your blood costs {BLEED_HP_FRACTION*100}% of maximum HP. Below 50% health you bleed more, up to {MAX_WOUNDED_BLEED_BONUS*100}% extra at 10% health.</p>
        <BloodControl percent={bloodPercent} onChange={setBloodPercent} label="Blood remaining after bleeding"/>
      </div>
      <div className="blood-damage">Health lost<strong>{num(loss.damage,2)} HP</strong>
        {loss.damage!=null && loss.damage>0 && <small>Includes {num(loss.damage/2,2)} locked HP</small>}
      </div>
      <div className="blood-damage">From full health<strong>{num(loss.hp,2)} HP left</strong></div>
    </section>}
    <div className="two-columns">
      <section className="panel"><div className="panel-heading"><h3><Zap size={17}/> Stamina</h3><span className="muted">Per 100 units</span></div>
        {specimen.kind==='playable' && <div className="blood-cost">
          <p>At zero blood, movement, flight, swimming and attacks cost {MAX_BLOOD_LOSS_STAMINA_MULTIPLIER}× as much stamina.</p>
        </div>}
        <div className="big-reading lime-text">{formatDuration(sprint)}<span>Sprint time at 75% growth</span></div>
        {values.maxStamina!=null && <div className="data-line"><span>Maximum stamina</span><strong>{num(values.maxStamina,2)}</strong></div>}
        <div className="data-line"><span><Footprints size={14}/> Sprint distance</span><strong>{distance == null ? '—' : num(distance, 0)+' m'}</strong></div>
        {(['fastSwimDuration', 'slowSwimDuration', 'mudDuration'] as const).map((key, i) => <div className="data-line" key={key}><span>{['Fast swim','Slow swim','Walking in mud'][i]}</span><strong>{formatDuration(bloodAdjustedTime(key, values[key], bloodPercent))}</strong></div>)}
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
