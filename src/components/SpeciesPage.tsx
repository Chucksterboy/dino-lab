import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowUpRight, Star, Weight, Crosshair, Zap, Footprints, Droplets, Wind, ChevronRight, Plus, Shield } from 'lucide-react';
import { minimumSampleGrowth, dataset, getSample, metrics, formatMetric, formatDuration, wildlifeSpecies } from '../data';
import type { Species, State } from '../data';
import { accentOf, dietOf, num } from '../lib/ui';
import { weightDifferencePercent } from '../lib/calculations';
import { WildlifeEncounters } from './WildlifeEncounters';
import { GrowthChart } from './Chart';
import { Survival } from './Survival';
import { SpeciesArtwork } from './SpeciesArtwork';
import { SpeciesAttacks } from './SpeciesAttacks';

const tabs=['Overview','Movement','Survival','Capabilities'];
function GrowthNumber({value,min,onCommit}:{value:number,min:number,onCommit:(n:number)=>void}){
 const [text,setText]=useState(String(value));const [editing,setEditing]=useState(false);
 useEffect(()=>{if(!editing)setText(String(value));},[value,editing]);
 const commit=()=>{const n=Number(text);onCommit(text.trim()&&Number.isFinite(n)?Math.max(min,Math.min(100,Math.round(n))):value);setEditing(false);};
 return <label className="growth-number"><input aria-label="Exact growth percentage" type="number" min={min} max="100" step="1" value={text} onFocus={()=>setEditing(true)} onChange={e=>setText(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/><span>%</span></label>;
}
export function SpeciesPage({specimen,onBack,onSelect,favorite,onFavorite,onCompare}:{specimen:Species,onBack:()=>void,onSelect:(s:Species)=>void,favorite:boolean,onFavorite:()=>void,onCompare:()=>void}){
 const [growth,setGrowth]=useState(75),[state,setState]=useState<State>('Prime'),[tab,setTab]=useState('Overview'),[metric,setMetric]=useState('weight');
 const [showOther,setShowOther]=useState(true),[showMechanics,setShowMechanics]=useState(true),[showWildlife,setShowWildlife]=useState(false);
 const sample=getSample(specimen,growth,state);
 const actualGrowth=sample?.growth??growth;
 const stage=sample?.stage;
 const value=(key:string)=>sample?.values[key]??null;
 const alternate=getSample(specimen,actualGrowth,state==='Prime'?'Frail':'Prime');
 const difference=weightDifferencePercent(value('weight'),alternate?.values.weight);
 const minimum=minimumSampleGrowth(specimen);
 return <div className="species-workspace">
  <div className="workspace-topline"><button className="text-button" onClick={onBack}><ArrowLeft size={14}/> Species library</button><div className="breadcrumb">SPECIMEN <ChevronRight size={12}/> {specimen.name.toUpperCase()}</div><div className="button-row"><button className={`btn-icon ${favorite?'is-favorite':''}`} aria-label={favorite?'Remove favorite':'Favorite species'} onClick={onFavorite}><Star size={17} fill={favorite?'currentColor':'none'}/></button><button className="btn" onClick={onCompare}><Plus size={14}/> Compare</button></div></div>
  <section className="specimen-hero" style={{'--species-accent':accentOf(specimen)} as React.CSSProperties}>
   <div className="hero-grid"/><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/>
   <div className="hero-copy"><div className="button-row"><span className="specimen-index">SPECIMEN {String(dataset.species.findIndex(s=>s.id===specimen.id)+1).padStart(2,'0')}</span><span className="diet-pill"><span className="dot"/>{dietOf(specimen)}</span></div><h1>{specimen.name}</h1><div className="hero-subtitle"><span>The Isle · EVRIMA</span><span className="separator-dot"/><span>{specimen.kind==='wildlife'?'Wildlife reference':'Species research profile'}</span></div><div className="hero-tags"><span className="tag"><span className="dot lime"/> {state} condition</span><span className="tag">{stage||'Growth reference'}</span></div></div>
   <div className="hero-art"><span className="art-coordinate">DL / {specimen.id.slice(0,3).toUpperCase()} — {state.toUpperCase()}</span>{specimen.kind==='playable'?<SpeciesArtwork key={specimen.id} specimen={specimen} variant="hero" eager/>:<div className="wildlife-art"><Footprints size={100}/><span>{specimen.name}</span></div>}<span className="art-caption">SPECIES REFERENCE / NOT TO SCALE</span></div>
  </section>
  <section className="growth-control panel"><div className="growth-heading"><div className="growth-title"><span className="control-icon"><ArrowUpRight size={18}/></span><div><h3>{specimen.kind==='wildlife'?'Reference state':'Growth stage'}</h3></div></div><div className="growth-actions"><div className="segmented state-segment" aria-label="Elder condition"><button className={state==='Prime'?'active':''} onClick={()=>setState('Prime')}>Prime</button><button className={state==='Frail'?'active':''} onClick={()=>setState('Frail')}>Frail</button></div>{specimen.kind==='playable'&&<GrowthNumber value={actualGrowth} min={minimum} onCommit={setGrowth}/>}</div></div>
   {specimen.kind==='playable'?<><input className="growth-slider" aria-label={`${specimen.name} growth`} type="range" min={minimum} max="100" step="1" value={actualGrowth} onChange={e=>setGrowth(+e.target.value)}/><div className="slider-stages"><span>{minimum}%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div></>:<p className="footnote">Wildlife values are shown at their reference size.</p>}
  </section>
  <div className="workspace-tabs" role="tablist" aria-label="Species information">{tabs.map(t=><button role="tab" aria-selected={tab===t} className={tab===t?'active':''} key={t} onClick={()=>setTab(t)}>{t}</button>)}</div>
  <motion.div className="tab-content" key={tab} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} transition={{duration:.18}}>
   {tab==='Overview'&&<div className="panel-stack"><div className="stat-grid">{[{key:'weight',label:'Body weight',unit:'kg',icon:Weight,color:'lime'},{key:'bite',label:'Primary damage',unit:'damage',icon:Crosshair,color:'warm'},{key:'speed',label:'Sprint speed',unit:'km/h',icon:Zap,color:'mint'}].map(({key,label,unit,icon:Icon,color})=><section className="panel stat-card" key={key}><div className="stat-label"><span className={`metric-icon ${color}-text`}><Icon size={18}/></span>{label}<ArrowUpRight className="stat-arrow" size={15}/></div><div className="stat-number" title={value(key)==null?'Unavailable':`Game files · ${value(key)} ${unit}`}>{num(value(key),key==='weight'?0:2)}<span>{unit}</span></div><div className="stat-note">{key==='weight'&&difference!=null?`${difference>=0?'+':''}${num(difference)}% vs ${state==='Prime'?'Frail':'Prime'} at this growth`:`${num(actualGrowth,5)}% growth · ${state}`}</div></section>)}</div>
    <section className="panel curve-panel"><div className="panel-heading"><div><span className="eyebrow">GROWTH DYNAMICS</span><h2>A life in numbers</h2></div><div className="button-row"><div className="segmented">{[['weight','Weight'],['bite','Damage'],['speed','Speed']].map(([key,name])=><button className={metric===key?'active':''} onClick={()=>setMetric(key)} key={key}>{name}</button>)}</div></div></div><GrowthChart specimen={specimen} metric={metric} growth={actualGrowth} state={state} onGrowth={setGrowth} showOther={showOther} showMechanics={showMechanics}/><div className="chart-options"><label><input type="checkbox" checked={showOther} onChange={e=>setShowOther(e.target.checked)}/> Both conditions</label>{specimen.mechanics.some(item=>item.chart===metric)&&<label><input type="checkbox" checked={showMechanics} onChange={e=>setShowMechanics(e.target.checked)}/> Mechanics</label>}<span>Click a curve position to select growth</span></div></section>
    <div className="overview-bottom"><section className="panel"><div className="panel-heading"><h3>Survival at a glance</h3><button className="text-button" onClick={()=>setTab('Survival')}>Explore <ArrowUpRight size={13}/></button></div>{[{key:'hunger',name:'100 hunger',icon:Shield},{key:'thirst',name:'100 thirst',icon:Droplets},{key:'oxygen',name:'100 oxygen',icon:Wind}].map(({key,name,icon:Icon})=><div className="data-line" key={key}><span><Icon size={15}/>{name}</span><strong>{formatDuration(sample?.values[key])}</strong></div>)}</section><section className="panel movement-glance"><div className="panel-heading"><h3>Movement at a glance</h3><button className="text-button" onClick={()=>setTab('Movement')}>Explore <ArrowUpRight size={13}/></button></div>{[{key:'speed',name:'Sprint',icon:Zap},{key:'trot',name:'Trot',icon:Footprints},{key:'fastSwim',name:'Fast swim',icon:Droplets}].map(({key,name,icon:Icon})=><div className="data-line" key={key}><span><Icon size={15}/>{name}</span><strong>{formatMetric(value(key),key)}</strong></div>)}</section></div>
    <button className="wildlife-toggle panel" onClick={()=>setShowWildlife(!showWildlife)}><Footprints size={17}/><div><strong>Wildlife encounters</strong><span>{wildlifeSpecies.length} wildlife entries · damage, speed and body-hit estimates</span></div><Plus size={17} className={showWildlife?'rotated':''}/></button>
    {showWildlife&&<WildlifeEncounters specimen={specimen} growth={actualGrowth} state={state} onSelect={onSelect}/>}
   </div>}
   {tab==='Movement'&&<div className="panel-stack"><div className="section-heading"><div><h2>Movement profile</h2><p>Movement speeds at the selected growth.</p></div><Footprints size={21} className="mint-text"/></div><div className="movement-grid">{metrics.filter(m=>m.group==='movement').map(m=><section className="panel movement-card" key={m.key}><span>{m.label}</span><strong>{formatMetric(value(m.key),m.key)}</strong></section>)}</div><section className="panel"><div className="panel-heading"><h3>Movement across growth</h3><select aria-label="Chart movement gait" value={metric==='weight'||metric==='bite'?'speed':metric} onChange={e=>setMetric(e.target.value)}><option value="speed">Sprint speed</option>{metrics.filter(m=>m.group==='movement').map(m=><option value={m.key} key={m.key}>{m.label}</option>)}</select></div><GrowthChart specimen={specimen} metric={metric==='weight'||metric==='bite'?'speed':metric} growth={actualGrowth} state={state} onGrowth={setGrowth}/></section></div>}
   {tab==='Survival'&&<Survival specimen={specimen} growth={actualGrowth} state={state}/>}
   {tab==='Capabilities'&&<SpeciesAttacks specimen={specimen} growth={actualGrowth} state={state} bite={value('bite')}/>}
  </motion.div>
 </div>;
}
