import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getSample, getSpecies, playableSpecies } from '../src/data/index.ts';
import { hitsToKill, mechanicDamage } from '../src/lib/calculations.ts';

const snapshot=JSON.parse(readFileSync(new URL('../tools/game-files/26990233.json',import.meta.url),'utf8'));

test('all playable attacks retain the installed build’s precise damage and attack power across every growth and condition', () => {
 let checked=0;
 assert.equal(playableSpecies.length,23);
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
