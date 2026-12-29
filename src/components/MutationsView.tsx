import { usePageState } from '../lib/navigation';
import type { CSSProperties } from 'react';
import { Dna, Drumstick, Globe2, Leaf, LockKeyhole, Search, X } from 'lucide-react';
import { getSpecies } from '../data';
import { dietOf } from '../lib/ui';
import { mutationCatalog, mutationLevels as levels, mutationMatchesDiet } from '../data/mutations';
import type { Mutation, MutationGroup } from '../data/mutations';
import { congenitalReduction, hungerDamageBonus } from '../lib/mutation-effects';

const styles = {
  Universal: { color: 'var(--theme-omnivore, #caa7ff)', icon: Globe2 },
  Carnivore: { color: 'var(--theme-carnivore, #ff9898)', icon: Drumstick },
  Herbivore: { color: 'var(--theme-herbivore, #b8ee75)', icon: Leaf },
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
    </div>
    <h2 id={`mutation-${mutation.id}`}>{mutation.name}</h2>
    <p className="mutation-effect">{guide?.effect ?? mutation.description}</p>
    {guide?.detail && <p className="mutation-detail">{guide.detail}</p>}
    {guide?.unlock && <div className="mutation-unlock"><LockKeyhole size={14} aria-hidden="true"/><div><strong>How to unlock</strong><p>{guide.unlock}</p></div></div>}
    <DamageExamples mutation={mutation}/>
    {mutation.values.length > 0 && <div className="mutation-progression">
      <div className="mutation-section-label">{guide?.valueLabel ?? 'Effect by tier'}</div>
      <ol>{mutation.values.map((value, index) => <li key={levels[index]}><span className="mutation-step">{levels[index]}</span>{tierValue(mutation,value)}</li>)}</ol>
    </div>}
  </article>;
}

export function MutationsView() {
  const [query, setQuery] = usePageState('query', '');
  const [group, setGroup] = usePageState<'All' | MutationGroup>('group', 'All');
  const visible = filterMutations(mutationCatalog, query, group);
  const reset = () => { setQuery(''); setGroup('All'); };
  return <div className="mutations-view full-page">
    <header className="page-header">
      <div>
        <h1>Mutations</h1>
        <p className="mutation-timing">Qualify for Prime by 75% growth to unlock a fourth mutation at 100%. You can entomb at 100% without waiting for aging to finish.</p>
      </div>
      {visible.length>0 && (query || group !== 'All') && <button className="text-button" onClick={reset}>Clear filters<X size={12}/></button>}
    </header>
    <section className="mutations-toolbar" aria-label="Mutation filters">
      <div className="mutation-categories" role="group" aria-label="Mutation category">
        {(['All', ...groups] as const).map(category => {
          const Icon = category === 'All' ? Dna : styles[category].icon;
          return <button key={category} aria-pressed={category === group} className={category === group ? 'is-selected' : ''} data-category={category.toLowerCase()} style={category === 'All' ? undefined : { '--mutation-accent': styles[category].color } as CSSProperties} onClick={() => setGroup(category)}><Icon size={15}/>{category === 'All' ? 'All mutations' : category}<small>{filterMutations(mutationCatalog, query, category).length}</small></button>;
        })}
      </div>
      <label className="mutations-search"><Search size={16}/><input aria-label="Search mutations" placeholder="Search by mutation, effect or species…" value={query} onChange={event => setQuery(event.target.value)}/>
        {query && <button aria-label="Clear mutation search" onClick={() => setQuery('')}><X size={16}/></button>}
      </label>
    </section>
    <span className="mutation-results" role="status">{visible.length} {visible.length===1?'mutation':'mutations'}</span>
    {visible.length > 0
      ? <div className="mutation-grid">{visible.map(mutation => <MutationCard key={mutation.id} mutation={mutation}/>)}</div>
      : <div className="mutations-empty"><h2>No matching mutations</h2><button className="btn" onClick={reset}>Clear filters</button></div>}
  </div>;
}
