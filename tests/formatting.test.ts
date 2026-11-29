import test from 'node:test';
import assert from 'node:assert/strict';


import { formatDuration, formatMetric, formatNumber } from '../src/data/index.ts';

test('number formatting preserves nonzero sub-unit source values and true zero', () => {
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(-0, 0), '0');
  assert.equal(formatNumber(1234.567), '1,234.6');
  assert.equal(formatNumber(1234.567, 0), '1,235');
  assert.equal(formatNumber(12.34567, 3), '12.346');
  assert.equal(formatNumber(0.02, 0), '0.02');
  assert.equal(formatNumber(0.5, 0), '0.5');
  assert.equal(formatNumber(0.002, 2), '0.002');
  assert.equal(formatNumber(-0.002, 0), '-0.002');
  assert.equal(formatNumber(0.0000000123456789), '0.000000012346');
  assert.equal(formatNumber(0.123456789, 7), '0.1234568');
  for (const absent of [null, undefined, NaN, Infinity, -Infinity]) assert.equal(formatNumber(absent), '—');
});

test('metric formatting keeps tiny weights, primary damage and units', () => {
  assert.equal(formatMetric(0.02, 'weight'), '0.02 kg');
  assert.equal(formatMetric(0.5, 'weight'), '0.5 kg');
  assert.equal(formatMetric(0.002, 'bite'), '0.002');
  assert.equal(formatMetric(0.02, 'weight', false), '0.02');
  assert.equal(formatMetric(0, 'weight'), '0 kg');
  assert.equal(formatMetric(null, 'weight'), '—');
  assert.equal(formatMetric(Infinity, 'bite'), '—');
});

test('signed refill durations and missing native values remain distinguishable', () => {
  assert.equal(formatDuration(-303.0303), '5m 3s · refills');
  assert.equal(formatDuration(212.76596), '3m 33s');
  assert.equal(formatDuration(null), '—');
  assert.equal(formatMetric(null,'fastSwim'),'—');
});
