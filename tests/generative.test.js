/**
 * tests/generative.test.js
 *
 * Generative (randomized, seeded) tests — true property-based checks run
 * over thousands of pseudo-random inputs from a deterministic PRNG
 * (mulberry32, fixed seed, so failures reproduce exactly).
 *
 * G-A  calendar round-trip: fromCoptic(toCoptic(d)) === d for random
 *      Gregorian dates across 1900–2099.
 * G-B  Wilson bounds: for random k ≤ n, the 95% Wilson interval stays in
 *      [0, 1] and contains the raw proportion k/n.
 * G-C  Wilson monotonicity: for fixed n, both interval bounds are
 *      non-decreasing as k grows.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { toCoptic, fromCoptic } from '../engine/calendar.js';
import { wilson95 } from '../engine/intervals.js';

// Deterministic PRNG (mulberry32) — same sequence on every run.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SAMPLES = 5000;

describe('generative: calendar round-trip', () => {
  it('fromCoptic(toCoptic(d)) === d for 5000 random dates', () => {
    const rnd = mulberry32(20261201);
    const start = Date.UTC(1900, 0, 1);
    const span = Date.UTC(2100, 0, 1) - start;
    for (let i = 0; i < SAMPLES; i++) {
      const d = new Date(start + Math.floor(rnd() * span))
        .toISOString().slice(0, 10);
      assert.equal(fromCoptic(toCoptic(d)), d, `round-trip broke at ${d}`);
    }
  });
});

describe('generative: Wilson interval bounds', () => {
  it('0 <= lower <= k/n <= upper <= 1 for random (k, n)', () => {
    const rnd = mulberry32(42);
    for (let i = 0; i < SAMPLES; i++) {
      const n = 1 + Math.floor(rnd() * 5000);
      const k = Math.floor(rnd() * (n + 1));
      const { lower: lo, upper: hi } = wilson95(k, n);
      const p = k / n;
      assert.ok(lo >= 0 && lo <= 1, `lower ${lo} outside [0,1] (k=${k}, n=${n})`);
      assert.ok(hi >= 0 && hi <= 1, `upper ${hi} outside [0,1] (k=${k}, n=${n})`);
      assert.ok(lo <= p + 1e-12, `lower ${lo} above p=${p} (k=${k}, n=${n})`);
      assert.ok(hi >= p - 1e-12, `upper ${hi} below p=${p} (k=${k}, n=${n})`);
      assert.ok(lo <= hi, `inverted interval [${lo}, ${hi}] (k=${k}, n=${n})`);
    }
  });
});

describe('generative: Wilson monotonicity', () => {
  it('both bounds are non-decreasing in k for fixed n', () => {
    const rnd = mulberry32(7);
    for (let i = 0; i < 200; i++) {
      const n = 1 + Math.floor(rnd() * 1000);
      let prevLo = -1, prevHi = -1;
      for (let k = 0; k <= n; k++) {
        const { lower: lo, upper: hi } = wilson95(k, n);
        assert.ok(lo >= prevLo - 1e-12, `lower decreased at k=${k}, n=${n}`);
        assert.ok(hi >= prevHi - 1e-12, `upper decreased at k=${k}, n=${n}`);
        prevLo = lo; prevHi = hi;
      }
    }
  });
});
