/**
 * tests/uk_metrics.test.js
 *
 * Unit tests for the two UK aggregation kinds in engine/metrics.js, using
 * small synthetic in-memory series with known ground truth.
 *
 * UK1 (conditional_share — Candlemas "wind's in the east"):
 *   U1  trigger/window sector membership is inclusive at 45 and 135, exclusive
 *       just outside; conditional vs base shares and hit rates computed right.
 *   U2  R10 completeness gate: a window with > 1% missing days drops the year.
 *
 * UK2 (tercile_conditional — "in like a lion, out like a lamb"):
 *   U3  perfect association: every lower-early-tercile year lands in the upper
 *       late tercile → conditional = 1, base = 1/3.
 *   U4  inverse association: no condition year lands in the upper late tercile
 *       → conditional = 0, base = 1/3.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadSeries, computeMetric } from '../engine/metrics.js';

// ─── helpers ──────────────────────────────────────────────────────────────────

const DAY_MS = 24 * 60 * 60 * 1000;

function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setTime(d.getTime() + n * DAY_MS);
  return d.toISOString().slice(0, 10);
}

/**
 * Build a Series from a start date and a per-day value function.
 * dayValue(isoDate) → number|null.
 */
function seriesFromDays(start, nDays, variable, dayValue) {
  const values = [];
  for (let i = 0; i < nDays; i++) values.push(dayValue(addDays(start, i)));
  return loadSeries({
    place: 'test', lat: 0, lon: 0, tz: 'UTC',
    start, n: nDays, vars: { [variable]: values },
  });
}

/** Coptic years whose Gregorian scan range covers gyFrom..gyTo inclusive. */
function copticYearsFor(gyFrom, gyTo) {
  const years = [];
  for (let cy = gyFrom - 283; cy <= gyTo - 284; cy++) years.push(cy);
  return years;
}

// ─── UK1: conditional_share ───────────────────────────────────────────────────

const UK1_INTERP = {
  testability: 'testable',
  metric: {
    aggregation: 'conditional_share',
    variable: 'wdir',
    sector: { from: 45, to: 135 },
    trigger: { month: 2, day: 2 },
    window_length: 89,
    min_share: 0.5,
  },
};

/** Is iso in the window Feb 3 .. May 2 (the 89 days after Candlemas)? */
function inWindow(iso) {
  const md = iso.slice(5);
  return md >= '02-03' && md <= '05-02';
}

describe('UK1 conditional_share (Candlemas east wind)', () => {
  it('U1: inclusive sector bounds, conditional vs base shares and hit rates', () => {
    // Years 2020–2024. Trigger Feb 2; window Feb 3–May 2.
    //  2020: trigger 44.9°  → NOT easterly (just outside)
    //  2021: trigger 45°    → easterly (inclusive lower bound); window all 45°
    //  2022: trigger 135°   → easterly (inclusive upper bound); window all 135°
    //  2023: trigger 135.1° → NOT easterly (just outside)
    //  2024: trigger 90°    → easterly; window all 270° (west) → share 0
    const triggerDir = { 2020: 44.9, 2021: 45, 2022: 135, 2023: 135.1, 2024: 90 };
    const windowDir  = { 2020: 270,  2021: 45, 2022: 135, 2023: 270,  2024: 270 };
    const series = seriesFromDays('2020-01-01', 1827, 'wdir', (iso) => {
      const gy = +iso.slice(0, 4);
      if (iso.slice(5) === '02-02') return triggerDir[gy];
      if (inWindow(iso)) return windowDir[gy];
      return 270;
    });

    const r = computeMetric(UK1_INTERP, series, copticYearsFor(2020, 2024));

    assert.equal(r.kind, 'conditional_share');
    assert.equal(r.totalYears, 5);
    assert.equal(r.condN, 3, 'trigger years: 2021, 2022, 2024');
    // window shares: 2021 → 1, 2022 → 1, 2024 → 0
    assert.ok(Math.abs(r.conditionalShare - 2 / 3) < 1e-12);
    assert.ok(Math.abs(r.baseShare - 2 / 5) < 1e-12);
    assert.equal(r.condHits, 2);
    assert.ok(Math.abs(r.condHitRate - 2 / 3) < 1e-12);
    assert.ok(Math.abs(r.baseHitRate - 2 / 5) < 1e-12);
    assert.deepEqual(r.condHitYears, [2021, 2022]);
    assert.deepEqual(r.hitYears, [2021, 2022]);
  });

  it('U2: R10 gate drops a year whose window is > 1% missing', () => {
    // 2021 window has exactly one missing day: 1/89 = 1.12% > 1% → year drops.
    const series = seriesFromDays('2020-01-01', 1827, 'wdir', (iso) => {
      const gy = +iso.slice(0, 4);
      if (gy === 2021 && iso === '2021-03-01') return null; // one gap in window
      if (iso.slice(5) === '02-02') return gy === 2020 ? 270 : 90;
      if (inWindow(iso)) return gy === 2024 ? 270 : 90;
      return 270;
    });

    const r = computeMetric(UK1_INTERP, series, copticYearsFor(2020, 2024));

    assert.equal(r.totalYears, 4, '2021 excluded by the R10 gate');
    assert.equal(r.condN, 3, 'trigger years: 2022, 2023, 2024');
    // 2020's window is all-easterly, so it is a window hit even though its
    // trigger day is not in the sector (hitYears counts all years).
    assert.deepEqual(r.hitYears, [2020, 2022, 2023]);
    assert.deepEqual(r.condHitYears, [2022, 2023]);
    assert.ok(Math.abs(r.conditionalShare - 2 / 3) < 1e-12);
  });
});

// ─── UK2: tercile_conditional ─────────────────────────────────────────────────

function uk2Interp() {
  return {
    testability: 'testable',
    metric: {
      aggregation: 'tercile_conditional',
      variable: 'tmax',
      month: 3,
      early: { start_day: 1, days: 7 },
      late: { start_day: 25, days: 7 },
      condition_tercile: 'lower',
      outcome_tercile: 'upper',
    },
  };
}

/**
 * 9 years 2016–2024. earlyVal/lateVal[i] is the constant daily tmax in the
 * early (Mar 1–7) / late (Mar 25–31) window of year 2016+i; other days = 10.
 */
function uk2Series(earlyVal, lateVal) {
  return seriesFromDays('2016-01-01', 3288, 'tmax', (iso) => {
    const i = +iso.slice(0, 4) - 2016;
    const md = iso.slice(5);
    if (md >= '03-01' && md <= '03-07') return earlyVal[i];
    if (md >= '03-25' && md <= '03-31') return lateVal[i];
    return 10;
  });
}

describe('UK2 tercile_conditional (lion/lamb)', () => {
  const EARLY = [5, 5, 5, 10, 10, 10, 15, 15, 15]; // 2016-18 = lower tercile

  it('U3: perfect association → conditional 1, base 1/3', () => {
    const late = [20, 20, 20, 10, 10, 10, 8, 8, 8]; // condition years all upper
    const r = computeMetric(uk2Interp(), uk2Series(EARLY, late), copticYearsFor(2016, 2024));

    assert.equal(r.kind, 'tercile_conditional');
    assert.equal(r.totalYears, 9);
    assert.equal(r.condN, 3, 'lower early tercile: 2016–2018');
    assert.equal(r.condHits, 3);
    assert.equal(r.conditional, 1);
    assert.ok(Math.abs(r.baseRate - 1 / 3) < 1e-12);
    assert.deepEqual(r.condHitYears, [2016, 2017, 2018]);
    assert.deepEqual(r.hitYears, [2016, 2017, 2018]);
  });

  it('U4: inverse association → conditional 0, base 1/3', () => {
    const late = [8, 8, 8, 20, 20, 20, 10, 10, 10]; // condition years all lower
    const r = computeMetric(uk2Interp(), uk2Series(EARLY, late), copticYearsFor(2016, 2024));

    assert.equal(r.condN, 3);
    assert.equal(r.condHits, 0);
    assert.equal(r.conditional, 0);
    assert.ok(Math.abs(r.baseRate - 1 / 3) < 1e-12);
    assert.deepEqual(r.condHitYears, []);
    assert.deepEqual(r.hitYears, [2019, 2020, 2021]);
  });
});
