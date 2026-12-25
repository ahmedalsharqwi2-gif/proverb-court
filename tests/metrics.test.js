/**
 * tests/metrics.test.js
 *
 * Property tests for engine/metrics.js using small synthetic in-memory series.
 *
 * P6   rank monotonicity in top_k:  widening top_k can only keep or add hits —
 *      a year that hits at top_k=k must still hit at top_k=k+1.
 *
 * P10  strict ranking: when the target month ties for the top position with
 *      another month, the tie is NOT counted as a hit (top_k=1).
 *
 * P11  count_days counts days >= threshold_gte correctly, including boundary
 *      equality (value === threshold is a hit).
 *
 * P12  delta sign: computeMetric fires a hit iff the target month's mean
 *      exceeds the preceding month's mean (positive delta).
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadSeries, computeMetric, copticMonthWindows } from '../engine/metrics.js';
import { copticMonthWindows as calendarMonthWindows } from '../engine/calendar.js';

// ─── helpers ──────────────────────────────────────────────────────────────────

/**
 * Build a minimal in-memory place-data object accepted by loadSeries().
 *
 * @param {string}  start      ISO date of day 0
 * @param {Object}  vars       { variableName: number[] }  all same length n
 */
function makePlaceData(start, vars) {
  const firstKey = Object.keys(vars)[0];
  const n = vars[firstKey].length;
  return { place: 'test', lat: 0, lon: 0, tz: 'UTC', start, n, vars };
}

/**
 * Build a series whose values for `variable` are prescribed per-month.
 *
 * monthValues: Map<copticMonth (1-13), number>  — constant value for every day
 * in that Coptic month.  Months not in the map get 0.
 *
 * Returns { series, copticYear }.
 */
function seriesFromMonthValues(copticYear, variable, monthValues) {
  const windows = calendarMonthWindows(copticYear);

  // Collect all dates in Gregorian order across all 13 months
  const allDates = [];
  for (let m = 1; m <= 13; m++) {
    for (const d of windows.get(m)) allDates.push(d);
  }
  allDates.sort(); // ISO sort = chronological

  const start = allDates[0];
  const values = [];
  for (const d of allDates) {
    // Which month does this date belong to?
    let assigned = 0;
    for (const [m, dates] of windows) {
      if (dates.includes(d)) { assigned = m; break; }
    }
    values.push(monthValues.has(assigned) ? monthValues.get(assigned) : 0);
  }

  const series = loadSeries(makePlaceData(start, { [variable]: values }));
  return { series, copticYear };
}

/**
 * Build a minimal interpretation object for computeMetric().
 */
function makeInterpretation({ aggregation, variable, target_month, top_k = 1, threshold_gte, month_scope }) {
  return {
    testability: 'testable',
    metric: { aggregation, variable, threshold_gte },
    comparison: month_scope === undefined ? { target_month, top_k } : { target_month, top_k, month_scope },
  };
}

// ─── A fixed Coptic year to run tests against ─────────────────────────────────
// Using 1700 (not a leap year: 1700 % 4 = 0); a year well inside the range.
const TEST_YEAR = 1700;

// ─────────────────────────────────────────────────────────────────────────────
// P6 — rank monotonicity: widening top_k can only add or keep hits
// ─────────────────────────────────────────────────────────────────────────────
describe('P6 – rank monotonicity across top_k values (rank aggregation)', () => {
  /**
   * Scenario: 13 months each have a unique mean temperature.
   * Month 5 is assigned the 3rd-highest value.
   *   top_k=1 → NOT a hit (month 5 is not #1)
   *   top_k=2 → NOT a hit (month 5 is not in top 2)
   *   top_k=3 → IS a hit (month 5 exactly in top 3, all unique → no tie boundary)
   *   top_k=4 → still a hit (monotonicity)
   */
  it('a year that is a hit at top_k=k is also a hit at top_k=k+1', () => {
    // Assign unique values: month m → 100 - m*7  (13 distinct values, all positive)
    const monthValues = new Map();
    for (let m = 1; m <= 13; m++) monthValues.set(m, 100 - m * 7);
    // Month 1 has value 93 (highest), month 2: 86, month 3: 79, month 4: 72, month 5: 65, …
    // So the top-3 months are 1, 2, 3.  Month 4 is 4th, month 5 is 5th.
    // Let's make month 3 the target — it is exactly 3rd.

    const { series } = seriesFromMonthValues(TEST_YEAR, 'tmax', monthValues);
    const targetMonth = 3;

    const hits = {};
    for (let k = 1; k <= 5; k++) {
      const interp = makeInterpretation({
        aggregation: 'rank', variable: 'tmax', target_month: targetMonth, top_k: k,
      });
      const result = computeMetric(interp, series, [TEST_YEAR]);
      hits[k] = result.hitYears.includes(TEST_YEAR);
    }

    assert.equal(hits[1], false, 'top_k=1: month 3 is not #1');
    assert.equal(hits[2], false, 'top_k=2: month 3 is not in top 2');
    assert.equal(hits[3], true,  'top_k=3: month 3 is exactly #3 (strict hit)');
    assert.equal(hits[4], true,  'top_k=4: monotonicity — still a hit');
    assert.equal(hits[5], true,  'top_k=5: monotonicity — still a hit');
  });

  it('no top_k de-promotes a hit that existed at a smaller top_k (all 13 months, random)', () => {
    // Different unique values: month m → m * 11 (all distinct, ascending)
    // Month 13 is highest, month 12 second, … month 1 is lowest.
    const monthValues = new Map();
    for (let m = 1; m <= 13; m++) monthValues.set(m, m * 11);

    const { series } = seriesFromMonthValues(TEST_YEAR, 'tmax', monthValues);
    const targetMonth = 10; // 10th value ascending → rank 4 descending (13,12,11,10)

    const hitsArray = [];
    for (let k = 1; k <= 13; k++) {
      // Default scope is the 12 regular months; this test spans 13, so opt in.
      const interp = makeInterpretation({
        aggregation: 'rank', variable: 'tmax', target_month: targetMonth, top_k: k, month_scope: 13,
      });
      const result = computeMetric(interp, series, [TEST_YEAR]);
      hitsArray.push(result.hitYears.includes(TEST_YEAR));
    }

    // Monotonicity: once true, stays true
    let seenTrue = false;
    for (let k = 0; k < hitsArray.length; k++) {
      if (hitsArray[k]) seenTrue = true;
      if (seenTrue) {
        assert.equal(hitsArray[k], true, `top_k=${k + 1} should still be a hit`);
      }
    }
    // Month 10 ascending = rank 4 descending, so it should NOT hit at k=1,2,3
    // but SHOULD hit at k=4 and beyond.
    assert.equal(hitsArray[0], false, 'top_k=1');
    assert.equal(hitsArray[1], false, 'top_k=2');
    assert.equal(hitsArray[2], false, 'top_k=3');
    assert.equal(hitsArray[3], true,  'top_k=4: month 10 is exactly 4th');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// P10 — strict ranking: ties at the top position are not hits
// ─────────────────────────────────────────────────────────────────────────────
describe('P10 – strict tie-breaking: tied top values are not hits at top_k=1', () => {
  it('target month tied with one other month → NOT a hit at top_k=1', () => {
    // Month 5 and month 7 share the highest value; all other months are lower.
    const monthValues = new Map();
    for (let m = 1; m <= 13; m++) monthValues.set(m, 10); // baseline
    monthValues.set(5, 50); // tied top
    monthValues.set(7, 50); // tied top — same value as month 5

    const { series } = seriesFromMonthValues(TEST_YEAR, 'tmax', monthValues);
    const interp = makeInterpretation({
      aggregation: 'rank', variable: 'tmax', target_month: 5, top_k: 1,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), false,
      'tie for 1st position should not be a hit at top_k=1',
    );
  });

  it('target month is unique highest → IS a hit at top_k=1', () => {
    const monthValues = new Map();
    for (let m = 1; m <= 13; m++) monthValues.set(m, 10);
    monthValues.set(5, 99); // strictly highest

    const { series } = seriesFromMonthValues(TEST_YEAR, 'tmax', monthValues);
    const interp = makeInterpretation({
      aggregation: 'rank', variable: 'tmax', target_month: 5, top_k: 1,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), true,
      'strictly unique top value should be a hit at top_k=1',
    );
  });

  it('3-way tie for top position with top_k=2 → NOT a hit (tie straddles boundary)', () => {
    // Months 2, 5, 9 all share the highest value.
    // strictlyAbove=0, sameCount=3.  top_k=2: 0+3=3 > 2 → not a hit.
    const monthValues = new Map();
    for (let m = 1; m <= 13; m++) monthValues.set(m, 5);
    monthValues.set(2, 100);
    monthValues.set(5, 100);
    monthValues.set(9, 100);

    const { series } = seriesFromMonthValues(TEST_YEAR, 'tmax', monthValues);
    const interp = makeInterpretation({
      aggregation: 'rank', variable: 'tmax', target_month: 5, top_k: 2,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), false,
      '3-way tie straddles top_k=2 boundary — not a hit',
    );
  });

  it('3-way tie for top position with top_k=3 → IS a hit (tie fits within boundary)', () => {
    // Same as above but top_k=3: 0+3=3 <= 3 → hit.
    const monthValues = new Map();
    for (let m = 1; m <= 13; m++) monthValues.set(m, 5);
    monthValues.set(2, 100);
    monthValues.set(5, 100);
    monthValues.set(9, 100);

    const { series } = seriesFromMonthValues(TEST_YEAR, 'tmax', monthValues);
    const interp = makeInterpretation({
      aggregation: 'rank', variable: 'tmax', target_month: 5, top_k: 3,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), true,
      '3-way tie that fits entirely within top_k=3 is a hit',
    );
  });

  it('target is 2nd-unique value with a tie partner; both fit in top_k=2 → hit', () => {
    // Month 1 is unique top.  Months 5 and 8 are tied at 2nd.
    // strictlyAbove=1, sameCount=2.  top_k=2: 1+2=3 > 2 → NOT a hit.
    const monthValues = new Map();
    for (let m = 1; m <= 13; m++) monthValues.set(m, 1);
    monthValues.set(1, 90); // unique top
    monthValues.set(5, 50); // tied 2nd
    monthValues.set(8, 50); // tied 2nd

    const { series } = seriesFromMonthValues(TEST_YEAR, 'tmax', monthValues);
    const interp2 = makeInterpretation({
      aggregation: 'rank', variable: 'tmax', target_month: 5, top_k: 2,
    });
    const result2 = computeMetric(interp2, series, [TEST_YEAR]);
    assert.equal(
      result2.hitYears.includes(TEST_YEAR), false,
      'tied 2nd group straddles top_k=2 boundary (1 above + 2 tied = 3 > 2)',
    );

    // With top_k=3 both tied 2nd-place months fit: 1+2=3 <= 3 → hit
    const interp3 = makeInterpretation({
      aggregation: 'rank', variable: 'tmax', target_month: 5, top_k: 3,
    });
    const result3 = computeMetric(interp3, series, [TEST_YEAR]);
    assert.equal(
      result3.hitYears.includes(TEST_YEAR), true,
      'tied 2nd group fits within top_k=3 (1 above + 2 tied = 3 <= 3)',
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// P11 — count_days counts days >= threshold_gte correctly (boundary equality)
// ─────────────────────────────────────────────────────────────────────────────
describe('P11 – count_days >= threshold, boundary equality included', () => {
  /**
   * We set up month 1 so that it has:
   *   - some days exactly at threshold (should be counted)
   *   - some days one unit below threshold (should NOT be counted)
   *   - some days above threshold (counted)
   * All other months get 0 (never >= any positive threshold) so month 1 is
   * always rank 1 in count_days — making it easy to confirm it's a hit.
   */

  it('day exactly at threshold_gte is counted (boundary equality)', () => {
    const threshold = 20;
    const windows = calendarMonthWindows(TEST_YEAR);
    const month1Dates = windows.get(1); // 30 days
    const otherDates = [];
    for (let m = 2; m <= 13; m++) for (const d of windows.get(m)) otherDates.push(d);

    // Month 1: alternate between exactly threshold and one below threshold
    // 30 days → 15 at threshold, 15 below → count = 15
    const allDates = [...month1Dates, ...otherDates].sort();
    const valMap = new Map();
    month1Dates.forEach((d, i) => valMap.set(d, i % 2 === 0 ? threshold : threshold - 1));
    otherDates.forEach(d => valMap.set(d, 0));

    const values = allDates.map(d => valMap.get(d));
    const start = allDates[0];
    const series = loadSeries(makePlaceData(start, { precip: values }));

    // With threshold=20, month 1 count = 15 (the 15 days exactly at threshold).
    // All other months count = 0.  So month 1 ranks 1st.
    const interp = makeInterpretation({
      aggregation: 'count_days', variable: 'precip',
      target_month: 1, top_k: 1, threshold_gte: threshold,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), true,
      'month with days exactly at threshold should rank 1st when all others are 0',
    );
  });

  it('day one unit below threshold is NOT counted', () => {
    const threshold = 20;
    const windows = calendarMonthWindows(TEST_YEAR);
    const month1Dates = windows.get(1);
    const otherDates = [];
    for (let m = 2; m <= 13; m++) for (const d of windows.get(m)) otherDates.push(d);

    // Month 1: all days at threshold - 0.001 (just below), count = 0
    // Month 2: 1 day at threshold + 1 (above), count = 1
    // So month 1 is not rank 1 — not a hit.
    const month2Dates = windows.get(2);
    const allDates = [...month1Dates, ...otherDates].sort();
    const valMap = new Map();
    month1Dates.forEach(d => valMap.set(d, threshold - 0.001));
    month2Dates.forEach(d => valMap.set(d, threshold + 1));
    otherDates.filter(d => !month2Dates.includes(d)).forEach(d => valMap.set(d, 0));
    // Fill any missing
    allDates.forEach(d => { if (!valMap.has(d)) valMap.set(d, 0); });

    const values = allDates.map(d => valMap.get(d));
    const start = allDates[0];
    const series = loadSeries(makePlaceData(start, { precip: values }));

    const interp = makeInterpretation({
      aggregation: 'count_days', variable: 'precip',
      target_month: 1, top_k: 1, threshold_gte: threshold,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), false,
      'days strictly below threshold should not be counted',
    );
  });

  it('count_days rank hit: target month with most qualifying days wins', () => {
    const threshold = 10;
    const windows = calendarMonthWindows(TEST_YEAR);
    const allDates = [];
    for (let m = 1; m <= 13; m++) for (const d of windows.get(m)) allDates.push(d);
    allDates.sort();

    // Month 6 gets 25 days above threshold; every other month gets 0.
    const month6Dates = windows.get(6);
    const valMap = new Map();
    for (const d of allDates) valMap.set(d, 0);
    month6Dates.slice(0, 25).forEach(d => valMap.set(d, threshold + 5)); // 25 days >= threshold

    const values = allDates.map(d => valMap.get(d));
    const start = allDates[0];
    const series = loadSeries(makePlaceData(start, { precip: values }));

    const interp = makeInterpretation({
      aggregation: 'count_days', variable: 'precip',
      target_month: 6, top_k: 1, threshold_gte: threshold,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), true,
      'month with most qualifying days should be top-ranked hit',
    );
  });

  it('count_days: target month with zero qualifying days is not a hit', () => {
    const threshold = 10;
    const windows = calendarMonthWindows(TEST_YEAR);
    const allDates = [];
    for (let m = 1; m <= 13; m++) for (const d of windows.get(m)) allDates.push(d);
    allDates.sort();

    // Month 3 (target) gets all zeros.  Month 7 gets 5 days above threshold.
    const month7Dates = windows.get(7);
    const valMap = new Map();
    for (const d of allDates) valMap.set(d, 0);
    month7Dates.slice(0, 5).forEach(d => valMap.set(d, threshold + 1));

    const values = allDates.map(d => valMap.get(d));
    const start = allDates[0];
    const series = loadSeries(makePlaceData(start, { precip: values }));

    const interp = makeInterpretation({
      aggregation: 'count_days', variable: 'precip',
      target_month: 3, top_k: 1, threshold_gte: threshold,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), false,
      'target month with zero qualifying days is not rank-1 when another month has more',
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// P12 — delta sign: hit iff target month mean > preceding month mean
// ─────────────────────────────────────────────────────────────────────────────
describe('P12 – delta aggregation: hit iff target mean > preceding month mean', () => {
  it('target month mean strictly greater than preceding → hit', () => {
    const target = 5;
    const preceding = 4; // target - 1
    const monthValues = new Map();
    for (let m = 1; m <= 13; m++) monthValues.set(m, 10); // default
    monthValues.set(preceding, 8);  // lower
    monthValues.set(target, 20);    // higher → delta > 0

    const { series } = seriesFromMonthValues(TEST_YEAR, 'tmin', monthValues);
    const interp = makeInterpretation({
      aggregation: 'delta', variable: 'tmin', target_month: target,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), true,
      'target mean (20) > preceding mean (8) → positive delta → hit',
    );
  });

  it('target month mean strictly less than preceding → not a hit', () => {
    const target = 5;
    const preceding = 4;
    const monthValues = new Map();
    for (let m = 1; m <= 13; m++) monthValues.set(m, 10);
    monthValues.set(preceding, 25); // higher
    monthValues.set(target, 5);     // lower → delta < 0

    const { series } = seriesFromMonthValues(TEST_YEAR, 'tmin', monthValues);
    const interp = makeInterpretation({
      aggregation: 'delta', variable: 'tmin', target_month: target,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), false,
      'target mean (5) < preceding mean (25) → negative delta → not a hit',
    );
  });

  it('target mean equal to preceding → not a hit (zero delta, not strictly positive)', () => {
    const target = 7;
    const preceding = 6;
    const monthValues = new Map();
    for (let m = 1; m <= 13; m++) monthValues.set(m, 15);
    // Both target and preceding get the same value; delta = 0

    const { series } = seriesFromMonthValues(TEST_YEAR, 'tmin', monthValues);
    const interp = makeInterpretation({
      aggregation: 'delta', variable: 'tmin', target_month: target,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), false,
      'equal means → delta = 0 → not a hit (strict positive required)',
    );
  });

  it('month-wrapping: target=1 uses month 13 as preceding', () => {
    // delta for month 1 compares against month 13 of the same Coptic year
    const target = 1;
    const monthValues = new Map();
    for (let m = 1; m <= 13; m++) monthValues.set(m, 5); // baseline
    monthValues.set(13, 2); // month 13 (preceding) is lower
    monthValues.set(1, 9);  // month 1 (target) is higher → delta > 0

    const { series } = seriesFromMonthValues(TEST_YEAR, 'tmin', monthValues);
    const interp = makeInterpretation({
      aggregation: 'delta', variable: 'tmin', target_month: target,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), true,
      'target month 1, preceding month 13: mean(1)=9 > mean(13)=2 → hit',
    );
  });

  it('month-wrapping: target=1, preceding=13 with negative delta → not a hit', () => {
    const target = 1;
    const monthValues = new Map();
    for (let m = 1; m <= 13; m++) monthValues.set(m, 5);
    monthValues.set(13, 20); // higher preceding
    monthValues.set(1, 3);   // lower target → delta < 0

    const { series } = seriesFromMonthValues(TEST_YEAR, 'tmin', monthValues);
    const interp = makeInterpretation({
      aggregation: 'delta', variable: 'tmin', target_month: target,
    });
    const result = computeMetric(interp, series, [TEST_YEAR]);
    assert.equal(
      result.hitYears.includes(TEST_YEAR), false,
      'target month 1, preceding month 13: mean(1)=3 < mean(13)=20 → not a hit',
    );
  });

  it('delta works across multiple years: each year evaluated independently', () => {
    // Coptic years 1700, 1701, 1702.
    // 1700: target(5) > preceding(4) → hit
    // 1701: target(5) < preceding(4) → not a hit
    // 1702: target(5) > preceding(4) → hit

    function buildYearSeries(cy, targetVal, precedingVal) {
      const monthValues = new Map();
      for (let m = 1; m <= 13; m++) monthValues.set(m, 10);
      monthValues.set(4, precedingVal);
      monthValues.set(5, targetVal);
      return seriesFromMonthValues(cy, 'tmin', monthValues).series;
    }

    // We test each year in isolation (each has its own synthetic series)
    const cases = [
      { cy: 1700, targetVal: 20, precedingVal: 8,  expectHit: true  },
      { cy: 1701, targetVal: 5,  precedingVal: 15, expectHit: false },
      { cy: 1702, targetVal: 18, precedingVal: 10, expectHit: true  },
    ];

    for (const { cy, targetVal, precedingVal, expectHit } of cases) {
      const series = buildYearSeries(cy, targetVal, precedingVal);
      const interp = makeInterpretation({
        aggregation: 'delta', variable: 'tmin', target_month: 5,
      });
      const result = computeMetric(interp, series, [cy]);
      assert.equal(
        result.hitYears.includes(cy), expectHit,
        `year ${cy}: target=${targetVal} preceding=${precedingVal} expected hit=${expectHit}`,
      );
    }
  });
});
