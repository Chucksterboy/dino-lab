import assert from 'node:assert/strict';
import test from 'node:test';
import { coversView, framePosition, makeFrame } from '../src/lib/gateway-frame.ts';
import {
  fitPoints,
  islandView,
  limitCamera,
  MAP_EDGE,
  MAP_MAX_ZOOM,
  mapScale,
  parseCoordinates,
  validPin,
} from '../src/lib/gateway-map.ts';

test('the in-game Location copy order agrees with labelled longitude and latitude', () => {
  const expected = { x: -32979.877, y: 119608.565, altitude: 37097.461 };
  for (const text of [
    '119,608.565, -32,979.877, 37,097.461',
    'Lat: 119,608.565  Long: -32,979.877  Alt: 37,097.461',
    '(X=-32979.877,Y=119608.565,Z=37097.461)',
    '119 608,565 ; −32 979,877 ; 37 097,461',
  ])
    assert.deepEqual(parseCoordinates(text), expected);
  assert.deepEqual(parseCoordinates('0,-50'), { x: -50, y: 0 });
});

test('invalid and out-of-map coordinates cannot create or replace a pin', () => {
  for (const value of [
    '',
    '12',
    'Lat: -30',
    'Lat: 0 Lat: 1 Long: 4',
    '17,,27',
    '10;20;',
    '12;40;abc',
    '0, 614401',
    'Infinity, 0',
  ])
    assert.throws(() => parseCoordinates(value));
  assert.equal(validPin({ x: MAP_EDGE, y: -MAP_EDGE, altitude: 0 }), true);
  assert.equal(validPin({ x: 0, y: 1, altitude: null }), false);
});

test('both locations stay in view on wide and narrow maps, including opposite coasts', () => {
  for (const [width, height] of [
    [1200, 510],
    [400, 720],
  ]) {
    const pins = [
      { x: -504000, y: 183000 },
      { x: 445709, y: -75642 },
    ];
    const camera = fitPoints(pins, width, height);
    const scale = mapScale(width, height, camera.zoom);
    for (const pin of pins) {
      assert.ok(Math.abs((pin.x - camera.x) * scale) < width / 2);
      assert.ok(Math.abs((pin.y - camera.y) * scale) < height / 2);
    }
    assert.deepEqual(fitPoints([], width, height), islandView);
    assert.equal(limitCamera({ x: 0, y: 0, zoom: Infinity }, width, height).zoom, MAP_MAX_ZOOM);
  }
});

test('buffered terrain and pins have the same screen position after pan, zoom and resize', () => {
  const initial = { camera: { x: 445709, y: -75642, zoom: 48 }, width: 980, height: 610, pixelRatio: 2 };
  const frame = makeFrame(initial, 1);
  const pin = { x: 445009, y: -75005 };
  for (const next of [
    { ...initial, camera: { ...initial.camera, x: 441520 } },
    { ...initial, width: 1100, height: 540, camera: { x: 446000, y: -76400, zoom: 192 } },
  ]) {
    const pos = framePosition(frame, next);
    const scale = mapScale(next.width, next.height, next.camera.zoom);
    for (const [axis, extent] of [
      ['x', 'width'],
      ['y', 'height'],
    ] as const) {
      const inSnapshot = frame[extent] / 2 + (pin[axis] - frame.camera[axis]) * frame.scale;
      const screenPin = next[extent] / 2 + (pin[axis] - next.camera[axis]) * scale;
      assert.ok(Math.abs(pos[axis] + inSnapshot * pos.ratio - screenPin) < 1e-8);
    }
  }
  const move = (pixels: number) => ({
    ...initial,
    camera: { ...initial.camera, x: initial.camera.x + pixels / frame.scale },
  });
  assert.ok(coversView(frame, move(40)));
  assert.ok(!coversView(frame, move(frame.padding * 0.9)));
  assert.ok(!coversView(frame, { ...initial, pixelRatio: 1 }));
  assert.ok(!coversView(frame, { ...initial, camera: { ...initial.camera, zoom: 96 } }));
  assert.equal(makeFrame({ ...initial, camera: islandView }, 2).padding, 0);
});
