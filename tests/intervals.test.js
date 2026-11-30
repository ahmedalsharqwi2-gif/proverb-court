/**
 * tests/intervals.test.js
 *
 * Wilson score interval property tests (node --test).
 *
 * Checks:
 *   1. Known textbook values (Wilson 1927; Newcombe 1998 examples).
 *   2. Bounds always in [0, 1].
 *   3. Width (upper - lower) never increases as n grows at fixed rate.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { wilson95 } from '../engine/intervals.js';

// ─── helpers ──────────────────────────────────────────────────────────────────

const assertClose = (actual, expected, tol = 1e-6, msg = '') => {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${msg} expected ${actual} ≈ ${expected} (±${tol})`,
  );
};

// ─── known textbook values ────────────────────────────────────────────────────

describe('Wilson 95% interval – known textbook values', () => {
  it('s=0,   n=100 → [0.0000, 0.0370]  (Newcombe Table 1, 0/100)', () => {
    const r = wilson95(0, 100);
    assertClose(r.lower, 0, 1e-9, 'lower');
    assertClose(r.upper, 0.036995, 1e-6, 'upper');
  });

  it('s=100, n=100 → [0.9630, 1.0000]  (Newcombe Table 1, 100/100)', () => {
    const r = wilson95(100, 100);
    assertClose(r.lower, 0.963005, 1e-6, 'lower');
    assertClose(r.upper, 1, 1e-9, 'upper');
  });

  it('s=10, n=100 (p̂=0.10) → ≈ [0.0552, 0.1744]', () => {
    const r = wilson95(10, 100);
    assertClose(r.lower, 0.055229, 1e-6, 'lower');
    assertClose(r.upper, 0.174367, 1e-6, 'upper');
    assertClose(r.estimate, 0.1, 1e-12, 'estimate');
  });

  it('s=50, n=100 (p̂=0.50) → ≈ [0.4038, 0.5962]', () => {
    const r = wilson95(50, 100);
    // Exact: (0.5 + 1.96²/200) / (1 + 1.96²/100) ± …
    assertClose(r.lower, 0.40382982859014716, 1e-9, 'lower');
    assertClose(r.upper, 0.5961701714098528, 1e-9, 'upper');
    // Interval is symmetric about 0.5
    assertClose(r.lower + r.upper, 1.0, 1e-9, 'symmetry');
  });

  it('s=1, n=10 (small-sample skew) → ≈ [0.0179, 0.4042]', () => {
    const r = wilson95(1, 10);
    assertClose(r.lower, 0.01787574951572113, 1e-9, 'lower');
    assertClose(r.upper, 0.4041563854975721, 1e-9, 'upper');
  });

  it('s=0, n=1 → lower bound at 0, upper < 1 (no degenerate [0,1])', () => {
    const r = wilson95(0, 1);
    assert.equal(r.lower, 0);
    assert.ok(r.upper < 1, `upper should be < 1, got ${r.upper}`);
    assertClose(r.upper, 0.793457, 1e-6, 'upper');
  });

  it('rejects n < 1 and successes outside [0, n]', () => {
    assert.throws(() => wilson95(0, 0), RangeError);
    assert.throws(() => wilson95(-1, 10), RangeError);
    assert.throws(() => wilson95(11, 10), RangeError);
  });
});

// ─── bounds containment ───────────────────────────────────────────────────────

describe('Wilson 95% interval – bounds in [0, 1]', () => {
  it('0 ≤ lower ≤ p̂ ≤ upper ≤ 1 over a grid of (s, n)', () => {
    const ns = [1, 2, 3, 5, 10, 20, 50, 100, 250, 500];
    for (const n of ns) {
      for (let s = 0; s <= n; s++) {
        const { lower, upper, estimate } = wilson95(s, n);
        assert.ok(lower >= 0, `lower ${lower} < 0 at s=${s}, n=${n}`);
        assert.ok(upper <= 1, `upper ${upper} > 1 at s=${s}, n=${n}`);
        assert.ok(lower <= estimate + 1e-12,
          `lower ${lower} > estimate ${estimate} at s=${s}, n=${n}`);
        assert.ok(estimate <= upper + 1e-12,
          `estimate ${estimate} > upper ${upper} at s=${s}, n=${n}`);
        assert.ok(lower <= upper + 1e-12,
          `lower ${lower} > upper ${upper} at s=${s}, n=${n}`);
      }
    }
  });
});

// ─── width monotonicity in n ──────────────────────────────────────────────────

describe('Wilson 95% interval – width decreases (or stays equal) with n at fixed rate', () => {
  // Fixed observed rates; s = round(rate * n) keeps the MLE close but not
  // exactly equal across n, which mirrors real hit-rate data.  The property
  // we assert is that the interval width never grows as n grows.
  const RATES = [0, 0.1, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 0.9, 1];
  const NS = [5, 10, 15, 20, 25, 50, 75, 100, 150, 200, 300, 500, 1000, 2000, 5000, 10000];

  for (const rate of RATES) {
    it(`rate ${rate.toFixed(3)}: width non-increasing as n grows 5→10 000`, () => {
      let prevWidth = null;
      const violations = [];
      for (const n of NS) {
        const s = Math.round(rate * n);
        const { lower, upper } = wilson95(s, n);
        const width = upper - lower;
        if (prevWidth !== null && width > prevWidth + 1e-12) {
          violations.push({ n, width, prevWidth, s });
        }
        prevWidth = width;
      }
      assert.equal(
        violations.length,
        0,
        `Width grew at rate ${rate}:\n${JSON.stringify(violations, null, 2)}`,
      );
    });
  }

  it('width at n=100 is roughly half the width at n=10 (p̂=0.5)', () => {
    const w10 = wilson95(5, 10);
    const w100 = wilson95(50, 100);
    const width10 = w10.upper - w10.lower;
    const width100 = w100.upper - w100.lower;
    assert.ok(width100 < width10, `width(100)=${width100} should be < width(10)=${width10}`);
    assertClose(width100 / width10, 0.3649, 0.05, 'ratio');
  });
});
