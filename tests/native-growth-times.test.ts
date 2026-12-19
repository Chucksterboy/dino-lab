import test from 'node:test';
import assert from 'node:assert/strict';
import times from '../src/data/raw/native-growth-times.json';
import diets from '../src/data/raw/native-diets.json';
import aging from '../src/data/raw/native-aging.json';

test('native growth times cover all playable dinosaurs from the same game build', () => {
  assert.equal(times.buildId, 27525491);
  for (const capture of [diets, aging]) {
    assert.equal(times.buildId, capture.buildId);
    assert.equal(times.patch, capture.patch);
    assert.equal(times.sha256, capture.sha256);
  }
  assert.deepEqual(times.fields, ['Hatchling', 'Juvenile', 'Subadult', 'Adult'].map(stage => stage + 'GrowthTimeMinutes'));
  assert.equal(times.evidence.timeUnit, 'minutes');
  assert.equal(times.evidence.updateIntervalSeconds, 60);
  assert.equal(times.records.length, 24);
  assert.deepEqual(times.records.map(r => r.name).sort(), diets.records.map(r => r.name).sort());
  for (const row of times.records) {
    assert.equal(row.minutes.length, times.fields.length);
    assert.equal(row.offsets.length, times.fields.length);
    assert.ok(row.minutes.every(value => Number.isFinite(value) && value > 0), row.name);
    assert.ok(row.offsets.every(value => Number.isInteger(value) && value > 0), row.name);
    assert.equal(row.totalMinutes, row.minutes.reduce((a,b) => a+b, 0), row.name);
  }
  assert.deepEqual(times.aging.prime, {plateauFraction: 0.3, declineFraction: 0.35});
  assert.deepEqual(times.aging.standard, {plateauFraction: 0.2, declineFraction: 0.25});
});

test('Blueprint overrides replace the matching native growth stages before totaling', () => {
  const records = new Map(times.records.map(entry => [entry.name, entry]));
  assert.deepEqual([...records.values()].filter(row => row.overrides).map(row => row.name).sort(),
    ['Kentrosaurus', 'Stegosaurus', 'Tenontosaurus']);
  for (const [name, first, minutes] of [
    ['Kentrosaurus', 1, [33, 100, 120, 140]],
    ['Stegosaurus', 1, [45, 180, 405, 445]],
    ['Tenontosaurus', 2, [20, 90, 110, 120]],
  ] as const) {
    const row = records.get(name)!;
    assert.deepEqual(row.minutes, minutes);
    assert.deepEqual(row.overrides!.map(item => item.field), times.fields.slice(first));
    for (const item of row.overrides!) {
      assert.ok(item.asset.endsWith('/BP_' + name + '.uasset'));
      assert.ok(Number.isInteger(item.offset) && item.offset > 0);
    }
  }
  assert.deepEqual(records.get('Carnotaurus')!.minutes, [40, 90, 120, 210]);
  assert.deepEqual(records.get('Baryonyx')!.minutes, [35, 60, 140, 160]);
});
