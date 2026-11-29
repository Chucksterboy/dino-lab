import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GrowthChart } from '../src/components/Chart.tsx';
import { getSample, getSpecies, species } from '../src/data/index.ts';
import type { Mechanic, Species, State } from '../src/data/types.ts';

const allosaurus = getSpecies('Allosaurus')!;
const threshold: Mechanic = {
  id: 'audit-half-weight', name: 'Audit grab limit', chart: 'weight', mode: 'threshold',
  value: 0.5, minGrowth: 50, color: '#abcdef', description: 'Test fixture: target weight at most half selected weight.',
  sourceId: 'local', raw: {},
};
const withThreshold: Species = { ...allosaurus, mechanics: [threshold] };

function render(props: Partial<Parameters<typeof GrowthChart>[0]> = {}) {
  return renderToStaticMarkup(createElement(GrowthChart, { specimen: allosaurus, ...props }));
}

test('threshold band uses selected stat times ratio, preserving exact limit in tooltip', () => {
  const markup = render({ specimen: withThreshold, growth: 75, metric: 'weight' });
  const weight=getSample(allosaurus,75,'Prime')!.values.weight!;
  const number=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:6});
  assert.ok(markup.includes(`your selected stat (${number(weight)}) × 0.5 = ${number(weight/2)}`));
  assert.ok(markup.includes('Audit grab limit ≤'));
  assert.match(markup, /<path[^>]*stroke="#abcdef"/);
  assert.match(markup, /<rect[^>]*fill="#abcdef"[^>]*opacity="\.1"/);
});

test('threshold unlock uses selected growth and selected condition', () => {
  const locked = render({ specimen: withThreshold, growth: 49, metric: 'weight' });
  assert.doesNotMatch(locked, /<path[^>]*stroke="#abcdef"/);
  assert.ok(locked.includes('from 50%'));
  assert.match(locked, /disabled=""/);
  for(const state of ['Prime','Frail'] as const){
    const sample=getSample(allosaurus,100,state)!;
    const weight=sample.values.weight!;
    const markup=render({specimen:withThreshold,growth:100,state,metric:'weight'});
    assert.ok(markup.includes('your selected stat ('+weight.toLocaleString('en-US',{maximumFractionDigits:6})+')'));
  }
});


test('all species render their native curves on both scales and handle missing metrics',()=>{
  for(const specimen of species){
    for(const state of ['Prime','Frail'] as State[]){
      for(const metric of ['weight','bite','speed','fastSwim']){
        for(const log of [false,true]){
          const markup=render({specimen,state,metric,log});
          assert.doesNotMatch(markup,/="[^"]*(?:NaN|Infinity|undefined)[^"]*"/);
          assert.ok(markup.includes('<svg')||markup.includes('chart-empty'),specimen.name);
          assert.doesNotMatch(markup,/Source [12]/i);
        }
      }
    }
  }
});

test('growth charts show the two sanctuary thresholds independently in every metric and condition', () => {
  for (const state of ['Prime','Frail'] as const) {
    for (const metric of ['weight','bite','speed']) {
      const trike = render({ specimen: getSpecies('Triceratops')!, state, metric });
      assert.match(trike, /Leave sanctuary · first sting 35\.41% · 180 kg/);
      assert.match(trike, /Full swarm 35\.89% · 250 kg/);
      const dryo = render({ specimen: getSpecies('Dryosaurus')!, state, metric });
      assert.match(dryo, /Leave sanctuary · first sting 75% · 130 kg/);
      assert.doesNotMatch(dryo, /Full swarm/);
    }
    for (const name of ['Beipiosaurus','Hypsilophodon','Pteranodon','Troodon']) {
      const markup = render({ specimen: getSpecies(name)!, state });
      assert.match(markup, /Unaffected by sanctuary bees/);
      assert.doesNotMatch(markup, /Leave sanctuary|Full swarm/);
    }
  }
});

test('zero values do not create a logarithmic curve',()=>{
  const specimen={...allosaurus,samples:allosaurus.samples.map(s=>({...s,values:{...s.values,weight:0}}))};
  const markup=render({specimen,metric:'weight',log:true});
  assert.match(markup,/No positive weight curve/i);
  assert.doesNotMatch(markup,/<svg/);
});
