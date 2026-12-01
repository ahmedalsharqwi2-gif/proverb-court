// Evidence Explorer model tests — pure, no DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildExplorerModel } from '../app/explorer.js';

const RATE_V = {
  hitYears: 53, n: 75, hitRate: 0.7067, lower: 0.5956, upper: 0.7976,
  chance_baseline: 0.0833, verdict_key: 'supported', interval_verdict_key: 'supported',
  blocks: [
    { label: 'a', startYear: 1667, endYear: 1691, hitRate: 0.72, n: 25, lower: 0.52, upper: 0.86, overlap: true },
    { label: 'b', startYear: 1692, endYear: 1716, hitRate: 0.68, n: 25, lower: 0.48, upper: 0.83, overlap: true },
    { label: 'c', startYear: 1717, endYear: 1741, hitRate: 0.72, n: 25, lower: 0.52, upper: 0.86, overlap: true },
  ],
};

test('rate verdict: band from Wilson interval, ticks from yearly hits', () => {
  const years = [1667, 1668, 1669];
  const m = buildExplorerModel(RATE_V, { kind: 'rate', years, hits: [1667, 1669] });
  assert.equal(m.band.mode, 'rate');
  assert.equal(m.band.tick, 0.0833);
  assert.deepEqual(m.ticks.map((x) => x.hit), [true, false, true]);
  assert.equal(m.blocks.length, 3);
  assert.equal(m.blocksOverlap, true);
  assert.equal(m.blocksTick, 0.0833);
});

test('tercile verdict (UK2): band uses p(lamb|lion) interval vs 1/3', () => {
  const v = { verdict_key: 'inconclusive', p_lamb_given_lion: 0.35, lamb_lion_lower: 0.2, lamb_lion_upper: 0.5, chance_baseline: 1 / 3 };
  const m = buildExplorerModel(v, { kind: 'tercile', years: [[2000, 1, 1], [2001, 0, 0]] });
  assert.equal(m.band.mode, 'rate');
  assert.equal(m.band.est, 0.35);
  assert.deepEqual(m.ticks, [
    { year: 2000, hit: true, condition: true },
    { year: 2001, hit: false, condition: false },
  ]);
  assert.equal(m.blocks, null);
});

test('share verdict (UK1): band is the Welch difference around zero', () => {
  const v = { verdict_key: 'inconclusive', kind: 'conditional_share', welch_diff: 0.02, welch_lower: -0.07, welch_upper: 0.11 };
  const m = buildExplorerModel(v, { kind: 'share', years: [[1950, 1, 1, 0.42]] });
  assert.equal(m.band.mode, 'diff');
  assert.equal(m.band.tick, 0);
  assert.deepEqual(m.ticks, [{ year: 1950, hit: true, trigger: true, share: 0.42 }]);
});

test('conditional verdict (G1): band is the rate difference around zero', () => {
  const v = { verdict_key: 'not_supported', diff_estimate: -0.08, diff_lower: -0.16, diff_upper: 0.07, lower: -0.16, upper: 0.07, hitRate: 0 };
  const m = buildExplorerModel(v, { kind: 'conditional', years: [1950, 1951], hits: [], condHits: [] });
  assert.equal(m.band.mode, 'diff');
  assert.deepEqual(m.ticks.map((x) => x.hit), [false, false]);
});

test('missing yearly record: ticks null, band still renders', () => {
  const m = buildExplorerModel(RATE_V, null);
  assert.equal(m.ticks, null);
  assert.ok(m.band);
});

test('blocks absent: blocksTick not set, no crash', () => {
  const v = { verdict_key: 'inconclusive', p_lamb_given_lion: 0.35, lamb_lion_lower: 0.2, lamb_lion_upper: 0.5, chance_baseline: 1 / 3, blocks: null };
  const m = buildExplorerModel(v, null);
  assert.equal(m.blocks, null);
});
