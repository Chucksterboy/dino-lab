import { usePageState } from '../lib/navigation';
import { Crosshair, Shield, Swords, Footprints } from 'lucide-react';
import { minimumSampleGrowth, species } from '../data';
import type { Sample, Species, State } from '../data';
import { dietOf, num } from '../lib/ui';
import { biteStrengthMultiplier } from '../lib/calculations';
import { speciesAttacks } from '../lib/species-attacks';
import { ArenaAttackGuide, AttackBleed, attackAmount, BleedingGuide, ClawToggle } from './SpeciesAttacks';
import { healthAfterBleeding, LOCKED_BLEED_FRACTION } from '../lib/bleeding';
import { AgeControl } from './AgeControl';
import { arenaSample, combatEstimate, initialConditions } from '../lib/nativeCombat';
import type { ArenaConditions } from '../lib/nativeCombat';
import { ArenaConditionsPanel } from './ArenaConditionsPanel';
import { DamageForecast } from './DamageForecast';
import { defaultPlan, maxPlanEvents, woundForecast } from '../lib/wound-forecast';
import type { Movement } from '../lib/wound-forecast';
import { SpeciesArtwork } from './SpeciesArtwork';

const combatSpecies=species.filter(s=>s.samples.length);
const dietColours:Record<string,string>={
 Carnivore:'var(--theme-carnivore, #ff9898)',
 Herbivore:'var(--theme-herbivore, #b8ee75)',
 Omnivore:'var(--theme-omnivore, #caa7ff)',
 Wildlife:'var(--theme-muted, #b8c5d5)',
};

type CombatantCardProps={
 specimen:Species;label:'Your'|'Target';prefix:'your'|'target';growth:number;state:State;
 onSpecies:(id:string)=>void;onGrowth:(growth:number)=>void;onState:(state:State)=>void;
 ageMinutes:number;onAgeChange:(minutes:number)=>void;
 health:number;onHealth:(health:number)=>void;opponentWeight?:number|null;
 weight:number|null|undefined;remaining:ReturnType<typeof healthAfterBleeding>;
 maxHp:number|null|undefined;bite:number|null;multiplier:number;conditions:ArenaConditions;onConditions:(conditions:ArenaConditions)=>void;
};

/** Portraits use the same asset resolver and idle animation as the library. */
export function CombatantCard({specimen,label,prefix,growth,state,onSpecies,onGrowth,onState,ageMinutes,onAgeChange,health,onHealth,maxHp,bite,multiplier,conditions,onConditions,weight,remaining,opponentWeight}:CombatantCardProps){
 const wildlife=specimen.kind==='wildlife';
 const minGrowth=minimumSampleGrowth(specimen);
 const heading=prefix==='target'?'Your opponent':wildlife?'Your animal':'Your dinosaur';
 const speciesId=prefix==='your'?'your-species':'target';
 const diet=dietOf(specimen);
 return <section className={`arena-combatant arena-combatant--${prefix}`} aria-labelledby={prefix+'-heading'}>
  <div className="arena-portrait-heading">
   <h2 id={prefix+'-heading'} className="arena-corner-label">{heading}</h2>
   <span className="arena-diet" style={{color:dietColours[diet]}}><span className="dot"/>{diet}</span>
  </div>
  <div className="arena-portrait"><div className="arena-portrait-grid"/><div className="arena-portrait-orbit"/>{wildlife?<div className="wildlife-art"><Footprints size={82}/></div>:<SpeciesArtwork key={specimen.id} specimen={specimen} variant="hero" eager/>}<div className="arena-portrait-floor"/></div>
  <div className="arena-combatant-controls">
   <div className="arena-species-select"><select id={speciesId} aria-label={`${label} species`} value={specimen.id} onChange={e=>onSpecies(e.target.value)}>{combatSpecies.map(s=><option key={s.id} value={s.id}>{s.name}{s.kind==='wildlife'?' (wildlife)':''}</option>)}</select></div>
   <div className="arena-growth">
    <div className="arena-growth-heading">
     {wildlife?<span>Growth</span>:<label htmlFor={`${prefix}-growth`}>Growth</label>}
     <label className="arena-condition"><span>Condition</span><select id={`${prefix}-state`} aria-label={`${label} condition`} value={state} onChange={e=>onState(e.target.value as State)}><option>Prime</option><option>Frail</option></select></label>
    </div>
    {wildlife?<div className="arena-fixed-growth">Fixed at 100%</div>:<div className="arena-growth-inputs"><input type="range" id={`${prefix}-growth`} aria-label={`${label} growth percentage`} min={minGrowth} max="100" step="1" value={growth} onChange={e=>onGrowth(+e.target.value)}/><label className="arena-growth-number"><input key={`${specimen.id}-${growth}`} type="number" aria-label={`${label} exact growth percentage`} min={minGrowth} max="100" step="any" defaultValue={growth} onBlur={e=>{const text=e.currentTarget.value;const next=text.trim()&&Number.isFinite(+text)?boundedGrowth(+text,specimen):growth;e.currentTarget.value=String(next);onGrowth(next);}}/><span>%</span></label></div>}
   </div>
   {!wildlife&&growth===100&&<AgeControl specimen={specimen} state={state} minutes={ageMinutes} onChange={onAgeChange}/>}
   <div className="arena-health"><label className="mutation-health" htmlFor={prefix+'-health'}><span>Starting health <strong>{health}%{maxHp!=null?' · '+num(maxHp*health/100,4)+' HP':''}</strong></span><input id={prefix+'-health'} aria-label={label+' starting health percentage'} type="range" min="1" max="100" value={health} style={{'--health-fill':health+'%'} as React.CSSProperties} onChange={e=>onHealth(+e.target.value)}/></label>
    {!!remaining.damage&&<p className="arena-blood-result"><span>Bleeding costs {num(remaining.damage,4)} HP
      {remaining.percent>0&&` (${num(remaining.damage * LOCKED_BLEED_FRACTION,4)} locked)`}</span>
      <strong aria-label={label+' health after bleeding'}>{num(remaining.hp,4)} HP left</strong></p>}
    {!wildlife&&<label className="checkbox-control arena-fracture" title="A head fracture halves bite force.">
     <input type="checkbox" aria-label={label+' fractured'} checked={conditions.fractured} onChange={e=>onConditions({...conditions,fractured:e.target.checked})}/> Fractured
    </label>}
    <div className="health-damage-summary">
     <span><small>Bite force</small><strong aria-label={label+' bite force'}>{num(bite,4)}</strong></span>
     {!wildlife&&<span title="Bite force lost to low health and fractures, based on in-game tests."><small>Lost to injury</small><strong>{num((1-multiplier)*100,2)}%</strong></span>}
    </div>
   </div>
   <ArenaConditionsPanel side={label} diet={diet} conditions={conditions} change={onConditions} ownWeight={weight} opponentWeight={opponentWeight} healthPercent={remaining.percent}/>
  </div>
 </section>;
}

function boundedGrowth(value:number,s:Species){
 return Math.round(Math.max(minimumSampleGrowth(s),Math.min(100,Number.isFinite(value)?value:75)));
}

function profile(specimen:Species,growth:number,state:State,selected:string,health:number,conditions:ArenaConditions,sample:Sample|undefined,opponent:{specimen:Species;sample?:Sample}){
 const remaining=healthAfterBleeding(sample?.values.hp,health,conditions.bloodLostPercent);
 const multiplier=specimen.kind==='playable'?biteStrengthMultiplier(remaining.percent,conditions.fractured):1;
 const baseBite=sample?.values.bite;
 const bite=baseBite==null?null:baseBite*multiplier;
 const options=remaining.hp===0?[]:speciesAttacks(specimen,growth,bite,state,opponent,sample,conditions.sharpenedClaws);
 const attack=options.find(a=>a.id===selected)??options[0];
 return {options,attack,bite:remaining.hp===0?null:bite,multiplier,remaining,weight:sample?.values.weight,hp:sample?.values.hp??null};
}

const ceratopsians=new Set(['triceratops','diabloceratops']);

function AttackSelector({label,id,options,selected,onSelect,attacker,weight,target,targetHealth,defeated,children}:{
 label:string;id:string;options:ReturnType<typeof profile>['options'];selected?:string;onSelect:(id:string)=>void;
 attacker:Species;weight?:number|null;target:Species;targetHealth:number;defeated:boolean;children?:React.ReactNode;
}){
 const move=options.find(option=>option.id===selected);
 const canReflect=move&&ceratopsians.has(target.id)&&!ceratopsians.has(attacker.id)
  &&!move.bypassCombatMutations&&move.unit==='hit'&&/bite|lunge|crush|pounce/i.test(move.name);
 return <div><label htmlFor={id}>{label}</label><select id={id} disabled={defeated} title="Damage reflects growth, injuries and age, before mutations." value={selected??''} onChange={e=>onSelect(e.target.value)}>
  {options.length?options.map(a=><option key={a.id} value={a.id}>{a.name} · {attackAmount(a)}</option>):<option value="">{defeated?'No health left':'No attack data'}</option>}
 </select>{children}{move&&<><p className="arena-move-summary">{move.summary}</p><AttackBleed move={move} targetHealth={targetHealth}/><ArenaAttackGuide id={attacker.id} move={move} weight={weight}/></>}
 {canReflect&&<p className="arena-blood-hint">{target.name} reflects hits to the head, up to 1× when blocking in a spar.
   {attacker.id==='tyrannosaurus'&&' Tyrannosaurus ignores reflection when entering a spar.'} Estimates assume body hits.</p>}
 </div>;
}

type CombatArenaProps={specimen?:Species;growth?:number;state?:State};
const countLabels={hit:'Hits',tick:'Ticks',impact:'Impacts'};

function defeatCount(direct:number|null, result:ReturnType<typeof woundForecast>){
 const combined=result?.hitsWithBleed;
 return <><strong>{num(combined ?? direct,0)}</strong>
  {direct!=null && direct>0 && <small className="combat-baseline">{combined==null || (combined===direct && !result?.bleed)?'Direct damage only':
   combined===direct?'Same count with direct damage alone':'With bleeding · '+num(direct,0)+' with direct damage alone'}</small>}
 </>;
}

export function CombatArena({specimen:initialSpecimen=combatSpecies[0],growth:initialGrowth=75,state:initialState='Prime'}:CombatArenaProps={}){
 const [yourId,setYourId]=usePageState('yourId', initialSpecimen.id),[growth,setGrowth]=usePageState('growth', boundedGrowth(initialGrowth,initialSpecimen)),[state,setState]=usePageState<State>('state', initialState);
 const [targetId,setTargetId]=usePageState('targetId', 'triceratops'),[targetGrowth,setTargetGrowth]=usePageState('targetGrowth', 75),[targetState,setTargetState]=usePageState<State>('targetState', 'Prime');
 const [attackId,setAttackId]=usePageState('attackId', 'bite'),[incomingId,setIncomingId]=usePageState('incomingId', 'bite');
 const [yourHealth,setYourHealth]=usePageState('yourHealth', 100),[targetHealth,setTargetHealth]=usePageState('targetHealth', 100);
 const [yourAge,setYourAge]=usePageState('yourAge', 0),[targetAge,setTargetAge]=usePageState('targetAge', 0);
 const [yourConditions,setYourConditions]=usePageState('yourConditions', initialConditions),[targetConditions,setTargetConditions]=usePageState('targetConditions', initialConditions);
 const [plan,setPlan]=usePageState('plan', defaultPlan);
 const [yourMovement,setYourMovement]=usePageState<Movement>('yourMovement', 'Trotting'),[targetMovement,setTargetMovement]=usePageState<Movement>('targetMovement', 'Trotting');
 const specimen=combatSpecies.find(s=>s.id===yourId)??initialSpecimen,target=combatSpecies.find(s=>s.id===targetId)??combatSpecies[0];
 const yourSample=arenaSample(specimen,growth,state,yourAge),targetSample=arenaSample(target,targetGrowth,targetState,targetAge);
 const yours=profile(specimen,growth,state,attackId,yourHealth,yourConditions,yourSample,{specimen:target,sample:targetSample});
 const theirs=profile(target,targetGrowth,targetState,incomingId,targetHealth,targetConditions,targetSample,{specimen,sample:yourSample});
 const changeSpecies=(id:string,yours:boolean)=>{
  const next=combatSpecies.find(s=>s.id===id);if(!next)return;
  const g=next.kind==='wildlife'?100:boundedGrowth(yours?growth:targetGrowth,next);
  if(yours)setYourMovement('Trotting');else setTargetMovement('Trotting');
  if(yours){setYourId(id);setGrowth(g);setYourAge(0);setAttackId('bite');setYourHealth(100);setYourConditions(initialConditions());}
  else {setTargetId(id);setTargetGrowth(g);setTargetAge(0);setIncomingId('bite');setTargetHealth(100);setTargetConditions(initialConditions());}
 };
 const actor={conditions:yourConditions,diet:dietOf(specimen),weight:yours.weight};
 const opponent={conditions:targetConditions,diet:dietOf(target),weight:theirs.weight};
 const outgoing=combatEstimate(yours.attack?.damage,actor,opponent,theirs.hp,theirs.remaining.percent,yours.attack?.bypassCombatMutations);
 const incoming=combatEstimate(theirs.attack?.damage,opponent,actor,yours.hp,yours.remaining.percent,theirs.attack?.bypassCombatMutations);
 const toTarget=woundForecast({move:yours.attack,attacker:actor,target:opponent,maxHp:theirs.hp,
  healthPercent:theirs.remaining.percent,movement:targetMovement,plan});
 const toYou=woundForecast({move:theirs.attack,attacker:opponent,target:actor,maxHp:yours.hp,
  healthPercent:yours.remaining.percent,movement:yourMovement,plan});
 const yourUnit=yours.attack?.unit??'hit', theirUnit=theirs.attack?.unit??'hit';
 return <div className="full-page combat-arena"><header className="page-header arena-header"><h1>Combat Arena</h1></header>
  <div className="arena-combatants"><CombatantCard specimen={specimen} label="Your" prefix="your" growth={growth} state={state} onSpecies={id=>changeSpecies(id,true)}
    ageMinutes={yourAge} onAgeChange={setYourAge} weight={yours.weight} remaining={yours.remaining}
    onGrowth={n=>{const g=boundedGrowth(n,specimen);if(g!==growth)setYourAge(0);setGrowth(g);}}
    onState={next=>{setState(next);setYourAge(0);}} health={yourHealth} onHealth={setYourHealth} maxHp={yours.hp} opponentWeight={theirs.weight} bite={yours.bite} multiplier={yours.multiplier} conditions={yourConditions} onConditions={setYourConditions}/>
   <div className="arena-versus" aria-hidden="true"><Swords size={20}/></div>
   <CombatantCard specimen={target} label="Target" prefix="target" growth={targetGrowth} state={targetState} onSpecies={id=>changeSpecies(id,false)}
    ageMinutes={targetAge} onAgeChange={setTargetAge} weight={theirs.weight} remaining={theirs.remaining}
    onGrowth={n=>{const g=boundedGrowth(n,target);if(g!==targetGrowth)setTargetAge(0);setTargetGrowth(g);}}
    onState={next=>{setTargetState(next);setTargetAge(0);}} health={targetHealth} onHealth={setTargetHealth} maxHp={theirs.hp} opponentWeight={yours.weight} bite={theirs.bite} multiplier={theirs.multiplier} conditions={targetConditions} onConditions={setTargetConditions}/></div>
  <section className="panel combat-panel">
   <h2>Attack analysis</h2>
   <BleedingGuide/>
   {(yourAge>0||targetAge>0)&&<p className="arena-mutation-note">Damage accounts for attack power and the opponent’s defense at the selected age.</p>}
   {(outgoing.modeled||incoming.modeled)&&<p className="arena-mutation-note">The menus show damage before mutations. The results include their effects.</p>}
   <div className="arena-attack-selectors">
    <AttackSelector label="Your attack" id="attack" weight={yours.weight} options={yours.options} selected={yours.attack?.id} onSelect={setAttackId} attacker={specimen} target={target} targetHealth={theirs.remaining.percent} defeated={yours.remaining.hp===0}>
      <ClawToggle label="Your sharpened claws" attacks={yours.options} checked={yourConditions.sharpenedClaws}
        onChange={sharpenedClaws=>setYourConditions({...yourConditions,sharpenedClaws})}/>
    </AttackSelector>
    <AttackSelector label="Their attack" id="incoming-attack" weight={theirs.weight} options={theirs.options} selected={theirs.attack?.id} onSelect={setIncomingId} attacker={target} target={specimen} targetHealth={yours.remaining.percent} defeated={theirs.remaining.hp===0}>
      <ClawToggle label="Target sharpened claws" attacks={theirs.options} checked={targetConditions.sharpenedClaws}
        onChange={sharpenedClaws=>setTargetConditions({...targetConditions,sharpenedClaws})}/>
    </AttackSelector>
   </div>
   <div className="arena-forecast-plan">
    <h3>Estimated damage</h3>
    <label>Attacks <select aria-label="Attack count" value={plan.count} onChange={e=>setPlan({...plan,count:+e.target.value})}>
     {Array.from({length:maxPlanEvents},(_,i)=><option key={i+1}>{i+1}</option>)}
    </select></label>
    <label>Time between attacks <select aria-label="Seconds between attacks" value={plan.interval} onChange={e=>setPlan({...plan,interval:+e.target.value})}>
     {[1,2,3,4,5,6,7,8,9,10,15,20,25,30].map(n=><option key={n} value={n}>{n}s</option>)}
    </select></label>
   </div>
   <div className="arena-forecast-grid">
    <DamageForecast side="Target" name={yourId===targetId?'your opponent':target.name} count={plan.count} unit={yourUnit} result={toTarget}
      movement={targetMovement} onMovement={setTargetMovement}/>
    <DamageForecast side="Your" name={yourId===targetId?'you':specimen.name} count={plan.count} unit={theirUnit} result={toYou}
      movement={yourMovement} onMovement={setYourMovement}/>
   </div>
   <p className="arena-damage-scope">Each side attacks separately. Estimates assume successful body hits and bleed rolls, steady movement and no healing. Each tick or impact counts as one attack.</p>
   <div className="combat-results">
    <div><Crosshair size={21}/><span>{outgoing.modeled ? 'Your first ' : 'Your damage per '}{yourUnit}</span><strong>{num(outgoing.first,4)}</strong></div>
    <div><Swords size={21}/><span>{countLabels[yourUnit]} to defeat {target.name}</span>{defeatCount(outgoing.events,toTarget)}</div>
    <div><Shield size={21}/><span>{countLabels[theirUnit]} to defeat you</span>{defeatCount(incoming.events,toYou)}
     <small>{incoming.modeled ? 'Their first ' : 'Their damage per '}{theirUnit} {num(incoming.first,4)}{incoming.first!=null&&' HP'}</small>
    </div>
   </div>
   <p className="arena-damage-scope">Counts with bleeding include the time it takes for the last wounds to stop bleeding. Adjust food, water and stamina under Mutations and bleeding.</p>
  </section></div>;
}
