// Usage: node tools/game-files/capture-combat-inputs.mjs <game-file export directory>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
if (!root) throw new Error('Pass the directory containing exports/mechanics and the exported DefaultInput.ini.');
const read = file => readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
const dataset = JSON.parse(read(new URL('../../src/data/dataset.json', import.meta.url)));
const inputs = read(path.join(root, 'mutation-inspect/exports/TheIsle_Config_DefaultInput.ini'));
const keys = {};
const keyLabels = { LeftMouseButton:'LMB', RightMouseButton:'RMB', SpaceBar:'Space', LeftControl:'Left Ctrl', One:'1', Three:'3' };
const actions = new Set(['PrimaryAttack','PrimaryAttackB','SecondaryAttack','SecondaryAttackB','Buck','Crouch','Jump',
  'Use','PickupBody','Scent','Vocalize','VoiceBroadcast','VoiceThreaten','AirBrake','Reload','TogglePrints']);
for (const line of inputs.split(/\r?\n/)) {
  const match = /^\+ActionMappings=\(ActionName="([^"]+)".*\bKey=(\w+)\)/.exec(line);
  if (!match || !actions.has(match[1]) || match[2].startsWith('Gamepad')) continue;
  keys[match[1]] ??= (line.includes('bAlt=True') ? 'Alt + ' : '') + (keyLabels[match[2]] ?? match[2]);
}
const species = {};
const stamina = {};
const referencedRows = JSON.parse(read(path.join(root,'capabilities-audit/ability-row-names.json')));
const shared = JSON.parse(read(path.join(root,'capabilities-audit/ability-assets/DA_DinosaurGameplayAbilities.json')))[0].Properties.Abilities;
const sharedTracking = shared.filter(entry => /'TIGameplayAbilityToggleFootprintScent'|'GA_FootprintScent_C'/.test(entry.GameplayAbilityClass?.ObjectName));
for (const dino of dataset.species.filter(s => s.kind === 'playable')) {
  const name = dino.name === 'Beipiosaurus' ? 'Beipiaosaurus' : dino.name;
  const file = path.join(root, 'exports/mechanics', 'DA_' + name + 'GameplayAbilities.json');
  const balance = JSON.parse(read(path.join(root, '../core/exports', name + '-balance.json')));
  // Fixed costs are fractions of the stamina pool. Continuous spending and
  // regeneration have different units and must never be treated as hit costs.
  stamina[dino.id] = Object.fromEntries(Object.entries(balance)
    .filter(([row,v]) => /^Stamina\.(?!Spending|Regen)/.test(row) && v < 0 && v >= -1)
    .map(([row,v]) => [row.slice(8),Math.round(-v * 10000) / 100]));
  const grants = {};
  for (const entry of [...JSON.parse(read(file))[0].Properties.Abilities, ...sharedTracking]) {
    const bind = entry.Command.split('::').pop();
    // Automatic counterattacks have no player binding.
    const command = bind === 'ETIGameplayAbilityInputBinds_MAX' ? 'None' : bind;
    const ability = entry.GameplayAbilityClass?.ObjectName?.split("'")[1]?.replace(/_C$/, '');
    if (!ability || (!actions.has(command) && command !== 'None')) continue;
    // Keep combat inputs, including native classes that share /Script/TheIsle as their path.
    const combatInput = /Attack|Buck/.test(command) && !/^GA_Vocal/.test(ability);
    const special = /ApexAmbush|Sparring|ToggleSpar|WaterLatch|ReleaseLatch|ClimberJump|DefenseStance|ToggleDefensiveStance|SharpenClaws|BaryonyxDefensiveCounter|VocalBroadcastGallimimus|VocalGenericGallimimus|VocalThreatenCerato|WaterSense|ImpalePickUp|StartFlight|HelixFlight|Spasm/.test(ability);
    const contextual = /^(GA_(BeipiForage|Forage|Spear|FootprintScent|CancelSecondary)|TIGameplayAbilityToggleFootprintScent)$/.test(ability);
    if (!combatInput && !special && !contextual && !/^GA_(Scent($|_)|SignalHoldVocalKey|VocalVenom)/.test(ability)) continue;
    const slot = grants[command] ??= [];
    if (!slot.includes(ability)) slot.push(ability);
  }
  species[dino.id] = grants;
}
// Resolve the cooldown attached to the granted class, including inherited defaults.
const cooldowns = {};
const hitChecks = {};
const buckTimes = {};
const buckDamage = {};
const attackCosts = {};
const delays = {};
const movement = {};
const fractures = {};
const scent = {};
const zeroStamina = [];
const needsHealthyLegs = [];
const objectClass = ref => ref?.ObjectName?.split("'")[1]?.replace(/_C$/, '');
// Child abilities often contain only their overrides, e.g. the species-specific
// buck can inherit its schedule independently from its cooldown.
function defaultsFor(name, seen = new Set()) {
  if (!name?.startsWith('GA_')) return;
  if (seen.has(name)) throw new Error('Ability inheritance loop at ' + name);
  seen.add(name);
  const file = path.join(root, 'attack-guide/ability-assets', name + '.json');
  if (!existsSync(file)) return;
  const assets = JSON.parse(read(file));
  const props = assets.find(a => a.Name === 'Default__' + name + '_C')?.Properties ?? {};
  const blue = assets.find(a => a.Name === name + '_C');
  return {...defaultsFor(objectClass(blue?.Super ?? blue?.SuperStruct), seen), ...props};
}
function cooldownFor(props) {
  const effect = objectClass(props.CooldownGameplayEffectClass);
  if (!effect) return;
  const effectFile = path.join(root, 'capabilities-audit/ability-assets', effect + '.json');
  const defaults = JSON.parse(read(effectFile)).find(a => a.Name === 'Default__' + effect + '_C')?.Properties;
  const magnitude = defaults?.DurationMagnitude?.ScalableFloatMagnitude;
  if (defaults?.DurationPolicy?.endsWith('::HasDuration') && !magnitude?.Curve && Number.isFinite(magnitude?.Value)) return magnitude.Value;
}
for (const name of new Set(Object.values(species).flatMap(grants => Object.values(grants).flat()))) {
  const props = defaultsFor(name) ?? {};
  if (/^GA_Scent($|_)/.test(name)) {
    if (!Number.isFinite(props.ScentLingerDuration)) throw new Error('Missing scent duration for ' + name);
    scent[name] = {linger:props.ScentLingerDuration, swimming:props.bCanScentWhileSwimming === true};
  }
  // A few child classes reference the stamina row in the asset's name map
  // but omit the inherited property. Accept only an unambiguous reference.
  const rows = (referencedRows[name] ?? []).filter(row => row.startsWith('Stamina.'));
  const cost = props.StaminaCostName ?? (rows.length === 1 ? rows[0] : undefined);
  if (cost?.startsWith('Stamina.')) {
    const swim = props.SwimmingStaminaCostName;
    attackCosts[name] = [cost.slice(8)];
    if (swim?.startsWith('Stamina.') && swim !== cost) attackCosts[name].push(swim.slice(8));
  }
  const delay = {};
  const motion = {};
  for (const suffix of ['','F','45','90','135','180']) {
    const seconds = props['EndDelay' + suffix];
    if (Number.isFinite(seconds) && seconds > 0) delay[suffix || 'all'] = seconds;
    // Only use the directional attack fields. Some sparring subclasses
    // repurpose the unsuffixed field for movement speed.
    if (suffix && name.startsWith('GA_Directional')) {
      const duration = props['MovementDuration' + suffix];
      if (Number.isFinite(duration) && duration > 0) motion[suffix] = duration;
    }
  }
  if (Object.keys(delay).length) delays[name] = delay;
  if (Object.keys(motion).length) movement[name] = motion;
  const seconds = cooldownFor(props);
  if (seconds != null) cooldowns[name] = seconds;
  if (props.bCanAttackWithoutStamina === true) zeroStamina.push(name);
  if (props.bBlockedByLegsFracture === true) needsHealthyLegs.push(name);
  if (props.FractureChance > 0 && props.FractureChance <= 1) {
    fractures[name] = {base:props.FractureMultiplier, curve:objectClass(props.FractureMultiplierCurve)};
  }
  if (name.startsWith('GA_PounceStruggle')) {
    if (!props.PounceStruggleTimes?.length) throw new Error('Missing buck timing for ' + name);
    buckTimes[name] = props.PounceStruggleTimes;
    if (!Number.isFinite(props.StaminaDamage)) throw new Error('Missing buck damage for ' + name);
    buckDamage[name] = props.StaminaDamage;
  }
  const windows = {};
  for (const direction of ['','Forward','Side','F','45','90','135','180']) {
    const times = props['TraceTimes' + direction];
    if (!Array.isArray(times) || !times.length) continue;
    if (!times.every(time => Number.isFinite(time) && time >= 0)) throw new Error('Bad trace time for ' + name);
    windows[direction || 'hit'] = [Math.min(...times), Math.max(...times)];
  }
  if (Object.keys(windows).length) hitChecks[name] = windows;
}
// Put each input's short list on one line to keep game updates easy to review.
const snapshot = JSON.stringify({build:dataset.buildId, keys, cooldowns, species, zeroStamina, needsHealthyLegs, buckTimes, hitChecks,
  buckDamage, stamina, attackCosts, delays, movement, scent, fractures}, null, 2)
  .replace(/\[\n\s+([\d.,\s]+)\n\s*\]/g, (_, entries) => '[' + entries.replace(/,\s+/g, ', ') + ']')
  .replace(/\[\n\s+("[^\]]*?")\n\s*\]/g, (_, entries) => '[' + entries.replace(/,\n\s+/g, ', ') + ']');
writeFileSync(new URL('../../src/data/raw/native-combat-inputs.json', import.meta.url), snapshot + '\n');
