import { canEquip, combatMutationNames, mutationValue } from '../lib/nativeCombat';
import type { ArenaConditions } from '../lib/nativeCombat';

export function ArenaConditionsPanel({side, diet, conditions, change}: {
  side: string; diet: string; conditions: ArenaConditions; change: (value: ArenaConditions) => void;
}) {
  const choices = combatMutationNames.filter(name => canEquip(name,diet));
  return <details className="arena-conditions"><summary>Mutations & conditions</summary>
    {choices.map(name => <label className="arena-condition-row" key={name}><span>{name}</span>
      <select aria-label={side+' '+name} value={conditions.tiers[name]} onChange={event =>
        change({...conditions, tiers:{...conditions.tiers, [name]:Number(event.target.value)}})}>
        <option value="0">Unequipped</option>
        {[1,2,3].map(tier => <option key={tier} value={tier}>{tier === 1 ? 'Base' : 'Life '+tier} · {Math.round(100*mutationValue(name,tier))}%</option>)}
      </select></label>)}
    {conditions.tiers['Hypermetabolic Inanition'] > 0 && <label className="arena-condition-row"><span>Hunger · {conditions.hunger}%</span>
      <input type="range" aria-label={side+' hunger'} min="0" max="100" value={conditions.hunger} onChange={e=>change({...conditions,hunger:+e.target.value})}/></label>}
    <label className="arena-condition-check"><input type="checkbox" aria-label={side+' bleeding'} checked={conditions.bleeding}
      onChange={e=>change({...conditions,bleeding:e.target.checked})}/> Bleeding throughout these events</label>
  </details>;
}
