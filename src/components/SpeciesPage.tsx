import { usePageSection, usePageState } from '../lib/navigation';
import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowUpRight, Star, Weight, Crosshair, Zap, Footprints, Droplets, Wind, Plus, Utensils, Heart } from 'lucide-react';
import { minimumSampleGrowth, getSample, metrics, formatMetric, formatDuration } from '../data';
import type { Species, State } from '../data';
import { accentOf, dietOf, num } from '../lib/ui';
import { weightDifferencePercent } from '../lib/calculations';
import { WildlifeEncounters } from './WildlifeEncounters';
import { GrowthChart } from './Chart';
import { Survival } from './Survival';
import { SpeciesArtwork } from './SpeciesArtwork';
import { SpeciesAttacks } from './SpeciesAttacks';
import { SpeciesDiets } from './SpeciesDiets';
import { AgeControl, AgingDetails } from './AgeControl';
import { agedSample } from '../lib/aging';
import { growthEstimate, loadGrowthSpeed, saveGrowthSpeed } from '../lib/growth';
import { GrowthMultiplier, GrowthSummary } from './GrowthMultiplier';

const tabs=['Overview','Movement','Survival','Diets','Capabilities'] as const;
const wildlifeTabs=tabs.filter(tab=>tab!=='Diets');
const stats = [
 {key:'weight', label:'Weight', unit:'kg', icon:Weight, color:'lime'},
 {key:'hp', label:'Health', unit:'HP', icon:Heart, color:'mint'},
 {key:'bite', label:'Bite force', unit:'', icon:Crosshair, color:'warm'},
 {key:'speed', label:'Sprint speed', unit:'km/h', icon:Zap, color:'mint'},
];
function GrowthNumber({value,min,onCommit}:{value:number,min:number,onCommit:(n:number)=>void}){
 const [text,setText]=useState(String(value));const [editing,setEditing]=useState(false);
 useEffect(()=>{if(!editing)setText(String(value));},[value,editing]);
 const commit=()=>{const n=Number(text);onCommit(text.trim()&&Number.isFinite(n)?Math.max(min,Math.min(100,Math.round(n))):value);setEditing(false);};
 return <label className="growth-number"><input aria-label="Exact growth percentage" type="number" min={min} max="100" step="1" value={text} onFocus={()=>setEditing(true)} onChange={e=>setText(e.target.value)} onBlur={commit}/><span>%</span></label>;
}
export function SpeciesPage({specimen,onBack,onSelect,favorite,onFavorite,onCompare}:{specimen:Species,onBack:()=>void,onSelect:(s:Species)=>void,favorite:boolean,onFavorite:()=>void,onCompare:()=>void}){
 const playable=specimen.kind==='playable';
 const sections=playable?tabs:wildlifeTabs;
 const [growth,updateGrowth]=usePageState('growth', 75),[state,setState]=usePageState<State>('state', 'Prime'),[tab,setTab]=usePageSection(sections),[metric,setMetric]=usePageState('metric', 'weight');
 const [ageMinutes,setAgeMinutes]=usePageState('ageMinutes', 0);
 const [multiplier,setMultiplier]=useState(loadGrowthSpeed);
 const setGrowth=(next:number)=>{updateGrowth(next);setAgeMinutes(0);};
 const [gait,setGait]=usePageState('gait', 'sprint');
 const [showOther,setShowOther]=usePageState('showOther', true),[showMechanics,setShowMechanics]=usePageState('showMechanics', true),[showWildlife,setShowWildlife]=usePageState('showWildlife', false);
 const base=getSample(specimen,growth,state);
 const sample=base && agedSample(specimen,base,ageMinutes);
 const actualGrowth=sample?.growth??growth;
 const estimate=playable && sample ? growthEstimate(specimen,sample,multiplier) : null;
 const value=(key:string)=>sample?.values[key]??null;
 const alternate=getSample(specimen,actualGrowth,state==='Prime'?'Frail':'Prime');
 const difference=weightDifferencePercent(value('weight'),alternate?.values.weight);
 const minimum=minimumSampleGrowth(specimen);
 const movement=metrics.filter(m=>m.group==='movement' && value(m.key)!=null);
 const overviewStats=stats.filter(s=>playable||value(s.key)!=null);
 return <div className="species-workspace">
  <div className="workspace-topline">
   <button className="text-button" onClick={onBack}><ArrowLeft size={14}/> Species library</button>
   <div className="button-row">
    <button className={`btn-icon ${favorite?'is-favorite':''}`} aria-label={favorite?'Remove favorite':'Favorite species'} onClick={onFavorite}><Star size={17} fill={favorite?'currentColor':'none'}/></button>
    <button className="btn" onClick={onCompare}><Plus size={14}/> Compare</button>
   </div>
  </div>
  <section className="specimen-hero" style={{'--species-accent':accentOf(specimen)} as React.CSSProperties}>
   <div className="hero-grid"/><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/>
   <div className="hero-copy">
    <div className="button-row"><span className="diet-pill"><span className="dot"/>{dietOf(specimen)}</span></div>
    <h1>{specimen.name}</h1>
   </div>
   <div className="hero-art">
    {playable?<SpeciesArtwork key={specimen.id} specimen={specimen} variant="hero" eager/>:<div className="wildlife-art"><Footprints size={100} aria-hidden="true"/></div>}
   </div>
  </section>
  {playable && <section className="growth-control panel">
   <div className="growth-heading">
    <div className="growth-title"><span className="control-icon"><ArrowUpRight size={18}/></span><h3>Growth stage</h3></div>
    <div className="growth-actions">
     <div className="segmented state-segment" role="group" aria-label="Condition">
      {(['Prime','Frail'] as const).map(condition=><button key={condition} className={state===condition?'active':''} aria-pressed={state===condition} onClick={()=>{setState(condition);setAgeMinutes(0);}}>{condition}</button>)}
     </div>
     <GrowthNumber value={actualGrowth} min={minimum} onCommit={setGrowth}/>
    </div>
   </div>
   <input className="growth-slider" aria-label={`${specimen.name} growth`} type="range" min={minimum} max="100" step="1" value={actualGrowth} onChange={e=>setGrowth(+e.target.value)}/>
   <div className="slider-stages"><span>{minimum}%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>
   {estimate && <GrowthSummary estimate={estimate}/>}
   {actualGrowth===100&&<AgeControl specimen={specimen} state={state} minutes={ageMinutes} onChange={setAgeMinutes}/>}
  </section>}
  <div className="species-sections">
   <div className="workspace-tabs" role="tablist" aria-label="Species information">{sections.map(t=><button role="tab" aria-selected={tab===t} className={tab===t?'active':''} key={t} onClick={()=>setTab(t)}>{t}</button>)}</div>
   {estimate && <GrowthMultiplier value={multiplier} onChange={speed=>{setMultiplier(speed);saveGrowthSpeed(speed);}}/>}
  </div>
  <motion.div className="tab-content" key={tab} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} transition={{duration:.18}}>
   {tab==='Overview'&&<div className="panel-stack">
    <div className={playable?'stat-grid playable-stats':'stat-grid'}>
     {overviewStats.map(({key,label,unit,icon:Icon,color})=><section className="panel stat-card" key={key}>
      <div className="stat-label"><span className={`metric-icon ${color}-text`}><Icon size={18}/></span>{label}</div>
      <div className="stat-number" title={value(key)==null?'Unavailable':`${value(key)} ${unit}`.trimEnd()}>
       {num(value(key),key==='weight'?0:2)}{unit&&<span>{unit}</span>}
      </div>
      {key==='weight'&&difference!=null&&difference!==0&&<div className="stat-note">{num(Math.abs(difference))}% {difference>0?'heavier':'lighter'} than {state==='Prime'?'Frail':'Prime'}</div>}
      {base && value(key)!==base.values[key]&&<div className="stat-note">{num(base.values[key],2)} before aging</div>}
     </section>)}
    </div>
    {playable && <>
     <section className="panel curve-panel">
      <div className="panel-heading">
       <h2>Growth chart{ageMinutes>0?' before aging':''}</h2>
       <div className="segmented" role="group" aria-label="Growth chart stat">
        {[['weight','Weight'],['bite','Bite force'],['speed','Sprint speed']].map(([key,name])=><button className={metric===key?'active':''} aria-pressed={metric===key} onClick={()=>setMetric(key)} key={key}>{name}</button>)}
       </div>
      </div>
      <GrowthChart specimen={specimen} metric={metric} growth={actualGrowth} state={state} onGrowth={setGrowth} showOther={showOther} showMechanics={showMechanics}/>
      <div className="chart-options">
       <label><input type="checkbox" checked={showOther} onChange={e=>setShowOther(e.target.checked)}/> Compare Prime and Frail</label>
       {specimen.mechanics.some(item=>item.chart===metric)&&<label><input type="checkbox" checked={showMechanics} onChange={e=>setShowMechanics(e.target.checked)}/> Show attack damage</label>}
       <span>Click the chart to set growth</span>
      </div>
     </section>
     <AgingDetails specimen={specimen} growth={actualGrowth} state={state} minutes={ageMinutes}
      onChange={minutes=>{updateGrowth(100);setAgeMinutes(minutes);}}/>
     <div className="overview-bottom">
      <section className="panel">
       <div className="panel-heading"><h3>Time per 100 units</h3><button className="text-button" aria-label="View survival details" onClick={()=>setTab('Survival')}>Details <ArrowUpRight size={13}/></button></div>
       {[{key:'hunger',name:'Hunger',icon:Utensils},{key:'thirst',name:'Thirst',icon:Droplets},{key:'oxygen',name:'Oxygen',icon:Wind}].map(({key,name,icon:Icon})=><div className="data-line" key={key}><span><Icon size={15}/>{name}</span><strong>{formatDuration(value(key))}</strong></div>)}
      </section>
      <section className="panel movement-glance">
       <div className="panel-heading"><h3>Movement</h3><button className="text-button" aria-label="View movement details" onClick={()=>setTab('Movement')}>Details <ArrowUpRight size={13}/></button></div>
       {[{key:'speed',name:'Sprint',icon:Zap},{key:'trot',name:'Trot',icon:Footprints},{key:'fastSwim',name:'Fast swim',icon:Droplets},{key:'waterSprint',name:'Water sprint',icon:Droplets},{key:'walk',name:'Walk',icon:Footprints}].filter(m=>value(m.key)!=null).slice(0,3).map(({key,name,icon:Icon})=><div className="data-line" key={key}><span><Icon size={15}/>{name}</span><strong>{formatMetric(value(key),key)}</strong></div>)}
      </section>
     </div>
    </>}
    <button className="wildlife-toggle panel" aria-expanded={showWildlife} onClick={()=>setShowWildlife(!showWildlife)}><Footprints size={17}/><div><strong>Wildlife encounters</strong></div><Plus size={17} className={showWildlife?'rotated':''}/></button>
    {showWildlife&&<WildlifeEncounters specimen={specimen} growth={actualGrowth} state={state} ageMinutes={ageMinutes} onSelect={onSelect}/>}
   </div>}
   {tab==='Movement'&&<div className="panel-stack">
    <div className="movement-grid">{movement.map(m=><section className="panel movement-card" key={m.key}><span>{m.label}</span><strong>{formatMetric(value(m.key),m.key)}</strong></section>)}</div>
    {playable&&<section className="panel">
     <div className="panel-heading">
      <h3>Speed by growth{ageMinutes>0?' before aging':''}</h3>
      <select aria-label="Movement type" value={gait} onChange={e=>setGait(e.target.value)}>{movement.map(m=><option value={m.key} key={m.key}>{m.label}</option>)}</select>
     </div>
     <GrowthChart specimen={specimen} metric={gait} growth={actualGrowth} state={state} onGrowth={setGrowth}/>
    </section>}
   </div>}
   {tab==='Survival'&&<Survival specimen={specimen} growth={actualGrowth} state={state} ageMinutes={ageMinutes} estimate={estimate}/>}
   {tab==='Diets'&&playable&&<SpeciesDiets key={specimen.id} specimen={specimen} weight={value('weight')}/>}
   {tab==='Capabilities'&&<SpeciesAttacks key={specimen.id} specimen={specimen} growth={actualGrowth} state={state} bite={value('bite')} ageMinutes={ageMinutes}/>}
  </motion.div>
 </div>;
}
