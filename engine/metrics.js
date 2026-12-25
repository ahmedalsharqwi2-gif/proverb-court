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

// ─── Sector membership (wind direction) ───────────────────────────────────────

/**
 * True iff a compass direction (degrees, 0–360) lies in the inclusive sector
 * [from, to]. Sectors that wrap through north (from > to, e.g. 350–10) are
 * handled by the disjunction.
 *
 * Boundary convention (tested): 45 and 135 are INSIDE the east sector;
 * 44.9 and 135.1 are outside.
 */
function _inSector(deg, from, to) {
  if (deg === null || deg === undefined) return false;
  if (from <= to) return deg >= from && deg <= to;
  return deg >= from || deg <= to; // wrapping sector
}

// ─── Gregorian years helper (generalized) ─────────────────────────────────────

/**
 * Map a list of Coptic years to Gregorian years, keeping only years where the
 * probe date (probeMonth/probeDay) is present in the series for `variable`.
 *
 * Verified anchor: Coptic year CY starts ~11 Sep of Gregorian year CY + 283
 * and ends ~10 Sep of CY + 284.  For the 75 testable Coptic years 1667–1741
 * the Gregorian years touched are 1950–2025, which is exactly the data range.
 */
function _gregYearsFromCopticYears(copticYears, series, probeMonth = 7, probeDay = 15, variable = 'precip') {
  if (copticYears.length === 0) return [];
  const minCY = Math.min(...copticYears);
  const maxCY = Math.max(...copticYears);

  const startGreg = minCY + 283;
  const endGreg   = maxCY + 284;

  const mm = String(probeMonth).padStart(2, '0');
  const dd = String(probeDay).padStart(2, '0');

  const years = [];
  for (let gy = startGreg; gy <= endGreg; gy++) {
    const probe = `${gy}-${mm}-${dd}`;
    if (probe >= series.start && series.get(probe, variable) !== null) {
      years.push(gy);
    }
  }
  return years;
}

// ─── Conditional-share aggregation (Candlemas — "wind's in the east") ────────

/**
 * Candlemas rhyme: "When the wind's in the east on Candlemas day, there it
 * will stick till the second of May."
 *
 * For each Gregorian year:
 *   - trigger day (default Feb 2, Candlemas): condition = wind direction
 *     inside the inclusive sector [sector.from, sector.to] (default 45–135,
 *     the easterly quadrant: NE through E to SE).
 *   - window (default the 89 days after the trigger, Feb 3 – May 2):
 *     share of days whose direction is inside the same sector.
 *   - a year "hits" when the window share >= min_share (default 0.5).
 *
 * Returns the conditional share (mean window share among trigger years) vs
 * the base share (mean over all years), plus hit rates in the G1 style.
 *
 * Metric fields (all optional, defaults shown):
 *   variable        'wdir'  (any compass-degree variable)
 *   sector          { from: 45, to: 135 }   inclusive
 *   trigger         { month: 2, day: 2 }
 *   window_length   89
 *   min_share        0.5
 * Flat fallbacks sector_from/sector_to/trigger_month/trigger_day are accepted.
 */
function _computeConditionalShare(interpretation, series, copticYears) {
  const { metric } = interpretation;
  const variable     = metric.variable ?? 'wdir';
  const sectorFrom   = metric.sector?.from ?? metric.sector_from ?? 45;
  const sectorTo     = metric.sector?.to   ?? metric.sector_to   ?? 135;
  const triggerMonth = metric.trigger?.month ?? metric.trigger_month ?? 2;
  const triggerDay   = metric.trigger?.day   ?? metric.trigger_day   ?? 2;
  const windowLen    = metric.window_length ?? 89;
  const minShare     = metric.min_share ?? 0.5;

  const mm = String(triggerMonth).padStart(2, '0');
  const dd = String(triggerDay).padStart(2, '0');

  const gregYears = _gregYearsFromCopticYears(
    copticYears, series, triggerMonth, triggerDay, variable,
  );

  const yearly = [];
  const hitYears = [];
  const condHitYears = [];

  let shareSumAll = 0;   // sum of window shares, all valid years
  let shareSumCond = 0;  // sum of window shares, trigger-condition years
  let condN = 0;
  let hits = 0;          // window share >= min_share, all years
  let condHits = 0;      // trigger condition AND window share >= min_share

  for (const gy of gregYears) {
    const triggerDate = `${gy}-${mm}-${dd}`;
    const triggerVal = series.get(triggerDate, variable);
    if (triggerVal === null) continue;

    const windowDates = [];
    for (let i = 1; i <= windowLen; i++) {
      windowDates.push(_addDays(triggerDate, i));
    }
    const comp = checkCompleteness(windowDates, series, variable);
    if (!comp.ok) continue; // R10 gate

    let valid = 0;
    let inSectorCount = 0;
    for (const d of windowDates) {
      const v = series.get(d, variable);
      if (v === null) continue;
      valid++;
      if (_inSector(v, sectorFrom, sectorTo)) inSectorCount++;
    }
    if (valid === 0) continue;

    const share = inSectorCount / valid;
    const triggerInSector = _inSector(triggerVal, sectorFrom, sectorTo);
    const windowHit = share >= minShare;

    if (windowHit) { hits++; hitYears.push(gy); }
    if (triggerInSector) {
      condN++;
      shareSumCond += share;
      if (windowHit) { condHits++; condHitYears.push(gy); }
    }
    shareSumAll += share;

    yearly.push({
      gregYear: gy,
      triggerValue: triggerVal,
      triggerInSector,
      share,
      inSectorCount,
      validDays: valid,
      windowHit,
    });
  }

  const totalYears = yearly.length;
  const conditionalShare = condN > 0 ? shareSumCond / condN : 0;
  const baseShare        = totalYears > 0 ? shareSumAll / totalYears : 0;
  const condHitRate      = condN > 0 ? condHits / condN : 0;
  const baseHitRate      = totalYears > 0 ? hits / totalYears : 0;

  return {
    kind: 'conditional_share',
    variable,
    sector: { from: sectorFrom, to: sectorTo },
    trigger: { month: triggerMonth, day: triggerDay },
    windowLength: windowLen,
    minShare,
    yearly,
    hitYears,
    condHitYears,
    totalYears,
    n: totalYears,
    condN,
    condHits,
    conditionalShare,
    baseShare,
    conditional: conditionalShare,  // headline number for the verdict panel
    baseRate: baseShare,
    condHitRate,
    baseHitRate,
    hitRate: baseHitRate, // used by period blocks (P(window hit), all years)
  };
}

// ─── Storminess climatology builder ──────────────────────────────────────────

/** Small epsilon to floor std, preventing division by zero. */
const CLIM_EPSILON = 1e-6;

/**
 * Build a per-calendar-day (MM-DD) climatology of mean and std for two
 * variables (precip and wind) over ALL available days in the series.
 *
 * Returns a Map keyed by 'MM-DD' →
 *   { precipMean, precipStd, windMean, windStd }
 * where std is floored at CLIM_EPSILON.
 *
 * "All years in the series" means every day from series.start to
 * series.start + series.n - 1; we iterate by index so no date parsing is
 * needed inside the hot loop.
 */
function _buildStorminessClimatology(series) {
  const { start, n: seriesN } = series;

  // Collect values by MM-DD
  const byDay = new Map(); // 'MM-DD' → { precip: number[], wind: number[] }

  const startDate = new Date(`${start}T00:00:00Z`);
  for (let i = 0; i < seriesN; i++) {
    const d = new Date(startDate.getTime() + i * 86400000);
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const key = `${mm}-${dd}`;
    if (!byDay.has(key)) byDay.set(key, { precip: [], wind: [] });
    const entry = byDay.get(key);

    const pv = series.vars.precip?.[i];
    const wv = series.vars.wind?.[i];
    if (pv !== null && pv !== undefined) entry.precip.push(pv);
    if (wv !== null && wv !== undefined) entry.wind.push(wv);
  }

  // Compute mean + floored std for each MM-DD
  const clim = new Map();
  for (const [key, { precip, wind }] of byDay) {
    const pMean = precip.length > 0
      ? precip.reduce((s, v) => s + v, 0) / precip.length : 0;
    const wMean = wind.length > 0
      ? wind.reduce((s, v) => s + v, 0) / wind.length : 0;

    const pVar = precip.length > 1
      ? precip.reduce((s, v) => s + (v - pMean) ** 2, 0) / precip.length : 0;
    const wVar = wind.length > 1
      ? wind.reduce((s, v) => s + (v - wMean) ** 2, 0) / wind.length : 0;

    clim.set(key, {
      precipMean: pMean,
      precipStd: Math.max(Math.sqrt(pVar), CLIM_EPSILON),
      windMean: wMean,
      windStd: Math.max(Math.sqrt(wVar), CLIM_EPSILON),
    });
  }
  return clim;
}

/**
 * Compute the storminess z-score for a single ISO date:
 *   z = (precip - meanPrecip[MM-DD]) / stdPrecip[MM-DD]
 *     + (wind  - meanWind[MM-DD])  / stdWind[MM-DD]
 *
 * Returns null if either variable is unavailable on that date.
 *
 * @param {string}  isoDate   'YYYY-MM-DD'
 * @param {Series}  series    result of loadSeries()
 * @param {Map}     clim      result of _buildStorminessClimatology()
 * @returns {number|null}
 */
function _storminessZ(isoDate, series, clim) {
  const pv = series.get(isoDate, 'precip');
  const wv = series.get(isoDate, 'wind');
  if (pv === null || wv === null) return null;

  const mm = isoDate.slice(5, 7);
  const dd = isoDate.slice(8, 10);
  const key = `${mm}-${dd}`;
  const c = clim.get(key);
  if (!c) return null;

  return (pv - c.precipMean) / c.precipStd + (wv - c.windMean) / c.windStd;
}

// ─── Tercile-conditional aggregation (March "in like a lion, out like a lamb") ─

/**
 * "March comes in like a lion and goes out like a lamb": when the start of
 * March is wintry (early-window aggregate in the LOWER tercile of all years),
 * the end of March turns mild (late-window aggregate in the UPPER tercile).
 *
 * Terciles are cut on the empirical distribution of the per-year aggregates
 * over all valid years (climatology of the windows themselves, so the test
 * is self-contained and place-agnostic):
 *   with k sorted values, the lower tercile holds the smallest floor(k/3)
 *   values and the upper tercile the largest floor(k/3); a value belongs to
 *   the lower tercile iff value <= lowerCut (boundary INCLUSIVE toward the
 *   extreme) and to the upper tercile iff value >= upperCut.
 *
 * When metric.composite === 'storminess', the per-day value used is the
 * storminess z-score:
 *   z(d) = (precip(d) − μ_precip(MM-DD)) / σ_precip(MM-DD)
 *        + (wind(d)   − μ_wind(MM-DD))   / σ_wind(MM-DD)
 * where μ/σ are computed per calendar day (MM-DD) over ALL years in the full
 * series (1950–2025), std floored at CLIM_EPSILON = 1e-6.
 * The window aggregate is the mean z over the window days.
 *
 * Metric fields (defaults shown):
 *   variable            'tmax'
 *   composite           undefined | 'storminess'
 *   month               3        (Gregorian)
 *   early               { start_day: 1,  days: 7 }   "in like a lion"
 *   late                { start_day: 25, days: 7 }   "out like a lamb"
 *   condition_tercile   'lower'  (early window tercile that triggers)
 *   outcome_tercile     'upper'  (late window tercile that counts as the lamb)
 */
function _computeTercileConditional(interpretation, series, copticYears) {
  const { metric } = interpretation;
  const composite = metric.composite ?? null;         // 'storminess' | null
  const variable  = composite ? null : (metric.variable ?? 'tmax');
  const month     = metric.month ?? 3;
  const earlyStart = metric.early?.start_day ?? metric.early_start_day ?? 1;
  const earlyDays  = metric.early?.days       ?? metric.early_days      ?? 7;
  const lateStart  = metric.late?.start_day   ?? metric.late_start_day   ?? 25;
  const lateDays   = metric.late?.days        ?? metric.late_days        ?? 7;
  const condTercile  = metric.condition_tercile ?? 'lower';
  const outTercile   = metric.outcome_tercile  ?? 'upper';

  const mm = String(month).padStart(2, '0');
  const p2 = (n) => String(n).padStart(2, '0');

  // For completeness checking and year scanning we need a probe variable.
  // For storminess, both 'precip' and 'wind' must be present; probe on 'precip'.
  const probeVar = composite === 'storminess' ? 'precip' : variable;

  const gregYears = _gregYearsFromCopticYears(copticYears, series, month, earlyStart, probeVar);

  // For storminess: build full-series climatology (pure — no caching on the
  // series object; the single pass over the series is O(n) and cheap).
  const clim = composite === 'storminess'
    ? _buildStorminessClimatology(series)
    : null;

  /**
   * Compute the window aggregate (mean z or mean variable) for a list of dates.
   * Returns null if any date fails the R10 gate.
   */
  function windowAggregate(dates) {
    if (composite === 'storminess') {
      // Check completeness for both precip and wind
      const compP = checkCompleteness(dates, series, 'precip');
      const compW = checkCompleteness(dates, series, 'wind');
      if (!compP.ok || !compW.ok) return null;

      let zSum = 0;
      let zCount = 0;
      for (const d of dates) {
        const z = _storminessZ(d, series, clim);
        if (z === null) return null;  // missing day — treat as incomplete
        zSum += z;
        zCount++;
      }
      return zCount === 0 ? null : zSum / zCount;
    } else {
      const comp = checkCompleteness(dates, series, variable);
      if (!comp.ok) return null;
      return _mean(dates, series, variable);
    }
  }

  // Pass 1 — per-year aggregates
  const records = [];
  for (const gy of gregYears) {
    const earlyDates = [];
    for (let i = 0; i < earlyDays; i++) {
      earlyDates.push(`${gy}-${mm}-${p2(earlyStart + i)}`);
    }
    const lateDates = [];
    for (let i = 0; i < lateDays; i++) {
      lateDates.push(`${gy}-${mm}-${p2(lateStart + i)}`);
    }

    const earlyMean = windowAggregate(earlyDates);
    const lateMean  = windowAggregate(lateDates);
    if (earlyMean === null || lateMean === null) continue;

    records.push({ gregYear: gy, earlyMean, lateMean });
  }

  const totalYears = records.length;
  const k = totalYears;

  // Tercile cuts from the empirical distributions
  const earlySorted = records.map(r => r.earlyMean).sort((a, b) => a - b);
  const lateSorted  = records.map(r => r.lateMean).sort((a, b) => a - b);
  const third = Math.floor(k / 3);

  let earlyCut, earlyCutIndex;
  let lateCut, lateCutIndex;
  if (k >= 3) {
    earlyCutIndex = third;               // values [0, third) are the lower tercile
    lateCutIndex  = k - third;           // values [k - third, k) are the upper tercile
    earlyCut = earlySorted[earlyCutIndex - 1]; // max of the lower tercile
    lateCut  = lateSorted[lateCutIndex];       // min of the upper tercile
  } else {
    earlyCut = lateCut = null;
  }

  // Pass 2 — condition / outcome membership
  const isCondition = (v) =>
    condTercile === 'lower' ? (earlyCut !== null && v <= earlyCut)
                             : (earlyCut !== null && v >= earlySorted[k - third]);
  const isOutcome = (v) =>
    outTercile === 'upper' ? (lateCut !== null && v >= lateCut)
                            : (lateCut !== null && v <= lateSorted[third - 1]);

  const hitYears = [];       // outcome years (all)
  const condHitYears = [];   // condition AND outcome
  const yearly = [];

  let condN = 0;
  let condHits = 0;
  let outcomes = 0;

  for (const r of records) {
    const condition = isCondition(r.earlyMean);
    const outcome = isOutcome(r.lateMean);

    if (outcome) { outcomes++; hitYears.push(r.gregYear); }
    if (condition) {
      condN++;
      if (outcome) { condHits++; condHitYears.push(r.gregYear); }
    }
    yearly.push({
      gregYear: r.gregYear,
      earlyMean: r.earlyMean,
      lateMean: r.lateMean,
      condition,
      outcome,
    });
  }

  const baseRate = totalYears > 0 ? outcomes / totalYears : 0;
  const conditional = condN > 0 ? condHits / condN : 0;

  return {
    kind: 'tercile_conditional',
    variable,
    composite,
    month,
    windows: {
      early: { start_day: earlyStart, days: earlyDays },
      late: { start_day: lateStart, days: lateDays },
    },
    terciles: {
      earlyLowerCut: earlyCut ?? null,
      earlyUpperCut: k >= 3 ? earlySorted[k - third] : null,
      lateLowerCut: k >= 3 ? lateSorted[third - 1] : null,
      lateUpperCut: lateCut ?? null,
    },
    conditionTercile: condTercile,
    outcomeTercile: outTercile,
    yearly,
    hitYears,
    condHitYears,
    totalYears,
    n: totalYears,
    condN,
    condHits,
    conditional,
    baseRate,
    hitRate: baseRate, // outcome rate over all years (period-block convention)
  };
}

/** Ranked-month scope: 12 regular months unless the interpretation says otherwise. */
function _rankScope(comparison) {
  return comparison?.month_scope ?? 12;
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

  // Handle conditional variants separately
  if (aggregation === 'conditional') {
    return _computeConditional(interpretation, series, copticYears);
  }
  if (aggregation === 'conditional_share') {
    return _computeConditionalShare(interpretation, series, copticYears);
  }
  if (aggregation === 'tercile_conditional') {
    return _computeTercileConditional(interpretation, series, copticYears);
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
      // Ranked months: the 12 regular 30-day months by default, the same scope
      // and completeness rule as the Lab (engine/lab.js runRank) and the chance
      // baseline 1/12 (engine/verdicts.js). The 5/6-day intercalary month 13 is
      // ranked only when an interpretation explicitly sets month_scope: 13.
      const scope = _rankScope(comparison);
      for (const [m, dates] of windows) {
        if (m > scope) continue;
        const mu = _mean(dates, series, variable);
        monthValues.set(m, mu === null ? null : (rankDir === 'lowest' ? -mu : mu));
      }
      // A ranking is only defined when every ranked month has usable data.
      // A month with missing days can neither win nor be beaten fairly, so the
      // year is not a hit (audit v2: missing data must never create a hit).
      const rankedComplete = [...windows].every(([m, dates]) => m > scope || checkCompleteness(dates, series, variable).ok);
      isHit = rankedComplete && _strictTopKHit(monthValues, targetMonth, topK);

    } else if (aggregation === 'count_days') {
      // Count days >= threshold per month; rank target month's count
      const monthCounts = new Map();
      const cScope = _rankScope(comparison);
      for (const [m, dates] of windows) {
        if (m > cScope) continue;
        monthCounts.set(m, _countGte(dates, series, variable, threshold_gte));
      }
      const countsComplete = [...windows].every(([m, dates]) => m > cScope || checkCompleteness(dates, series, variable).ok);
      isHit = countsComplete && _strictTopKHit(monthCounts, targetMonth, topK);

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

  const gregYears = _gregYearsFromCopticYearsLegacy(copticYears, series);

  let wetConditionCount = 0;    // Jul 15 is wet
  let wetConditionHits  = 0;    // Jul 15 wet AND >=minWetDays in next windowLen
  let totalHits         = 0;    // >=minWetDays in next windowLen (regardless)
  let totalYears        = 0;    // years with valid Jul-15 + 40-day window data
  const hitYears = [];
  const condHitYears = [];
  const condYears = [];   // years whose Jul 15 is wet (the trigger years)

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
      condYears.push(gy);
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
    kind: 'conditional',
    years: gregYears,
    conditional,
    baseRate,
    condN: wetConditionCount,
    condHits: wetConditionHits,
    condHitYears: condHitYears,
    condYears,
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
function _gregYearsFromCopticYearsLegacy(copticYears, series) {
  return _gregYearsFromCopticYears(copticYears, series, 7, 15, 'precip');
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
