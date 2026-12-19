import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { mutationCatalog } from '../src/data/mutations.ts';
import { mutationGuide } from '../src/data/mutation-guide.ts';
import { filterMutations, MutationCard, MutationsView } from '../src/components/MutationsView.tsx';

test('the searchable mutation tab renders all described records and their native groups', () => {
  const html = renderToStaticMarkup(createElement(MutationsView));
  assert.equal((html.match(/<article\b/g) ?? []).length, 41);
  assert.match(html, /aria-label="Search mutations"/);
  assert.match(html, /aria-label="Mutation category"/);
  assert.match(html, /Prime by 75% growth.*fourth mutation at 100%/);
  assert.match(html, /entomb at 100%/);
  for (const group of ['Universal', 'Carnivore', 'Herbivore']) assert.ok(html.includes(group));
  assert.doesNotMatch(html, /Google Docs|guide-only|workbook|Source [12]/i);
});

test('search combines native name, effect and group and applies a selected group', () => {
  assert.deepEqual(filterMutations(mutationCatalog, 'hemo bleeding').map(record => record.name), ['Hemomania']);
  assert.deepEqual(filterMutations(mutationCatalog, 'hemo bleeding', 'Universal'), []);
  assert.deepEqual(filterMutations(mutationCatalog, 'nonexistent record'), []);
});

test('search by species uses the native diet gates including omnivores', () => {
  const names = (query: string) => filterMutations(mutationCatalog, query).map(item => item.name);
  const ovi = names(' Oviraptor ');
  assert.ok(ovi.includes('Social Behavior') && ovi.includes('Osteosclerosis'));
  assert.ok(!ovi.includes('Hemomania'));
  assert.deepEqual(ovi, names('Triceratops'));
  assert.ok(names('Allosaurus').includes('Hemomania'));
  assert.deepEqual(names('Baryonyx'), names('Allosaurus'));
});

test('the card displays levels for a native magnitude and leaves a switch without a strength list', () => {
  const card = (name: string) => renderToStaticMarkup(createElement(MutationCard, {mutation: mutationCatalog.find(item => item.name === name)!}));
  assert.match(card('Hemomania'), /Default.*5%.*Entombed 1.*7%.*Entombed 2.*10%/s);
  assert.doesNotMatch(card('Reniculate Kidneys'), /Entombed/);
  assert.match(card('Reniculate Kidneys'), /How to unlock/);
  for (const name of ['Tactile Endurance', 'Gastronomic Regeneration']) {
    assert.doesNotMatch(card(name), /Entombed|mutation-progression/);
  }
  assert.match(card('Epidermal Fibrosis'), /10% of your blood costs 3\.3% of your maximum HP/);
  assert.match(card('Epidermal Fibrosis'), /15 percentage points.*20 percentage points.*25 percentage points/);
  assert.match(card('Truculency'), /5 percentage points.*10 percentage points.*15 percentage points/);
});

test('every native mutation has a guide and every unlockable has its own unlock instructions', () => {
  assert.deepEqual(Object.keys(mutationGuide).sort(), mutationCatalog.map(item => item.name).sort());
  for (const item of mutationCatalog) {
    assert.ok(item.guide?.effect, item.name);
    assert.equal(Boolean(item.guide.unlock), item.requiresUnlock, item.name);
  }
  const names = (query: string) => filterMutations(mutationCatalog, query).map(item => item.name);
  assert.deepEqual(names('95% food'), ['Gastronomic Regeneration']);
  assert.deepEqual(names('2 km'), ['Multichambered Lungs']);
  assert.deepEqual(names('80% fullness'), ['Heightened Ghrelin']);
});

test('the damage tables show the weight caps and continuous hunger bonus for each tier', () => {
  const card = (id: string) => renderToStaticMarkup(createElement(MutationCard, {mutation: mutationCatalog.find(item => item.id === id)!}));
  const row = (label: string, ...cells: string[]) => '<tr><th scope="row">' + label + '</th>' + cells.map(value => '<td>' + value + '</td>').join('') + '</tr>';
  const defense = card('congenital-hypoalgesia');
  assert.ok(defense.includes(row('1,000 kg', '0%', '0%', '0%')));
  assert.ok(defense.includes(row('900 kg', '5%', '5%', '5%')));
  assert.ok(defense.includes(row('600 kg', '15%', '20%', '20%')));
  assert.ok(defense.includes(row('500 kg', '15%', '20%', '25%')));
  const hunger = card('hypermetabolic-inanition');
  assert.ok(hunger.includes(row('100%', '0%', '0%', '0%')));
  assert.ok(hunger.includes(row('50%', '7.5%', '10%', '12.5%')));
  assert.ok(hunger.includes(row('25%', '11.25%', '15%', '18.75%')));
  assert.ok(hunger.includes(row('0%', '15%', '20%', '25%')));
});
