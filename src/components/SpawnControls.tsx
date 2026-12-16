import { ChevronDown, Crosshair, Egg, X } from 'lucide-react';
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
    <details className="gateway-spawns">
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
