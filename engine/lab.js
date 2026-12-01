/**
 * engine/lab.js — Science Lab experiment engine.
 *
 * Runs user-defined hypotheses over the SAME frozen ERA5 files and calendar
 * engine as the published verdicts. No AI-generated numbers: every statistic
 * is computed here from the daily series. Pure functions, no DOM, no fetches.
 *
 * Only four validated templates exist (see TEMPLATES); a spec that does not
 * pass validateSpec() is never executed. Specs are plain data and are never
 * evaluated as code.
 *
 *   rank         Is month M the lowest/highest of the 12 regular months, year by year?
 *   frequency    In what share of years does an event happen at least k days in a period?
 *   vs_prev      Is month M warmer/wetter/windier than the month before it, year by year?
 *   conditional  Does an event in period A go with an event in a later period B?
 *                (trigger years vs NON-trigger years: disjoint groups)
 */
import { copticMonthWindows as _copticWindows } from './calendar.js';
import { wilson95 } from './intervals.js';
import { t975 } from './student_t.js';

import { validatedIds } from './locations.js';
export const PLACES = validatedIds();
export const VARIABLES = {
  tmin: { unit: 'C', min: -15, max: 50, step: 0.5 },
  tmax: { unit: 'C', min: -15, max: 55, step: 0.5 },
  wind: { unit: 'kmh', min: 0, max: 120, step: 1 },
  gust: { unit: 'kmh', min: 0, max: 200, step: 1 },
  precip: { unit: 'mm', min: 0, max: 150, step: 0.5 },
};
export const TEMPLATES = ['rank', 'frequency', 'vs_prev', 'conditional'];
const STATS_BY_TEMPLATE = {
  rank: ['mean', 'days_ge', 'days_le', 'total'],
  frequency: ['days_ge', 'days_le'],
  vs_prev: ['mean', 'total'],
  conditional: ['days_ge', 'days_le'],
};
export const YEAR_RANGE = { gregorian: [1950, 2025], coptic: [1667, 1741] };
const MIN_YEARS = 10;
const MIN_GROUP = 5;

// ─── Validation ───────────────────────────────────────────────────────────────

const isInt = (x) => Number.isInteger(x);
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const hasOwn = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const varDef = (name) => (hasOwn(VARIABLES, name) ? VARIABLES[name] : null);

function daysIn(cal, m) { return cal === 'coptic' ? 30 : [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }

function validPeriod(p, cal, errs, tag) {
  if (!p || typeof p !== 'object') { errs.push(`${tag}: missing`); return null; }
  if (p.kind === 'month') {
    if (!isInt(p.month) || p.month < 1 || p.month > 12) { errs.push(`${tag}: month must be 1-12`); return null; }
    return { kind: 'month', month: p.month };
  }
  if (p.kind === 'range') {
    const { m1, d1, m2, d2 } = p;
    if ([m1, d1, m2, d2].every(isInt) && m1 >= 1 && m2 <= 12 && m1 > m2) { errs.push(`${tag}: cross-year ranges are not supported; split into two single-year experiments`); return null; }
    if (![m1, d1, m2, d2].every(isInt) || m1 < 1 || m2 > 12 || m1 > m2 || d1 < 1 || d2 < 1 || d1 > daysIn(cal, m1) || d2 > daysIn(cal, m2)) {
      errs.push(`${tag}: invalid date range (dates must fit their months and cannot run across the year boundary)`); return null;
    }
    if (m1 === m2 && d1 > d2) { errs.push(`${tag}: range ends before it starts`); return null; }
    if (cal === 'gregorian' && ((m1 === 2 && d1 === 29) || (m2 === 2 && d2 === 29))) { errs.push(`${tag}: 29 February is not a valid range end, it exists only in leap years`); return null; }
    return { kind: 'range', m1, d1, m2, d2 };
  }
  errs.push(`${tag}: unknown period kind`); return null;
}

/** Fewest days the period can have in any year (Gregorian February counts as 28). */
export function minPeriodDays(p, cal) {
  const len = (m) => (cal === 'gregorian' && m === 2 ? 28 : daysIn(cal, m));
  if (p.kind === 'month') return len(p.month);
  let n = 0;
  for (let m = p.m1; m <= p.m2; m++) n += (m === p.m2 ? Math.min(p.d2, len(m)) : len(m)) - (m === p.m1 ? p.d1 - 1 : 0);
  return n;
}

function validEvent(e, tag, errs) {
  if (!e || typeof e !== 'object') { errs.push(`${tag}: missing`); return null; }
  const v = varDef(e.variable);
  if (!v) { errs.push(`${tag}: unknown variable`); return null; }
  if (!['days_ge', 'days_le'].includes(e.stat)) { errs.push(`${tag}: event stat must be days_ge or days_le`); return null; }
  if (!isNum(e.threshold) || e.threshold < v.min || e.threshold > v.max) { errs.push(`${tag}: threshold out of range ${v.min}-${v.max}`); return null; }
  if (!isInt(e.k) || e.k < 1 || e.k > 31) { errs.push(`${tag}: k must be 1-31`); return null; }
  return { variable: e.variable, stat: e.stat, threshold: e.threshold, k: e.k };
}

function checkK(per, ev, cal, tag, errs) {
  if (!per || !ev) return;
  const n = minPeriodDays(per, cal);
  if (ev.k > n) errs.push(`${tag}: k (${ev.k}) is more than the ${n} days in the period, so the event could never happen`);
}

/** @returns {{ok:boolean, errors:string[], spec?:object}} normalized spec only when ok */
export function validateSpec(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object') return { ok: false, errors: ['spec must be an object'] };
  if (typeof raw.template !== 'string' || !TEMPLATES.includes(raw.template)) errors.push('unknown template');
  if (typeof raw.place !== 'string' || !PLACES.includes(raw.place)) errors.push('unknown place');
  if (!['coptic', 'gregorian'].includes(raw.calendar)) errors.push('unknown calendar');
  if (errors.length) return { ok: false, errors };
  const cal = raw.calendar;
  const [lo, hi] = YEAR_RANGE[cal];
  const given = (k) => raw.years && typeof raw.years === 'object' && raw.years[k] !== undefined && raw.years[k] !== null;
  if ((given('from') && !isInt(raw.years.from)) || (given('to') && !isInt(raw.years.to))) errors.push('years must be whole numbers');
  const y1 = given('from') && isInt(raw.years.from) ? raw.years.from : lo;
  const y2 = given('to') && isInt(raw.years.to) ? raw.years.to : hi;
  if (y1 > y2) errors.push('the first year must not come after the last year');
  else if (y1 < lo || y2 > hi || y2 - y1 + 1 < MIN_YEARS) errors.push(`years must lie in ${lo}-${hi} and span at least ${MIN_YEARS}`);
  const spec = { template: raw.template, place: raw.place, calendar: cal, years: { from: y1, to: y2 } };
  if (raw.template === 'rank' || raw.template === 'vs_prev') {
    spec.period = validPeriod(raw.period, cal, errors, 'period');
    if (spec.period && spec.period.kind !== 'month') errors.push('period: this template needs a single month');
    if (!varDef(raw.variable)) errors.push('unknown variable'); else spec.variable = raw.variable;
    if (!STATS_BY_TEMPLATE[raw.template].includes(raw.stat)) errors.push('stat not available for this template'); else spec.stat = raw.stat;
    if (spec.stat === 'days_ge' || spec.stat === 'days_le') {
      const v = varDef(spec.variable);
      if (!isNum(raw.threshold) || !v || raw.threshold < v.min || raw.threshold > v.max) errors.push('threshold out of range'); else spec.threshold = raw.threshold;
    }
    if (spec.stat === 'total' && spec.variable !== 'precip') errors.push('total is only available for precipitation');
    if (raw.template === 'rank') {
      if (!['highest', 'lowest'].includes(raw.direction)) errors.push('direction must be highest or lowest'); else spec.direction = raw.direction;
    } else {
      if (spec.period && spec.period.month < 2) errors.push('month must be 2-12 so a preceding month exists');
      if (!['higher', 'lower'].includes(raw.direction)) errors.push('direction must be higher or lower'); else spec.direction = raw.direction;
      if (spec.variable === 'precip' && spec.stat === 'mean') errors.push('use total for precipitation');
    }
  } else if (raw.template === 'frequency') {
    spec.period = validPeriod(raw.period, cal, errors, 'period');
    spec.event = validEvent(raw.event, 'event', errors);
    checkK(spec.period, spec.event, cal, 'event', errors);
  } else {
    spec.trigger = { period: validPeriod(raw.trigger && raw.trigger.period, cal, errors, 'trigger period'), event: validEvent(raw.trigger && raw.trigger.event, 'trigger event', errors) };
    spec.outcome = { period: validPeriod(raw.outcome && raw.outcome.period, cal, errors, 'outcome period'), event: validEvent(raw.outcome && raw.outcome.event, 'outcome event', errors) };
    checkK(spec.trigger.period, spec.trigger.event, cal, 'trigger event', errors);
    checkK(spec.outcome.period, spec.outcome.event, cal, 'outcome event', errors);
    if (spec.trigger.period && spec.outcome.period) {
      const endA = endKey(spec.trigger.period, cal), startB = startKey(spec.outcome.period);
      if (startB <= endA) errors.push('outcome period must start after the trigger period ends');
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true, errors: [], spec };
}

function startKey(p) { return p.kind === 'month' ? p.month * 100 + 1 : p.m1 * 100 + p.d1; }
function endKey(p, cal) { return p.kind === 'month' ? p.month * 100 + daysIn(cal, p.month) : p.m2 * 100 + p.d2; }

// ─── Windows ──────────────────────────────────────────────────────────────────

const pad = (n) => String(n).padStart(2, '0');
const copticCache = new Map();
function copticWindows(y) { if (!copticCache.has(y)) copticCache.set(y, _copticWindows(y)); return copticCache.get(y); }

/** ISO dates of a Gregorian month. */
function gregMonth(y, m) {
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const out = []; for (let d = 1; d <= n; d++) out.push(`${y}-${pad(m)}-${pad(d)}`); return out;
}

/** Dates of month `m` of calendar year `y`. Gregorian Feb 29 is only present in leap years. */
export function monthDates(cal, y, m) { return cal === 'coptic' ? copticWindows(y).get(m) : gregMonth(y, m); }

/** Dates of a period (month or day range) in calendar year `y`. */
export function periodDates(cal, y, p) {
  if (p.kind === 'month') return monthDates(cal, y, p.month);
  const out = [];
  for (let m = p.m1; m <= p.m2; m++) {
    const md = monthDates(cal, y, m);
    const from = m === p.m1 ? p.d1 - 1 : 0;
    const to = m === p.m2 ? Math.min(p.d2, md.length) : md.length;
    for (let i = from; i < to; i++) out.push(md[i]);
  }
  return out;
}

// ─── Statistics ───────────────────────────────────────────────────────────────

/** Months differ in length in the Gregorian calendar, so counts and totals are compared per day there. */
const perDay = (cal, stat) => cal === 'gregorian' && (stat === 'days_ge' || stat === 'days_le' || stat === 'total');

function summarize(dates, series, variable, stat, threshold) {
  let n = 0, miss = 0, sum = 0, cnt = 0;
  for (const d of dates) {
    const v = series.get(d, variable);
    if (v === null || v === undefined) { miss++; continue; }
    n++; sum += v;
    if (stat === 'days_ge' && v >= threshold) cnt++;
    if (stat === 'days_le' && v <= threshold) cnt++;
  }
  const completeOk = dates.length > 0 && miss / dates.length <= 0.01; // same >1% missing gate as the frozen engine
  const value = stat === 'mean' ? (n ? sum / n : null) : stat === 'total' ? sum : cnt;
  return { value, n, miss, completeOk };
}

/** Fisher exact test, two-sided (sum of tables no more likely than the observed one). */
export function fisherExact(a, b, c, d) {
  const lf = [0]; for (let i = 1; i <= a + b + c + d; i++) lf.push(lf[i - 1] + Math.log(i));
  const r1 = a + b, r2 = c + d, c1 = a + c, N = a + b + c + d;
  const lp = (x) => lf[r1] + lf[r2] + lf[c1] + lf[N - c1] - lf[N] - lf[x] - lf[r1 - x] - lf[c1 - x] - lf[r2 - c1 + x];
  const lo = Math.max(0, c1 - r2), hi = Math.min(r1, c1), p0 = lp(a);
  let p = 0; for (let x = lo; x <= hi; x++) { const l = lp(x); if (l <= p0 + 1e-9) p += Math.exp(l); }
  return Math.min(1, p);
}

/** Newcombe (1998) method 10 interval for p1 - p2 (independent proportions). */
export function newcombe95(x1, n1, x2, n2) {
  const a = wilson95(x1, n1), b = wilson95(x2, n2);
  const est = a.estimate - b.estimate;
  return { estimate: est,
    lower: est - Math.sqrt((a.estimate - a.lower) ** 2 + (b.upper - b.estimate) ** 2),
    upper: est + Math.sqrt((a.upper - a.estimate) ** 2 + (b.estimate - b.lower) ** 2) };
}

function relation(lo, hi, ref) { return lo > ref ? 'above' : hi < ref ? 'below' : 'overlaps'; }

// ─── Runner ───────────────────────────────────────────────────────────────────

/**
 * @param {object} specRaw  untrusted spec; validated here
 * @param {{get:Function}} series  loadSeries() result for spec.place
 */
export function runExperiment(specRaw, series) {
  const v = validateSpec(specRaw);
  if (!v.ok) throw new RangeError('invalid experiment: ' + v.errors.join('; '));
  const spec = v.spec;
  const years = []; for (let y = spec.years.from; y <= spec.years.to; y++) years.push(y);
  const excluded = [];
  const out = { spec, years: { requested: years.length, from: spec.years.from, to: spec.years.to }, rows: [], excluded, refs: [], limits: [] };

  if (spec.template === 'rank') runRank(spec, series, years, out);
  else if (spec.template === 'frequency') runFrequency(spec, series, years, out);
  else if (spec.template === 'vs_prev') runVsPrev(spec, series, years, out);
  else runConditional(spec, series, years, out);
  out.years.used = out.rows.length;
  if (spec.template !== 'conditional' && out.rows.length < MIN_YEARS) out.insufficient = true; // too few usable years after exclusions
  return out;
}

function runRank(spec, series, years, out) {
  const { calendar: cal, variable, stat, threshold, direction } = spec;
  const target = spec.period.month;
  const winners = []; // per usable year: winning month or 0 for a tie for first
  for (const y of years) {
    const vals = []; let bad = null;
    for (let m = 1; m <= 12; m++) {
      const md = monthDates(cal, y, m);
      const s = summarize(md, series, variable, stat, threshold);
      if (!s.completeOk) { bad = `month ${m} has more than 1% missing days`; break; }
      vals.push(perDay(cal, stat) ? s.value / md.length : s.value);
    }
    if (bad) { out.excluded.push({ year: y, reason: bad }); continue; }
    const best = direction === 'lowest' ? Math.min(...vals) : Math.max(...vals);
    const nBest = vals.filter((x) => x === best).length;
    const winner = nBest > 1 ? 0 : vals.indexOf(best) + 1;
    const tv = vals[target - 1];
    const order = vals.map((x, i) => [x, i + 1]).sort((a, b) => (direction === 'lowest' ? a[0] - b[0] : b[0] - a[0]));
    const rank = 1 + vals.filter((x) => (direction === 'lowest' ? x < tv : x > tv)).length;
    out.rows.push({ year: y, value: tv, rank, winner, tie: nBest > 1 && vals[target - 1] === best, hit: winner === target, monthValues: vals, ordered: order.map((o) => o[1]) });
    winners.push(winner);
  }
  const n = out.rows.length, hits = out.rows.filter((r) => r.hit).length;
  const ci = n ? wilson95(hits, n) : null;
  Object.assign(out, { n, hits, rate: n ? hits / n : null, ci });
  out.refs.push({ id: 'uniform', rate: 1 / 12, relation: ci ? relation(ci.lower, ci.upper, 1 / 12) : null });
  // Seasonal climatology: forecast = month that won most often in the OTHER years (leave-one-year-out).
  const cnt = {}; winners.forEach((w) => { if (w) cnt[w] = (cnt[w] || 0) + 1; });
  if (n >= 10 && Object.keys(cnt).length) { // no seasonal reference when every year is a tie for first
    let loo = 0;
    for (const w of winners) {
      const c = { ...cnt }; if (w) c[w]--;
      const pick = Object.entries(c).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
      if (pick && w && Number(pick[0]) === w) loo++;
    }
    const topMonth = Number(Object.entries(cnt).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0]);
    const lci = wilson95(loo, n);
    out.refs.push({ id: 'seasonal', rate: loo / n, ci: lci, topMonth, topCount: cnt[topMonth] || 0 });
    out.winnersByMonth = cnt;
  }
  out.ties = out.rows.filter((r) => r.winner === 0).length;
  out.limits.push('reanalysis', 'ties', 'short', 'definition');
  if (perDay(cal, stat)) out.limits.push('perDay');
}

/** Why a year was left out: an empty period (no matching days that year) is not a missing-data problem. */
function exclusionReason(dates) { return dates.length === 0 ? 'no matching days in this year' : 'more than 1% missing days'; }

function periodEvent(cal, y, period, ev, series) {
  const s = summarize(periodDates(cal, y, period), series, ev.variable, ev.stat, ev.threshold);
  return { ...s, hit: s.completeOk ? s.value >= ev.k : null };
}

function runFrequency(spec, series, years, out) {
  const { calendar: cal, period, event } = spec;
  for (const y of years) {
    const r = periodEvent(cal, y, period, event, series);
    if (!r.completeOk) { out.excluded.push({ year: y, reason: exclusionReason(periodDates(cal, y, period)) }); continue; }
    out.rows.push({ year: y, value: r.value, hit: r.hit });
  }
  const n = out.rows.length, hits = out.rows.filter((r) => r.hit).length;
  const ci = n ? wilson95(hits, n) : null;
  Object.assign(out, { n, hits, rate: n ? hits / n : null, ci });
  // Seasonal reference: same event in each of the other 12 regular months (descriptive, not a test).
  if (period.kind === 'month') {
    const others = [];
    for (let m = 1; m <= 12; m++) {
      if (m === period.month) continue;
      let h = 0, c = 0;
      for (const y of years) { const r = periodEvent(cal, y, { kind: 'month', month: m }, event, series); if (r.completeOk) { c++; if (r.hit) h++; } }
      if (c) others.push({ month: m, rate: h / c, n: c });
    }
    if (others.length) out.refs.push({ id: 'otherMonths', others, rate: others.reduce((s, o) => s + o.rate, 0) / others.length });
  }
  out.limits.push('reanalysis', 'short', 'definition');
  if (cal === 'gregorian' && period.kind === 'month') out.limits.push('monthLength');
}

function runVsPrev(spec, series, years, out) {
  const { calendar: cal, variable, stat, threshold, direction } = spec;
  const m = spec.period.month;
  const diffs = [];
  for (const y of years) {
    const da = monthDates(cal, y, m), db = monthDates(cal, y, m - 1);
    const a = summarize(da, series, variable, stat, threshold);
    const b = summarize(db, series, variable, stat, threshold);
    if (!a.completeOk || !b.completeOk) { out.excluded.push({ year: y, reason: 'more than 1% missing days' }); continue; }
    if (perDay(cal, stat)) { a.value /= da.length; b.value /= db.length; }
    const d = a.value - b.value;
    const hit = direction === 'higher' ? d > 0 : d < 0;
    out.rows.push({ year: y, value: a.value, prev: b.value, diff: d, hit, tie: d === 0 });
    diffs.push(d);
  }
  const n = out.rows.length, hits = out.rows.filter((r) => r.hit).length;
  const ci = n ? wilson95(hits, n) : null;
  Object.assign(out, { n, hits, rate: n ? hits / n : null, ci });
  if (n >= 2) {
    const mean = diffs.reduce((s, x) => s + x, 0) / n;
    const sd = Math.sqrt(diffs.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1));
    const t = t975(n - 1), half = t * sd / Math.sqrt(n);
    out.meanDiff = { mean, lower: mean - half, upper: mean + half, df: n - 1 };
  }
  out.refs.push({ id: 'uniform', rate: 0.5, relation: ci ? relation(ci.lower, ci.upper, 0.5) : null });
  out.limits.push('reanalysis', 'short', 'definition', 'seasonalTrend');
  if (perDay(cal, stat)) out.limits.push('perDay');
}

function runConditional(spec, series, years, out) {
  const { calendar: cal, trigger, outcome } = spec;
  for (const y of years) {
    const a = periodEvent(cal, y, trigger.period, trigger.event, series);
    const b = periodEvent(cal, y, outcome.period, outcome.event, series);
    if (!a.completeOk || !b.completeOk) { out.excluded.push({ year: y, reason: 'more than 1% missing days' }); continue; }
    out.rows.push({ year: y, trigger: a.hit, triggerValue: a.value, outcome: b.hit, outcomeValue: b.value, hit: a.hit && b.hit });
  }
  const T = out.rows.filter((r) => r.trigger), N = out.rows.filter((r) => !r.trigger);
  const x1 = T.filter((r) => r.outcome).length, x2 = N.filter((r) => r.outcome).length;
  Object.assign(out, { n: out.rows.length, hits: x1, triggerYears: T.length, nonTriggerYears: N.length, outcomeInTrigger: x1, outcomeInNonTrigger: x2 });
  if (T.length >= MIN_GROUP && N.length >= MIN_GROUP) {
    const d = newcombe95(x1, T.length, x2, N.length);
    out.rate = x1 / T.length;
    out.ci = wilson95(x1, T.length);
    out.diff = d;
    out.fisherP = fisherExact(x1, T.length - x1, x2, N.length - x2);
    out.refs.push({ id: 'nonTrigger', rate: x2 / N.length, ci: wilson95(x2, N.length), relation: relation(d.lower, d.upper, 0) });
  } else {
    out.insufficient = true; // too few trigger or non-trigger years to compare
    out.rate = T.length ? x1 / T.length : null;
  }
  out.limits.push('reanalysis', 'short', 'definition', 'overlapNone', 'causation');
}

// ─── Plain-language conclusion key (no verdict stamps: Lab results are exploratory) ──

export function conclusionKey(res) {
  if (res.insufficient || !res.n) return 'insufficient';
  const t = res.spec.template;
  if (t === 'conditional') return 'cond_' + res.refs[0].relation;
  if (t === 'frequency') return 'freq';
  const rel = res.refs.find((r) => r.id === 'uniform').relation;
  return t + '_' + rel;
}

// ─── URL (de)serialisation: readable keys, validated on read ─────────────────

const SHORT = { t: 'template', p: 'place', c: 'calendar', d: 'direction', v: 'variable', s: 'stat', th: 'threshold' };

function evToParams(prefix, ev, per, q) {
  if (per.kind === 'month') q.set(prefix + 'm', String(per.month)); else q.set(prefix + 'r', `${per.m1}.${per.d1}-${per.m2}.${per.d2}`);
  if (ev) { q.set(prefix + 'v', ev.variable); q.set(prefix + 's', ev.stat); q.set(prefix + 'th', String(ev.threshold)); q.set(prefix + 'k', String(ev.k)); }
}
function paramsToPer(prefix, q) {
  if (q.get(prefix + 'm')) return { kind: 'month', month: Number(q.get(prefix + 'm')) };
  const r = (q.get(prefix + 'r') || '').match(/^(\d+)\.(\d+)-(\d+)\.(\d+)$/);
  return r ? { kind: 'range', m1: +r[1], d1: +r[2], m2: +r[3], d2: +r[4] } : null;
}
function paramsToEv(prefix, q) {
  return { variable: q.get(prefix + 'v'), stat: q.get(prefix + 's'), threshold: Number(q.get(prefix + 'th')), k: Number(q.get(prefix + 'k')) };
}

/** spec (validated) -> URLSearchParams */
export function specToParams(spec) {
  const q = new URLSearchParams();
  q.set('t', spec.template); q.set('p', spec.place); q.set('c', spec.calendar);
  q.set('y1', String(spec.years.from)); q.set('y2', String(spec.years.to));
  if (spec.template === 'rank' || spec.template === 'vs_prev') {
    q.set('m', String(spec.period.month)); q.set('v', spec.variable); q.set('s', spec.stat); q.set('d', spec.direction);
    if (spec.threshold !== undefined) q.set('th', String(spec.threshold));
  } else if (spec.template === 'frequency') {
    evToParams('', spec.event, spec.period, q);
  } else {
    evToParams('a', spec.trigger.event, spec.trigger.period, q);
    evToParams('b', spec.outcome.event, spec.outcome.period, q);
  }
  return q;
}

/** URLSearchParams -> validateSpec result. Any malformed value is rejected, never coerced into code. */
export function paramsToSpec(q) {
  const raw = { template: q.get('t'), place: q.get('p'), calendar: q.get('c'), years: { from: Number(q.get('y1')), to: Number(q.get('y2')) } };
  if (raw.template === 'rank' || raw.template === 'vs_prev') {
    raw.period = { kind: 'month', month: Number(q.get('m')) }; raw.variable = q.get('v'); raw.stat = q.get('s'); raw.direction = q.get('d');
    if (q.get('th') !== null) raw.threshold = Number(q.get('th'));
  } else if (raw.template === 'frequency') {
    raw.period = paramsToPer('', q); raw.event = paramsToEv('', q);
  } else if (raw.template === 'conditional') {
    raw.trigger = { period: paramsToPer('a', q), event: paramsToEv('a', q) };
    raw.outcome = { period: paramsToPer('b', q), event: paramsToEv('b', q) };
  }
  return validateSpec(raw);
}

/** Stable text of a spec for locking / hashing. */
export function canonicalSpec(spec) { const q = specToParams(spec); q.sort(); return q.toString(); }

// ─── CSV ──────────────────────────────────────────────────────────────────────

const csvCell = (x) => { const s = x === null || x === undefined ? '' : String(x); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

export function resultToCSV(res) {
  const t = res.spec.template;
  const head = t === 'rank' ? ['year', 'target_value', 'rank_of_12', 'winning_month', 'hit', 'tie_for_first']
    : t === 'vs_prev' ? ['year', 'month_value', 'previous_month_value', 'difference', 'hit']
    : t === 'frequency' ? ['year', 'qualifying_days_or_value', 'hit']
    : ['year', 'trigger_value', 'trigger_hit', 'outcome_value', 'outcome_hit'];
  const lines = [head.join(',')];
  for (const r of res.rows) {
    const row = t === 'rank' ? [r.year, r.value, r.rank, r.winner || 'tie', r.hit ? 1 : 0, r.winner === 0 ? 1 : 0]
      : t === 'vs_prev' ? [r.year, r.value, r.prev, r.diff, r.hit ? 1 : 0]
      : t === 'frequency' ? [r.year, r.value, r.hit ? 1 : 0]
      : [r.year, r.triggerValue, r.trigger ? 1 : 0, r.outcomeValue, r.outcome ? 1 : 0];
    lines.push(row.map(csvCell).join(','));
  }
  for (const e of res.excluded) lines.push([e.year, '', '', 'EXCLUDED: ' + e.reason].map(csvCell).join(','));
  return lines.join('\n') + '\n';
}
