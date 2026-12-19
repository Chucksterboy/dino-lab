import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GatewayLayers, ZoneControls } from '../src/components/GatewayLayers.tsx';
import places from '../src/data/gateway-landmarks.json';
import zones from '../src/data/gateway-zones.json';
import { MAP_EDGE, MAP_SPAN } from '../src/lib/gateway-map.ts';
import { treePaths } from '../src/lib/gateway-trees.ts';

const empty = {migration:false, patrol:false, sanctuary:false};
const northBridge = places.find(p=>p.name==='North Bridge')!;
const base = {width:800, height:600, camera:{...northBridge, zoom:64},
  scale:.031, layers:empty, pins:{you:null, friend:null}};

test('zone switches independently select the native footprint for each area', () => {
  const controls=renderToStaticMarkup(createElement(ZoneControls,{layers:empty,toggle:()=>{}}));
  assert.equal(controls.match(/type="checkbox"/g)?.length,4);
  assert.equal(new Set(zones.map(z=>z.id)).size,zones.length);
  for(const kind of ['migration','patrol','sanctuary'] as const){
    const current=zones.filter(z=>z.kind===kind);
    assert.ok(current.length);
    const svg=renderToStaticMarkup(createElement(GatewayLayers,{...base,camera:{x:0,y:0,zoom:1},
      scale:.0004,layers:{...empty,[kind]:true}}));
    assert.equal(svg.match(/data-zone-layer=/g)?.length,1);
    assert.ok(svg.includes('data-zone-layer="'+kind+'"'));
    assert.equal(svg.match(/vector-effect="non-scaling-stroke"/g)?.length,current.length);
    assert.ok(current.every(z=>z.circle ? z.circle[2]>0 : z.polygon && z.polygon.length>=3));
  }
});

test('Coastal03 uses the expanded migration area and excludes its food spawners', () => {
  assert.equal(zones.filter(z=>z.kind==='migration').length,12);
  assert.equal(zones.some(z=>z.id.includes('FoodSpawner')), false);
  const coast = zones.find(z=>z.id==='Coastal03')!.polygon!;
  assert.deepEqual(coast[0],[-195575,292785]);
  assert.ok(coast.some(([x,y])=>x===63624 && y===383441));
});

test('the three mapped dome entrances become visible at detailed zooms', () => {
  const gates=places.filter(p=>p.name.startsWith('Dome '));
  assert.equal(gates.length,3);
  for (const gate of gates) {
    const html=renderToStaticMarkup(createElement(GatewayLayers,{...base,camera:{...gate,zoom:64}}));
    assert.ok(html.includes(gate.name));
  }
});

test('sharpening markers match packed trunk positions and stay separate from spawn and zone layers', () => {
  const data=readFileSync(new URL('../public/map/sharpening.bin',import.meta.url));
  const trees=new DataView(data.buffer,data.byteOffset,data.byteLength);
  assert.equal(data.length%5,0);
  const counts=[0,0,0];
  for(let i=0;i<data.length;i+=5) {
    if(i) assert.ok(data.readUInt16LE(i)>=data.readUInt16LE(i-5));
    counts[data[i+4]-1]++;
  }
  assert.deepEqual(counts,[46239,13143,8708]);
  const x=data.readUInt16LE(0)*MAP_SPAN/65535-MAP_EDGE;
  const y=data.readUInt16LE(2)*MAP_SPAN/65535-MAP_EDGE;
  const marker='M'+Math.round(x)+' '+Math.round(y)+'h.01';
  const paths=treePaths(trees,x,y,10,10,.25);
  assert.equal(paths[data[4]-1], marker);
  const view={...base,trees,camera:{x,y,zoom:128}};
  const disabled=renderToStaticMarkup(createElement(GatewayLayers,view));
  assert.ok(!disabled.includes('data-tree-layer'));
  const enabled=renderToStaticMarkup(createElement(GatewayLayers,{...view,layers:{...empty,sharpening:true}}));
  assert.ok(enabled.includes(marker) && !enabled.includes('data-zone-layer'));
  const overview=treePaths(trees,0,0,MAP_EDGE,MAP_EDGE,.0005);
  assert.ok(overview.every(p=>p.includes('M')));
  assert.ok(overview.join('').split('M').length<4000);
});

test('deep zoom culls distant zone shapes', () => {
  const svg=renderToStaticMarkup(createElement(GatewayLayers,{...base,layers:{migration:true,patrol:true,sanctuary:true}}));
  const outlines=svg.match(/vector-effect="non-scaling-stroke"/g)?.length ?? 0;
  assert.ok(outlines>0 && outlines<zones.length);
});

test('zoom reveals North Bridge at its pin coordinate and leaves room for the pin caption', () => {
  const overview=renderToStaticMarkup(createElement(GatewayLayers,{...base,camera:{...base.camera,zoom:1}}));
  assert.ok(!overview.includes('North Bridge'));
  const zoomed=renderToStaticMarkup(createElement(GatewayLayers,{...base,pins:{you:northBridge,friend:null}}));
  assert.match(zoomed,/translate\(400 300\)"[^>]*><rect[^>]*y="7"[^>]*><\/rect><text[^>]*>North Bridge<\/text>/);
});
