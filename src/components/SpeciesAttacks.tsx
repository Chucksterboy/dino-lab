import type { Species, State } from '../data';
import { num } from '../lib/ui';
import { speciesAttacks } from '../lib/species-attacks';
import type { SpeciesAttack } from '../lib/species-attacks';
import { attackInputs, combatAbilities } from '../lib/species-capabilities';

export function attackAmount(move: SpeciesAttack): string {
  return `${num(move.damage, 4)} HP / ${move.unit}`;
}

export function AttackBleed({move}: {move: SpeciesAttack}) {
  const {chance, multiplier} = move.bleed ?? {};
  if (chance == null && multiplier == null) return null;
  return <div className="attack-bleed">
    {chance != null && <span>Base bleed chance <b>{num(chance * 100, 2)}%</b></span>}
    {chance !== 0 && multiplier != null && <span>Wound strength <b>{num(multiplier, 2)}×</b></span>}
    {chance != null && chance > 0 && move.directional && <span>Final roll depends on attack direction.</span>}
  </div>;
}

function MoveFacts({facts}: {facts?: {label:string; value:string}[]}) {
  if (!facts?.length) return null;
  return <dl className="capability-facts">{facts.map(fact =>
    <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>
  )}</dl>;
}

export function SpeciesAttacks({specimen, growth, state, bite}: {specimen: Species; growth: number; state: State; bite: number | null}) {
  const attacks = speciesAttacks(specimen, growth, bite, state);
  const abilities = combatAbilities(specimen, growth, state);
  return <section className="panel species-attacks" aria-label={specimen.name + ' capabilities'}>
    <div className="panel-heading"><h2>Capabilities</h2><span className="attack-context">{growth}% growth · {state}</span></div>
    {attacks.length || abilities.length ? <div className="species-attack-grid">
      {abilities.map(move => <article key={move.name} className="species-attack-card">
        <div className="species-attack-title"><h3>{move.name}</h3></div>
        {move.control && <span className="capability-control">{move.control}</span>}
        <p>{move.summary}</p>
        <MoveFacts facts={move.facts}/>
      </article>)}
      {attacks.map(move => {
        const {control, facts} = attackInputs(specimen.id, move);
        return <article key={move.id} className="species-attack-card" data-move-type="damage">
        <div className="species-attack-title"><h3>{move.name}</h3><strong>{attackAmount(move)}</strong></div>
        {control && <span className="capability-control">{control}</span>}
        <p>{move.summary}</p>
        <AttackBleed move={move}/>
        <MoveFacts facts={facts}/>
        <details><summary>Damage details</summary>
          <p>{move.detail ? move.detail+' This guide uses a target with defense power 1.' : move.biteRatio == null ? 'This species has a fixed damage value.'
            : `One ${move.unit} uses ${num(move.biteRatio, 4)} × the bite force at this growth and condition. Values here assume full health.`}</p>
        </details>
      </article>;
    })}</div> : <p>No recorded capabilities for this species.</p>}
  </section>;
}
