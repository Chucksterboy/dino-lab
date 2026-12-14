import assert from 'node:assert/strict';
import test from 'node:test';
import { playableSpecies } from '../src/data/index.ts';
import { idleRigs } from '../src/lib/idles/index.ts';
import { sampleAngle } from '../src/lib/idles/animate.ts';

test('every playable portrait has its own articulated loop with reachable joints', () => {
  assert.deepEqual(new Set(Object.keys(idleRigs)),new Set(playableSpecies.map(s=>s.id)));
  const movements=new Set<string>();
  for (const [id,rig] of Object.entries(idleRigs)) {
    assert.ok(rig.period>0 && rig.parts.length>=2,id);
    const visited=new Set<string>();
    function visit(parent?:string) {
      for (const part of rig.parts.filter(p=>p.parent===parent)) {
        assert.ok(!visited.has(part.name),id);
        visited.add(part.name);
        assert.ok(part.outline.length>=6 && part.outline.length%2===0,id);
        assert.ok(part.angle.length>=4 && new Set(part.angle).size>1,id);
        assert.equal(sampleAngle(part.angle,0),sampleAngle(part.angle,1),id);
        for (let i=0;i<120;i++) assert.ok(Number.isFinite(sampleAngle(part.angle,i/120)),id);
        visit(part.name);
      }
    }
    visit();
    assert.equal(visited.size,rig.parts.length,id);
    movements.add(JSON.stringify(rig.parts.map(part=>part.angle)));
  }
  assert.equal(movements.size,playableSpecies.length);
});
