import test from 'node:test';
import assert from 'node:assert/strict';
import { Children, createElement, isValidElement } from 'react';
import type { ChangeEvent, ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CombatArena, CombatantCard } from '../src/components/CombatArena.tsx';
import { ArenaConditionsPanel } from '../src/components/ArenaConditionsPanel.tsx';
import { DamageForecast } from '../src/components/DamageForecast.tsx';
import { AgeControl } from '../src/components/AgeControl.tsx';
import { ageTimeline, agedSample } from '../src/lib/aging.ts';
import { getSample, getSpecies, playableSpecies } from '../src/data/index.ts';
import { artFor } from '../src/lib/ui.ts';
import { speciesAttacks } from '../src/lib/species-attacks.ts';
import { SpeciesAttacks, attackAmount, ClawToggle } from '../src/components/SpeciesAttacks.tsx';
import sharpening from '../src/data/raw/native-claw-sharpening.json';
import effectsCapture from '../src/data/raw/native-attack-effects.json';
import { dataset } from '../src/data/index.ts';
import inputs from '../src/data/raw/native-combat-inputs.json';
import scentRanges from '../src/data/raw/native-scent.json';
import { attackInputs, combatAbilities } from '../src/lib/species-capabilities.ts';

type Action={aria?:string;id?:string;value?:string;checked?:boolean;blur?:boolean;normalized?:string};
type ArenaProps=Parameters<typeof CombatArena>[0];

// Exercise the real selection handlers and their React state updates. The
// portrait, health and species children are stateless control components.
function renderArena(actions:Action[]=[],props:ArenaProps={}){
 let step=0;
 function find(element:ReactElement,action:Action):ReactElement<Record<string,unknown>>|undefined{
  const elementProps=element.props as Record<string,unknown>;
  if(action.aria&&elementProps['aria-label']===action.aria||action.id&&elementProps.id===action.id)return element as ReactElement<Record<string,unknown>>;
  let nested:ReactElement|undefined;
  if(element.type===CombatantCard)nested=CombatantCard(element.props as Parameters<typeof CombatantCard>[0]);
  if(element.type===ClawToggle)nested=ClawToggle(element.props as Parameters<typeof ClawToggle>[0])??undefined;
  if(element.type===ArenaConditionsPanel)nested=ArenaConditionsPanel(element.props as Parameters<typeof ArenaConditionsPanel>[0]);
  if(element.type===DamageForecast)nested=DamageForecast(element.props as Parameters<typeof DamageForecast>[0]);
  if(element.type===AgeControl)nested=AgeControl(element.props as Parameters<typeof AgeControl>[0])??undefined;
  if(nested){const found=find(nested,action);if(found)return found;}
  for(const child of Children.toArray(elementProps.children as ReactNode))if(isValidElement(child)){
   const found=find(child,action);if(found)return found;
  }
  return undefined;
 }
 function Probe(){
  const tree=CombatArena(props);
  if(step<actions.length){
   const action=actions[step++],control=find(tree,action);
   assert.ok(control,`Actual arena control exists: ${action.aria??action.id}`);
   if(action.blur){
    assert.equal(control.props.onChange,undefined,'exact entry waits for blur so an unfinished number cannot be clamped per keystroke');
    const currentTarget={value:action.value??''};
    (control.props.onBlur as (event:{currentTarget:{value:string}})=>void)({currentTarget});
    if(action.normalized!==undefined)assert.equal(currentTarget.value,action.normalized,'blur also normalizes the displayed input');
   }else if (typeof control.props.onSelect === 'function') control.props.onSelect(action.value); else (control.props.onChange as (event:ChangeEvent<HTMLInputElement|HTMLSelectElement>)=>void)({target:{value:action.value,checked:action.checked}} as ChangeEvent<HTMLInputElement|HTMLSelectElement>);
  }
  return tree;
 }
 const markup=renderToStaticMarkup(createElement(Probe));
 assert.equal(step,actions.length,'all requested control handlers ran');
 return markup;
}

function input(markup:string,label:string){
 const tag=[...markup.matchAll(/<input\b[^>]*>/g)].map(match=>match[0]).find(tag=>tag.includes(`aria-label="${label}"`));
 assert.ok(tag,`${label} input exists`);return tag;
}
function selected(markup:string,label:string){
 const select=[...markup.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)].find(match=>match[1].includes(`aria-label="${label}"`));
 assert.ok(select,`${label} select exists`);
 const option=select[2].match(/<option\b([^>]*\bselected=""[^>]*)>([^<]+)<\/option>/);
 assert.ok(option,`${label} has a selected option`);
 return option[1].match(/\bvalue="([^"]*)"/)?.[1]??option[2];
}
function reading(markup:string,label:string){
 const value=markup.match(new RegExp(`<strong\\b[^>]*aria-label="${label}"[^>]*>([^<]+)<\\/strong>`))?.[1];
 assert.ok(value,`${label} reading exists`);return Number(value.replaceAll(',',''));
}
const number=(value:string|undefined)=>Number(value?.replaceAll(',',''));
const yourDamage=(markup:string)=>number(markup.match(/Your damage per (?:hit|tick|impact)<\/span><strong[^>]*>([^<]+)<\/strong>/)?.[1]);
const theirDamage=(markup:string)=>number(markup.match(/Their damage per (?:hit|tick|impact) ([\d.,]+)/)?.[1]);

test('Baryonyx stance, sharpening and all eight damage choices match the installed build',()=>{
 const bary=getSpecies('baryonyx')!;
 const moves=speciesAttacks(bary,75,getSample(bary,75,'Prime')!.values.bite!);
 assert.deepEqual(Object.fromEntries(moves.map(move=>[move.name,move.damage])),{
  Bite:150,'Directional bite':175,'Swimming bite':200,'Underwater strike':200,'Defensive strike':225,
  'Defensive counter':175,'Defensive lunge':300,'Water lunge':300,
 });
 const guide=renderToStaticMarkup(createElement(SpeciesAttacks,{specimen:bary,growth:75,state:'Prime',bite:150}));
 assert.match(guide,/Space on land/);
 assert.match(guide,/Sharpen claws/);
 assert.match(guide,/redwood, a kapok/);
 assert.equal(sharpening.build,dataset.buildId);
 assert.ok(inputs.species.baryonyx.PrimaryAttackB.includes(sharpening.ability));
 assert.match(guide,/Time to sharpen<\/dt><dd>10 s/);
 assert.match(guide,/Time to dull<\/dt><dd>60 min/);
 assert.match(guide,/Sharpened claws/);
 assert.doesNotMatch(guide,/Spearing strike|Ambush sprint/);
 const water=moves.find(m=>m.name==='Water lunge')!,strike=moves.find(m=>m.name==='Defensive strike')!;
 assert.equal(water.bleed?.multiplier,2.5);
 assert.equal(strike.bleed?.multiplier,3);
 assert.equal(moves.find(m=>m.name==='Defensive counter')?.bleed?.chance,0);
 assert.equal(moves.find(m=>m.name==='Defensive lunge')?.bleed?.multiplier,5);
 assert.equal(moves.find(m=>m.name==='Swimming bite')?.bleed?.multiplier,5);
 assert.deepEqual(moves.find(m=>m.name==='Swimming bite')?.abilities,['GA_DirectionalBaryonyxBiteSwimming']);
 assert.deepEqual(moves.find(m=>m.name==='Underwater strike')?.abilities,['GA_DirectionalBaryonyxBiteUnderwater']);
 assert.equal(inputs.cooldowns.GA_Bite_Baryonyx,0.75);
 assert.equal(inputs.cooldowns.GA_BaryonyxDefensiveLunge,1.5);
 const both=renderArena([{aria:'Your species',value:bary.id},{aria:'Target species',value:bary.id},
  {id:'attack',value:water.id},{id:'incoming-attack',value:strike.id}]);
 assert.equal(yourDamage(both),300);
 assert.equal(theirDamage(both),225);
 assert.match(both,/without pinning/);
 assert.deepEqual(speciesAttacks(getSpecies('carnotaurus')!,75,150).filter(m=>m.name.includes('charge')).map(m=>m.damage),[175,125]);
 assert.equal(speciesAttacks(getSpecies('pteranodon')!,75,20).find(m=>m.name==='Evasive strike')?.damage,30);
});

test('sharpening boosts only the underwater claw hit and leaves wounds and other species unchanged',()=>{
 for(const specimen of playableSpecies) for(const state of ['Prime','Frail'] as const) for(const growth of [25,75,88,100]){
  const sample=getSample(specimen,growth,state)!;
  const dull=speciesAttacks(specimen,growth,sample.values.bite!,state,undefined,sample,false);
  const sharp=speciesAttacks(specimen,growth,sample.values.bite!,state,undefined,sample,true);
  assert.deepEqual(dull.map(a=>a.id),sharp.map(a=>a.id));
  for(const [i,attack] of sharp.entries()){
   const base=dull[i];
   if(specimen.id!=='baryonyx'||attack.id!==sharpening.ability){
    assert.equal(attack.clawDamage,undefined);
    assert.deepEqual(attack,base);
    continue;
   }
   assert.equal(attack.damage,base.damage*1.25);
   assert.deepEqual(attack.clawDamage,{normal:base.damage,sharpened:attack.damage});
   assert.equal(attack.biteRatio,base.biteRatio!*1.25);
   assert.deepEqual(attack.bleed,base.bleed);
   assert.equal(attack.bleed?.multiplier,5);
  }
 }
});

test('arena sharpening is independent per fighter and resets on species change',()=>{
 const both=[{aria:'Your species',value:'baryonyx'},{aria:'Target species',value:'baryonyx'},
  {id:'attack',value:sharpening.ability},{id:'incoming-attack',value:sharpening.ability}];
 const on={aria:'Your sharpened claws',checked:true};
 assert.equal(yourDamage(renderArena(both)),200);
 const solo=renderArena([...both,on]);
 assert.equal(yourDamage(solo),250);
 assert.equal(theirDamage(solo),200);
 assert.equal(reading(solo,'Your bite force'),150);
 assert.match(solo,/Hits to defeat Baryonyx<\/span><strong>5<\/strong>.*?7 with direct damage alone/);
 const opposite=renderArena([...both,on,{aria:'Target sharpened claws',checked:true},{...on,checked:false}]);
 assert.equal(yourDamage(opposite),200);
 assert.equal(theirDamage(opposite),250);
 const injured=renderArena([...both,on,{aria:'Your fractured',checked:true},{aria:'Your starting health percentage',value:'10'}]);
 assert.equal(yourDamage(injured),62.5);
 const reset=renderArena([...both,on,{aria:'Your species',value:'allosaurus'},{aria:'Your species',value:'baryonyx'},both[2]]);
 assert.equal(yourDamage(reset),200);
 assert.doesNotMatch(input(reset,'Your sharpened claws'),/checked/);
 assert.doesNotMatch(renderArena(),/Sharpened claws/i);
});

test('a sharpened strike uses growth, aging, target defense and combat mutations once',()=>{
 const combo=[{aria:'Your species',value:'baryonyx'},{aria:'Your growth percentage',value:'100'},
  {id:'attack',value:sharpening.ability},{aria:'Your sharpened claws',checked:true}];
 assert.equal(yourDamage(renderArena(combo)),275);
 assert.equal(yourDamage(renderArena([...combo,{aria:'Your condition',value:'Frail'}])),250);
 const end=(id:string)=>String(Math.round(ageTimeline(getSpecies(id)!,'Prime')!.end*60));
 const aged=[...combo,{aria:'Target growth percentage',value:'100'},{aria:'Baryonyx time at full growth',value:end('baryonyx')},
   {aria:'Triceratops time at full growth',value:end('triceratops')}];
 assert.equal(yourDamage(renderArena(aged)),287.375);
 const prey=renderArena([...combo,{aria:'Your Accelerated Prey Drive',value:'1'},{aria:'Target starting health percentage',value:'20'}]);
 assert.match(prey,/Your first hit<\/span><strong>302.5<\/strong>/);
});

test('blood loss applies once to either fighter and affects injury, hit counts and Prey Drive independently of Hemomania',()=>{
 const lost={aria:'Target additional blood loss percentage',value:'100'};
 const full=renderArena([lost]);
 assert.match(full,/Bleeding costs 3,135 HP/);
 assert.match(full,/6,365 HP left/);
 assert.match(full,/2× stamina cost/);
 assert.match(full,/Hits to defeat Triceratops<\/span><strong>54<\/strong>/);
 assert.equal(theirDamage(full),900);
 const low=[{aria:'Target starting health percentage',value:'68'},lost];
 const result=renderArena([...low,{aria:'Your Accelerated Prey Drive',value:'1'},{aria:'Your Hemomania',value:'1'}]);
 assert.match(result,/Your first hit<\/span><strong>132<\/strong>/);
 assert.equal(reading(result,'Target bite force'),731.25);
 assert.match(result,/18.75% more/);
 const self=renderArena([{aria:'Your additional blood loss percentage',value:'100'},{aria:'Your starting health percentage',value:'43'}]);
 assert.equal(reading(self,'Your bite force'),60);
 assert.equal(theirDamage(self),900);
 const gone=renderArena([lost,{aria:'Target starting health percentage',value:'33'}]);
 assert.match(gone,/Hits to defeat Triceratops<\/span><strong>0<\/strong>/);
 assert.match(gone,/No health left/);
 const fresh=renderArena([lost,{aria:'Target species',value:'baryonyx'}]);
 assert.match(input(fresh,lost.aria),/value="0"/);
 assert.doesNotMatch(fresh,/health after bleeding/);
});

test('both arena sides use juvenile stats before Prime, including newborn Omni HP and young Dilo attacks',()=>{
 for(const side of ['Your','Target']){
  const damage=side==='Your'?yourDamage:theirDamage;
  const young=[{aria:side+' species',value:'dilophosaurus'}];
  for(const growth of [2,10,21,74,75,100]){
   const markup=renderArena([...young,{aria:side+' growth percentage',value:String(growth)}]);
   const sample=getSample('dilophosaurus',growth,growth<75?'Frail':'Prime')!;
   assert.ok(Math.abs(damage(markup)-sample.values.bite!)<0.0001);
   assert.equal(reading(markup,side+' bite force'),damage(markup));
   assert.doesNotMatch(markup,/No attack data/);
  }
  const omni=renderArena([{aria:side+' species',value:'omniraptor'},
    {aria:side+' growth percentage',value:'0'},{aria:side+' additional blood loss percentage',value:'100'}]);
  assert.match(omni,/Bleeding costs 0.1749 HP/);
  assert.match(omni,/0.3551 HP left/);
  assert.ok(damage(omni)>0);
 }
});

test('locked health is part of the loss and wound strength follows the recipient without inflating direct HP damage',()=>{
 const setup=[{aria:'Your species',value:'omniraptor'},{id:'attack',value:'omniraptor-damage-bite-latch-secondary'},
  {aria:'Target starting health percentage',value:'63'},{aria:'Target additional blood loss percentage',value:'100'}];
 const markup=renderArena(setup);
 assert.match(markup,/Bleeding costs 3,135 HP \(1,567.5 locked\)/);
 assert.match(markup,/2,850 HP left/);
 assert.match(markup,/Wound strength <b>5×<\/b>.*At 30% health <b>6.25×/);
 assert.equal(yourDamage(markup),10);
 assert.match(markup,/Hits to defeat Triceratops<\/span><strong>285<\/strong>/);
 const noBleed=renderArena([...setup,{id:'attack',value:'omniraptor-damage-bite-latch-primary'}]);
 assert.doesNotMatch(noBleed,/At 30% health/);
 const reverse=renderArena([{aria:'Target species',value:'omniraptor'},
  {id:'incoming-attack',value:'omniraptor-damage-bite-latch-secondary'},{aria:'Your starting health percentage',value:'5'}]);
 assert.match(reverse,/At 5% health <b>7.5×/);
 assert.equal(theirDamage(reverse),10);
});

test('Herrerasaurus drop uses the equipped bite and its own falling wound strength',()=>{
 const herrera=getSpecies('herrerasaurus')!;
 const options=speciesAttacks(herrera,75,getSample(herrera,75,'Prime')!.values.bite!);
 const drops=options.filter(m=>m.id.includes('drop'));
 assert.equal(drops.length,2);
 assert.equal(options.find(m=>m.id==='bite')?.bleed?.multiplier,1);
 for(const move of drops){
  assert.deepEqual(move.abilities,['GA_Bite_Herrerasaurus']);
  assert.equal(move.bleed?.multiplier,3);
  assert.equal(attackInputs(herrera.id,move).control,'LMB');
 }
});

test('aging affects attack, defense and max health once on each side and resets when a selection changes',()=>{
 const attacker=getSpecies('baryonyx')!,target=getSpecies('triceratops')!;
 const end=(s:typeof attacker)=>String(Math.round(ageTimeline(s,'Prime')!.end*60));
 const both=[{aria:'Your species',value:attacker.id},{aria:'Your growth percentage',value:'100'},
  {aria:'Target growth percentage',value:'100'},{aria:'Baryonyx time at full growth',value:end(attacker)},
  {aria:'Triceratops time at full growth',value:end(target)}];
 const aged=renderArena(both);
 const own=getSample(attacker,100,'Prime')!,enemy=getSample(target,100,'Prime')!;
 assert.ok(Math.abs(yourDamage(aged)-own.values.bite!*.95*1.1)<.0001);
 assert.ok(Math.abs(theirDamage(aged)-enemy.values.bite!*.95*1.1)<.0001);
 const blood=renderArena([...both,{aria:'Target additional blood loss percentage',value:'100'}]);
 assert.match(blood,/7,537.5 HP left/); // 12,500 × 0.90 aged maximum × 0.67
 const reset=renderArena([...both,{aria:'Target condition',value:'Frail'},{aria:'Your growth percentage',value:'99'},{aria:'Your growth percentage',value:'100'}]);
 assert.equal(yourDamage(reset),own.values.bite);
 assert.match(input(reset,'Triceratops time at full growth'),/value="0"/);
 assert.match(input(reset,'Baryonyx time at full growth'),/value="0"/);
 const troodon=getSpecies('troodon')!, sample=agedSample(troodon,getSample(troodon,100,'Prime')!,1e6);
 const other=agedSample(target,enemy,1e6);
 const pounce=speciesAttacks(troodon,100,sample.values.bite!,'Prime',{specimen:target,sample:other},sample).find(m=>m.id==='venom-pounce-3')!;
 assert.ok(Math.abs(pounce.damage-100*sample.attackPower!*1.1)<.00001);
});

test('Omniraptor held latch bites use different direct damage and bleed settings on either side',()=>{
 const omni=getSpecies('omniraptor')!;
 const list=speciesAttacks(omni,75,getSample(omni,75,'Prime')!.values.bite!);
 const primary=list.find(a=>a.name.includes('hold LMB'))!,secondary=list.find(a=>a.name.includes('hold RMB'))!;
 assert.deepEqual([primary.damage,primary.bleed?.chance,secondary.damage,secondary.bleed?.chance,secondary.bleed?.multiplier],[15,0,10,1,5]);
 assert.deepEqual(list.filter(a=>a.unit==='tick').map(a=>a.damage).sort((a,b)=>a!-b!),[5,35]);
 const actions=[{aria:'Your species',value:omni.id},{aria:'Target species',value:omni.id},{id:'attack',value:primary.id},{id:'incoming-attack',value:secondary.id}];
 const normal=renderArena(actions);
 assert.equal(yourDamage(normal),15);
 assert.match(normal,/Wound strength <b>5×/);
 assert.equal(theirDamage(normal),10);
 assert.match(normal,/Base bleed chance <b>0%/);
 assert.match(normal,/Base bleed chance <b>100%/);
 assert.match(normal,/Hits to defeat you<\/span><strong>27<\/strong>/);
 assert.ok(normal.includes(Math.ceil(getSample(omni,75)!.values.hp!/10)+' with direct damage alone'));
 assert.match(normal,/Hits to defeat Omniraptor<\/span><strong>27<\/strong>/);
 assert.match(normal,/This attack doesn’t cause bleeding/);
 const reversed=renderArena([...actions,{id:'attack',value:secondary.id},{id:'incoming-attack',value:primary.id},{aria:'Your fractured',checked:true},{aria:'Your starting health percentage',value:'40'}]);
 assert.equal(yourDamage(reversed),4.375);
 assert.equal(theirDamage(reversed),15);
 const guide=renderToStaticMarkup(createElement(SpeciesAttacks,{specimen:omni,growth:75,state:'Prime',bite:65}));
 for(const a of [primary,secondary])assert.ok(guide.includes(a.name)&&guide.includes(attackAmount(a)));
});

test('library and arena offer only confirmed damage for every playable species',()=>{
 assert.equal(effectsCapture.build,dataset.buildId);
 for(const specimen of playableSpecies){
  const bite=getSample(specimen,75,'Prime')!.values.bite!;
  const options=speciesAttacks(specimen,75,bite);
  assert.equal(options[0].damage,bite);
  assert.equal(new Set(options.map(o=>o.id)).size,options.length,specimen.name);
  const guide=renderToStaticMarkup(createElement(SpeciesAttacks,{specimen,growth:75,state:'Prime',bite}));
  const outgoing=renderArena([{aria:'Your species',value:specimen.id}]);
  const incoming=renderArena([{aria:'Target species',value:specimen.id}]);
  assert.doesNotMatch(guide,/unconfirmed|Game files ·|GA_|Damage\.Bite/i);
  assert.doesNotMatch(outgoing+incoming,/damage unconfirmed|>Sparring flip ·/i);
  assert.equal((guide.match(/data-move-type="damage"/g)??[]).length,options.length);
  for(const move of options){
   assert.ok(guide.includes(attackAmount(move)),move.name);
   for(const [id,markup] of [['attack',outgoing],['incoming-attack',incoming]]){
    const select=markup.match(new RegExp('<select id="'+id+'"[^>]*>([\\s\\S]*?)</select>'))![1];
    assert.ok(select.includes('value="'+move.id+'"'),specimen.id+' '+move.id);
   }
   assert.ok(Number.isFinite(move.damage),move.name);
  }
 }
 const carno=getSpecies('carnotaurus')!;
 const estimates=speciesAttacks(carno,75,100);
 assert.ok(!estimates.some(a=>a.id==='GA_ChargeHeadbutt'));
 assert.equal(estimates.find(a=>a.id==='bite')!.bleed?.multiplier,.75);
 assert.deepEqual(speciesAttacks(getSpecies('gallimimus')!,75,null),[]);
});

test('each playable species has its own combat abilities inside its capabilities guide',()=>{
 assert.equal(inputs.build,dataset.buildId);
 assert.deepEqual(Object.keys(inputs.species).sort(),playableSpecies.map(s=>s.id).sort());
 for(const specimen of playableSpecies){
  const abilities=combatAbilities(specimen,75,'Prime');
  assert.ok(abilities.some(a=>a.name==='Buck off a pouncer'),specimen.name);
  assert.equal(new Set(abilities.map(a=>a.name)).size,abilities.length);
  const html=renderToStaticMarkup(createElement(SpeciesAttacks,{specimen,growth:75,state:'Prime',bite:100}));
  assert.ok(html.includes('aria-label="'+specimen.name+' capabilities"'));
  assert.equal((html.match(/class="species-attack-grid"/g)??[]).length,1);
  for(const ability of abilities) assert.ok(html.includes(ability.name),specimen.name+' '+ability.name);
  assert.doesNotMatch(html,/>Utilities<|>Nesting<|>Feeding</);
  assert.equal(abilities.some(a=>a.name==='Ambush sprint'),specimen.id==='tyrannosaurus');
  assert.equal(abilities.some(a=>a.name==='Sparring stance'),['diabloceratops','triceratops'].includes(specimen.id));
 }
});

test('Scent extends only the Ceratosaurus carcass and Oviraptor nest searches',()=>{
 assert.equal(scentRanges.build,dataset.buildId);
 for(const specimen of playableSpecies){
  const target=specimen.id==='ceratosaurus'?'Carcasses':specimen.id==='oviraptor'?'Nests':undefined;
  const scent=combatAbilities(specimen,75,'Prime').find(a=>a.name==='Scent')!;
  const facts=Object.fromEntries(scent.facts!.map(f=>[f.label,f.value]));
  assert.equal(facts['Full range after'],'10 s');
  assert.equal(facts['Scents linger for'],'20 s');
  if(target){
   assert.equal(facts[target+' while still'],'1,200 m');
   assert.equal(facts[target+' while moving'],'450 m');
   assert.match(scent.summary,/3×.*400 m.*150 m/);
  }else{
   assert.equal(facts['Standing still'],'400 m',specimen.name);
   assert.equal(facts.Moving,'150 m',specimen.name);
  }
  assert.match(scent.details!.paragraphs[0],/20 m.*15 m/,specimen.name);
 }
});

test('Rex ambush unlock, subadult multiplier, adult boundary, and elder condition follow its game data',()=>{
 const rex=getSpecies('tyrannosaurus')!;
 function facts(growth:number, state:'Prime'|'Frail'){
  const ability=combatAbilities(rex,growth,state).find(a=>a.name==='Ambush sprint')!;
  assert.match(ability.control!,/Space/);
  assert.match(ability.summary,/15 seconds/);
  return Object.fromEntries(ability.facts!.map(f=>[f.label,f.value]));
 }
 assert.equal(facts(49,'Prime')['Unlocks at'],'50% growth');
 assert.equal(facts(49,'Prime')['Ambush sprint'],undefined);
 for(const growth of [50,74,75,100]){
  for(const state of ['Prime','Frail'] as const){
   const sample=getSample(rex,growth,state)!;
   const values=facts(growth,state);
   assert.equal(parseFloat(values['Ambush sprint']),Number((sample.values.speed!*(growth<75?1.3:1.2)).toFixed(2)));
   assert.equal(parseFloat(values['Activate above']),Number((sample.values.trot!*1.1).toFixed(2)));
   assert.equal(values['Base cooldown'],'90 s');
  }
 }
 assert.equal(facts(100,'Prime')['Ambush sprint'],'37.8 km/h');
 assert.equal(facts(100,'Frail')['Ambush sprint'],'37.8 km/h');
 assert.ok(!speciesAttacks(rex,75,100).some(m=>m.name==='Ambush sprint'));
});

test('special moves show their own measured values and shared moves use inherited cooldowns',()=>{
 function find(id:string,name:string,growth=75,state:'Prime'|'Frail'='Prime'){
  return combatAbilities(getSpecies(id)!,growth,state).find(a=>a.name===name)!;
 }
 for(const state of ['Prime','Frail'] as const){
  for(const growth of [25,75,100]){
   const power=getSample('pachycephalosaurus',growth,state)!.attackPower!;
   const ram=find('pachycephalosaurus','Ramming headbutt',growth,state);
   assert.equal(parseFloat(ram.facts!.find(f=>f.label==='Tap impact')!.value),Number((75*power).toFixed(2)));
   assert.equal(parseFloat(ram.facts!.find(f=>f.label==='Held impact')!.value),Number((125*power).toFixed(2)));
   assert.ok(ram.facts!.some(f=>f.value==='1.6 s'));
  }
 }
 assert.ok(find('gallimimus','Mobilize').facts!.some(f=>f.label==='Base sprint bonus' && f.value==='+14.4 km/h'));
 assert.ok(find('ceratosaurus','Carcass defense').facts!.some(f=>f.value==='25% or 50%'));
 assert.ok(find('allosaurus','Buck off a pouncer').facts!.some(f=>f.value==='1.5 s'));
});

test('Troodon pounce uses the target’s stage before contact and has a separate pinned tick',()=>{
 const troodon=getSpecies('troodon')!;
 const options=speciesAttacks(troodon,75,15);
 assert.equal(options.find(a=>a.unit==='tick')?.damage,3.5);
 for(const [stage,damage] of [25,37.5,50,100].entries()){
  const id='venom-pounce-'+stage;
  const outgoing=renderArena([{aria:'Your species',value:'troodon'},{id:'attack',value:id}]);
  assert.equal(yourDamage(outgoing),damage);
  assert.match(outgoing,new RegExp('Hits to defeat Triceratops</span><strong>'+Math.ceil(9500/damage)+'</strong>'));
  const incoming=renderArena([{aria:'Target species',value:'troodon'},{id:'incoming-attack',value:id}]);
  assert.equal(theirDamage(incoming),damage);
 }
 const changed=renderArena([{aria:'Your species',value:'troodon'},{id:'attack',value:'venom-pounce-3'},{aria:'Your fractured',checked:true},{aria:'Your starting health percentage',value:'20'},{aria:'Target species',value:'troodon'}]);
 assert.doesNotMatch(changed,/value="venom-pounce-3"/);
 assert.match(changed,/value="venom-pounce-0"/);
 const staged:Action[]=[{aria:'Your species',value:'troodon'},{id:'attack',value:'venom-pounce-3'},{aria:'Your fractured',checked:true},{aria:'Your starting health percentage',value:'20'}];
 assert.equal(yourDamage(renderArena(staged)),100);
 const bleeding=renderArena([...staged,{aria:'Your Hemomania',value:'1'},{aria:'Target bleeding',checked:true}]);
 assert.match(bleeding,/Your first hit<\/span><strong>105<\/strong>/);
 const sample=getSample(troodon,39,'Frail')!;
 const target={specimen:getSpecies('triceratops')!,sample:{...sample,defensePower:1.2}};
 const low=speciesAttacks(troodon,39,0,'Frail',target).find(a=>a.id==='venom-pounce-1')!;
 assert.ok(Math.abs(low.damage-37.5*sample.attackPower!*.8)<1e-12);
 assert.match(low.summary,/cannot advance/);
 assert.ok(!speciesAttacks(troodon,75,15,'Prime',{specimen:target.specimen}).some(a=>a.id.startsWith('venom-pounce')));
});

test('Dilo hallucinations count one successful clone bite at the causer’s attack power',()=>{
 const dilo=getSpecies('dilophosaurus')!;
 const actions:Action[]=[{aria:'Your species',value:dilo.id},{id:'attack',value:'hallucination-clone'}];
 const normal=renderArena(actions);
 assert.equal(yourDamage(normal),85);
 assert.match(normal,/Hits to defeat Triceratops<\/span><strong>112<\/strong>/);
 const affected=renderArena([...actions,{aria:'Your fractured',checked:true},{aria:'Your starting health percentage',value:'10'},{aria:'Your Hemomania',value:'1'},{aria:'Target bleeding',checked:true},{aria:'Target Congenital Hypoalgesia',value:'2'}]);
 assert.equal(yourDamage(affected),85);
 assert.equal(theirDamage(renderArena([{aria:'Target species',value:dilo.id},{id:'incoming-attack',value:'hallucination-clone'}])),85);
 const frail=getSample(dilo,90,'Frail')!;
 assert.equal(speciesAttacks(dilo,90,1,'Frail').find(a=>a.id==='hallucination-clone')?.damage,85*frail.attackPower!);
 assert.ok(!speciesAttacks(dilo,49,85).some(a=>a.id==='hallucination-clone'));
 assert.ok(speciesAttacks(dilo,50,85).some(a=>a.id==='hallucination-clone'));
 const immune=renderArena([...actions,{aria:'Target species',value:dilo.id}]);
 assert.doesNotMatch(immune,/value="hallucination-clone"/);
});

test('the standalone arena starts with two complete portrait and health panels and every retained dinosaur',()=>{
 const markup=renderArena();
 assert.match(markup,/class="arena-corner-label">Your dinosaur</);
 assert.match(markup,/class="arena-corner-label">Your opponent</);
 assert.doesNotMatch(markup,/0[12] \/ (Your dinosaur|Opponent)/i);
 assert.ok(markup.includes('<h1>Combat Arena'));
 assert.equal(selected(markup,'Your species'),'allosaurus');
 assert.equal(selected(markup,'Target species'),'triceratops');
 for(const side of ['Your','Target']){
  assert.equal(selected(markup,`${side} condition`),'Prime');
  assert.match(input(markup,`${side} growth percentage`),/value="75"/);
  assert.match(input(markup,`${side} starting health percentage`),/value="100"/);
  assert.equal((markup.match(new RegExp(`aria-label="${side} starting health percentage"`,'g'))??[]).length,1,'the health slider appears once per combatant');
  assert.ok(markup.indexOf(`aria-label="${side} starting health percentage"`)<markup.indexOf('<h2>Attack analysis</h2>'),'health controls precede attack results and mutation choices');
  const select=[...markup.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)].find(match=>match[1].includes(`aria-label="${side} species"`))!;
  for(const specimen of playableSpecies)assert.ok(select[2].includes(`value="${specimen.id}"`),`${side} can choose ${specimen.name}`);
  assert.doesNotMatch(select[2],/BabyBoar|BabyDeer|BabyGoat/);
 }
 assert.equal((markup.match(/ species artwork"/g)??[]).length,2,'both combatants have shared dinosaur artwork');
 assert.equal(yourDamage(markup),120);
 assert.equal(theirDamage(markup),900);
});

test('species, growth, condition, health and shared artwork update independently for both combatants',()=>{
 const actions:Action[]=[
  {aria:'Your species',value:'gallimimus'},
  {aria:'Your growth percentage',value:'88'},
  {aria:'Your condition',value:'Frail'},
  {aria:'Your starting health percentage',value:'49'},
 ];
 const yours=renderArena(actions);
 assert.equal(selected(yours,'Target species'),'triceratops');
 assert.equal(selected(yours,'Target condition'),'Prime');
 assert.match(input(yours,'Target growth percentage'),/value="75"/);
 assert.match(input(yours,'Target starting health percentage'),/value="100"/);

 const markup=renderArena([...actions,
  {aria:'Target species',value:'ceratosaurus'},
  {aria:'Target growth percentage',value:'40'},
  {aria:'Target condition',value:'Frail'},
  {aria:'Target starting health percentage',value:'20'},
 ]);
 assert.equal(selected(markup,'Your species'),'gallimimus');
 assert.equal(selected(markup,'Your condition'),'Frail');
 assert.match(input(markup,'Your growth percentage'),/value="88"/);
 assert.match(input(markup,'Your starting health percentage'),/value="49"/);
 assert.equal(selected(markup,'Target species'),'ceratosaurus');
 assert.equal(selected(markup,'Target condition'),'Frail');
 assert.match(input(markup,'Target growth percentage'),/value="40"/);
 assert.match(input(markup,'Target starting health percentage'),/value="20"/);
 for(const name of ['Gallimimus','Ceratosaurus']){
  const specimen=getSpecies(name)!;
  const portrait=[...markup.matchAll(/<img\b[^>]*>/g)].map(match=>match[0]).find(tag=>tag.includes(`alt="${name} species artwork"`));
  assert.ok(portrait?.includes(`src="${artFor(specimen)}"`),`${name} uses the same image resolver as the species library`);
 }
 assert.ok(!markup.includes('alt="Allosaurus species artwork"'));
 assert.ok(!markup.includes('alt="Triceratops species artwork"'));
 const yourSample=getSample('gallimimus',88,'Frail')!,targetSample=getSample('ceratosaurus',40,'Frail')!;
 const outgoing=yourSample.values.bite!*.9875,incoming=targetSample.values.bite!*.625;
 assert.ok(Math.abs(yourDamage(markup)-outgoing)<=.00501);
 assert.ok(Math.abs(theirDamage(markup)-incoming)<=.00501);
 assert.ok(Math.abs(reading(markup,'Your bite force')-outgoing)<=.00501);
 assert.ok(Math.abs(reading(markup,'Target bite force')-incoming)<=.00501);
 assert.equal(number(markup.match(/Hits to defeat Ceratosaurus<\/span><strong[^>]*>([^<]+)<\/strong>/)?.[1]),Math.ceil(targetSample.values.hp!*.2/outgoing));
 assert.match(markup,/Hits to defeat you<\/span><strong>7<\/strong>/);
 assert.ok(markup.includes(Math.ceil(yourSample.values.hp!*.49/incoming)+' with direct damage alone'));
});

test('both growth inputs respect their own native growth limits while wildlife retains a fixed reference',()=>{
 const bounded=renderArena([
  {aria:'Your exact growth percentage',value:'-5',blur:true,normalized:'0'},
  {aria:'Target exact growth percentage',value:'105',blur:true,normalized:'100'},
 ]);
 assert.match(input(bounded,'Your growth percentage'),/value="0"/);
 assert.match(input(bounded,'Target growth percentage'),/value="100"/);
 const native=renderArena([
  {aria:'Your species',value:'hypsilophodon'},
  {aria:'Your exact growth percentage',value:'0',blur:true,normalized:'0'},
 ]);
 assert.match(input(native,'Your growth percentage'),/min="0"/);
 assert.match(input(native,'Your growth percentage'),/value="0"/);
 const changed=renderArena([
  {aria:'Your species',value:'hypsilophodon'},
  {aria:'Your exact growth percentage',value:'0',blur:true,normalized:'0'},
  {aria:'Your species',value:'allosaurus'},
  {aria:'Target species',value:'boar'},
 ]);
 assert.match(input(changed,'Your growth percentage'),/value="0"/);
 assert.equal(selected(changed,'Target species'),'boar');
 assert.ok(changed.includes('Fixed at 100%'));
 assert.ok(!changed.includes('aria-label="Target growth percentage"'));
 assert.equal(theirDamage(changed),40,'wildlife retains its known flat attack');
});

test('exact growth commits complete numbers on blur, restores empty entries and selects the nearest recorded native growth',()=>{
 for(const side of ['Your','Target']){
  const markup=renderArena([
   {aria:`${side} exact growth percentage`,value:'40',blur:true,normalized:'40'},
   {aria:`${side} exact growth percentage`,value:'',blur:true,normalized:'40'},
  ]);
  assert.match(input(markup,`${side} growth percentage`),/value="40"/);
  assert.match(input(markup,`${side} exact growth percentage`),/value="40"/);
  const other=side==='Your'?'Target':'Your';
  assert.match(input(markup,`${other} growth percentage`),/value="75"/,'the other combatant remains unchanged');
 }
 const fractional=renderArena([
  {aria:'Your species',value:'hypsilophodon'},
  {aria:'Your exact growth percentage',value:'87.51',blur:true,normalized:'88'},
 ]);
 assert.match(input(fractional,'Your exact growth percentage'),/value="88"/);
 assert.match(input(fractional,'Your growth percentage'),/value="88"/);
 assert.match(input(fractional,'Your growth percentage'),/step="1"/,'the native profile records each integer growth');
});


test('choosing a native ability updates only its own combatant, and species changes clear the old attack', () => {
 const ovi=getSpecies('Oviraptor')!, austro=getSpecies('Austroraptor')!;
 const select=[{aria:'Your species',value:ovi.id},{aria:'Target species',value:austro.id},
   {id:'attack',value:ovi.mechanics.find(m=>m.raw['Balance row']==='Damage.AltBite')!.id},
   {id:'incoming-attack',value:austro.mechanics.find(m=>m.raw['Balance row']==='Damage.AltBiteUnderwater')!.id}];
 const matchup=renderArena(select);
 assert.equal(yourDamage(matchup),45);
 assert.equal(theirDamage(matchup),40);
 const changed=renderArena([...select,{aria:'Your species',value:'hypsilophodon'}]);
 assert.equal(yourDamage(changed),2);
 assert.equal(theirDamage(changed),40);
 assert.match(changed,/Hypsilophodon species artwork/);
 assert.doesNotMatch(changed,/Venom stage|workbook|dashboard/i);
});

test('adult Allosaurus claw retains exact native damage and hit count', () => {
 const claw=getSpecies('Allosaurus')!.mechanics.find(m=>m.raw['Balance row']==='Damage.ClawSwipe')!;
 const matchup=renderArena([{id:'attack',value:claw.id}]);
 assert.equal(yourDamage(matchup),250);
 assert.match(matchup,/Hits to defeat Triceratops<\/span><strong>26<\/strong>.*?38 with direct damage alone/);
});

test('Combat Arena projects standing power swings in both directions, separately from the direct baseline',()=>{
 const setup=[{aria:'Your species',value:'tyrannosaurus'},{aria:'Target species',value:'stegosaurus'},
  {id:'your-growth',value:'100'},{id:'target-growth',value:'100'},
  {id:'incoming-attack',value:'stegosaurus-damage-powerswing'},{aria:'Attack count',value:'3'}];
 const normal=renderArena(setup);
 assert.match(normal,/Damage to Tyrannosaurus.*?3,277\.5 HP.*?858\.05 HP.*?4,135\.55 HP.*?8,138\.45 HP left/);
 assert.match(normal,/Hits to defeat you<\/span><strong>9<\/strong>.*?12 with direct damage alone/);
 assert.match(normal,/Estimated from base ability/);
 assert.match(normal,/Damage over time.*?88s<\/td><td>3<\/td>/);
 const sprint=renderArena([...setup,{aria:'Your movement',value:'Sprinting'}]);
 assert.match(sprint,/Damage to Tyrannosaurus.*?1,287\.07 HP/);
 assert.match(sprint,/Damage to Stegosaurus.*?602\.22 HP/);
 const reverse=renderArena([{aria:'Target species',value:'tyrannosaurus'},{aria:'Your species',value:'stegosaurus'},
  setup[2],setup[3],{id:'attack',value:setup[4].value},setup[5],{aria:'Target movement',value:'Sprinting'}]);
 assert.match(reverse,/Damage to Tyrannosaurus.*?1,287\.07 HP/);
 const slow=renderArena([...setup,{aria:'Seconds between attacks',value:'30'}]);
 assert.match(slow,/861\.65 HP/);
 const resistant=renderArena([...setup,{aria:'Your Epidermal Fibrosis',value:'3'}]);
 assert.match(resistant,/643\.54 HP/);
 const tired=renderArena([...setup,{aria:'Your stamina',value:'0'},{aria:'Your water',value:'0'}]);
 assert.match(tired,/163s from the first hit/);
});

test('Hypsi spit follows native growth and condition, including hatchlings', () => {
 const hypsi=getSpecies('Hypsilophodon')!, spit=hypsi.mechanics.find(m=>m.raw['Balance row']==='Spit.Damage')!;
 const selected=[{aria:'Your species',value:hypsi.id},{id:'attack',value:spit.id}];
 assert.equal(yourDamage(renderArena(selected)),1);
 assert.equal(yourDamage(renderArena([...selected,{aria:'Your growth percentage',value:'0'}])),.001);
 assert.equal(yourDamage(renderArena([...selected,{aria:'Your growth percentage',value:'100'},{aria:'Your condition',value:'Frail'}])),1);
});
test('equipped native mutation levels respond to both combatants’ conditions and reset on species change', () => {
 const base=[{aria:'Your Hemomania',value:'2'},{aria:'Target bleeding',checked:true},
   {aria:'Your Hypermetabolic Inanition',value:'1'},{aria:'Your hunger',value:'50'},{aria:'Your Accelerated Prey Drive',value:'1'}];
 const above=renderArena([...base,{aria:'Target starting health percentage',value:'36'}]);
 const first=(markup:string)=>number(markup.match(/Your first hit<\/span><strong[^>]*>([^<]+)/)?.[1]);
 assert.ok(Math.abs(first(above)-120*1.07*1.075)<.0001);
 const threshold=renderArena([...base,{aria:'Target starting health percentage',value:'35'}]);
 assert.ok(Math.abs(first(threshold)-120*1.07*1.075*1.10)<.0001);
 assert.match(threshold,/Hits to defeat Triceratops/);
 const changed=renderArena([...base,{aria:'Your species',value:'oviraptor'}]);
 assert.equal(yourDamage(changed),17);
 assert.doesNotMatch(changed,/Your Hemomania/);
});

test('the measured health curve and fracture stack on every playable bite, with a floor below 10% HP',()=>{
 for(const specimen of playableSpecies){
  const base=getSample(specimen,75,'Prime')!.values.bite!;
  for(const [health,factor] of [[100,1],[50,1],[49,.9875],[40,.875],[30,.75],[22,.65],[20,.625],[10,.5],[1,.5]]){
   const markup=renderArena([{aria:'Your starting health percentage',value:String(health)},{aria:'Your fractured',checked:true}],{specimen});
   assert.ok(Math.abs(reading(markup,'Your bite force')-base*factor*.5)<.000051,specimen.name+' at '+health+'% health');
   assert.equal(yourDamage(markup),reading(markup,'Your bite force'));
  }
 }
});

test('injury scales a selected attack once before mutations, and each side keeps its own fracture',()=>{
 const claw=getSpecies('Allosaurus')!.mechanics.find(m=>m.raw['Balance row']==='Damage.ClawSwipe')!;
 const actions=[{id:'attack',value:claw.id},{aria:'Your fractured',checked:true},{aria:'Your starting health percentage',value:'40'},{aria:'Your Hemomania',value:'1'},{aria:'Target bleeding',checked:true}];
 const markup=renderArena(actions);
 assert.match(markup,/Your first hit<\/span><strong[^>]*>114\.8438<\/strong>/);
 assert.equal(reading(markup,'Target bite force'),900);
 const both=renderArena([...actions,{aria:'Target fractured',checked:true}]);
 assert.equal(reading(both,'Target bite force'),450);
 const wildlife=renderArena([...actions,{aria:'Your species',value:'boar'},{aria:'Your starting health percentage',value:'1'}]);
 assert.doesNotMatch(wildlife,/aria-label="Your fractured"/);
 assert.equal(reading(wildlife,'Your bite force'),40);
});
