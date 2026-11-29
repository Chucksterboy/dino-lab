import { useState } from 'react';
import type { CSSProperties } from 'react';
import { Dna, Drumstick, Globe2, Leaf, LockKeyhole, Search, X } from 'lucide-react';
import { getSpecies } from '../data';
import { dietOf } from '../lib/ui';
import { mutationCatalog, mutationLevels as levels, mutationMatchesDiet, mutationPatch } from '../data/mutations';
import type { Mutation, MutationGroup } from '../data/mutations';
import { congenitalReduction, hungerDamageBonus } from '../lib/mutation-effects';

const styles = {
  Universal: { color: '#caa7ff', icon: Globe2 },
  Carnivore: { color: '#ff9898', icon: Drumstick },
  Herbivore: { color: '#b8ee75', icon: Leaf },
};
const groups = ['Universal', 'Carnivore', 'Herbivore'] as const;

export function filterMutations(items: readonly Mutation[], query = '', group: 'All' | MutationGroup = 'All'): Mutation[] {
  const normalized = query.trim().toLowerCase();
  const specimen = normalized ? getSpecies(normalized) : undefined;
  const diet = specimen?.kind === 'playable' ? dietOf(specimen) : undefined;
  const terms = normalized.split(/\s+/).filter(Boolean);
  return items.filter(item => {
    if (group !== 'All' && item.group !== group) return false;
    if (diet) return mutationMatchesDiet(item.type, diet);
    const text = [item.name, item.description, item.group, item.type, item.guide?.effect, item.guide?.detail, item.guide?.unlock, item.guide?.valueLabel, item.requiresUnlock ? 'Unlock required' : ''].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
}

const percent = new Intl.NumberFormat('en', {style: 'percent', maximumFractionDigits: 2});

function tierValue(mutation: Mutation, value: number) {
  switch (mutation.guide?.unit) {
    case 'percent': return percent.format(value);
    case 'points': return `${Math.round(value * 100)} percentage points`;
    case 'water': return `${value} water`;
    case 'multiplier': return `${value}×`;
    default: return value;
  }
}

function DamageExamples({ mutation }: { mutation: Mutation }) {
  const usesWeight = mutation.id === 'congenital-hypoalgesia';
  if (!usesWeight && mutation.id !== 'hypermetabolic-inanition') return null;
  const attackerKg = 1000;
  const inputs = usesWeight ? [attackerKg, 900, 700, 600, 500] : [100, 75, 50, 25, 0];
  return <table className="mutation-examples">
    <caption>{usesWeight ? `Damage reduction against a ${attackerKg.toLocaleString('en')} kg attacker` : 'Extra damage at each food level'}</caption>
    <thead><tr><th scope="col">{usesWeight ? 'Your weight' : 'Food left'}</th>
      {levels.map(level => <th key={level} scope="col">{level}</th>)}
    </tr></thead>
    <tbody>{inputs.map(input => <tr key={input}>
      <th scope="row">{usesWeight ? `${input.toLocaleString('en')} kg` : `${input}%`}</th>
      {mutation.values.map((cap, index) => {
        const effect = usesWeight ? congenitalReduction(input, attackerKg, cap) : hungerDamageBonus(input, cap);
        return <td key={levels[index]}>{percent.format(effect)}</td>;
      })}
    </tr>)}</tbody>
  </table>;
}

export function MutationCard({ mutation }: { mutation: Mutation }) {
  const { icon: Icon, color } = styles[mutation.group];
  const {guide} = mutation;
  return <article className="mutation-card" style={{ '--mutation-accent': color } as CSSProperties} aria-labelledby={`mutation-${mutation.id}`}>
    <div className="mutation-card-top">
      <span className="mutation-family"><Icon size={14}/>{mutation.group}</span>
      {mutation.requiresUnlock && <span className="mutation-unlockable"><LockKeyhole size={13}/>Unlock required</span>}
    </div>
    <div className="mutation-name-row"><h3 id={`mutation-${mutation.id}`}>{mutation.name}</h3></div>
    <p className="mutation-effect">{guide?.effect ?? mutation.description}</p>
    {guide?.detail && <p className="mutation-detail">{guide.detail}</p>}
    {guide?.unlock && <p className="mutation-detail"><strong>Unlock</strong> {guide.unlock}</p>}
    <DamageExamples mutation={mutation}/>
    {mutation.values.length > 0 && <div className="mutation-progression">
      <div className="mutation-section-label">{guide?.valueLabel ?? 'Game effect values'}</div>
      <ol>{mutation.values.map((value, index) => <li key={levels[index]}><span className="mutation-step">{levels[index]}</span>{tierValue(mutation,value)}</li>)}</ol>
    </div>}
  </article>;
}

export function MutationsView() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<'All' | MutationGroup>('All');
  const visible = filterMutations(mutationCatalog, query, group);
  const queriedSpecies = query.trim() ? getSpecies(query.trim()) : undefined;
  const reset = () => { setQuery(''); setGroup('All'); };
  return <div className="mutations-view">
    <header className="mutations-header">
      <div className="mutations-heading"><div className="mutations-heading-icon" aria-hidden="true"><Dna size={31} strokeWidth={1.5}/><span/></div><div><div className="eyebrow">EVRIMA · {mutationPatch}</div><h1>Mutations<span>.</span></h1><p>See when each mutation activates and how its effect changes with entombment.</p></div></div>
    </header>
    <section className="mutations-toolbar" aria-label="Mutation filters">
      <div className="mutations-search-row"><label className="mutations-search"><Search size={18}/><input aria-label="Search mutations" placeholder="Search by mutation, effect or species…" value={query} onChange={event => setQuery(event.target.value)}/>
        {query && <button aria-label="Clear mutation search" onClick={() => setQuery('')}><X size={16}/></button>}
      </label></div>
      <div className="mutations-category-row"><div className="mutation-categories" role="group" aria-label="Mutation category">
        {(['All', ...groups] as const).map(category => {
          const Icon = category === 'All' ? Dna : styles[category].icon;
          return <button key={category} aria-pressed={category === group} className={category === group ? 'is-selected' : ''} data-category={category.toLowerCase()} style={category === 'All' ? undefined : { '--mutation-accent': styles[category].color } as CSSProperties} onClick={() => setGroup(category)}><Icon size={15}/>{category === 'All' ? 'All mutations' : category}<small>{filterMutations(mutationCatalog, query, category).length}</small></button>;
        })}
      </div></div>
    </section>
    <div className="mutations-result-line" role="status"><p><strong>{visible.length}</strong> of {mutationCatalog.length} mutation records{queriedSpecies?.kind === 'playable' && <> · {queriedSpecies.name} diet</>}</p>
      {(query || group !== 'All') && <button className="text-button" onClick={reset}>Reset filters<X size={12}/></button>}
    </div>
    {visible.length > 0
      ? <div className="mutation-grid">{visible.map(mutation => <MutationCard key={mutation.id} mutation={mutation}/>)}</div>
      : <div className="mutations-empty"><h2>No matching mutations</h2><button className="btn" onClick={reset}>Reset filters</button></div>}
  </div>;
}
