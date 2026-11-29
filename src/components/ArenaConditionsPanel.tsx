import { canEquip, combatMutationNames, mutationValue } from '../lib/nativeCombat';
import type { ArenaConditions } from '../lib/nativeCombat';
import { congenitalReduction, hungerDamageBonus } from '../lib/mutation-effects';
import { mutationLevels } from '../data/mutations';

const percent = new Intl.NumberFormat('en', {style: 'percent', maximumFractionDigits: 2});

export function ArenaConditionsPanel({side, diet, conditions, change, ownWeight, opponentWeight}: {
  side: string; diet: string; conditions: ArenaConditions; change: (value: ArenaConditions) => void;
  ownWeight?: number | null; opponentWeight?: number | null;
}) {
  const choices = combatMutationNames.filter(name => canEquip(name,diet));
  const hungerCap = mutationValue('Hypermetabolic Inanition', conditions.tiers['Hypermetabolic Inanition']);
  const defenseCap = mutationValue('Congenital Hypoalgesia', conditions.tiers['Congenital Hypoalgesia']);
  return <details className="arena-conditions"><summary>Mutations & conditions</summary>
    {choices.map(name => <label className="arena-condition-row" key={name}><span>{name}</span>
      <select aria-label={side+' '+name} value={conditions.tiers[name]} onChange={event =>
        change({...conditions, tiers:{...conditions.tiers, [name]:Number(event.target.value)}})}>
        <option value="0">Unequipped</option>
        {mutationLevels.map((level, index) => <option key={level} value={index+1}>{level} · {percent.format(mutationValue(name,index+1))}{(name === 'Hypermetabolic Inanition' || name === 'Congenital Hypoalgesia') && ' max'}</option>)}
      </select></label>)}
    {hungerCap > 0 && <label className="arena-condition-row"><span>Food left · {conditions.hunger}%<small>+{percent.format(hungerDamageBonus(conditions.hunger, hungerCap))} attack damage</small></span>
      <input type="range" aria-label={side+' hunger'} min="0" max="100" value={conditions.hunger} onChange={e=>change({...conditions,hunger:+e.target.value})}/></label>}
    {defenseCap > 0 && ownWeight != null && ownWeight > 0 && opponentWeight != null && opponentWeight > 0 && <p className="arena-weight-reduction">
      Congenital reduces incoming damage by <strong>{percent.format(congenitalReduction(ownWeight, opponentWeight, defenseCap))}</strong> at these weights.
    </p>}
    <label className="arena-condition-check"><input type="checkbox" aria-label={side+' bleeding'} checked={conditions.bleeding}
      onChange={e=>change({...conditions,bleeding:e.target.checked})}/> Bleeding throughout these events</label>
  </details>;
}
