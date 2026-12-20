import { ChevronDown, Crosshair, Egg, PawPrint, X } from 'lucide-react';
import { aiAnimals } from '../lib/gateway-ai';
import type { AiZone } from '../lib/gateway-ai';
import { playableSpecies } from '../data';
import type { SpawnArea } from '../lib/gateway-spawns';

type Props = {
  selected: string;
  areas: SpawnArea[];
  choose: (id:string) => void;
  focus: (areas:SpawnArea[]) => void;
};

export function SpawnControls({ selected, areas, choose, focus }: Props) {
  const species = playableSpecies.find(s=>s.id===selected);
  return (
    <details className="gateway-spawns" name="spawn-panel">
      <summary>
        <Egg size={16}/>
        <span>Spawn locations{species && <small>{species.name}</small>}</span>
        <ChevronDown size={15}/>
      </summary>
      <div className="gateway-spawn-options">
        <select value={selected} aria-label="Spawn species" onChange={event=>choose(event.target.value)}>
          <option value="">Choose a dinosaur</option>
          {playableSpecies.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        {species && <>
          <div className="spawn-actions">
            <button onClick={()=>focus(areas)} title="Show all possible spawn areas"><Crosshair size={13}/>
              {areas.length===1?'Show area':`Show all ${areas.length} areas`}
            </button>
            <button aria-label="Clear spawn locations" onClick={()=>choose('')}><X size={15}/></button>
          </div>
          {areas.map((area,i)=>
            <button className="spawn-link" key={area.name} onClick={()=>focus([area])}>
              <span>{i+1}</span>{area.name}
            </button>
          )}
        </>}
      </div>
    </details>
  );
}

type AiProps = {
  animal: string;
  visible: boolean;
  areas: AiZone[];
  choose: (animal:string, visible:boolean) => void;
  focus: (areas:AiZone[]) => void;
};

export function AiSpawnControls({animal,visible,areas,choose,focus}: AiProps) {
  const all = animal === 'all';
  return <details className="gateway-spawns ai-spawns" name="spawn-panel">
    <summary>
      <PawPrint size={16}/>
      <span>AI Spawns{visible && <small>{all ? 'All animals' : animal}</small>}</span>
      <ChevronDown size={15}/>
    </summary>
    <div className="gateway-spawn-options">
      <select value={animal} aria-label="AI spawn species" onChange={event => choose(event.target.value, true)}>
        <option value="all">All animals</option>
        {aiAnimals.map(name => <option key={name} value={name}>{name}</option>)}
      </select>
      <label className="gateway-layer-switch">
        <input type="checkbox" checked={visible} onChange={e => choose(animal,e.target.checked)}/>
        <span className="gateway-switch-track" aria-hidden="true"/>
        Show AI spawns
      </label>
      {visible && <>
        <div className="spawn-actions">
          <button onClick={()=>focus(areas)}><Crosshair size={13}/>Show all {areas.length} areas</button>
        </div>
        <p>Spawns vary by server.</p>
        {areas.some(z=>!z.path) && <p className="ai-approx">Orange rings show approximate Psittacosaurus locations.</p>}
        {!all && areas.map((area,i) => <button className="spawn-link" key={area.id}
          title={area.animals.join(', ')} onClick={()=>focus([area])}>
          <span>{i+1}</span>{area.near}
        </button>)}
      </>}
    </div>
  </details>;
}
