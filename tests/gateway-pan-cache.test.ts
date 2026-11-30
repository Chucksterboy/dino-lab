import assert from 'node:assert/strict';
import test from 'node:test';
import { GatewayPanCache } from '../src/lib/gateway-pan-cache.ts';
import type { GatewayRenderer } from '../src/lib/gateway-renderer.ts';

test('pan reuses finished terrain and refreshes only tiles waiting for newly decoded scenery', (t) => {
  const context = {setTransform() {}, drawImage() {}};
  class Canvas {
    constructor(public width: number, public height: number) {}
    getContext() { return context; }
  }
  const original = Object.getOwnPropertyDescriptor(globalThis,'OffscreenCanvas');
  Object.defineProperty(globalThis,'OffscreenCanvas',{ configurable:true,value:Canvas });
  t.after(()=>{ if(original) Object.defineProperty(globalThis,'OffscreenCanvas',original);
    else Reflect.deleteProperty(globalThis,'OffscreenCanvas'); });
  const target = new Canvas(1,1) as unknown as OffscreenCanvas;
  const frame = {camera:{x:0,y:0,zoom:48},width:1024,height:1024,scale:.04,pixelRatio:1,padding:0,id:1};
  let paints=0, previews=0, ready=false;
  const painter = {
    draw(_canvas: OffscreenCanvas, f:typeof frame, deps:Set<string>) {
      paints++;
      if(!ready && f.camera.x>0 && f.camera.y>0) deps.add('missing-canopy');
    },
    drawOverview(){ previews++; },
  } as unknown as GatewayRenderer;
  const cache=new GatewayPanCache();
  cache.draw(target,frame,painter);
  assert.equal(paints,4);
  assert.equal(previews,1);
  cache.draw(target,frame,painter);
  assert.equal(paints,4);
  ready=true;
  cache.assetReady('missing-canopy');
  cache.draw(target,frame,painter);
  assert.equal(paints,5);
  cache.draw(target,{...frame,camera:{...frame.camera,x:512/frame.scale}},painter);
  assert.equal(paints,7);
  cache.draw(target,frame,painter);
  assert.equal(paints,7);
  cache.draw(target,{...frame,pixelRatio:2},painter);
  assert.ok(paints>7);
});
