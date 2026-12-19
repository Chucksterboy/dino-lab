import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import comparison from '../src/data/patch-comparison.json';
import { getSample, playableSpecies } from '../src/data/index.ts';

const entry = (id: string) => comparison.records.find(row => row.id === id)!;

test('the patch comparison reproduces both native captures in check mode', () => {
  const script = fileURLToPath(new URL('../tools/patch-comparison.mjs', import.meta.url));
  execFileSync(process.execPath, [script, '--check']);
  assert.deepEqual([comparison.previousPatch, comparison.previousBuild], ['0.22.164', 26990233]);
  assert.deepEqual([comparison.patch, comparison.build], ['0.22.198', 27525491]);
  assert.deepEqual(comparison.records.map(row => row.id), playableSpecies.map(species => species.id));
  assert.equal(comparison.records.length, 24);
  for (const {id} of playableSpecies) {
    for (const state of ['Prime', 'Frail'] as const) {
      const {previous, current} = entry(id)[state];
      assert.equal(previous === null, id === 'baryonyx');
      for (const snapshot of previous ? [previous, current] : [current]) {
        for (const growth of ['75', '87.5', '100'] as const) {
          const point = snapshot[growth];
          assert.deepEqual(Object.keys(point).sort(), ['bite', 'speed', 'weight']);
          assert.ok(Object.values(point).every(n => Number.isFinite(n) && n > 0));
        }
      }
    }
  }
});

test('current 75% and 100% values agree exactly with every species library sample', () => {
  for (const row of comparison.records) {
    for (const state of ['Prime', 'Frail'] as const) {
      for (const growth of [75, 100] as const) {
        const {weight, speed, bite} = getSample(row.id, growth, state)!.values;
        assert.deepEqual(row[state].current[growth], {weight, speed, bite}, row.id);
      }
    }
  }
});

test('each previous Prime maximum includes the adult endpoints, fractional keys and peaks between keys', () => {
  for (const {id, previousPrimeMax, Prime} of comparison.records) {
    if (id === 'baryonyx') {
      assert.equal(previousPrimeMax, null);
      continue;
    }
    assert.ok(previousPrimeMax && Prime.previous, id);
    for (const stat of ['weight', 'speed', 'bite'] as const) {
      const max = previousPrimeMax[stat];
      assert.ok(Number.isFinite(max) && max > 0, id);
      for (const point of Object.values(Prime.previous)) assert.ok(max >= point[stat], id + ' ' + stat);
    }
  }
  assert.equal(entry('deinosuchus').previousPrimeMax!.weight, 13500);
  assert.equal(entry('hypsilophodon').previousPrimeMax!.weight, 23);
  assert.ok(Math.abs(entry('pteranodon').previousPrimeMax!.speed - 39.6) < 1e-8);
  assert.ok(Math.abs(entry('carnotaurus').previousPrimeMax!.speed - 55.634715876) < 1e-8);
  assert.ok(Math.abs(entry('allosaurus').previousPrimeMax!.bite - 138.015482726) < 1e-8);
});

test('the previous Prime peak and the new fractional growth points use unrounded native values', () => {
  const trike = entry('triceratops');
  assert.deepEqual(trike.Prime.previous!['75'], {weight: 9500, speed: 23.4, bite: 900});
  assert.deepEqual(trike.Prime.previous!['87.5'], {weight: 12500, speed: 25.2, bite: 1035});
  assert.equal(trike.Prime.previous!['100'].bite, 810.000036);
  assert.equal(trike.Frail.previous!['100'].bite, 630);
  assert.deepEqual(trike.Prime.current['87.5'], {weight: 11000, speed: 23.4, bite: 1018.63636875});
  assert.equal(entry('tyrannosaurus').Prime.current['87.5'].weight, 11416.305531249996);
  assert.equal(entry('baryonyx').Prime.current['100'].bite, 165);
  assert.equal(entry('baryonyx').Frail.current['100'].bite, 150);
});
