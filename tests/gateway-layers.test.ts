import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GatewayLayers, ZoneControls } from '../src/components/GatewayLayers.tsx';
import places from '../src/data/gateway-landmarks.json';
import zones from '../src/data/gateway-zones.json';

const empty = {migration:false, patrol:false, sanctuary:false};
const northBridge = places.find(p=>p.name==='North Bridge')!;
const base = {width:800, height:600, camera:{...northBridge, zoom:64},
  scale:.031, layers:empty, pins:{you:null, friend:null}};

test('zone switches independently select the native footprint for each area', () => {
  const controls=renderToStaticMarkup(createElement(ZoneControls,{layers:empty,toggle:()=>{}}));
  assert.equal(controls.match(/type="checkbox"/g)?.length,3);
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
