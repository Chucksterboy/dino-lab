/** Generate the playable-species comparison for Patch Notes. Pass --check to verify it. */
import { readFile, writeFile } from 'node:fs/promises';
import { curveMaximum, evaluateCurve } from './native-rich-curve.mjs';

const read = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const [previous, current, dataset] = await Promise.all([
  read('./game-files/26990233.json'),
  read('./game-files/27525491.json'),
  read('../src/data/dataset.json'),
]);
if (current.buildId !== dataset.buildId || current.patch !== dataset.patch) {
  throw new Error('Patch Notes and the species library must use the same game build.');
}

const playable = dataset.species.filter(species => species.kind === 'playable');
const byName = new Map(playable.map(species => [species.name, species.id]));
function indexById(capture) {
  const index = new Map();
  for (const entry of capture.species) {
    const id = byName.get(entry.name);
    if (!id || index.has(id)) throw new Error(`Unexpected or duplicate species in ${capture.patch}: ${entry.name}`);
    index.set(id, entry);
  }
  return index;
}

const oldEntries = indexById(previous);
const newEntries = indexById(current);
const checkpoints = [75, 87.5, 100];

function stats(capture, entry, channel, sample) {
  const at = metric => {
    const keys = capture.curves[entry.bindings[metric]]?.[channel];
    if (!keys?.length) throw new Error(`Missing ${metric} curve for ${entry.name} in ${capture.patch}`);
    return sample(keys);
  };
  const point = {
    weight: at('weight'),
    speed: at('speed') * 0.036, // cm/s to km/h
    bite: at('bite') * entry.biteBase,
  };
  if (!Object.values(point).every(Number.isFinite)) {
    throw new Error(`Invalid comparison values for ${entry.name} in ${capture.patch}`);
  }
  return point;
}

// Evaluate 87.5% directly. The species library stores only whole percentages.
function snapshot(capture, entry, channel) {
  return Object.fromEntries(checkpoints.map(growth => [
    growth, stats(capture, entry, channel, keys => evaluateCurve(keys, growth / 100)),
  ]));
}

const records = playable.map(({id}) => {
  const before = oldEntries.get(id);
  const after = newEntries.get(id);
  if (!after || (!before && id !== 'baryonyx')) throw new Error(`Missing game data for ${id}`);
  const compare = channel => ({
    previous: before ? snapshot(previous, before, channel) : null,
    current: snapshot(current, after, channel),
  });
  // Compare against the best adult value of each stat on the old Prime channel.
  const previousPrimeMax = before ? stats(previous, before, 1, keys => curveMaximum(keys, 0.75, 1)) : null;
  return {id, previousPrimeMax, Prime: compare(1), Frail: compare(0)};
});

const output = JSON.stringify({
  previousPatch: previous.patch, patch: current.patch,
  previousBuild: previous.buildId, build: current.buildId, records,
}, null, 2) + '\n';
const target = new URL('../src/data/patch-comparison.json', import.meta.url);
if (process.argv.includes('--check')) {
  const saved = await readFile(target, 'utf8');
  if (saved.replaceAll('\r\n', '\n') !== output) throw new Error('Run node tools/patch-comparison.mjs to refresh Patch Notes.');
} else {
  await writeFile(target, output);
}
console.log(`Compared ${records.length} playable species between ${previous.patch} and ${current.patch}.`);
