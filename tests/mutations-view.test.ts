import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { mutationCatalog } from '../src/data/mutations.ts';
import { filterMutations, MutationCard, MutationsView } from '../src/components/MutationsView.tsx';

test('the searchable mutation tab renders all described records and their native groups', () => {
  const html = renderToStaticMarkup(createElement(MutationsView));
  assert.equal((html.match(/<article\b/g) ?? []).length, 41);
  assert.match(html, /aria-label="Search mutations"/);
  assert.match(html, /aria-label="Mutation category"/);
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
});

test('the card displays levels for a native magnitude and leaves a switch without a strength list', () => {
  const card = (name: string) => renderToStaticMarkup(createElement(MutationCard, {mutation: mutationCatalog.find(item => item.name === name)!}));
  assert.match(card('Hemomania'), /Default.*5%.*Entombed 1.*7%.*Entombed 2.*10%/s);
  assert.doesNotMatch(card('Reniculate Kidneys'), /Entombed/);
  assert.match(card('Reniculate Kidneys'), /Unlock required/);
});
