import test from 'node:test';
import assert from 'node:assert/strict';
import capture from '../src/data/raw/native-mutations.json';
import diets from '../src/data/raw/native-diets.json';
import { mutationCatalog, mutationMatchesDiet } from '../src/data/mutations.ts';

test('every named mutation has a game-file type and only published tier values', () => {
  assert.equal(capture.buildId, diets.buildId);
  assert.equal(capture.sha256, diets.sha256);
  assert.equal(capture.patch, diets.patch);
  assert.deepEqual(capture.effectFields, ['EffectValue', 'EffectValueLife2', 'EffectValueLife3']);
  assert.equal(capture.records.length, 41);
  assert.equal(new Set(capture.records.map(record => record.name)).size, 41);
  for (const record of capture.records) {
    assert.ok(record.effect);
    assert.match(record.type, /^(Carnivore|Herbivore|Generic)(Exceptional)?$/);
    assert.equal(typeof record.hasRequirement, 'boolean');
    const hasTiers = !['Tactile Endurance', 'Gastronomic Regeneration'].includes(record.name);
    assert.equal(record.effectValues.length, hasTiers ? 3 : 0);
    assert.ok(record.effectValues.every(Number.isFinite));
    assert.ok(record.effectOffset > record.nameOffset);
    assert.ok(record.typeInitializerOffset > 0);
    if (hasTiers) assert.ok(record.effectInitializerOffset && record.effectInitializerOffset > 0);
    else assert.equal(record.effectInitializerOffset, null);
    const item = mutationCatalog.find(mutation => mutation.name === record.name)!;
    assert.equal(item.requiresUnlock, record.hasRequirement);
    assert.deepEqual(item.values, record.effect.endsWith(', no value') ? [] : record.effectValues);
  }
});

test('the game records use life-specific values and distinguish a switch from a magnitude', () => {
  const byName = (name: string) => mutationCatalog.find(record => record.name === name)!;
  assert.deepEqual(byName('Hemomania').values, [0.05, 0.07, 0.1]);
  assert.deepEqual(byName('Accelerated Prey Drive').values, [0.1, 0.15, 0.2]);
  assert.deepEqual(byName('Social Behavior').values, [1.5, 2, 3]);
  assert.deepEqual(byName('Reniculate Kidneys').values, []);
  assert.equal(byName('Osteophagic').requiresUnlock, true);
  assert.equal(byName('Osteophagic').group, 'Carnivore');
});

test('both native mutation families follow the game diet eligibility matrix', () => {
  for (const exceptional of ['', 'Exceptional']) {
    for (const diet of ['Carnivore', 'Scavenger', 'Herbivore', 'Omnivore']) {
      assert.equal(mutationMatchesDiet('Generic' + exceptional, diet), true);
      assert.equal(mutationMatchesDiet('Carnivore' + exceptional, diet), ['Carnivore', 'Scavenger'].includes(diet));
      assert.equal(mutationMatchesDiet('Herbivore' + exceptional, diet), ['Herbivore', 'Omnivore'].includes(diet));
    }
    assert.equal(mutationMatchesDiet('Generic' + exceptional, 'Unknown'), false);
  }
});
