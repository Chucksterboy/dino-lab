import { readFile } from 'node:fs/promises';
import path from 'node:path';

const bindingFile = new URL('../src/data/raw/native-attack-links.json', import.meta.url);
const { species: attackLinks } = JSON.parse(await readFile(bindingFile, 'utf8'));

function attackName(row) {
  const names = {
    'Damage.AltBite': 'Directional attack',
    'Damage.AltBiteSwimming': 'Directional attack (swimming)',
    'Damage.AltBiteUnderwater': 'Directional attack (underwater)',
    'Damage.ClawSwipe': 'Claw swipe',
    'Spit.Damage': 'Spit',
  };
  const words = row.replace(/^Damage\./, '').replace(/\./g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return names[row] ?? words.charAt(0).toUpperCase() + words.slice(1);
}

function attackMechanics(name, balance, wildlife) {
  const result = [];
  const baseBite = balance['Damage.Bite'];
  for (const [row, link] of Object.entries(attackLinks[name] ?? {})) {
    if (row === 'Damage.Bite' && !wildlife) continue;
    const baseDamage = balance[row];
    if (!(baseDamage > 0) || !(baseBite > 0) || /SelfStagger/.test(row)) continue;
    const value = wildlife ? baseDamage : baseDamage / baseBite;
    const description = link.references ? 'Damage row referenced by ' + link.references.join(', ') + '.'
      : link.nativeAbility ? 'Damage row bound by the native class of ' + link.nativeAbility + '.'
      : link.matchingAbility ? 'Damage row shares its attack name with the equipped ' + link.matchingAbility + '.'
      : 'Base bite damage.';
    result.push({
      id: name.toLowerCase() + '-' + row.toLowerCase().replaceAll('.', '-'), name: attackName(row),
      chart: wildlife ? 'none' : 'bite', mode: wildlife ? 'absolute' : 'multiplier',
      value, baseDamage, baseBite, minGrowth: 0, color: '#9ad1ff', description,
      sourceId: 'installed-game-files',
      raw: { 'Balance row': row, 'Native damage': String(baseDamage), 'Native bite': String(baseBite), Value: String(value),
        'Ability': link.references?.join(', ') ?? link.nativeAbility ?? link.matchingAbility ?? '', 'Association': link.references ? 'Serialized reference' : link.nativeAbility ? 'Native ability default' : link.matchingAbility ? 'Matching ability name' : 'Balance row' },
    });
  }
  return result;
}

const durationRows = {
  staminaDrain: 'Stamina.Spending.Sprinting', fastSwimDuration: 'Stamina.Spending.FastSwim',
  slowSwimDuration: 'Stamina.Spending.SlowSwim', mudDuration: 'Stamina.Spending.MudWalking',
  staminaRegen: 'Stamina.Regen.Standing', hunger: 'Hunger.Decay', thirst: 'Thirst.Decay',
  oxygen: 'Oxygen.Decay', oxygenRegen: 'Oxygen.Regen', staminaStand: 'Stamina.Regen.Standing',
  bloodStand: 'Blood.Regen.Standing', healthStand: 'Health.Regen',
};

function restDuration(keys, rate) {
  if (!(rate > 0) || !keys?.length) return null;
  let gained = 0;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i-1], b = keys[i], dt = b.Time-a.Time;
    const dx1 = /Both|Leave/.test(a.TangentWeightMode) ? a.LeaveTangentWeight / Math.hypot(1, a.LeaveTangent) : dt/3;
    const dx2 = /Both|Arrive/.test(b.TangentWeightMode) ? b.ArriveTangentWeight / Math.hypot(1, b.ArriveTangent) : dt/3;
    const linear = a.InterpMode === 'RCIM_Linear';
    let lastTime = a.Time, lastValue = a.Value;
    // Integrate in the Bezier parameter, evaluating both time and value so weighted tangents retain their native timing.
    for (let step = 1; step <= 2048; step++) {
      const t = step/2048, u = 1-t;
      const bezier = (p,q,r,s) => u**3*p + 3*u*u*t*q + 3*u*t*t*r + t**3*s;
      const time = linear ? a.Time+dt*t : bezier(a.Time,a.Time+dx1,b.Time-dx2,b.Time);
      const value = linear ? a.Value+(b.Value-a.Value)*t : bezier(a.Value,a.Value+a.LeaveTangent*dx1,b.Value-b.ArriveTangent*dx2,b.Value);
      const gain = rate*(time-lastTime)*(value+lastValue)/2;
      if (gained+gain >= 100) return lastTime+(time-lastTime)*(100-gained)/gain;
      gained+=gain;
      lastTime=time;
      lastValue=value;
    }
  }
  const last=keys.at(-1);
  return last.Value>0 ? last.Time+(100-gained)/(rate*last.Value) : null;
}

export async function buildNativeCombat(name, balance, assetDir, wildlife=false) {
  const internal = name === 'Beipiosaurus' ? 'Beipiaosaurus' : name;
  const curves = JSON.parse(await readFile(path.join(assetDir, internal+'-curves.json'), 'utf8'));
  const baselineValues = {};
  for (const [metric,row] of Object.entries(durationRows)) {
    const rate=balance[row];
    const signed = /Spending|Decay/.test(row) ? -rate : rate;
    baselineValues[metric] = Number.isFinite(signed) && signed !== 0 ? 100/signed : null;
  }
  const keys=curves.find(curve=>curve.File.endsWith('_RestCurve.uasset'))?.Channels[1]?.Keys;
  if (keys?.length) {
    const ceiling=Math.max(...keys.map(k=>k.Value));
    const firstChange=keys.findIndex(k=>k.Value!==keys[0].Value);
    baselineValues.restFlatUntil=keys[Math.max(0,firstChange-1)].Time;
    baselineValues.restCeiling=ceiling;
    baselineValues.restCeilingAt=keys.find(k=>k.Value===ceiling).Time;
    baselineValues.staminaRest=restDuration(keys,balance['Stamina.Regen.Resting']);
    baselineValues.bloodRest=restDuration(keys,balance['Blood.Regen.Resting']);
    baselineValues.healthRest=restDuration(keys,balance['Health.Regen.Resting']);
  }
  return { mechanics: attackMechanics(name,balance,wildlife), baselineValues };
}
