import assert from 'node:assert/strict';
import test from 'node:test';
import { getSpecies, playableSpecies, wildlifeSpecies } from '../src/data/index.ts';
import native from '../src/data/raw/native-diets.json';
import capture from '../src/data/raw/native-foods.json';
import { dietFor, nutrients } from '../src/lib/diets.ts';

const diet = (name: string, region = '') => dietFor(getSpecies(name)!, null, region)!;

test('every playable has three food groups from the same build as its diet class', () => {
  assert.equal(capture.buildId, native.buildId);
  assert.equal(capture.sha256, native.sha256);
  assert.deepEqual(Object.keys(capture.diets).sort(), playableSpecies.map(s => s.id).sort());
  for (const s of playableSpecies) {
    const list = dietFor(s, null)!;
    assert.ok(list, s.name);
    assert.deepEqual(list.groups.map(g => g.symbol), ['α','β','γ']);
    assert.equal(list.regions.length > 0, s.diet !== 'Carnivore');
    const preferred = [...list.shared];
    for (const group of list.groups) {
      assert.ok(group.regular.length > 0, s.name);
      for (const item of [...group.regular, ...group.plants]) {
        assert.ok(item.name);
        assert.ok(!list.rules.blocked?.includes(item.name));
        preferred.push(item.name);
      }
    }
    assert.equal(new Set(preferred).size, preferred.length, s.name);
    assert.ok(!list.otherMeat.some(name => preferred.includes(name) || name === s.name));
    assert.equal(preferred.includes(s.name), !!list.rules.cannibal);
    assert.equal(preferred.includes('Bones'), !!list.rules.bones);
  }
  for (const s of wildlifeSpecies) assert.equal(dietFor(s, 10), null);
});

test('each region adds only the plants allowed for that species and nutrient', () => {
  for (const area of capture.areas) {
    for (const id of area.species) {
      const list = diet(id, area.area);
      assert.ok(list.regions.includes(area.area));
      for (const { key } of nutrients) {
        const expected = area[key].filter(k => !list.rules[key].includes(k) && !list.rules.blocked?.includes(k));
        const group = list.groups.find(g => g.key === key)!;
        assert.deepEqual(group.plants.map(f => f.name).sort(),
          expected.map(k => capture.foods[k as keyof typeof capture.foods].name).sort());
        assert.ok(group.plants.every(f => f.habitat === area.area));
      }
    }
  }
  const hypsi = diet('Hypsilophodon', 'Coasts');
  assert.deepEqual(hypsi.groups[0].regular.map(f => f.name), ['Mango']);
  assert.deepEqual(hypsi.groups[0].plants.map(f => f.name), ['Azure Apollan K-Trifolium']);
  assert.ok(!diet('Diabloceratops').regions.includes('Jungles'));
  assert.deepEqual(diet('Diabloceratops').rules.blocked, ['Dulse']);
});

test('mushroom eligibility includes the exact juvenile weight limit for each plant eater', () => {
  for (const s of playableSpecies) {
    const entry = dietFor(s, null)!.mushroom;
    if (s.diet === 'Carnivore') {
      assert.equal(entry, null);
      continue;
    }
    assert.ok(entry && entry.limit > 0);
    assert.equal(entry.eligible, null);
    assert.equal(dietFor(s, entry.limit)!.mushroom?.eligible, true);
    assert.equal(dietFor(s, entry.limit + 0.01)!.mushroom?.eligible, false);
  }
  assert.equal(diet('Hypsilophodon').mushroom?.limit, 10);
  assert.equal(diet('Triceratops').mushroom?.limit, 200);
});

test('mixed diets, special foods and carcass permissions are species specific', () => {
  assert.ok(diet('Oviraptor').shared.includes('Eggs'));
  assert.ok(diet('Oviraptor').otherMeat.length > 0);
  assert.equal(diet('Gallimimus').otherMeat.length, 0);
  assert.deepEqual(diet('Beipiosaurus').groups[0].regular.map(f => f.name), ['Crab', 'Schooling Fish']);
  assert.ok(diet('Deinosuchus').shared.includes('Bones'));
  assert.ok(diet('Ceratosaurus').groups[0].regular.some(f => f.name === 'Bones'));
  assert.ok(diet('Baryonyx').rules.rotten);
  assert.ok(!diet('Tyrannosaurus').rules.rotten);
  assert.ok(diet('Tyrannosaurus').groups[2].regular.some(f => f.name === 'Beipiosaurus'));
  assert.ok(diet('Allosaurus').groups[1].regular.some(f => f.name === 'Heart'));
});
