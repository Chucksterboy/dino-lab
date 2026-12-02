import { useState } from 'react';
import { Crosshair, Shield, Swords, Footprints } from 'lucide-react';
import { getSample, minimumSampleGrowth, species } from '../data';
import type { Sample, Species, State } from '../data';
import { dietOf, num } from '../lib/ui';
import { biteStrengthMultiplier } from '../lib/calculations';
import { speciesAttacks } from '../lib/species-attacks';
import { AttackBleed, attackAmount } from './SpeciesAttacks';
import { combatEstimate, initialConditions } from '../lib/nativeCombat';
import type { ArenaConditions } from '../lib/nativeCombat';
import { ArenaConditionsPanel } from './ArenaConditionsPanel';
import { SpeciesArtwork } from './SpeciesArtwork';

const combatSpecies=species.filter(s=>s.samples.length);
const dietColours:Record<string,string>={Carnivore:'#ff9898',Herbivore:'#b8ee75',Omnivore:'#caa7ff',Wildlife:'#b8c5d5'};

type CombatantCardProps={
 specimen:Species;label:'Your'|'Target';prefix:'your'|'target';growth:number;state:State;
 onSpecies:(id:string)=>void;onGrowth:(growth:number)=>void;onState:(state:State)=>void;
 health:number;onHealth:(health:number)=>void;opponentWeight?:number|null;
 maxHp:number|null|undefined;bite:number|null;multiplier:number;conditions:ArenaConditions;onConditions:(conditions:ArenaConditions)=>void;
};

/** Portraits use the same asset resolver and idle animation as the library. */
export function CombatantCard({specimen,label,prefix,growth,state,onSpecies,onGrowth,onState,health,onHealth,maxHp,bite,multiplier,conditions,onConditions,opponentWeight}:CombatantCardProps){
 const wildlife=specimen.kind==='wildlife';
 const minGrowth=minimumSampleGrowth(specimen);
 const sample=getSample(specimen,growth,state);
 const stage=wildlife?'Fixed reference':sample?.stage??'Growth reference';
 const diet=dietOf(specimen);
 return <section className={`arena-combatant arena-combatant--${prefix}`} aria-label={`${label} combatant`}>
  <div className="arena-portrait-heading"><span className="arena-corner-label">{prefix==='your'?'01 / YOUR DINOSAUR':'02 / OPPONENT'}</span><span className="arena-diet" style={{color:dietColours[diet]}}><span className="dot"/>{diet}</span></div>
  <div className="arena-portrait"><div className="arena-portrait-grid"/><div className="arena-portrait-orbit"/>{wildlife?<div className="wildlife-art"><Footprints size={82}/><span>{specimen.name}</span></div>:<SpeciesArtwork key={specimen.id} specimen={specimen} variant="hero" eager/>}<div className="arena-portrait-floor"/></div>
  <div className="arena-combatant-controls">
   <label className="arena-species-select" htmlFor={prefix==='your'?'your-species':'target'}>Dinosaur<select id={prefix==='your'?'your-species':'target'} aria-label={`${label} species`} value={specimen.id} onChange={e=>onSpecies(e.target.value)}>{combatSpecies.map(s=><option key={s.id} value={s.id}>{s.name}{s.kind==='wildlife'?' · Wildlife':''}</option>)}</select></label>
   <div className="arena-growth">
    <div className="arena-growth-heading"><label htmlFor={`${prefix}-growth`}>Growth stage <span>{stage}</span></label><label className="arena-condition"><span>Condition</span><select id={`${prefix}-state`} aria-label={`${label} condition`} value={state} onChange={e=>onState(e.target.value as State)}><option>Prime</option><option>Frail</option></select></label></div>
    {wildlife?<div className="arena-fixed-growth">100% · Fixed reference</div>:<div className="arena-growth-inputs"><input type="range" id={`${prefix}-growth`} aria-label={`${label} growth percentage`} min={minGrowth} max="100" step="1" value={growth} onChange={e=>onGrowth(+e.target.value)}/><label className="arena-growth-number"><input key={`${specimen.id}-${growth}`} type="number" aria-label={`${label} exact growth percentage`} min={minGrowth} max="100" step="any" defaultValue={growth} onBlur={e=>{const text=e.currentTarget.value;const next=text.trim()&&Number.isFinite(+text)?boundedGrowth(+text,specimen):growth;e.currentTarget.value=String(next);onGrowth(next);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/><span>%</span></label></div>}
   </div>
   <div className="arena-health"><label className="mutation-health" htmlFor={prefix+'-health'}><span>Starting health <strong>{health}%{maxHp!=null?' · '+num(maxHp*health/100,4)+' HP':''}</strong></span><input id={prefix+'-health'} aria-label={label+' starting health percentage'} type="range" min="1" max="100" value={health} style={{'--health-fill':health+'%'} as React.CSSProperties} onChange={e=>onHealth(+e.target.value)}/></label>
    {!wildlife&&<label className="checkbox-control arena-fracture" title="In-game testing: a head fracture halves bite force.">
     <input type="checkbox" aria-label={label+' fractured'} checked={conditions.fractured} onChange={e=>onConditions({...conditions,fractured:e.target.checked})}/> Fractured
    </label>}
    <div className="health-damage-summary">
     <span><small>Bite force</small><strong aria-label={label+' bite force'}>{num(bite,4)}</strong></span>
     {!wildlife&&<span title="Based on in-game health and fracture tests"><small>Injury reduction</small><strong>{num((1-multiplier)*100,2)}%</strong></span>}
    </div>
   </div>
   <ArenaConditionsPanel side={label} diet={diet} conditions={conditions} change={onConditions} ownWeight={sample?.values.weight} opponentWeight={opponentWeight}/>
  </div>
 </section>;
}

function boundedGrowth(value:number,s:Species){
 return Math.round(Math.max(minimumSampleGrowth(s),Math.min(100,Number.isFinite(value)?value:75)));
}

function profile(specimen:Species,growth:number,state:State,selected:string,health:number,fractured:boolean,sample:Sample|undefined,opponent:{specimen:Species;sample?:Sample}){
 const multiplier=specimen.kind==='playable'?biteStrengthMultiplier(health,fractured):1;
 const baseBite=sample?.values.bite;
 const bite=baseBite==null?null:baseBite*multiplier;
 const options=speciesAttacks(specimen,growth,bite,state,opponent);
 const attack=options.find(a=>a.id===selected)??options[0];
 return {options,attack,bite,multiplier,weight:sample?.values.weight,hp:sample?.values.hp??null};
}

function AttackSelector({label,id,options,selected,onSelect}:{label:string;id:string;options:ReturnType<typeof profile>['options'];selected?:string;onSelect:(id:string)=>void}){
 const move=options.find(option=>option.id===selected);
 return <div><label htmlFor={id}>{label} · damage before mutations</label><select id={id} title="Damage at the selected growth and injury settings. Individual abilities may have additional in-game requirements." value={selected??''} onChange={e=>onSelect(e.target.value)}>
  {options.length?options.map(a=><option key={a.id} value={a.id}>{a.name} · {attackAmount(a)}</option>):<option value="">No recorded attack</option>}
 </select>{move&&<><p className="arena-move-summary">{move.summary}</p><AttackBleed move={move}/></>}</div>;
}

type CombatArenaProps={specimen?:Species;growth?:number;state?:State};
export function CombatArena({specimen:initialSpecimen=combatSpecies[0],growth:initialGrowth=75,state:initialState='Prime'}:CombatArenaProps={}){
 const [yourId,setYourId]=useState(initialSpecimen.id),[growth,setGrowth]=useState(boundedGrowth(initialGrowth,initialSpecimen)),[state,setState]=useState<State>(initialState);
 const [targetId,setTargetId]=useState('triceratops'),[targetGrowth,setTargetGrowth]=useState(75),[targetState,setTargetState]=useState<State>('Prime');
 const [attackId,setAttackId]=useState('bite'),[incomingId,setIncomingId]=useState('bite');
 const [yourHealth,setYourHealth]=useState(100),[targetHealth,setTargetHealth]=useState(100);
 const [yourConditions,setYourConditions]=useState(initialConditions),[targetConditions,setTargetConditions]=useState(initialConditions);
 const specimen=combatSpecies.find(s=>s.id===yourId)??initialSpecimen,target=combatSpecies.find(s=>s.id===targetId)??combatSpecies[0];
 const yourSample=getSample(specimen,growth,state), targetSample=getSample(target,targetGrowth,targetState);
 const yours=profile(specimen,growth,state,attackId,yourHealth,yourConditions.fractured,yourSample,{specimen:target,sample:targetSample});
 const theirs=profile(target,targetGrowth,targetState,incomingId,targetHealth,targetConditions.fractured,targetSample,{specimen,sample:yourSample});
 const changeSpecies=(id:string,yours:boolean)=>{
  const next=combatSpecies.find(s=>s.id===id);if(!next)return;
  const g=next.kind==='wildlife'?100:boundedGrowth(yours?growth:targetGrowth,next);
  if(yours){setYourId(id);setGrowth(g);setAttackId('bite');setYourHealth(100);setYourConditions(initialConditions());}
  else {setTargetId(id);setTargetGrowth(g);setIncomingId('bite');setTargetHealth(100);setTargetConditions(initialConditions());}
 };
 const actor={conditions:yourConditions,diet:dietOf(specimen),weight:yours.weight};
 const opponent={conditions:targetConditions,diet:dietOf(target),weight:theirs.weight};
 const outgoing=combatEstimate(yours.attack?.damage,actor,opponent,theirs.hp,targetHealth,yours.attack?.bypassCombatMutations);
 const incoming=combatEstimate(theirs.attack?.damage,opponent,actor,yours.hp,yourHealth,theirs.attack?.bypassCombatMutations);
 return <div className="full-page combat-arena"><header className="page-header arena-header"><div><h1>Combat Arena<span className="heading-dot">.</span></h1></div><span className="arena-header-mark" aria-hidden="true"><Swords size={30}/></span></header>
  <div className="arena-combatants"><CombatantCard specimen={specimen} label="Your" prefix="your" growth={growth} state={state} onSpecies={id=>changeSpecies(id,true)} onGrowth={n=>setGrowth(boundedGrowth(n,specimen))} onState={setState} health={yourHealth} onHealth={setYourHealth} maxHp={yours.hp} opponentWeight={theirs.weight} bite={yours.bite} multiplier={yours.multiplier} conditions={yourConditions} onConditions={setYourConditions}/>
   <div className="arena-versus"><Swords size={20}/><strong>VS</strong></div>
   <CombatantCard specimen={target} label="Target" prefix="target" growth={targetGrowth} state={targetState} onSpecies={id=>changeSpecies(id,false)} onGrowth={n=>setTargetGrowth(boundedGrowth(n,target))} onState={setTargetState} health={targetHealth} onHealth={setTargetHealth} maxHp={theirs.hp} opponentWeight={yours.weight} bite={theirs.bite} multiplier={theirs.multiplier} conditions={targetConditions} onConditions={setTargetConditions}/></div>
  <section className="panel combat-panel"><h2>Attack analysis</h2><div className="arena-attack-selectors"><AttackSelector label="Your attack" id="attack" options={yours.options} selected={yours.attack?.id} onSelect={setAttackId}/><AttackSelector label="Their attack" id="incoming-attack" options={theirs.options} selected={theirs.attack?.id} onSelect={setIncomingId}/></div>
   <div className="combat-results"><div><Crosshair size={21}/><span>{outgoing.modeled ? 'Your first damage / event' : 'Your damage / event'}</span><strong>{num(outgoing.first,4)}</strong></div><div><Swords size={21}/><span>{outgoing.modeled ? 'Events with selected effects vs ' : 'Events to defeat '}{target.name}</span><strong>{num(outgoing.events,0)}</strong></div><div><Shield size={21}/><span>{incoming.modeled ? 'Their events with selected effects vs you' : 'Their events to defeat you'}</span><strong>{num(incoming.events,0)}</strong><small>{incoming.modeled ? 'First damage per event: ' : 'Damage per event: '}{num(incoming.first,4)}</small></div></div>
   <p className="arena-damage-scope">Event counts use direct HP damage. Bleed chance applies on eligible hits. Blood loss over time is separate.</p>
  </section></div>;
}
