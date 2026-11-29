import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getSample, getSpecies, wildlifeSpecies } from '../src/data/index.ts';
import { WildlifeEncounters } from '../src/components/WildlifeEncounters.tsx';
import { Survival } from '../src/components/Survival.tsx';

test('wildlife encounter counts use explicit HP and native primary damage', () => {
 const boar=getSpecies('Boar')!;
 const markup=renderToStaticMarkup(createElement(WildlifeEncounters,{specimen:boar,growth:100,state:'Prime',onSelect:()=>{}}));
 assert.ok(markup.includes('primary damage 40'));
 const row=markup.match(/<tr><td><button[^>]*>Boar<.*?<\/tr>/)?.[0];
 assert.ok(row?.includes('<td>350</td>'));
 assert.ok(row?.includes('<td>9</td>'));
 assert.ok(!row?.includes('One-hit threat'));
 for (const target of wildlifeSpecies) assert.ok(markup.includes(target.name));
});

test('wildlife encounters never substitute body mass for an unknown HP pool', () => {
 const boar=getSpecies('Boar')!, sample=getSample(boar,100,'Prime')!;
 const probe={...boar,samples:[{...sample,values:{...sample.values,hp:null,weight:1}}]};
 const markup=renderToStaticMarkup(createElement(WildlifeEncounters,{specimen:probe,growth:100,state:'Prime',onSelect:()=>{}}));
 assert.match(markup,/HP reference —/);
 assert.doesNotMatch(markup,/One-hit threat/);
});

test('survival reports native baseline units and honors the sprint reference growth', () => {
 const ovi=getSpecies('Oviraptor')!;
 for (const growth of [0,75,100]) {
   const markup=renderToStaticMarkup(createElement(Survival,{specimen:ovi,growth,state:'Prime'}));
   assert.match(markup,/100 stamina at the 75% growth sprint baseline/);
   assert.equal(markup.includes('big-reading lime-text">—'),growth!==75);
   assert.doesNotMatch(markup,/Source [12]|juvenile scaling|Blood-sensitive/);
 }
});
test('Deinosuchus slow swimming shows stamina gain at the positive native spending rate', () => {
 const deino=getSpecies('Deinosuchus')!;
 const markup=renderToStaticMarkup(createElement(Survival,{specimen:deino,growth:75,state:'Prime'}));
 assert.match(markup,/Slow swim · 100 stamina<\/span><strong>5m 3s · refills/);
});
