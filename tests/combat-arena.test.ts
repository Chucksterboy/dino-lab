import test from 'node:test';
import assert from 'node:assert/strict';
import { Children, createElement, isValidElement } from 'react';
import type { ChangeEvent, ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CombatArena, CombatantCard } from '../src/components/CombatArena.tsx';
import { ArenaConditionsPanel } from '../src/components/ArenaConditionsPanel.tsx';
import { getSample, getSpecies, playableSpecies } from '../src/data/index.ts';
import { artFor } from '../src/lib/ui.ts';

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
  if(element.type===ArenaConditionsPanel)nested=ArenaConditionsPanel(element.props as Parameters<typeof ArenaConditionsPanel>[0]);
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
const yourDamage=(markup:string)=>number(markup.match(/Your damage \/ event<\/span><strong[^>]*>([^<]+)<\/strong>/)?.[1]);
const theirDamage=(markup:string)=>number(markup.match(/Damage per event: ([\d.,]+)/)?.[1]);

test('the standalone arena starts with two complete portrait and health panels and every retained dinosaur',()=>{
 const markup=renderArena();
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
 assert.equal(number(markup.match(/Events to defeat Ceratosaurus<\/span><strong[^>]*>([^<]+)<\/strong>/)?.[1]),Math.ceil(targetSample.values.hp!*.2/outgoing));
 assert.equal(number(markup.match(/Their events to defeat you<\/span><strong[^>]*>([^<]+)<\/strong>/)?.[1]),Math.ceil(yourSample.values.hp!*.49/incoming));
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
 assert.ok(changed.includes('100% · Fixed reference'));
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
 assert.match(matchup,/Events to defeat Triceratops<\/span><strong>38<\/strong>/);
});

test('Hypsi spit follows native growth and condition, including hatchlings', () => {
 const hypsi=getSpecies('Hypsilophodon')!, spit=hypsi.mechanics.find(m=>m.raw['Balance row']==='Spit.Damage')!;
 const selected=[{aria:'Your species',value:hypsi.id},{id:'attack',value:spit.id}];
 assert.equal(yourDamage(renderArena(selected)),1);
 assert.equal(yourDamage(renderArena([...selected,{aria:'Your growth percentage',value:'0'}])),.001);
 assert.equal(yourDamage(renderArena([...selected,{aria:'Your growth percentage',value:'100'},{aria:'Your condition',value:'Frail'}])),.7);
});
test('equipped native mutation levels respond to both combatants’ conditions and reset on species change', () => {
 const base=[{aria:'Your Hemomania',value:'2'},{aria:'Target bleeding',checked:true},
   {aria:'Your Hypermetabolic Inanition',value:'1'},{aria:'Your hunger',value:'50'},{aria:'Your Accelerated Prey Drive',value:'1'}];
 const above=renderArena([...base,{aria:'Target starting health percentage',value:'36'}]);
 const first=(markup:string)=>number(markup.match(/Your first damage \/ event<\/span><strong[^>]*>([^<]+)/)?.[1]);
 assert.ok(Math.abs(first(above)-120*1.07*1.075)<.0001);
 const threshold=renderArena([...base,{aria:'Target starting health percentage',value:'35'}]);
 assert.ok(Math.abs(first(threshold)-120*1.07*1.075*1.10)<.0001);
 assert.match(threshold,/Events with selected effects vs Triceratops/);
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
 assert.ok(markup.includes('Your first damage / event</span><strong title="Damage.ClawSwipe">114.8438'));
 assert.equal(reading(markup,'Target bite force'),900);
 const both=renderArena([...actions,{aria:'Target fractured',checked:true}]);
 assert.equal(reading(both,'Target bite force'),450);
 const wildlife=renderArena([...actions,{aria:'Your species',value:'boar'},{aria:'Your starting health percentage',value:'1'}]);
 assert.doesNotMatch(wildlife,/aria-label="Your fractured"/);
 assert.equal(reading(wildlife,'Your bite force'),40);
});
