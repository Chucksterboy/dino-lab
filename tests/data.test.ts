import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sourceDataset, getPeakSample, getSample, getSpecies, metrics, playableSpecies } from '../src/data/index.ts';
import type { State } from '../src/data/types.ts';
import { dietOf } from '../src/lib/ui.ts';
const input = JSON.parse(readFileSync(new URL('../tools/game-files/26990233.json', import.meta.url), 'utf8'));
const close = (actual: number | null, expected: number, tolerance = 1e-5) =>
  assert.ok(actual !== null && Math.abs(actual - expected) <= tolerance, `${actual} expected ${expected}`);

test('the published dataset contains only records from the installed build', () => {
  assert.equal(sourceDataset.schemaVersion, 2);
  assert.equal(sourceDataset.buildId, 26990233);
  assert.deepEqual(sourceDataset.sources.map(s => s.id), ['installed-game-files']);
  assert.equal(sourceDataset.sources[0].patch, '0.22.164');
  assert.equal(playableSpecies.length, 23);
  for (const s of sourceDataset.species) {
    assert.equal('sheet' in s, false);
    for (const record of [...s.samples,...s.mechanics]) assert.equal(record.sourceId,'installed-game-files',s.name);
  }
  assert.equal(getSpecies('Beipiaosaurus'), getSpecies('Beipiosaurus'));
});

test('all species diet labels and filters use the captured native enum', () => {
  const diets = JSON.parse(readFileSync(new URL('../src/data/raw/native-diets.json', import.meta.url),'utf8'));
  assert.equal(diets.buildId,sourceDataset.buildId);
  assert.equal(diets.records.length,playableSpecies.length);
  for (const record of diets.records) {
    const playable = getSpecies(record.name)!;
    assert.equal(playable.diet,record.diet,record.name);
    assert.equal(dietOf(playable),record.diet,record.name);
  }
  assert.equal(dietOf({...getSpecies('Allosaurus')!, diet:null}),'Diet unavailable');
  assert.equal(dietOf(getSpecies('Boar')!),'Wildlife');
});

test('each playable has complete growth and condition coverage and finite readings or nulls', () => {
  const keys=metrics.map(m=>m.key).sort();
  for (const s of playableSpecies) {
    assert.equal(s.samples.length,202,s.name);
    assert.equal(new Set(s.samples.map(p=>p.growth+'/'+p.state)).size,202);
    for (const p of s.samples) {
      assert.ok(Number.isInteger(p.growth) && p.growth >= 0 && p.growth <= 100);
      assert.ok(['Prime','Frail'].includes(p.state));
      assert.deepEqual(Object.keys(p.values).sort(),keys);
      assert.ok(Object.values(p.values).every(v=>v===null || Number.isFinite(v)));
    }
    assert.equal(getPeakSample(s)?.state,'Prime');
    assert.equal(getPeakSample(s,'Frail')?.state,'Frail');
  }
});

test('integer native curve keys reproduce the game measurements across both condition channels', () => {
  let checked=0;
  const speedKeys=new Set(['speed','sprint','trot','walk','crouch','waterWalk','waterSprint','slowSwim','fastSwim','crouchSprint','takeoff']);
  for (const s of input.species) {
    for (const [metric,asset] of Object.entries(s.bindings) as [string,string][]) {
      for (const [channel, state] of (['Frail','Prime'] as State[]).entries()) {
        for (const k of input.curves[asset][channel]) {
          const percentage=k.Time*100;
          if (Math.abs(percentage-Math.round(percentage))>1e-10 || percentage<0 || percentage>100) continue;
          const expected=k.Value * (speedKeys.has(metric)?0.036:metric==='bite'?s.biteBase:1);
          const sample=getSample(s.name,Math.round(percentage),state)!;
          close(metric==='defensePower'?sample.defensePower:sample.values[metric],expected);
          if(metric==='bite') close(sample.attackPower,k.Value);
          checked++;
        }
      }
    }
  }
  assert.ok(checked>1500);
});

test('weighted Allosaurus bite and the native Rex and Austroraptor sprint curves apply between keys', () => {
  close(getSample('Allosaurus',75,'Prime')!.values.bite,120);
  close(getSample('Allosaurus',96,'Prime')!.values.bite,125.71749593);
  close(getSample('Tyrannosaurus',86,'Prime')!.values.speed,28.5724,0.0001);
  close(getSample('Austroraptor',47,'Prime')!.values.speed,49.164,0.001);
  assert.equal(getSample('Allosaurus',74.5,'Prime')!.growth,74);
  assert.equal(getSample('Allosaurus',NaN,'Prime'),undefined);
  assert.equal(getSample('invalid',75),undefined);
});

test('disputed swim speeds stay unavailable across both conditions and the entire growth range', () => {
  const both=['Allosaurus','Austroraptor','Beipiosaurus','Carnotaurus','Ceratosaurus','Deinosuchus','Gallimimus','Herrerasaurus','Omniraptor','Tenontosaurus'];
  for (const name of both) for (const sample of getSpecies(name)!.samples) {
    assert.equal(sample.values.fastSwim,null,name);
    assert.equal(sample.values.slowSwim,null,name);
  }
  for (const name of ['Pteranodon','Hypsilophodon']) for (const sample of getSpecies(name)!.samples) {
    assert.equal(sample.values.fastSwim,null,name);
    assert.ok(sample.values.slowSwim!==null);
  }
  close(getSample('Triceratops',75)!.values.fastSwim,7.233,0.0006);
});

test('Oviraptor and Hypsilophodon obtain native readings through the same shared accessors', () => {
  const ovi=getSample('Oviraptor',75)!.values;
  close(ovi.weight,94);
  close(ovi.bite,17);
  close(ovi.speed,44.576,0.0001);
  close(ovi.staminaDrain,212.76596,0.0001);
  close(getSample('Hypsilophodon',0)!.values.weight,0.02);
  close(getSample('Hypsilophodon',0)!.values.bite,0.002);
  close(getSample('Hypsilophodon',75)!.values.bite,2);
  close(getSample('Beipiosaurus',75)!.values.oxygenRegen,20);
});
