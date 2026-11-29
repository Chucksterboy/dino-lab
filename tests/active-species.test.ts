import test from 'node:test';
import assert from 'node:assert/strict';
import { dataset, getSample, getSpecies, isRemovedSpeciesId, playableSpecies, species, wildlifeSpecies } from '../src/data/index.ts';

test('all playable native profiles and adult wildlife are accessible through the roster', () => {
  assert.equal(playableSpecies.length,23);
  assert.equal(wildlifeSpecies.length,8);
  assert.equal(species.length,31);
  assert.equal(dataset.counts.mechanics,species.reduce((n,s)=>n+s.mechanics.length,0));
  assert.equal(dataset.counts.nativeRows,species.reduce((n,s)=>n+s.samples.length,0));
  for (const s of species) assert.equal(getSpecies(s.name),s);
  for (const name of ['BabyBoar','BabyDeer','BabyGoat']) {
    assert.equal(isRemovedSpeciesId(name),true);
    assert.equal(getSpecies(name),undefined);
    assert.equal(getSample(name,100),undefined);
  }
  for (const name of ['Boar','Deer','Goat']) assert.ok(getSpecies(name));
});
