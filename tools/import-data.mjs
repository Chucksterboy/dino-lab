/** Rebuild Dino Lab from the numeric export of installed EVRIMA build 26990233.
 * With --capture <exports>, first capture the bound curves and balance evidence from
 * the local CUE4Parse export. Without --capture, only checked-in native inputs are used.
 * --check verifies the generated application snapshot without writing it.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateCurve } from './native-rich-curve.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nativeDir = path.join(root, 'tools', 'game-files');
const nativeFile = path.join(nativeDir, '26990233.json');
const dataDir = path.join(root, 'src', 'data');
const read = async filename => JSON.parse(await fs.readFile(filename, 'utf8'));
const build = { buildId: 26990233, depotManifest: '4447233542586093770', patch: '0.22.164', capturedAt: '2026-11-29T00:00:00.000Z' };
const sourceId = 'installed-game-files';
const omittedSwims = {
  Allosaurus: ['slowSwim','fastSwim'], Austroraptor: ['slowSwim','fastSwim'],
  Beipiosaurus: ['slowSwim','fastSwim'], Carnotaurus: ['slowSwim','fastSwim'],
  Ceratosaurus: ['slowSwim','fastSwim'], Deinosuchus: ['slowSwim','fastSwim'],
  Gallimimus: ['slowSwim','fastSwim'], Herrerasaurus: ['slowSwim','fastSwim'],
  Hypsilophodon: ['fastSwim'], Omniraptor: ['slowSwim','fastSwim'],
  Pteranodon: ['fastSwim'], Tenontosaurus: ['slowSwim','fastSwim'],
};

const growthMetrics = [
  ['weight','Weight','kg','core','Weight'],
  ['bite','Bite force','','core','AttackPower'],
  ['speed','Sprint speed','km/h','core','SprintSpeed'],
  ['hp','Health pool','HP','core','MaxHealth'],
  ['walk','Walk','km/h','movement','WalkSpeed'],
  ['trot','Trot','km/h','movement','TrotSpeed'],
  ['sprint','Sprint','km/h','movement','SprintSpeed'],
  ['crouch','Crouch','km/h','movement','CrouchSpeed'],
  ['slowSwim','Slow swim','km/h','movement','SlowSwimSpeed'],
  ['fastSwim','Fast swim','km/h','movement','FastSwimSpeed'],
  ['waterWalk','Water walk','km/h','movement','WaterWalkSpeed'],
  ['waterSprint','Water sprint','km/h','movement','WaterSprintSpeed'],
  ['crouchSprint','Crouch sprint','km/h','movement','CrouchSprintSpeed'],
  ['takeoff','Takeoff','km/h','movement','TakeoffSpeed'],
  ['maxStamina','Maximum stamina','','core','MaxStamina'],
];
const rateMetrics = [
  ['staminaDrain','Sprint · 100 stamina','s','survival','Stamina.Spending.Sprinting'],
  ['fastSwimDuration','Fast swim · 100 stamina','s','survival','Stamina.Spending.FastSwim'],
  ['slowSwimDuration','Slow swim · 100 stamina','s','survival','Stamina.Spending.SlowSwim'],
  ['mudDuration','Mud walking · 100 stamina','s','survival','Stamina.Spending.MudWalking'],
  ['staminaRegen','Standing refill · 100 stamina','s','recovery','Stamina.Regen.Standing'],
  ['hunger','100 hunger','s','survival','Hunger.Decay'],
  ['thirst','100 thirst','s','survival','Thirst.Decay'],
  ['oxygen','100 oxygen','s','survival','Oxygen.Decay'],
  ['oxygenRegen','Refill · 100 oxygen','s','recovery','Oxygen.Regen'],
  ['restFlatUntil','Rest ramp starts','s','recovery','RestCurve'],
  ['restCeiling','Maximum rest multiplier','×','recovery','RestCurve'],
  ['restCeilingAt','Maximum rest reached','s','recovery','RestCurve'],
  ['staminaRest','Resting refill · 100 stamina','s','recovery','Stamina.Regen.Resting'],
  ['staminaStand','Standing refill · 100 stamina','s','recovery','Stamina.Regen.Standing'],
  ['bloodRest','Resting refill · 100 blood','s','recovery','Blood.Regen.Resting'],
  ['bloodStand','Standing refill · 100 blood','s','recovery','Blood.Regen.Standing'],
  ['healthRest','Resting refill · 100 health','s','recovery','Health.Regen.Resting'],
  ['healthStand','Standing refill · 100 health','s','recovery','Health.Regen'],
];
const metrics = [...growthMetrics, ...rateMetrics].map(([key,label,unit,group,sourceColumn]) => ({key,label,unit,group,sourceColumn}));
// Used by venom and hallucination damage without adding another visible stat.
const boundAttributes = [...growthMetrics, ['defensePower', '', '', '', 'DefensePower']];

async function capture(exportDir) {
  const {buildNativeCombat} = await import('./native-combat-data.mjs');
  const allNames = await read(path.join(exportDir,'index.json'));
  const entities = new Set(['Human','BabyBoar','Boar','Compy','Pterodactylus']);
  const names = allNames.filter(name => !entities.has(name));
  if (names.length !== 23) throw new Error('Expected all 23 playable species from build 26990233.');
  const tablesDir = path.join(exportDir,'mechanics');
  const tableFiles = await fs.readdir(tablesDir);
  const assets = new Map();
  for (const file of (await fs.readdir(exportDir)).filter(f => f.endsWith('-curves.json'))) {
    for (const asset of await read(path.join(exportDir,file))) {
      const packagePath = '/Game/' + asset.Path.split('/Content/')[1] + '.0';
      assets.set(packagePath, asset.Channels);
    }
  }
  const curves = {}, species = [];
  for (const nativeName of names) {
    const name = nativeName === 'Beipiaosaurus' ? 'Beipiosaurus' : nativeName;
    const filename = tableFiles.find(f => f.startsWith('DT_'+nativeName) && f.includes('AttributeCurves'));
    const table = (await read(path.join(tablesDir,filename)))[0];
    const balance = await read(path.join(exportDir,nativeName+'-balance.json'));
    const bindings = {};
    for (const [key,,, ,attr] of boundAttributes) {
      const target = table.Rows[attr]?.AttributeCurve?.ObjectPath;
      if (!target || omittedSwims[name]?.includes(key)) continue;
      if (!assets.has(target)) throw new Error('Unresolved bound curve: ' + name + ' ' + target);
      bindings[key] = target;
      const channels = assets.get(target).slice(0,2).map(channel =>
        key === 'defensePower' && !channel.Keys.length && channel.DefaultValue === 1
          ? {...channel, Keys:[{Time:0, Value:1, InterpMode:'RCIM_Constant'}]} : channel);
      for (const channel of channels) {
        if (!channel.Keys.length || channel.PreInfinityExtrap !== 'RCCE_Constant' || channel.PostInfinityExtrap !== 'RCCE_Constant')
          throw new Error('Unsupported native channel/extrapolation: '+target);
      }
      curves[target] ??= channels.map(channel => channel.Keys);
    }
    const {mechanics,baselineValues} = await buildNativeCombat(name,balance,exportDir);
    species.push({name,nativeName,table:table.Name,bindings,biteBase:balance['Damage.Bite'],baselineValues,mechanics});
  }
  return { ...build, curves, species };
}

async function captureWildlife(exportDir) {
  const directory = path.join(exportDir,'wildlife');
  const exported = await read(path.join(directory,'animal-curves.json'));
  const animals = new Map(exported.map(asset => {
    const virtualPath = '/Game/' + asset.path.split('/Content/')[1].replace(/\.uasset$/i,'.0');
    return [virtualPath.toLowerCase(), asset.rows];
  }));
  const hypsiCurves = await read(path.join(exportDir,'Hypsilophodon-curves.json'));
  const defenseCurve = hypsiCurves.find(c => c.File === 'ATT_Hypsilophodon_DefensePower.uasset');
  const species = [];
  const verifiedAttributes = [
    ['weight','Weight'], ['hp','MaxHealth'], ['walk','WalkSpeed'], ['trot','TrotSpeed'],
    ['speed','SprintSpeed'], ['sprint','SprintSpeed'],
  ];
  for (const name of ['Boar','Bullfrog','Chicken','Crab','Deer','Goat','Rabbit','Seaturtle']) {
    const [table] = await read(path.join(directory,'ATT_'+name+'AttributeCurves.json'));
    const values = Object.fromEntries(metrics.map(metric => [metric.key,null]));
    const nativeBindings = {};
    const defenseBinding = table.Rows.DefensePower?.AttributeCurve?.ObjectPath;
    if (defenseBinding !== '/Game/'+defenseCurve.Path.split('/Content/')[1]+'.0') throw new Error('Unknown wildlife defense binding: '+name);
    nativeBindings.defensePower = defenseBinding;
    for (const [key,attribute] of verifiedAttributes) {
      const target = table.Rows[attribute]?.AttributeCurve?.ObjectPath;
      if (!target) continue;
      const channels = animals.get(target.toLowerCase());
      if (!channels || channels.length < 2) throw new Error('Missing exported wildlife curve: ' + target);
      const adult = channels[0].atAdult;
      if (!Number.isFinite(adult) || adult !== channels[1].atAdult) continue;
      values[key] = attribute.endsWith('Speed') ? adult * 0.036 : adult;
      nativeBindings[key] = target;
    }
    if (name === 'Boar') {
      const balance = await read(path.join(exportDir,'Boar-balance.json'));
      if (Number.isFinite(balance['Damage.Bite'])) {
        values.bite = balance['Damage.Bite'];
        nativeBindings.bite = 'DT_BoarBalance / Damage.Bite';
      }
    }
    const samples = ['Prime','Frail'].map(state => ({
      growth:100, state, stage:'Fixed reference', sourceId, peak:false, evicted:false,
      values, defensePower:evaluateCurve(defenseCurve.Channels[state === 'Prime' ? 1 : 0].Keys, 1), raw:{},
    }));
    species.push({id:name.toLowerCase(),name,kind:'wildlife',aliases:[],samples,mechanics:[],nativeTable:table.Name,nativeBindings});
  }
  return {species};
}

function growthSamples(specimen, curves) {
  const samples = [];
  const baseline = Object.fromEntries(metrics.map(metric => [metric.key,null]));
  Object.assign(baseline,specimen.baselineValues);
  for (let growth=0; growth<=100; growth++) {
    for (const [channel,state] of ['Frail','Prime'].entries()) {
      const values = {...baseline};
      let attackPower, defensePower;
      for (const [key,,, ,attr] of boundAttributes) {
        const target = specimen.bindings[key];
        if (!target) continue;
        const scale = attr === 'AttackPower' ? specimen.biteBase : attr.endsWith('Speed') ? 0.036 : 1;
        const attributeValue = evaluateCurve(curves[target][channel], growth/100);
        const value = attributeValue * scale;
        if (!Number.isFinite(value)) throw new Error('Invalid growth value: '+[specimen.name,state,growth,key].join('/'));
        if (attr === 'AttackPower') attackPower = attributeValue;
        if (attr === 'DefensePower') defensePower = attributeValue;
        else values[key] = value;
      }
      samples.push({state,growth,stage:growth+'% growth',peak:false,evicted:false,sourceId,values,attackPower,defensePower,raw:{}});
    }
  }
  return samples;
}

function sanctuaryMarkers(name, weightChannels, limits) {
  if (!limits || ![limits.firstStingKg, limits.fullSwarmKg].every(n => Number.isFinite(n) && n >= 0))
    throw new Error('Missing or invalid sanctuary weights for ' + name);
  const markers = { Frail: [], Prime: [] };
  for (const [channel, state] of ['Frail', 'Prime'].entries()) {
    const keys = weightChannels[channel];
    // Include native knots between whole-percent samples (e.g. Triceratops).
    const stops = [...new Set([0, ...keys.map(key => key.Time).filter(t => t > 0 && t < 1), 1])].sort((a, b) => a - b);
    for (const [kind, weightKg] of [['sting', limits.firstStingKg], ['swarm', limits.fullSwarmKg]]) {
      if (weightKg === 0) continue;
      const i = stops.findIndex(time => evaluateCurve(keys, time) >= weightKg);
      if (i < 0) continue;
      let low = stops[Math.max(0, i - 1)], high = stops[i];
      for (let step = 0; step < 48 && low < high; step++) {
        const mid = (low + high) / 2;
        if (evaluateCurve(keys, mid) >= weightKg) high = mid;
        else low = mid;
      }
      markers[state].push({ kind, weightKg, growth: high * 100 });
    }
  }
  return markers;
}

async function readDiets(input) {
  const capture = await read(path.join(dataDir,'raw/native-diets.json'));
  if (capture.buildId !== input.buildId || capture.patch !== input.patch) throw new Error('Native diet capture version mismatch.');
  const result = new Map();
  const categories = new Set(['Carnivore','Herbivore','Omnivore','Scavenger']);
  for (const record of capture.records) {
    const specimen = input.species.find(s => s.name === record.name || s.nativeName === record.name);
    if (!specimen || result.has(specimen.name) || !categories.has(record.diet)) throw new Error('Invalid native diet record: '+record.name);
    result.set(specimen.name,record.diet);
  }
  return result;
}

async function buildDataset(input) {
  if (input.buildId !== build.buildId) throw new Error('Unexpected engine build for the current audit.');
  const diets = await readDiets(input);
  const beeLimits = await read(path.join(nativeDir, 'sanctuary-26990233.json'));
  if (beeLimits.buildId !== input.buildId || beeLimits.patch !== input.patch) throw new Error('Sanctuary capture version mismatch.');
  const playable = input.species.map(specimen => ({
    id: specimen.name.toLowerCase(), name: specimen.name,
    aliases: specimen.nativeName === specimen.name ? [] : [specimen.nativeName],
    kind: 'playable', diet: diets.get(specimen.name) ?? null, nativeTable: specimen.table, nativeBindings: specimen.bindings,
    sanctuary: sanctuaryMarkers(specimen.name, input.curves[specimen.bindings.weight], beeLimits.records[specimen.name]),
    samples: growthSamples(specimen,input.curves), mechanics: specimen.mechanics,
  }));
  const wildlife = await read(path.join(dataDir,'raw/native-wildlife.json'));
  const species = [...playable,...wildlife.species].sort((a,b)=>a.name.localeCompare(b.name,'en'));
  for (const entry of species) {
    if ([...entry.samples,...entry.mechanics].some(record => record.sourceId !== sourceId))
      throw new Error('Non-native record in '+entry.name);
  }
  const counts = {
    playable: playable.length, wildlife: wildlife.species.length,
    nativeRows: species.reduce((n,s) => n+s.samples.length,0),
    mechanics: species.reduce((n,s) => n+s.mechanics.length,0),
  };
  return {
    schemaVersion:2, buildId:input.buildId, patch:input.patch, importedAt:input.capturedAt,
    sources:[{id:sourceId,title:'EVRIMA game files',url:'',patch:input.patch,capturedAt:input.capturedAt,
      description:'Steam build '+input.buildId+' · depot 376212, manifest '+input.depotManifest}],
    metrics,species,counts,caveats:[],
  };
}

const captureIndex = process.argv.indexOf('--capture');
if (captureIndex >= 0) {
  const exportDir = process.argv[captureIndex+1];
  if (!exportDir) throw new Error('Pass the directory containing the game exports after --capture.');
  const directory = path.resolve(exportDir);
  const input = await capture(directory);
  const wildlife = await captureWildlife(directory);
  await fs.mkdir(nativeDir,{recursive:true});
  await fs.writeFile(nativeFile,JSON.stringify(input)+'\n');
  await fs.writeFile(path.join(dataDir,'raw/native-wildlife.json'),JSON.stringify(wildlife,null,2)+'\n');
}
const output = JSON.stringify(await buildDataset(await read(nativeFile)));
const target = path.join(dataDir,'dataset.json');
if (process.argv.includes('--check')) {
  if (output !== await fs.readFile(target,'utf8')) throw new Error('Native dataset differs from its source export.');
} else {
  await fs.writeFile(target,output);
}
console.log('Native dataset verified for build '+build.buildId);
