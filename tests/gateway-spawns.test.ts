import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GatewayLayers } from '../src/components/GatewayLayers.tsx';
import { SpawnControls } from '../src/components/SpawnControls.tsx';
import { playableSpecies } from '../src/data/index.ts';
import { fitSpawns, spawnAreas, spawnsFor } from '../src/lib/gateway-spawns.ts';
import { mapScale } from '../src/lib/gateway-map.ts';

test('Gateway spawn volumes cover the full playable roster without duplicates', () => {
  assert.equal(new Set(spawnAreas.map(a=>a.name)).size,13);
  const links=spawnAreas.flatMap(area=>area.species);
  assert.equal(links.length,116);
  assert.deepEqual(new Set(links),new Set(playableSpecies.map(s=>s.id)));
  for (const area of spawnAreas) {
    assert.equal(new Set(area.species).size,area.species.length);
    const [a,b,c]=area.corners;
    assert.ok(Math.abs(Math.hypot(b.x-a.x,b.y-a.y)-area.width)<.001);
    assert.ok(Math.abs(Math.hypot(c.x-b.x,c.y-b.y)-area.height)<.001);
  }
  assert.deepEqual(spawnsFor('pteranodon').map(a=>a.name),['Water Access']);
  assert.deepEqual(spawnsFor('deinosuchus').map(a=>a.name),['North Lake','Water Access','East Lake','Swamps Center']);
  assert.deepEqual(spawnsFor('baryonyx').map(a=>a.name),[
    'North Lake','Water Access','East Lake','East Jungle','Jungle I Sector','K/L 15/16','Swamps Center','Southern Beach'
  ]);
});

test('all and single spawn views fit rotated corners beside the open controls', () => {
  const groups=[...playableSpecies.map(s=>spawnsFor(s.id)), ...spawnAreas.map(a=>[a])];
  for (const [w,h] of [[930,485],[1230,677],[1750,825]]) {
    for (const areas of groups) {
      const camera=fitSpawns(areas,w,h), scale=mapScale(w,h,camera.zoom);
      for (const point of areas.flatMap(a=>a.corners)) {
        const x=(point.x-camera.x)*scale+w/2, y=(point.y-camera.y)*scale+h/2;
        assert.ok(x>208 && x<w-50 && y>0 && y<h);
      }
    }
  }
});

test('numbered spawn areas coexist with existing zone layers and clear independently', () => {
  const areas=spawnsFor('austroraptor');
  const picker=renderToStaticMarkup(createElement(SpawnControls,{
    selected:'austroraptor',areas,choose:()=>{},focus:()=>{}
  }));
  assert.match(picker,/<details class="gateway-spawns">/);
  assert.equal(picker.match(/<option /g)?.length,playableSpecies.length+1);
  assert.equal(picker.match(/class="spawn-link"/g)?.length,areas.length);
  for (const spawns of [areas,[]]) {
    const svg=renderToStaticMarkup(createElement(GatewayLayers,{width:900,height:500,spawns,
      camera:{x:0,y:0,zoom:1},scale:.0004,pins:{you:null,friend:null},
      layers:{migration:true,patrol:false,sanctuary:false}}));
    assert.ok(svg.includes('data-zone-layer="migration"'));
    assert.equal(svg.match(/data-spawn=/g)?.length??0,spawns.length);
    assert.equal(svg.match(/class="gateway-spawn-marker"/g)?.length??0,spawns.length);
  }
});
