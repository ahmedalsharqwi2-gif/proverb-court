/**
 * Regression tests for engine/student_t.js.
 *
 * Added during Phase 2 independent scientific validation (2026-12-01):
 * the original implementations in scripts/compute_verdicts.mjs had three
 * defects (see engine/student_t.js header) that inflated t quantiles and
 * widened UK1's Welch interval.  These tests pin the corrected values
 * against published Student-t 97.5% quantiles.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { t975, tCdf, welchMeanDiff } from '../engine/student_t.js';

// Published two-sided 97.5% Student-t quantiles.
const KNOWN = [
  [1, 12.7062],
  [2, 4.3027],
  [4, 2.7764],
  [10, 2.2281],
  [30, 2.0423],
  [1000, 1.9623],
];

for (const [df, truth] of KNOWN) {
  test(`t975(${df}) ≈ ${truth}`, () => {
    assert.ok(Math.abs(t975(df) - truth) < 5e-4,
      `t975(${df}) = ${t975(df)}, expected ${truth}`);
  });
}

test('tCdf inverts t975', () => {
  for (const df of [1, 3.7689016875388757, 30, 250]) {
    assert.ok(Math.abs(tCdf(t975(df), df) - 0.975) < 1e-6);
  }
});

test('tCdf is an odd-symmetric CDF', () => {
  assert.ok(Math.abs(tCdf(0, 10) - 0.5) < 1e-12);
  assert.ok(Math.abs(tCdf(1.5, 10) + tCdf(-1.5, 10) - 1) < 1e-12);
});

test('welchMeanDiff reproduces a hand-checkable case', () => {
  // Equal-variance equal-n case: Welch == Student pooled CI.
  const a = [1, 2, 3, 4, 5];
  const b = [2, 3, 4, 5, 6];
  const w = welchMeanDiff(a, b);
  // means 3 and 4 -> diff -1; v1=v2=2.5, n=5 -> se^2 = 1, df = 8
  assert.ok(Math.abs(w.diff - -1) < 1e-12);
  assert.ok(Math.abs(w.df - 8) < 1e-9);
  const half = t975(8) * 1;
  assert.ok(Math.abs(w.lower - (-1 - half)) < 1e-9);
  assert.ok(Math.abs(w.upper - (-1 + half)) < 1e-9);
});

test('welchMeanDiff returns null with fewer than 2 per group', () => {
  assert.equal(welchMeanDiff([1], [2, 3]), null);
});
