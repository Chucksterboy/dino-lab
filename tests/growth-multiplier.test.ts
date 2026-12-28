import assert from 'node:assert/strict';
import test from 'node:test';
import { getSample, getSpecies, playableSpecies, wildlifeSpecies } from '../src/data/index.ts';
import { ageTimeline } from '../src/lib/aging.ts';
import { growthEstimate, loadGrowthSpeed, saveGrowthSpeed } from '../src/lib/growth.ts';

function close(value: number | null, expected: number) {
  assert.ok(value != null && Math.abs(value - expected) < 1e-8, `${value} expected ${expected}`);
}

test('Allosaurus uses the four stage lengths and interpolates within a stage', () => {
  const allo = getSpecies('Allosaurus')!;
  for (const [growth, minutes] of [[0,0], [25,60], [50,180], [60,260], [75,380], [100,600]]) {
    const result = growthEstimate(allo, getSample(allo, growth)!, 1.25)!;
    close(result.totalMinutes, 480);
    close(result.elapsedMinutes, minutes / 1.25);
    close(result.remainingMinutes, (600 - minutes) / 1.25);
  }
  close(growthEstimate(allo, getSample(allo, 75)!, 2)!.remainingMinutes, 110);
});

test('growth speed scales time and supplies for all playables without changing stats or aging', () => {
  assert.equal(playableSpecies.length, 24);
  for (const s of playableSpecies) {
    for (const state of ['Prime', 'Frail'] as const) {
      const aging = ageTimeline(s, state)!;
      let previous = Infinity;
      for (const sample of s.samples.filter(row => row.state === state)) {
        const {hunger, thirst} = sample.values;
        assert.ok(hunger && hunger > 0 && thirst && thirst > 0);
        const base = growthEstimate(s, sample, 1)!;
        assert.ok(base.remainingMinutes < previous, s.name);
        previous = base.remainingMinutes;
        for (const speed of [0.1, 1.25, 2, 2.37, 5]) {
          const result = growthEstimate(s, sample, speed)!;
          close(result.totalMinutes, aging.base / speed);
          close(result.elapsedMinutes + result.remainingMinutes, result.totalMinutes);
          close(result.remainingMinutes, base.remainingMinutes / speed);
          close(result.hunger, base.remainingMinutes * 6000 / (hunger * speed));
          close(result.thirst, base.remainingMinutes * 6000 / (thirst * speed));
        }
        assert.equal(sample.values.hunger, hunger);
        assert.equal(sample.values.thirst, thirst);
      }
      assert.equal(previous, 0);
      assert.deepEqual(ageTimeline(s, state), aging);
    }
  }
});

test('wildlife, invalid speeds and missing drain data do not produce fabricated values', () => {
  for (const s of wildlifeSpecies) assert.equal(growthEstimate(s, s.samples[0], 1), null);
  const s = playableSpecies[0];
  const sample = s.samples[0];
  for (const value of [0, -1, NaN, Infinity, 6]) assert.equal(growthEstimate(s, sample, value), null);
  const result = growthEstimate(s, {...sample, values:{hunger:null, thirst:0}}, 2)!;
  assert.equal(result.hunger, null);
  assert.equal(result.thirst, null);
});

test('library speed defaults to 1, remembers decimal values and tolerates invalid storage', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const storage = new Map<string,string>();
  Object.defineProperty(globalThis, 'localStorage', {configurable:true, value:{
    getItem: (key:string) => storage.get(key) ?? null,
    setItem: (key:string, value:string) => storage.set(key, value),
  }});
  try {
    assert.equal(loadGrowthSpeed(), 1);
    for (const speed of [1.25, 2, 1.33, 1]) {
      saveGrowthSpeed(speed);
      assert.equal(loadGrowthSpeed(), speed);
    }
    storage.set([...storage.keys()][0], 'oops');
    assert.equal(loadGrowthSpeed(), 1);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
