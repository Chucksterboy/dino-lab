import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CombatArena } from '../src/components/CombatArena.tsx';
import { Survival } from '../src/components/Survival.tsx';
import { getSample, playableSpecies } from '../src/data/index.ts';

test('every playable species opens in Combat Arena and Survival against the native snapshot', () => {
  for (const specimen of playableSpecies) {
    for (const growth of [0, 75, 100]) {
      const props = { specimen, growth, state: 'Prime' as const };
      const survival = renderToStaticMarkup(createElement(Survival, props));
      assert.match(survival, /Survival systems/);
      assert.match(survival, /Hunger level/);
      assert.match(survival, /Thirst level/);
      const combat = renderToStaticMarkup(createElement(CombatArena, props));
      assert.match(combat, /Attack analysis/);
      assert.ok(combat.includes(specimen.name));
      assert.ok(getSample(specimen, growth)?.values.bite != null, specimen.name);
      for (const html of [combat, survival]) {
        assert.doesNotMatch(html, /Source [12]|workbook|dashboard|NaN|Infinity/);
      }
    }
  }
});
