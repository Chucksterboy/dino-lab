import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GatewayLayers } from '../src/components/GatewayLayers.tsx';
import { aiAnimals, aiSpawnsFor, aiZones } from '../src/lib/gateway-ai.ts';
import { SpawnControls, AiSpawnControls } from '../src/components/SpawnControls.tsx';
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
  assert.match(picker,/<details class="gateway-spawns" name="spawn-panel">/);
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

test('AI spawns match the Gateway zone survey and distinguish missing boundaries', () => {
  assert.equal(aiZones.length,53);
  assert.equal(new Set(aiZones.map(z=>z.id)).size,53);
  assert.deepEqual(aiZones.filter(z=>!z.path).map(z=>z.id).sort(),[1334,1336]);
  assert.deepEqual(Object.fromEntries(aiAnimals.map(name=>[name,aiSpawnsFor(name).length])),{
    Boar:12,Chicken:12,Crab:15,Deer:14,Gallimimus:2,Goat:3,Psittacosaurus:14,Rabbit:12,'Sea turtle':15,
  });
  assert.deepEqual(aiSpawnsFor('unmapped'),[]);
  for(const zone of aiZones) {
    assert.ok(Number.isFinite(zone.x)&&Number.isFinite(zone.y));
    assert.ok(zone.corners.every(p=>Math.abs(p.x)<614400 && Math.abs(p.y)<614400));
    assert.doesNotMatch(zone.path,/undefined|NaN/);
  }
});

test('AI areas can coexist with player spawn boxes and other layers, and hide independently', () => {
  const areas=aiSpawnsFor('Psittacosaurus');
  const html=renderToStaticMarkup(createElement(AiSpawnControls,{
    visible:true,animal:'Psittacosaurus',areas,choose:()=>{},focus:()=>{},
  }));
  assert.match(html,/AI Spawns/);
  assert.equal(html.match(/class="spawn-link"/g)?.length,14);
  const spawns=spawnsFor('baryonyx');
  for(const aiAreas of [areas,undefined]){
    const svg=renderToStaticMarkup(createElement(GatewayLayers,{
      width:900,height:520,spawns,aiAreas,numberAi:true,
      camera:{x:0,y:0,zoom:1},scale:.0004,pins:{you:null,friend:null},
      layers:{migration:false,patrol:true,sanctuary:true}
    }));
    assert.equal(svg.match(/data-ai-area=/g)?.length??0,aiAreas?12:0);
    assert.equal(svg.match(/data-approximate="true"/g)?.length??0,aiAreas?2:0);
    assert.equal(svg.match(/data-spawn=/g)?.length,spawns.length);
    assert.match(svg,/data-zone-layer="patrol"/);
  }
});
