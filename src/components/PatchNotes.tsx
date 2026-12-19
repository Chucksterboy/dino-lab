import { useState } from 'react';
import { ArrowDown, ArrowDownUp, ArrowRight, ArrowUp, Compass, Search, X } from 'lucide-react';
import { getSpecies, type Species, type State } from '../data';
import snapshot from '../data/patch-comparison.json';
import { agingFactors } from '../lib/aging';
import { artFor, num } from '../lib/ui';
import { SpeciesArtwork } from './SpeciesArtwork';

const stats = {weight: 'Weight', speed: 'Sprint speed', bite: 'Bite force'};
type Stat = keyof typeof stats;
type Stage = '75' | '87.5' | '100';
type Column = 'name' | 'before' | 'now' | 'delta' | 'aged';
const pages = ['Dinosaur stats','Gameplay','Gateway'] as const;
const baryonyx = getSpecies('baryonyx')!;
const roster = snapshot.records.map(record => ({record, specimen: getSpecies(record.id)!}));

function amount(value: number | null, stat: Stat, precise = false) {
  if (value == null) return '—';
  return num(value, precise ? 5 : 2) + (stat === 'weight' ? ' kg' : stat === 'speed' ? ' km/h' : '');
}

function Change({value}: {value: number | null}) {
  if (value === null) return <span className="patch-new">New</span>;
  if (Math.abs(value) < 1e-8) return <span className="muted">0%</span>;
  const rising = value > 0;
  const text = Math.abs(value) < .005 ? '<0.01' : Math.abs(value).toFixed(2).replace(/\.?0+$/, '');
  return <span className={rising?'patch-gain':'patch-decrease'}>{rising?'+':'−'}{text}%</span>;
}

export function PatchNotes({onSelect,onMap}: {onSelect: (s:Species)=>void; onMap:()=>void}) {
  const [page,setPage] = useState<typeof pages[number]>('Dinosaur stats');
  const [state,setState] = useState<State>('Prime');
  const [stat,setStat] = useState<Stat>('weight');
  const [stage,setStage] = useState<Stage>('87.5');
  const [query,setQuery] = useState('');
  const [sort,setSort] = useState<{key:Column; direction:1|-1}>({key:'name',direction:1});
  const factors = agingFactors(state,1);
  const factor = stat==='speed' ? factors.SprintSpeed : stat==='bite' ? factors.Attack : 1;
  const rows = roster.filter(({specimen})=>[specimen.name,...specimen.aliases].some(name=>name.toLowerCase().includes(query.trim().toLowerCase())))
    .map(({record,specimen})=>{
      const {previous,current} = record[state];
      const before = previous?.[stage][stat] ?? null;
      const now = current[stage][stat];
      return {specimen, name:specimen.name, before, now, aged:current['100'][stat]*factor,
        delta:before===null || before===0 ? null : (now-before)/before*100};
    }).sort((a,b)=>{
      if (sort.key==='name') return a.name.localeCompare(b.name)*sort.direction;
      const x=a[sort.key], y=b[sort.key];
      if (x===null || y===null) return x===y?0:x===null?1:-1;
      return (x-y)*sort.direction || a.name.localeCompare(b.name);
    });
  function header(key: Column, title: string, hint?: string) {
    const active = sort.key === key;
    const Icon = active ? sort.direction===1 ? ArrowUp : ArrowDown : ArrowDownUp;
    return <th scope="col" aria-sort={active ? sort.direction===1?'ascending':'descending' : 'none'}>
      <button title={hint} onClick={()=>setSort({key,direction:active ? sort.direction===1?-1:1 : key==='name'?1:-1})}>
        {title} <Icon size={13}/></button>
    </th>;
  }
  return <div className="full-page patch-notes">
    <header className="page-header">
      <h1>Patch notes</h1>
      <div className="patch-version">EVRIMA {snapshot.previousPatch} <ArrowRight size={15}/> <strong>{snapshot.patch}</strong></div>
    </header>
    <div className="workspace-tabs" aria-label="Patch sections" role="tablist">
      {pages.map(item=><button key={item} role="tab" aria-selected={page===item} className={page===item?'active':''} onClick={()=>setPage(item)}>{item}</button>)}
    </div>
    {page==='Dinosaur stats' && <section className="panel patch-stats">
      <div className="patch-tools">
        <div className="segmented" role="group" aria-label="Stat">
          {(Object.keys(stats) as Stat[]).map(key=><button className={stat===key?'active':''} aria-pressed={stat===key} key={key} onClick={()=>setStat(key)}>{stats[key]}</button>)}
        </div>
        <div className="segmented" role="group" aria-label="Condition">
          {(['Prime','Frail'] as const).map(item=><button key={item} className={state===item?'active':''} aria-pressed={state===item} onClick={()=>setState(item)}>{item}</button>)}
        </div>
        <select aria-label="Compare at growth" value={stage} onChange={event=>setStage(event.target.value as Stage)}>
          <option value="75">75% growth</option><option value="87.5">87.5% growth</option><option value="100">100% growth</option>
        </select>
        <div className="patch-search">
          <Search size={15}/><input aria-label="Search dinosaurs" placeholder="Search dinosaurs" value={query} onChange={event=>setQuery(event.target.value)}/>
          {query&&<button aria-label="Clear search" onClick={()=>setQuery('')}><X size={15}/></button>}
        </div>
      </div>
      <div className="patch-scroll" key={stat+stage+state+query}>
        <table aria-label={state+' '+stats[stat].toLowerCase()+' changes'}>
          <thead><tr>
            {header('name','Dinosaur')}
            {header('before','Before patch',snapshot.previousPatch+' at '+stage+'% growth')}
            {header('now','After patch',snapshot.patch+' at '+stage+'% growth')}
            {header('delta','Change (%)','Percentage change at '+stage+'% growth')}
            {header('aged','At full decay','Current patch at 100% growth after aging is complete')}
          </tr></thead>
          <tbody>{rows.map(row=>{
            const precise = row.before!==row.now && amount(row.before,stat)===amount(row.now,stat);
            return <tr key={row.specimen.id}>
              <th scope="row"><button onClick={()=>onSelect(row.specimen)}><img alt="" src={artFor(row.specimen)}/>{row.name}</button></th>
              <td>{amount(row.before,stat,precise)}</td>
              <td className="patch-current">{amount(row.now,stat,precise)}</td>
              <td><Change value={row.delta}/></td>
              <td>{amount(row.aged,stat)}</td>
            </tr>;
          })}</tbody>
        </table>
        {!rows.length && <div className="empty-state">No matching dinosaurs.</div>}
      </div>
    </section>}
    {page==='Gameplay' && <div className="panel-stack">
      <section className="panel patch-feature">
        <div>
          <h2>Baryonyx</h2>
          <p>Press Space on land to brace. Left click to strike or right click to lunge. Space, crouching or sprinting ends the stance. In water, right click lunges without pinning.</p>
          <p>Press E at a redwood, kapok or the largest acacia to sharpen your claws. The extra damage fades over time. Spearfishing and fish burrows are still to come.</p>
          <button className="text-button" onClick={()=>onSelect(baryonyx)}>View Baryonyx <ArrowRight size={15}/></button>
        </div>
        <div className="patch-portrait"><SpeciesArtwork specimen={baryonyx} eager/></div>
      </section>
      <div className="two-columns">
        <section className="panel">
          <h2>Growth and aging</h2>
          <p>Qualify for Prime by 75% growth. Full Prime stats now arrive at 100%, alongside the fourth mutation. Both Prime and Frail can entomb at 100%.</p>
          <p>Prime keeps full stats for 30% of the species’ default growth time. Decay takes another 35%. Frail adults keep their stats for 20% and age over the next 25%. The announcement lists 25% for both phases.</p>
          <p>Aging reduces attack and defense power. The defense penalty applies to all incoming attacks.</p>
          <p>Fertility ends at full decay. Select 100% growth in a species profile to see its timers and move through aging.</p>
        </section>
        <section className="panel">
          <h2>Blood loss</h2>
          <p>Every 10% of blood lost costs 3.3% of maximum health. Half of that damage locks health. Emptying the blood pool alone no longer kills you.</p>
          <p>Below half health, wounds bleed more. The extra loss reaches 50% at 10% health.</p>
          <p>Attacks, movement, swimming and flight cost 1.5× stamina at half blood and 2× at zero blood.</p>
        </section>
      </div>
      <section className="panel">
        <h2>Combat</h2>
        <p>Damage below uses 75% growth at full health, before mutations.</p>
        <dl className="patch-list">
          <dt>Triceratops and Diabloceratops</dt><dd>Head hits reflect bites, lunges, crushes and pounces. Spar blocking reflects the full hit. Ceratopsians and a Tyrannosaurus entering a spar are exempt.</dd>
          <dt>Tyrannosaurus</dt><dd>Crush now reaches up to 55° from the centre of the camera.</dd>
          <dt>Omniraptor</dt><dd>The left-click latch bite drops from 32.5 to 15 HP with no bleed. The right-click bite stays at 10 HP and wound strength rises from 1× to 5×.</dd>
          <dt>Carnotaurus</dt><dd>Stagger damage rises from 125 to 175 HP. Knockdown damage drops from 175 to 125 HP.</dd>
          <dt>Pteranodon</dt><dd>The evade strike deals 30 HP.</dd>
          <dt>Herrerasaurus</dt><dd>Drop attacks use the bite control and apply 3× wound strength. A grounded bite applies 1×.</dd>
          <dt>Baryonyx</dt><dd>Bite deals 150 HP, directional bite 175 and swimming bite 200. Defensive strike deals 225, counter 175 and either lunge 300.</dd>
        </dl>
      </section>
      <section className="panel">
        <h2>Stamina and survival</h2>
        <p>These are the base rates at 75% growth, with full blood.</p>
        <dl className="patch-list">
          <dt>Allosaurus</dt><dd>100 stamina now lasts 2m 17s sprinting, up from 1m 45s. A full 100 units of food lasts about 76 minutes, up from 60.</dd>
          <dt>Austroraptor</dt><dd>100 oxygen lasts 4m 16s underwater, up from 1m 40s.</dd>
          <dt>Pteranodon</dt><dd>100 stamina lasts 1m 54s swimming fast, up from 31s. Slow swimming increases from 5m 3s to 5m 23s.</dd>
          <dt>Tyrannosaurus</dt><dd>Maximum stamina rises from 775 to 1,000.</dd>
          <dt>Wildlife</dt><dd>Adult boar health drops from 350 to 125 HP. Coelacanth and catfish count as Elite Fish.</dd>
        </dl>
      </section>
    </div>}
    {page==='Gateway' && <section className="panel patch-feature patch-gateway">
      <div>
        <h2>Gateway</h2>
        <p>The dome has partial entrances. Look for its north, lower and river gates. The river approach, stairs and nearby terrain have changed.</p>
        <p>The dockyard has new structures. The map also shows updated harbour buildings, fencing, rock walls, vegetation and coastal migration boundaries.</p>
        <p>Fog can now form above the clouds in the highlands. Three pools near the swamp now provide drinking water.</p>
        <p>Baryonyx has eight spawn areas. Turn on Baryonyx trees to find possible claw sharpening spots. Try E near the trunk to check a tree.</p>
        <button className="text-button" onClick={onMap}><Compass size={16}/> Open map</button>
      </div>
      <img src="/map/atlas/0/0-0.webp" alt="Gateway island overview"/>
    </section>}
  </div>;
}
