import { bleedMovement } from '../lib/wound-forecast';
import type { Movement, woundForecast } from '../lib/wound-forecast';
import { num } from '../lib/ui';

type Projection = NonNullable<ReturnType<typeof woundForecast>>;

const hp = (value:number) => num(value, value > 0 && value < 0.1 ? 4 : 2);

function outcome(result: Projection, count: number, unit: string) {
  const stopped = result.hits < count ? 'Defeated after '+result.hits+' '+unit+(result.hits===1?'':'s')+'. ' : '';
  switch (result.reason) {
    case 'wound': return stopped+num(result.bloodLost, 1)+'% blood lost over ~'+result.elapsed+'s from the first '+unit+'.';
    case 'none': return stopped+'This attack doesn’t cause bleeding.';
    case 'threshold': return 'Each '+unit+' is below 1% of max HP, too little to open a wound.';
    case 'empty': return stopped+'No blood left to lose.';
    case 'fatal': return stopped+'Direct damage used up the remaining HP.';
    case 'unknown': return stopped+'Direct damage only. Bleeding is unknown for this matchup.';
  }
}

export function DamageForecast({side, name, result, count, unit, movement, onMovement}: {
  side: string; name: string; result: Projection | null; count: number; unit: string;
  movement: Movement; onMovement: (movement: Movement)=>void;
}) {
  if (!result) return <section className="arena-forecast"><h3>Damage to {name}</h3>
    <p className="arena-blood-hint">No damage estimate available.</p></section>;
  const initial = result.total + result.hpLeft;
  const width = (hp: number) => (100 * hp / initial)+'%';
  return <section className="arena-forecast">
    <div className="arena-forecast-head">
      <h3>Damage to {name}</h3>
      <label>Movement
        <select aria-label={side+' movement'} value={movement} onChange={e=>onMovement(e.target.value as Movement)}>
          {Object.keys(bleedMovement).map(key=><option key={key}>{key}</option>)}
        </select>
      </label>
    </div>
    <div className="arena-forecast-stats" aria-live="polite">
      <div>Direct<strong>{hp(result.direct)} HP</strong></div>
      <div>Bleeding<strong>{result.bleed==null?'Unknown':hp(result.bleed)+' HP'}</strong></div>
      <div>{result.bleed==null?'Direct only':'Total damage'}<strong>{hp(result.total)} HP</strong></div>
    </div>
    <div className="arena-forecast-bar" aria-hidden="true">
      <span style={{width:width(result.direct)}}/><span style={{width:width(result.bleed ?? 0)}}/>
    </div>
    <div className="arena-forecast-foot">
      <span>{outcome(result,count,unit)}</span><b>{hp(result.hpLeft)} HP left</b>
    </div>
    {result.reason==='wound' && <details className="arena-forecast-timeline">
      <summary>Damage over time</summary>
      <table aria-label={'Cumulative damage to '+name}>
        <thead><tr><th>Time</th><th>{unit==='tick'?'Ticks':unit==='impact'?'Impacts':'Hits'}</th><th>Direct</th><th>Bleeding</th><th>HP left</th></tr></thead>
        <tbody>{result.timeline.map(point=><tr key={point.time}>
          <td>{point.time}s</td><td>{point.hits}</td><td>{hp(point.direct)}</td>
          <td>{hp(point.bleed)}</td><td>{hp(point.hp)}</td>
        </tr>)}</tbody>
      </table>
    </details>}
  </section>;
}
