import { Bone, Drumstick, Leaf, Sprout, Utensils } from 'lucide-react';
import type { Species } from '../data';
import { dietFor, type Food } from '../lib/diets';
import { usePageState } from '../lib/navigation';
import { num } from '../lib/ui';

function FoodList({ items }: { items: Food[] }) {
  return <ul className="food-list">
    {items.map(item => <li key={item.name}>
      <span>{item.name}</span>
      {item.habitat && <small>{item.habitat}</small>}
    </li>)}
  </ul>;
}

export function SpeciesDiets({ specimen, weight }: { specimen: Species; weight: number | null }) {
  const [region, setRegion] = usePageState('dietRegion', '');
  const diet = dietFor(specimen, weight, region);
  if (!diet) return <section className="panel">No food list available for this species.</section>;
  const { groups, regions, mushroom, shared, rules, otherMeat } = diet;
  const carnivore = specimen.diet === 'Carnivore';
  return <div className="panel-stack species-diets">
    <section className="panel">
      <div className="panel-heading diet-heading">
        <div>
          <h3>Preferred foods</h3>
          {regions.length > 0 && <p>Extra plants depend on the active migration and patrol zones.</p>}
        </div>
        {regions.length > 0 && <label>Zone plants
          <select value={region} onChange={event => setRegion(event.target.value)}>
            <option value="">All regions</option>
            {regions.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>}
      </div>
      <div className="nutrient-columns">
        {groups.map(group => <section key={group.key} className={'nutrient-column ' + group.key}>
          <h4><span>{group.symbol}</span>{group.name}</h4>
          <FoodList items={group.regular}/>
          {group.plants.length > 0 && <>
            <h5><Leaf size={14} aria-hidden="true"/>Zone plants</h5>
            <FoodList items={group.plants}/>
          </>}
        </section>)}
      </div>
      {shared.length > 0 && <div className="diet-shared">
        <Utensils size={16} aria-hidden="true"/><strong>All three nutrient lists</strong>
        <span>{shared.join(', ')}</span>
      </div>}
      {mushroom && <div className="diet-shared" aria-live="polite">
        <Sprout size={17} aria-hidden="true"/><strong>{mushroom.name}</strong>
        <span>Gives all three nutrients up to {num(mushroom.limit)} kg.</span>
        {mushroom.eligible !== null && <b className={mushroom.eligible ? 'eligible' : ''}>
          {mushroom.eligible ? 'Eligible' : 'Too heavy'} at {num(weight, 2)} kg
        </b>}
      </div>}
    </section>
    {(rules.carcasses || specimen.diet === 'Omnivore' || rules.blocked?.length) && <section className="panel diet-rules">
      <h3>Feeding rules</h3>
      {rules.blocked?.map(name => <p key={name}><Leaf size={16} aria-hidden="true"/>{name} doesn’t count toward this diet.</p>)}
      {rules.carcasses && <>
        <p><Drumstick size={16} aria-hidden="true"/>{rules.rotten
          ? 'You can eat fresh and rotten meat.'
          : 'Stick to fresh meat. Avoid rotten carcasses.'} {rules.cannibal
          ? 'Your own species is preferred prey.'
          : carnivore ? 'The Cannibalistic mutation adds your own species to your diet.' : ''}</p>
        {(carnivore || rules.bones) && <p><Bone size={16} aria-hidden="true"/>{rules.bones
          ? 'You can eat bones without a mutation.'
          : 'Osteophagic lets you eat bones to help heal fractures.'}</p>}
        {otherMeat.length > 0 && <details>
          <summary>Other fresh meat</summary>
          <p>Meat from these species can fill your stomach. They’re outside your preferred prey list.</p>
          <ul>{otherMeat.map(name => <li key={name}>{name}</li>)}</ul>
        </details>}
      </>}
      {!rules.carcasses && specimen.diet === 'Omnivore' && <p><Drumstick size={16} aria-hidden="true"/>Stick to the listed prey. You can’t feed on regular carcasses.</p>}
    </section>}
  </div>;
}
