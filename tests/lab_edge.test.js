// Science Lab edge cases (spec 1.5): impossible or ambiguous configurations are rejected before running.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSeries } from '../engine/metrics.js';
import { validateSpec, runExperiment, minPeriodDays, paramsToSpec } from '../engine/lab.js';

const G = { place: 'cairo', calendar: 'gregorian', years: { from: 1950, to: 2025 } };
const freq = (period, ev) => ({ template: 'frequency', ...G, period, event: { variable: 'tmax', stat: 'days_ge', threshold: 30, k: 5, ...ev } });
const bad = (spec, re) => { const v = validateSpec(spec); assert.equal(v.ok, false, 'should be rejected'); assert.match(v.errors.join(' | '), re); };
const series = (p) => loadSeries(JSON.parse(readFileSync(new URL(`../data/${p}.json`, import.meta.url))));

test('period length counts the fewest days a period can have (Feb = 28)', () => {
  assert.equal(minPeriodDays({ kind: 'month', month: 2 }, 'gregorian'), 28);
  assert.equal(minPeriodDays({ kind: 'month', month: 5 }, 'coptic'), 30);
  assert.equal(minPeriodDays({ kind: 'range', m1: 1, d1: 30, m2: 2, d2: 3 }, 'gregorian'), 5);
  assert.equal(minPeriodDays({ kind: 'range', m1: 3, d1: 10, m2: 3, d2: 14 }, 'gregorian'), 5);
});

test('event days above the period length are rejected', () => {
  bad(freq({ kind: 'month', month: 2 }, { k: 29 }), /more than the 28 days/);
  bad(freq({ kind: 'range', m1: 3, d1: 1, m2: 3, d2: 7 }, { k: 8 }), /more than the 7 days/);
  assert.equal(validateSpec(freq({ kind: 'month', month: 2 }, { k: 28 })).ok, true);
  const cond = { template: 'conditional', ...G,
    trigger: { period: { kind: 'range', m1: 1, d1: 1, m2: 1, d2: 3 }, event: { variable: 'tmax', stat: 'days_ge', threshold: 30, k: 4 } },
    outcome: { period: { kind: 'month', month: 3 }, event: { variable: 'tmax', stat: 'days_ge', threshold: 30, k: 3 } } };
  bad(cond, /trigger event: k \(4\)/);
});

test('29 February cannot be a range end in the Gregorian calendar', () => {
  bad(freq({ kind: 'range', m1: 2, d1: 29, m2: 3, d2: 5 }), /29 February/);
  bad(freq({ kind: 'range', m1: 2, d1: 1, m2: 2, d2: 29 }), /29 February/);
  assert.equal(validateSpec(freq({ kind: 'range', m1: 2, d1: 1, m2: 2, d2: 28 })).ok, true);
});

test('empty, reversed, out-of-month and cross-year ranges are rejected', () => {
  bad(freq({ kind: 'range', m1: 3, d1: 10, m2: 3, d2: 5 }), /ends before it starts/);
  bad(freq({ kind: 'range', m1: 4, d1: 31, m2: 5, d2: 2 }), /invalid date range/);
  bad(freq({ kind: 'range', m1: 12, d1: 1, m2: 1, d2: 31 }), /cross-year ranges are not supported; split into two single-year experiments/);
  bad(freq({ kind: 'range', m1: 0, d1: 1, m2: 1, d2: 5 }), /invalid date range/);
  bad(freq({ kind: 'range', m1: 1, d1: 1, m2: 13, d2: 5 }), /invalid date range/);
  bad(freq({ kind: 'month', month: 13 }), /month must be 1-12/);
  bad(freq({ kind: 'range', m1: 1.5, d1: 1, m2: 2, d2: 5 }), /invalid date range/);
});

test('inherited object keys are not variables, places, or templates', () => {
  for (const name of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
    bad(freq({ kind: 'month', month: 3 }, { variable: name }), /unknown variable/);
    bad({ template: 'rank', ...G, period: { kind: 'month', month: 3 }, variable: name, stat: 'mean', direction: 'lowest' }, /unknown variable/);
    bad({ ...freq({ kind: 'month', month: 3 }), place: name }, /unknown place/);
    bad({ ...freq({ kind: 'month', month: 3 }), template: name }, /unknown template/);
  }
  bad({ ...freq({ kind: 'month', month: 3 }), place: ['cairo'] }, /unknown place/);
});

test('non-finite, string and impossible numbers are rejected', () => {
  bad(freq({ kind: 'month', month: 3 }, { threshold: NaN }), /threshold out of range/);
  bad(freq({ kind: 'month', month: 3 }, { threshold: Infinity }), /threshold out of range/);
  bad(freq({ kind: 'month', month: 3 }, { threshold: '30' }), /threshold out of range/);
  bad(freq({ kind: 'month', month: 3 }, { threshold: 500 }), /threshold out of range/);
  bad(freq({ kind: 'month', month: 3 }, { k: 0 }), /k must be 1-31/);
  bad(freq({ kind: 'month', month: 3 }, { k: 2.5 }), /k must be 1-31/);
  bad(freq({ kind: 'month', month: 3 }, { stat: 'mean' }), /event stat/);
});

test('year ranges: wrong order, strings, fractions, too short, outside the record', () => {
  bad({ ...freq({ kind: 'month', month: 3 }), years: { from: 2000, to: 1990 } }, /first year must not come after/);
  bad({ ...freq({ kind: 'month', month: 3 }), years: { from: '1960', to: 2020 } }, /whole numbers/);
  bad({ ...freq({ kind: 'month', month: 3 }), years: { from: 1960.5, to: 2020 } }, /whole numbers/);
  bad({ ...freq({ kind: 'month', month: 3 }), years: { from: 2020, to: 2025 } }, /span at least/);
  bad({ ...freq({ kind: 'month', month: 3 }), years: { from: 1900, to: 2025 } }, /years must lie in/);
});

test('malformed or hostile URL parameters never become a spec', () => {
  for (const qs of ['t=frequency&p=cairo&c=gregorian&y1=1950&y2=2025&m=3&v=__proto__&s=days_ge&th=30&k=5',
    't=frequency&p=cairo&c=gregorian&y1=abc&y2=2025&m=3&v=tmax&s=days_ge&th=30&k=5',
    't=frequency&p=%3Cscript%3E&c=gregorian&m=3',
    't=rank&p=cairo&c=gregorian&m=NaN&v=tmin&s=mean&d=lowest',
    '']) {
    assert.equal(paramsToSpec(new URLSearchParams(qs)).ok, false, qs);
  }
});

test('Gregorian rank compares counts and totals per day, so a short February is not penalised', () => {
  const s = series('cairo');
  const mk = (stat) => ({ template: 'rank', ...G, period: { kind: 'month', month: 2 }, variable: stat === 'total' ? 'precip' : 'tmax', stat, threshold: 5, direction: 'highest' });
  for (const stat of ['days_ge', 'total']) {
    const r = runExperiment(mk(stat), s);
    assert.ok(r.limits.includes('perDay'));
    for (const row of r.rows) assert.ok(row.monthValues.every((v) => v <= 1.0001 || stat === 'total'));
  }
  const mean = runExperiment({ ...mk('days_ge'), stat: 'mean' }, s);
  assert.ok(!mean.limits.includes('perDay'));
  // Coptic months are all 30 days, so the frozen C2-a reproduction is untouched by per-day scaling.
  const c = runExperiment({ template: 'rank', place: 'cairo', calendar: 'coptic', years: { from: 1667, to: 1741 }, period: { kind: 'month', month: 6 }, variable: 'gust', stat: 'days_ge', threshold: 50, direction: 'highest' }, s);
  assert.ok(!c.limits.includes('perDay'));
});

test('a degenerate rank where every year ties does not crash and has no seasonal reference', () => {
  const r = runExperiment({ template: 'rank', ...G, period: { kind: 'month', month: 2 }, variable: 'tmax', stat: 'days_ge', threshold: -10, direction: 'highest' }, series('cairo'));
  assert.equal(r.hits, 0);
  assert.equal(r.ties, r.n);
  assert.ok(!r.refs.some((x) => x.id === 'seasonal'));
});

test('runExperiment refuses an invalid spec instead of computing', () => {
  assert.throws(() => runExperiment(freq({ kind: 'month', month: 2 }, { k: 30 }), series('cairo')), /invalid experiment/);
});

test('fewer than 10 usable years after exclusions marks rank, frequency and vs_prev insufficient', () => {
  const real = series('cairo');
  const gappy = { get: (d, v) => (Number(d.slice(0, 4)) < 2020 ? null : real.get(d, v)) }; // only 2020-2025 usable
  const specs = [
    { template: 'rank', ...G, period: { kind: 'month', month: 7 }, variable: 'tmax', stat: 'mean', direction: 'highest' },
    freq({ kind: 'month', month: 7 }),
    { template: 'vs_prev', ...G, period: { kind: 'month', month: 7 }, variable: 'tmax', stat: 'mean', direction: 'higher' },
  ];
  for (const s of specs) {
    const r = runExperiment(s, gappy);
    assert.equal(r.insufficient, true, s.template);
    assert.equal(r.n, 6, s.template);
  }
  const full = runExperiment(specs[1], real);
  assert.notEqual(full.insufficient, true);
});

test('a period with no days in a year is excluded as "no matching days", not as missing data', () => {
  const real = series('cairo');
  const r = runExperiment(freq({ kind: 'month', month: 7 }), { get: (d, v) => real.get(d, v) });
  assert.ok(r.excluded.every((e) => e.reason !== 'no matching days in this year'));
});

test('Gregorian frequency over a month carries the month-length limitation', () => {
  const real = series('cairo');
  assert.ok(runExperiment(freq({ kind: 'month', month: 7 }), real).limits.includes('monthLength'));
  assert.ok(!runExperiment({ ...freq({ kind: 'month', month: 7 }), calendar: 'coptic', years: { from: 1667, to: 1741 }, period: { kind: 'month', month: 7 } }, real).limits.includes('monthLength'));
});
