import { canEquip, combatMutationNames, mutationValue } from '../lib/nativeCombat';
import type { ArenaConditions } from '../lib/nativeCombat';
import { congenitalReduction, hungerDamageBonus } from '../lib/mutation-effects';
import { mutationLevels } from '../data/mutations';
import { bloodLossStaminaMultiplier, woundBleedMultiplier } from '../lib/bleeding';
import { num } from '../lib/ui';

const percent = new Intl.NumberFormat('en', {style: 'percent', maximumFractionDigits: 2});

export function ArenaConditionsPanel({side, diet, conditions, change, ownWeight, opponentWeight, healthPercent}: {
  side: string; diet: string; conditions: ArenaConditions; change: (value: ArenaConditions) => void;
  ownWeight?: number | null; opponentWeight?: number | null;
  healthPercent: number;
}) {
  const choices = combatMutationNames.filter(name => canEquip(name,diet));
  const hungerCap = mutationValue('Hypermetabolic Inanition', conditions.tiers['Hypermetabolic Inanition']);
  const defenseCap = mutationValue('Congenital Hypoalgesia', conditions.tiers['Congenital Hypoalgesia']);
  return <details className="arena-conditions"><summary>Mutations and bleeding</summary>
    {choices.map(name => <label className="arena-condition-row" key={name}><span>{name}</span>
      <select aria-label={side+' '+name} value={conditions.tiers[name]} onChange={event =>
        change({...conditions, tiers:{...conditions.tiers, [name]:Number(event.target.value)}})}>
        <option value="0">Unequipped</option>
        {mutationLevels.map((level, index) => <option key={level} value={index+1}>{level} · {percent.format(mutationValue(name,index+1))}{(name === 'Hypermetabolic Inanition' || name === 'Congenital Hypoalgesia') && ' max'}</option>)}
      </select></label>)}
    {defenseCap > 0 && ownWeight != null && ownWeight > 0 && opponentWeight != null && opponentWeight > 0 && <p className="arena-weight-reduction">
      Congenital reduces damage by <strong>{percent.format(congenitalReduction(ownWeight, opponentWeight, defenseCap))}</strong> at these weights.
    </p>}
    {diet!=='Wildlife' && <>
      {(['hunger','water','stamina'] as const).map(key=><label className="arena-condition-row" key={key}>
       <span>{{hunger:'Food',water:'Water',stamina:'Stamina'}[key]} {conditions[key]}%
         {key==='hunger' && hungerCap>0 && <small>+{percent.format(hungerDamageBonus(conditions.hunger, hungerCap))} attack damage</small>}
       </span>
       <input type="range" aria-label={side+' '+key} min="0" max="100" value={conditions[key]} onChange={e=>change({...conditions,[key]:+e.target.value})}/>
      </label>)}
      <p className="arena-blood-hint">Wounds bleed longer when these levels are low.</p>
    </>}
    <label className="arena-condition-row"><span>Blood lost before combat {conditions.bloodLostPercent}%
      <small>{num(bloodLossStaminaMultiplier(100-conditions.bloodLostPercent),2)}× stamina cost</small></span>
      <input type="range" min="0" max="100" step="1" aria-label={side+' additional blood loss percentage'}
        value={conditions.bloodLostPercent} onChange={e=>change({...conditions,bloodLostPercent:+e.target.value})}/>
    </label>
    <p className="arena-blood-hint">This loss reduces starting HP once. New wounds use the blood left over.</p>
    {healthPercent>0&&healthPercent<50&&<p className="arena-blood-hint">At this health, wounds bleed <strong>{num((woundBleedMultiplier(healthPercent)-1)*100, 2)}% more</strong>.</p>}
    <label className="arena-condition-check"><input type="checkbox" aria-label={side+' bleeding'} checked={conditions.bleeding}
      onChange={e=>change({...conditions,bleeding:e.target.checked})}/> Already bleeding for Hemomania</label>
    <p className="arena-blood-hint">Keeps the opponent’s Hemomania active from the first hit. New wounds activate it automatically.</p>
  </details>;
}
