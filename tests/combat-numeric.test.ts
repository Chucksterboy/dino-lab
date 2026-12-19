import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getSample, getSpecies, playableSpecies } from '../src/data/index.ts';
import { biteStrengthMultiplier, hitsToKill, mechanicDamage } from '../src/lib/calculations.ts';
import { bleedDamage, bloodLossStaminaMultiplier, healthAfterBleeding, woundBleedMultiplier } from '../src/lib/bleeding.ts';
import { arenaSample, combatEstimate, initialConditions, incomingDamageMultiplier } from '../src/lib/nativeCombat.ts';
import { ageTimeline } from '../src/lib/aging.ts';
import { speciesAttacks } from '../src/lib/species-attacks.ts';
import { variants } from '../src/data/attack-guide.ts';
import { evaluateCurve } from '../tools/native-rich-curve.mjs';

const snapshot=JSON.parse(readFileSync(new URL('../tools/game-files/27525491.json',import.meta.url),'utf8'));

test('arena damage, blood loss and event counts follow the game curves for all playable growths and attacks', () => {
  const opponent=getSpecies('triceratops')!;
  const actor={conditions:initialConditions(),diet:'Carnivore',weight:100};
  const specials:Record<string, number>={
    'venom-pounce-0':25,'venom-pounce-1':37.5,'venom-pounce-2':50,'venom-pounce-3':100,'hallucination-clone':85,
  };
  const close=(actual:number, expected:number, label:string) =>
    assert.ok(Math.abs(actual-expected)<1e-9*Math.max(1,Math.abs(expected)), `${label}: ${actual} vs ${expected}`);
  const conditions=Array.from({length:101},(_,growth)=>({growth,aged:false}));
  conditions.push({growth:100,aged:true});
  const scenarios=[
    {start:100,lost:0,fractured:false,sharpened:false},
    {start:50,lost:20,fractured:false,sharpened:true},
    {start:39,lost:100,fractured:true,sharpened:true},
  ];
  for(const specimen of playableSpecies){
    const native=snapshot.species.find((s:{name:string})=>s.name===specimen.name);
    const base=new Map<string,number>([['bite',native.biteBase]]);
    for(const row of native.mechanics) base.set(row.id,row.baseDamage);
    for(const variant of variants[specimen.id]??[]){
      const row=native.mechanics.find((m:{raw:Record<string,string>})=>m.raw['Balance row']===variant.row);
      base.set(variant.ability,variant.row==='Damage.Bite'?native.biteBase:row.baseDamage);
    }
    for(const state of ['Prime','Frail'] as const){
      for(const {growth,aged} of conditions){
        const prime=state==='Prime'&&growth>=75;
        const at=(key:string)=>evaluateCurve(snapshot.curves[native.bindings[key]][prime?1:0],growth/100);
        const hp=at('hp')*(aged?(prime?0.9:0.8):1);
        const power=at('bite')*(aged?(prime?0.95:0.9):1);
        const defenseFactor=aged?(prime?0.9:0.85):1;
        const sample=arenaSample(specimen,growth,state,aged?ageTimeline(specimen,state)!.end:0)!;
        const target=arenaSample(opponent,growth,state,aged?ageTimeline(opponent,state)!.end:0)!;
        const label=`${specimen.name} ${state} ${growth}%${aged?' aged':''}`;
        assert.ok(hp>0&&power>0,label);
        close(sample.values.hp!,hp,label);
        close(sample.values.bite!,power*native.biteBase,label);
        close(sample.defensePower!,at('defensePower')*defenseFactor,label);
        for(const {start,lost,fractured,sharpened} of scenarios){
          const remaining=healthAfterBleeding(sample.values.hp,start,lost);
          const percent=start-lost*0.33;
          close(remaining.hp!,hp*percent/100,label);
          const bite=sample.values.bite!*biteStrengthMultiplier(remaining.percent,fractured);
          const attacks=speciesAttacks(specimen,growth,bite,state,{specimen:opponent,sample:target},sample,sharpened);
          const count=specimen.id==='troodon'?4:specimen.id==='dilophosaurus'&&growth>=50?1:0;
          assert.equal(attacks.length,base.size+count,label);
          const injury=(fractured?0.5:1)*Math.min(1,Math.max(0.5,0.375+percent/80));
          for(const move of attacks){
            const claws=sharpened&&move.id==='GA_DirectionalBaryonyxBiteUnderwater'?1.25:1;
            const expected=(specials[move.id]??base.get(move.id)!*injury*claws)*power*(2-defenseFactor);
            close(move.damage,expected,label+' '+move.name);
            const result=combatEstimate(move.damage,actor,actor,target.values.hp!,remaining.percent,move.bypassCombatMutations);
            const events=target.values.hp!*percent/100/expected;
            assert.equal(result.events,Math.max(1,Math.ceil(events-1e-11)),label+' '+move.name);
          }
        }
      }
    }
  }
});

test('all playable attacks retain the installed build’s precise damage and attack power across every growth and condition', () => {
 let checked=0;
 assert.equal(playableSpecies.length,24);
 for (const specimen of playableSpecies) {
   const original=snapshot.species.find((s:{name:string})=>s.name===specimen.name);
   assert.ok(original,specimen.name);
   const base=getSample(specimen,75,'Prime')!.values.bite!;
   assert.equal(original.biteBase,base,specimen.name);
   assert.equal(specimen.samples.length,202);
   for (const attack of specimen.mechanics) {
     assert.equal(attack.sourceId,'installed-game-files');
     assert.ok(attack.raw.Ability,attack.name);
     assert.ok(attack.raw['Balance row']);
     assert.equal(mechanicDamage(base,attack),Number(attack.raw['Native damage']));
     for (const sample of specimen.samples) {
       assert.equal(mechanicDamage(sample.values.bite,attack),sample.values.bite!/base*Number(attack.raw['Native damage']));
       checked++;
     }
   }
 }
 assert.ok(checked>10000);
});

test('bleeding scales with health and the fraction of the blood pool lost',()=>{
 assert.deepEqual([100,50,40,30,20,10,0].map(woundBleedMultiplier),[1,1,1.125,1.25,1.375,1.5,1.5]);
 assert.deepEqual([120,100,75,50,25,0,-1].map(bloodLossStaminaMultiplier),[1,1,1.25,1.5,1.75,2,2]);
 assert.equal(bleedDamage(50,900),148.5);
 assert.equal(bleedDamage(-2,1000),0);
 assert.equal(bleedDamage(120,1000),330);
 assert.deepEqual(healthAfterBleeding(1000,100,100),{hp:670,percent:67,damage:330});
 assert.deepEqual(healthAfterBleeding(1000,20,100),{hp:0,percent:0,damage:200});
 assert.deepEqual(healthAfterBleeding(1000,35,0),{hp:350,percent:35,damage:0});
 assert.deepEqual(healthAfterBleeding(null,70,100),{hp:null,percent:70,damage:null});
});

test('age defense modifies body damage independently from lost HP and blood',()=>{
 assert.equal(incomingDamageMultiplier(1),1);
 assert.equal(incomingDamageMultiplier(0.9),1.1);
 assert.equal(incomingDamageMultiplier(0.85),1.15);
 assert.equal(incomingDamageMultiplier(2),0.01);
 assert.equal(incomingDamageMultiplier(-1),2);
});

test('native damage precision preserves exact event boundaries, even when the ratio repeats', () => {
 const specimen=getSpecies('Allosaurus')!, claw=specimen.mechanics.find(m=>m.raw['Balance row']==='Damage.ClawSwipe')!;
 assert.equal(claw.baseBite,120);
 assert.equal(claw.baseDamage,250);
 assert.equal(hitsToKill(1000,mechanicDamage(120,claw)),4);
 assert.equal(hitsToKill(1000.01,mechanicDamage(120,claw)),5);
 assert.equal(mechanicDamage(undefined,claw),null);
});

test('ability associations distinguish swimming variants, including Austroraptor’s underwater attack', () => {
 const attacks=getSpecies('Austroraptor')!.mechanics;
 for(const [key,damage] of [['Damage.AltBite',100],['Damage.AltBiteSwimming',40],['Damage.AltBiteUnderwater',40]] as const) {
   assert.equal(attacks.find(a=>a.raw['Balance row']===key)?.baseDamage,damage);
 }
});
