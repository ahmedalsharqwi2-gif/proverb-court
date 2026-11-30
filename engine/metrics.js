/**
 * engine/metrics.js — Pure metric computation engine (ESM, no I/O, no globals)
 *
 * Data format (data/<place>.json):
 *   { place, lat, lon, tz, model, grid, start, n, units, vars: { [variable]: number[] } }
 *   start: "YYYY-MM-DD", n: integer, vars: parallel arrays of length n (nulls possible).
 *
 * Series accessor: get(isoDate, variable) → number | null
 *   Dates before start or after start+n-1 return null.
 *
 * All functions are pure — no side effects, no globals.
 */

import {
  toCoptic,
  copticMonthWindows as _calendarMonthWindows,
  gregDateToCopticYear,
} from './calendar.js';
import { wilson95 } from './intervals.js';

// ─── date arithmetic ──────────────────────────────────────────────────────────

/** Advance an ISO date string by delta days (integer, may be negative). */
function _addDays(iso, delta) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Number of days between two ISO dates: b - a (may be negative). */
function _daysDiff(a, b) {
  return Math.round(
    (Date.UTC(..._splitDate(b)) - Date.UTC(..._splitDate(a))) / 86400000,
  );
}

function _splitDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return [y, m - 1, d]; // months 0-based for Date.UTC
}

// ─── Series ───────────────────────────────────────────────────────────────────

/**
 * Wraps a place data JSON into a typed accessor.
 *
 * @param {object} placeData  Parsed data/<place>.json
 * @returns {Series}          Object with .get(isoDate, variable) → number|null
 */
export function loadSeries(placeData) {
  const { start, n, vars } = placeData;

  /**
   * @param {string} isoDate
   * @param {string} variable  e.g. 'tmin', 'gust', 'precip'
   * @returns {number|null}
   */
  function get(isoDate, variable) {
    if (isoDate < start) return null;
    const idx = _daysDiff(start, isoDate);
    if (idx < 0 || idx >= n) return null;
    const arr = vars[variable];
    if (!arr) return null;
    const v = arr[idx];
    return v === undefined ? null : (v === null ? null : v);
  }

  return { start, n, vars, get };
}

// ─── copticMonthWindows (wraps calendar) ──────────────────────────────────────

/**
 * Returns all Gregorian ISO date strings in each Coptic month of the given
 * Coptic year, as a Map<month → isoDate[]>.
 *
 * Thin re-export of calendar.js's implementation so callers only need
 * to import from metrics.js.
 *
 * @param {Series}  series      (unused — provided for API symmetry)
 * @param {number}  copticYear
 * @returns {Map<number, string[]>}  keys 1–13
 */
export function copticMonthWindows(series, copticYear) {
  return _calendarMonthWindows(copticYear);
}

// ─── Completeness gate (R10) ──────────────────────────────────────────────────

/**
 * Checks whether a list of dates has acceptable data coverage.
 *
 * @param {string[]}  dates     ISO date strings to check
 * @param {Series}    series    result of loadSeries()
 * @param {string}    variable  variable name
 * @returns {{ ok: boolean, missingCount: number, missingFrac: number }}
 *   ok is false when missingFrac > 0.01 (R10: > 1% missing).
 */
export function checkCompleteness(dates, series, variable) {
  let missingCount = 0;
  for (const d of dates) {
    if (series.get(d, variable) === null) missingCount++;
  }
  const missingFrac = dates.length === 0 ? 0 : missingCount / dates.length;
  return {
    ok: missingFrac <= 0.01,
    missingCount,
    missingFrac,
  };
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

/**
 * Sum of a numeric variable over a list of dates (skips nulls).
 * @returns {number}
 */
function _sum(dates, series, variable) {
  let total = 0;
  for (const d of dates) {
    const v = series.get(d, variable);
    if (v !== null) total += v;
  }
  return total;
}

/**
 * Mean of a numeric variable over a list of dates (skips nulls).
 * Returns null if all values are null.
 */
function _mean(dates, series, variable) {
  let total = 0;
  let count = 0;
  for (const d of dates) {
    const v = series.get(d, variable);
    if (v !== null) { total += v; count++; }
  }
  return count === 0 ? null : total / count;
}

/**
 * Count days in a list where variable >= threshold.
 */
function _countGte(dates, series, variable, threshold) {
  let count = 0;
  for (const d of dates) {
    const v = series.get(d, variable);
    if (v !== null && v >= threshold) count++;
  }
  return count;
}

/**
 * Rank an array of (month, value) pairs by value descending.
 * Returns the 1-based rank of the target month.
 *
 * STRICT tie handling (P10): if the target month's value is shared by any
 * other month, the tie blocks all tied months from occupying a unique top
 * rank. Specifically: a month is in top-k only if its value is strictly
 * greater than the (k+1)-th unique value — equivalently, the number of months
 * with a value strictly greater than the target is fewer than k AND the
 * target month's value is strictly greater than all months below it in rank
 * order (no tie across the top-k boundary).
 *
 * Concretely: sort values descending, place target's value in that sort,
 * count how many months score strictly higher → position (1-based). A hit
 * requires position <= top_k AND the value is unique at that cut (no ties
 * spanning the top_k boundary).
 *
 * @param {Map<number, number>} monthValues  month → aggregate value
 * @param {number} targetMonth
 * @param {number} topK
 * @returns {boolean}  true iff it's a strict hit
 */
function _strictTopKHit(monthValues, targetMonth, topK) {
  const targetVal = monthValues.get(targetMonth);
  if (targetVal === null || targetVal === undefined) return false;

  // Count months strictly above target
  let strictlyAbove = 0;
  // Count months with same value (including target itself)
  let sameCount = 0;
  for (const [, v] of monthValues) {
    if (v > targetVal) strictlyAbove++;
    else if (v === targetVal) sameCount++;
  }

  // Target's 1-based rank range is [strictlyAbove+1, strictlyAbove+sameCount].
  // For a strict hit, the ENTIRE tie group must fit within top_k:
  // i.e. strictlyAbove + sameCount <= top_k (all tied months including target
  // occupy positions strictly <= top_k) AND target is in that group.
  //
  // Equivalently: strictlyAbove < top_k  AND  strictlyAbove + sameCount <= top_k
  // The second condition ensures the tie group doesn't straddle the boundary.
  return strictlyAbove < topK && strictlyAbove + sameCount <= topK;
}

// ─── computeMetric ────────────────────────────────────────────────────────────

/**
 * Evaluate a claim interpretation over a list of Coptic years.
 *
 * @param {object}   interpretation  Claim interpretation object (from JSON)
 * @param {Series}   series          result of loadSeries()
 * @param {number[]} copticYears     years to evaluate (e.g. 1667–1741)
 * @returns {{ hitYears: number[], totalYears: number, hitRate: number, n: number } | null}
 *   Returns null when testability is 'not_testable' (R6, P12).
 */
export function computeMetric(interpretation, series, copticYears) {
  // P12: not_testable claims produce no numeric result
  if (interpretation.testability === 'not_testable') {
    return null;
  }

  const { metric, comparison } = interpretation;
  const { aggregation, variable, threshold_gte } = metric;

  // Handle conditional separately (G1 / St Swithin's)
  if (aggregation === 'conditional') {
    return _computeConditional(interpretation, series, copticYears);
  }

  const targetMonth = comparison?.target_month;
  const topK = comparison?.top_k ?? 1;

  const hitYears = [];

  for (const cy of copticYears) {
    const windows = _calendarMonthWindows(cy);

    // Completeness check on target month
    const targetDates = windows.get(targetMonth);
    if (!targetDates) continue;
    const comp = checkCompleteness(targetDates, series, variable);
    if (!comp.ok) continue; // skip incomplete years per R10

    let isHit = false;

    // Direction of the comparison (defaults preserve the original behaviour).
    const direction = comparison?.direction; // 'higher' | 'lower' (delta: sign of change)

    if (aggregation === 'rank') {
      // Build aggregate (mean) for every month.
      // comparison.rank_direction: 'highest' (default) | 'lowest' — for claims
      // like "month X is the coldest" the extreme is the LOWEST value, so the
      // values are negated before strict top-k ranking.
      const rankDir = comparison?.rank_direction ?? 'highest';
      const monthValues = new Map();
      for (const [m, dates] of windows) {
        const mu = _mean(dates, series, variable);
        monthValues.set(m, mu === null ? null : (rankDir === 'lowest' ? -mu : mu));
      }
      isHit = _strictTopKHit(monthValues, targetMonth, topK);

    } else if (aggregation === 'count_days') {
      // Count days >= threshold per month; rank target month's count
      const monthCounts = new Map();
      for (const [m, dates] of windows) {
        monthCounts.set(m, _countGte(dates, series, variable, threshold_gte));
      }
      isHit = _strictTopKHit(monthCounts, targetMonth, topK);

    } else if (aggregation === 'delta') {
      // Target month aggregate minus preceding month aggregate; hit if positive
      // "preceding month" = target_month - 1, wrapping 1 → 13
      const preceding = targetMonth === 1 ? 13 : targetMonth - 1;
      const precedingDates = windows.get(preceding);

      const targetAgg  = _mean(targetDates, series, variable);
      const precedingAgg = precedingDates
        ? _mean(precedingDates, series, variable)
        : null;

      if (targetAgg !== null && precedingAgg !== null) {
        const delta = targetAgg - precedingAgg;
        // comparison.direction: 'drop' (default 'rise') — a hit is a negative
        // delta when the claim says the weather variable DROPS in the target
        // month (e.g. "cold arrives": tmin falls from Thout to Paopi).
        isHit = direction === 'drop'
          ? delta < 0
          : delta > 0;
      }
    }

    if (isHit) hitYears.push(cy);
  }

  const n = copticYears.length;
  const hitRate = n > 0 ? hitYears.length / n : 0;

  return { hitYears, totalYears: n, hitRate, n };
}

// ─── Conditional aggregation (G1 — St Swithin's Day) ─────────────────────────

/**
 * G1: P(≥40 wet days in next 40 starting day after Jul 15 | Jul 15 wet)
 * vs unconditional base rate (same window, all years).
 *
 * "Wet" day: precip >= 1 mm (standard meteorological definition unless
 * the interpretation supplies a threshold_gte).
 *
 * @returns {{ conditional: number, baseRate: number, hitYears: number[],
 *             condN: number, totalYears: number, hitRate: number, n: number }}
 */
function _computeConditional(interpretation, series, copticYears) {
  const { metric } = interpretation;
  const variable = metric.variable ?? 'precip';
  const wetThreshold = metric.threshold_gte ?? 1.0;
  const windowLen  = metric.window_length  ?? 40;
  const minWetDays = metric.min_wet_days   ?? 40;

  // For each calendar year represented by copticYears, find the Gregorian year
  // that contains Jul 15. We iterate over distinct Gregorian years covered.
  //
  // Because G1 is a solar-calendar claim, we work in Gregorian years directly.
  // The copticYears array is used only to determine the year range.
  // 1667 AM → ~1950 CE, 1741 AM → ~2024 CE.

  const gregYears = _gregYearsFromCopticYears(copticYears, series);

  let wetConditionCount = 0;    // Jul 15 is wet
  let wetConditionHits  = 0;    // Jul 15 wet AND >=minWetDays in next windowLen
  let totalHits         = 0;    // >=minWetDays in next windowLen (regardless)
  let totalYears        = 0;    // years with valid Jul-15 + 40-day window data
  const hitYears = [];
  const condHitYears = [];

  for (const gy of gregYears) {
    const jul15 = `${gy}-07-15`;
    const jul15Val = series.get(jul15, variable);
    if (jul15Val === null) continue; // missing

    // Check data completeness for the 40-day window Jul 16 … Jul 15+40
    const windowDates = [];
    for (let i = 1; i <= windowLen; i++) {
      windowDates.push(_addDays(jul15, i));
    }
    const comp = checkCompleteness(windowDates, series, variable);
    if (!comp.ok) continue;

    totalYears++;
    const wetCount = _countGte(windowDates, series, variable, wetThreshold);
    const windowHit = wetCount >= minWetDays;
    if (windowHit) {
      totalHits++;
      hitYears.push(gy);
    }

    const jul15Wet = jul15Val >= wetThreshold;
    if (jul15Wet) {
      wetConditionCount++;
      if (windowHit) {
        wetConditionHits++;
        condHitYears.push(gy);
      }
    }
  }

  const baseRate      = totalYears > 0 ? totalHits / totalYears : 0;
  const conditional   = wetConditionCount > 0 ? wetConditionHits / wetConditionCount : 0;
  const hitRate       = baseRate; // used in period blocks; conditional is the main comparison

  return {
    conditional,
    baseRate,
    condN: wetConditionCount,
    condHits: wetConditionHits,
    condHitYears: condHitYears,
    baseHits: totalHits,
    hitYears,
    totalYears,
    hitRate,
    n: totalYears,
  };
}

/**
 * Map a list of Coptic years to Gregorian years whose Jul 15 the data covers.
 *
 * Verified anchor: Coptic year 1666/1/1 = Gregorian 1949-09-11, i.e. Coptic
 * year CY starts ~11 Sep of Gregorian year CY + 283 and ends ~10 Sep of
 * CY + 284.  For the 75 testable Coptic years 1667–1741 the Gregorian years
 * touched are 1950–2025, which is exactly the data range.
 */
function _gregYearsFromCopticYears(copticYears, series) {
  if (copticYears.length === 0) return [];
  const minCY = Math.min(...copticYears);
  const maxCY = Math.max(...copticYears);

  const startGreg = minCY + 283;
  const endGreg   = maxCY + 284;

  const years = [];
  for (let gy = startGreg; gy <= endGreg; gy++) {
    // Only include years where Jul 15 is in the series
    const jul15 = `${gy}-07-15`;
    if (jul15 >= series.start && series.get(jul15, 'precip') !== null) {
      years.push(gy);
    }
  }
  return years;
}

// ─── Period blocks (R9) ───────────────────────────────────────────────────────

/** The three 25-year Coptic blocks covering the 75 testable years. */
export const PERIOD_BLOCKS = [
  { startYear: 1667, endYear: 1691, label: '1667–1691 A.M.' },
  { startYear: 1692, endYear: 1716, label: '1692–1716 A.M.' },
  { startYear: 1717, endYear: 1741, label: '1717–1741 A.M.' },
];

/**
 * Split the full 75 Coptic years into three 25-year blocks, compute hit rate
 * and Wilson interval for each, and flag if adjacent block intervals overlap.
 *
 * @param {object}  interpretation
 * @param {Series}  series
 * @returns {Array<{ label, startYear, endYear, hitRate, n, lower, upper, overlap }>}
 *   Three elements. `overlap` is true when this block's interval overlaps with
 *   the next block's interval (last block compares to previous).
 */
export function computePeriodBlocks(interpretation, series) {
  const blocks = PERIOD_BLOCKS.map(({ startYear, endYear, label }) => {
    const years = [];
    for (let y = startYear; y <= endYear; y++) years.push(y);
    const result = computeMetric(interpretation, series, years);
    if (!result) {
      return { label, startYear, endYear, hitRate: null, n: 0, lower: null, upper: null };
    }
    const hits = result.hitYears.length;
    const n = result.n;
    const { lower, upper, estimate } = n > 0
      ? wilson95(hits, n)
      : { lower: 0, upper: 1, estimate: 0 };
    return {
      label, startYear, endYear,
      hitRate: estimate,
      n,
      lower,
      upper,
    };
  });

  // Compute overlap flag: each block overlaps with its neighbour if intervals intersect
  for (let i = 0; i < blocks.length; i++) {
    const a = blocks[i];
    const b = i + 1 < blocks.length ? blocks[i + 1] : blocks[i - 1];
    if (a.lower === null || b.lower === null) {
      a.overlap = false;
    } else {
      // Two intervals [a.lower, a.upper] and [b.lower, b.upper] overlap iff:
      a.overlap = a.lower <= b.upper && b.lower <= a.upper;
    }
  }

  return blocks;
}
