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
  'Use','PickupBody','Scent','Vocalize','VoiceBroadcast','VoiceThreaten','AirBrake']);
for (const line of inputs.split(/\r?\n/)) {
  const match = /^\+ActionMappings=\(ActionName="([^"]+)".*\bKey=(\w+)\)/.exec(line);
  if (!match || !actions.has(match[1]) || match[2].startsWith('Gamepad')) continue;
  keys[match[1]] ??= (line.includes('bAlt=True') ? 'Alt + ' : '') + (keyLabels[match[2]] ?? match[2]);
}
const species = {};
for (const dino of dataset.species.filter(s => s.kind === 'playable')) {
  const name = dino.name === 'Beipiosaurus' ? 'Beipiaosaurus' : dino.name;
  const file = path.join(root, 'exports/mechanics', 'DA_' + name + 'GameplayAbilities.json');
  const grants = {};
  for (const entry of JSON.parse(read(file))[0].Properties.Abilities) {
    const bind = entry.Command.split('::').pop();
    // Automatic counterattacks have no player binding.
    const command = bind === 'ETIGameplayAbilityInputBinds_MAX' ? 'None' : bind;
    const ability = entry.GameplayAbilityClass?.ObjectName?.split("'")[1]?.replace(/_C$/, '');
    if (!ability || (!actions.has(command) && command !== 'None')) continue;
    // Keep combat inputs, including native classes that share /Script/TheIsle as their path.
    const combatInput = /Attack|Buck/.test(command) && !/^GA_(Vocal|ClamBreak|EggBreak|CorpseShake|Signal$)/.test(ability);
    const special = /ApexAmbush|Sparring|ToggleSpar|WaterLatch|ReleaseLatch|ClimberJump|DefenseStance|ToggleDefensiveStance|SharpenClaws|BaryonyxDefensiveCounter|VocalBroadcastGallimimus|VocalGenericGallimimus|VocalThreatenCerato|WaterSense|ImpalePickUp|StartFlight|HelixFlight|Spasm/.test(ability);
    if (!combatInput && !special) continue;
    const slot = grants[command] ??= [];
    if (!slot.includes(ability)) slot.push(ability);
  }
  species[dino.id] = grants;
}
// Resolve the cooldown attached to the granted class, including inherited defaults.
const cooldowns = {};
const objectClass = ref => ref?.ObjectName?.split("'")[1]?.replace(/_C$/, '');
function cooldownFor(name) {
  if (!name?.startsWith('GA_')) return;
  const file = path.join(root, 'attack-guide/ability-assets', name + '.json');
  if (!existsSync(file)) return;
  const assets = JSON.parse(read(file));
  const props = assets.find(a => a.Name === 'Default__' + name + '_C')?.Properties ?? {};
  const blue = assets.find(a => a.Name === name + '_C');
  if (!('CooldownGameplayEffectClass' in props)) return cooldownFor(objectClass(blue?.Super ?? blue?.SuperStruct));
  const effect = objectClass(props.CooldownGameplayEffectClass);
  if (!effect) return;
  const effectFile = path.join(root, 'capabilities-audit/ability-assets', effect + '.json');
  const defaults = JSON.parse(read(effectFile)).find(a => a.Name === 'Default__' + effect + '_C')?.Properties;
  const magnitude = defaults?.DurationMagnitude?.ScalableFloatMagnitude;
  if (defaults?.DurationPolicy?.endsWith('::HasDuration') && !magnitude?.Curve && Number.isFinite(magnitude?.Value)) return magnitude.Value;
}
for (const name of new Set(Object.values(species).flatMap(grants => Object.values(grants).flat()))) {
  const seconds = cooldownFor(name);
  if (seconds != null) cooldowns[name] = seconds;
}
// Put each input's short list on one line to keep game updates easy to review.
const snapshot = JSON.stringify({build:dataset.buildId, keys, cooldowns, species}, null, 2)
  .replace(/\[\n\s+("[^\]]*?")\n\s*\]/g, (_, entries) => '[' + entries.replace(/,\n\s+/g, ', ') + ']');
writeFileSync(new URL('../../src/data/raw/native-combat-inputs.json', import.meta.url), snapshot + '\n');
