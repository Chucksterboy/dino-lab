/** Extract the named Gateway player boxes, keeping only Dino Lab's playable roster. */
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const [source, destination] = process.argv.slice(2);
const read = path => readFileSync(path,'utf8');
const roster = JSON.parse(read(new URL('../../src/data/dataset.json',import.meta.url)))
  .species.filter(s=>s.kind==='playable').map(s=>s.id);
const records = read(source).trim().split(/\r?\n/).map(line=>JSON.parse(line));
const boxes = records.filter(r=>r.type==='BoxComponent' && r.name==='SpawnZone');
const zones = records.filter(r=>r.type==='BP_SpawnBounds_C').map(actor=>{
  const props = actor.obj.Properties;
  const box = boxes.find(b=>b.path===actor.path && b.outer===actor.i);
  assert.equal(box.i,Number(props.SpawnZoneArea.ObjectPath.split('.').at(-1)));
  assert.equal(props.RootComponent.ObjectPath,props.SpawnZoneArea.ObjectPath);
  const {RelativeLocation:pos,RelativeRotation:rot,RelativeScale3D:scale,BoxExtent:half,AttachParent} = box.obj.Properties;
  assert.ok(!AttachParent && !rot?.Pitch && !rot?.Roll);
  const species = props.CharacterClasses.map(c=>c.AssetPathName.match(/\/Dinosaurs\/.*\.BP_(\w+)_C$/)?.[1].toLowerCase())
    .map(id=>id==='beipiaosaurus'?'beipiosaurus':id).filter(id=>roster.includes(id)).sort();
  assert.ok(species.length && props.ZoneName.SourceString);
  return {name:props.ZoneName.SourceString, x:pos.X, y:pos.Y, width:2*half.X*Math.abs(scale?.X??1),
    height:2*half.Y*Math.abs(scale?.Y??1), yaw:rot?.Yaw??0, species};
}).sort((a,b)=>a.y-b.y);
assert.equal(zones.length,boxes.length);
assert.ok(roster.every(id=>zones.some(z=>z.species.includes(id))));
writeFileSync(destination,'[\n  '+zones.map(z=>JSON.stringify(z)).join(',\n  ')+'\n]\n');
