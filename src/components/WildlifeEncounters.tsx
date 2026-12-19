import { ArrowUpRight } from 'lucide-react';
import { formatMetric, getSample, wildlifeSpecies } from '../data';
import type { Species, State } from '../data';
import { hitsToKill } from '../lib/calculations';
import { num } from '../lib/ui';
import { agedSample } from '../lib/aging';
import { incomingDamageMultiplier } from '../lib/nativeCombat';

export function WildlifeEncounters({specimen, growth, state, ageMinutes=0, onSelect}: {
  specimen: Species; growth: number; state: State; ageMinutes?: number; onSelect: (value: Species) => void;
}) {
  const base = getSample(specimen, growth, state);
  const sample = base && agedSample(specimen, base, ageMinutes);
  const ownHp = sample?.values.hp;
  const primary = sample?.values.bite ?? specimen.mechanics.find(attack =>
    attack.mode === 'absolute' && attack.raw['Balance row'] === 'Damage.Bite')?.value;
  return <div className="panel table-wrap">
    <p className="footnote matchup-reference">{sample ? `${specimen.name} has ${num(ownHp, 4)} HP${primary==null?'':` and deals ${num(primary, 4)} damage per hit`}.` : 'Stats unavailable'}</p>
    <table><thead><tr><th>Wildlife</th><th>HP</th><th>Speed</th><th>Direct hits to defeat</th><th>Threat</th></tr></thead><tbody>
      {wildlifeSpecies.map(target => {
        const values = getSample(target, 100, state)?.values;
        const attacks = [values?.bite, ...target.mechanics.filter(attack => attack.mode === 'absolute').map(attack => attack.value)]
          .filter((damage): damage is number => damage != null && damage > 0);
        const oneHit = attacks.some(damage => hitsToKill(ownHp, damage * incomingDamageMultiplier(sample?.defensePower)) === 1);
        const faster = values?.speed != null && sample?.values.speed != null && values.speed > sample.values.speed;
        return <tr key={target.id}><td><button className="text-button" onClick={() => onSelect(target)}>{target.name}<ArrowUpRight size={12}/></button></td>
          <td>{num(values?.hp, 4)}</td><td>{formatMetric(values?.speed, 'speed')}</td><td>{num(hitsToKill(values?.hp, primary), 0)}</td>
          <td>{oneHit ? <span className="danger-text">Can defeat you in one hit</span> : faster ? <span className="warm-text">Faster than you</span> : '—'}</td></tr>;
      })}
    </tbody></table>
  </div>;
}
