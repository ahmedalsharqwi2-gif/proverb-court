// Science Lab engine tests: validation, reproduction of frozen verdicts, statistics, URL safety.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSeries } from '../engine/metrics.js';
import { validateSpec, runExperiment, fisherExact, newcombe95, paramsToSpec, specToParams, canonicalSpec, resultToCSV, conclusionKey, periodDates, monthDates } from '../engine/lab.js';

const series = (p) => loadSeries(JSON.parse(readFileSync(new URL(`../data/${p}.json`, import.meta.url))));
const V = JSON.parse(readFileSync(new URL('../app/verdicts.json', import.meta.url)));
const rank = (o) => ({ template: 'rank', place: 'cairo', calendar: 'coptic', years: { from: 1667, to: 1741 }, period: { kind: 'month', month: 5 }, variable: 'tmin', stat: 'mean', direction: 'lowest', ...o });

test('Lab reproduces frozen C1 (Touba coldest, Cairo/Alexandria/Aswan) hit counts exactly', () => {
  for (const place of ['cairo', 'alexandria', 'aswan']) {
    const r = runExperiment(rank({ place }), series(place));
    assert.equal(r.hits, V[`C1/C1-a/${place}`].hitYears);
    assert.equal(r.n, 75);
    assert.ok(Math.abs(r.ci.lower - V[`C1/C1-a/${place}`].lower) < 1e-12);
  }
});

test('Lab reproduces frozen C2-a (Amshir most gale days >= 50 km/h) hit counts exactly', () => {
  for (const place of ['cairo', 'alexandria', 'aswan']) {
    const r = runExperiment(rank({ place, period: { kind: 'month', month: 6 }, variable: 'gust', stat: 'days_ge', threshold: 50, direction: 'highest' }), series(place));
    assert.equal(r.hits, V[`C2/C2-a/${place}`].hitYears);
  }
});

test('Lab seasonal baseline for C1 Cairo equals the Phase 1 script (leave-one-out)', () => {
  const b = JSON.parse(readFileSync(new URL('../validation/seasonal_baseline.json', import.meta.url)));
  const r = runExperiment(rank({}), series('cairo'));
  const s = r.refs.find((x) => x.id === 'seasonal');
  assert.equal(s.topMonth, 5);
  assert.equal(Math.round(s.rate * r.n), b['C1-a/cairo'].loo_climatology_hits);
});

test('Gregorian windows: correct lengths incl. leap February', () => {
  assert.equal(monthDates('gregorian', 2000, 2).length, 29);
  assert.equal(monthDates('gregorian', 1999, 2).length, 28);
  assert.equal(periodDates('gregorian', 2001, { kind: 'range', m1: 1, d1: 15, m2: 2, d2: 10 }).length, 17 + 10);
  assert.equal(periodDates('coptic', 1700, { kind: 'range', m1: 5, d1: 1, m2: 6, d2: 5 }).length, 35);
});

test('Gregorian rank run works and is internally consistent', () => {
  const r = runExperiment({ template: 'rank', place: 'cairo', calendar: 'gregorian', years: { from: 1950, to: 2025 }, period: { kind: 'month', month: 1 }, variable: 'tmin', stat: 'mean', direction: 'lowest' }, series('cairo'));
  assert.equal(r.n, 76);
  assert.equal(r.hits, r.rows.filter((x) => x.rank === 1 && x.winner === 1).length);
  assert.ok(r.rate > 0.4, 'January is usually the coldest Gregorian month in Cairo');
});

test('frequency template: simple known count', () => {
  const r = runExperiment({ template: 'frequency', place: 'cairo', calendar: 'gregorian', years: { from: 1950, to: 2025 }, period: { kind: 'month', month: 7 }, event: { variable: 'tmax', stat: 'days_ge', threshold: 30, k: 20 } }, series('cairo'));
  const s = series('cairo');
  let hits = 0;
  for (let y = 1950; y <= 2025; y++) { let c = 0; for (const d of monthDates('gregorian', y, 7)) if (s.get(d, 'tmax') >= 30) c++; if (c >= 20) hits++; }
  assert.equal(r.hits, hits);
  assert.equal(r.n, 76);
  assert.ok(r.refs.find((x) => x.id === 'otherMonths'));
});

test('vs_prev template: paired interval uses t quantile and hit counts agree with differences', () => {
  const r = runExperiment({ template: 'vs_prev', place: 'cairo', calendar: 'gregorian', years: { from: 1950, to: 2025 }, period: { kind: 'month', month: 4 }, variable: 'tmax', stat: 'mean', direction: 'higher' }, series('cairo'));
  assert.equal(r.hits, r.rows.filter((x) => x.diff > 0).length);
  assert.ok(r.meanDiff.lower < r.meanDiff.mean && r.meanDiff.mean < r.meanDiff.upper);
  assert.equal(r.meanDiff.df, 75);
});

test('conditional template uses disjoint groups; counts add up', () => {
  const r = runExperiment({ template: 'conditional', place: 'london', calendar: 'gregorian', years: { from: 1950, to: 2025 },
    trigger: { period: { kind: 'month', month: 2 }, event: { variable: 'precip', stat: 'days_ge', threshold: 1, k: 15 } },
    outcome: { period: { kind: 'month', month: 3 }, event: { variable: 'precip', stat: 'days_ge', threshold: 1, k: 15 } } }, series('london'));
  assert.equal(r.triggerYears + r.nonTriggerYears, r.n);
  assert.equal(r.outcomeInTrigger, r.rows.filter((x) => x.trigger && x.outcome).length);
  if (!r.insufficient) assert.ok(r.diff.lower <= r.diff.estimate && r.diff.estimate <= r.diff.upper);
});

test('Fisher exact and Newcombe match SciPy reference values (G1 disjoint re-analysis)', () => {
  // SciPy 1.15.3: fisher_exact([[0,24],[6,46]]) p = 0.16829923336011052
  assert.ok(Math.abs(fisherExact(0, 24, 6, 46) - 0.16829923336011052) < 1e-12);
  const n = newcombe95(0, 24, 6, 52);
  assert.ok(Math.abs(n.lower - -0.2297166434490211) < 1e-4 && Math.abs(n.upper - 0.03564262012957284) < 1e-4); // z=1.96 here vs 1.959964 in the SciPy-based reference
});

test('validation rejects malformed, hostile and meaningless specs', () => {
  const bad = [
    null, 'x', {}, rank({ template: 'eval' }), rank({ place: '../../etc/passwd' }), rank({ calendar: 'hijri' }),
    rank({ variable: 'wdir' }), rank({ variable: 'tmin', stat: 'total' }), rank({ stat: 'days_ge', threshold: 9999 }), rank({ direction: 'sideways' }),
    rank({ period: { kind: 'month', month: 13 } }), rank({ years: { from: 1990, to: 1995 } }), rank({ years: { from: 1600, to: 1741 } }),
    { template: 'vs_prev', place: 'cairo', calendar: 'coptic', years: { from: 1667, to: 1741 }, period: { kind: 'month', month: 1 }, variable: 'tmax', stat: 'mean', direction: 'higher' },
    { template: 'frequency', place: 'cairo', calendar: 'coptic', years: { from: 1667, to: 1741 }, period: { kind: 'month', month: 3 }, event: { variable: 'gust', stat: 'mean', threshold: 5, k: 3 } },
    { template: 'conditional', place: 'cairo', calendar: 'gregorian', years: { from: 1950, to: 2025 }, trigger: { period: { kind: 'month', month: 3 }, event: { variable: 'tmax', stat: 'days_ge', threshold: 30, k: 3 } }, outcome: { period: { kind: 'month', month: 3 }, event: { variable: 'tmax', stat: 'days_ge', threshold: 30, k: 3 } } },
  ];
  for (const b of bad) assert.equal(validateSpec(b).ok, false, JSON.stringify(b));
  assert.throws(() => runExperiment(rank({ place: 'mars' }), series('cairo')), /invalid experiment/);
});

test('URL round trip is lossless for every template, and junk params are rejected', () => {
  const specs = [
    rank({}),
    { template: 'frequency', place: 'aswan', calendar: 'gregorian', years: { from: 1960, to: 2020 }, period: { kind: 'range', m1: 6, d1: 1, m2: 8, d2: 31 }, event: { variable: 'tmax', stat: 'days_ge', threshold: 40, k: 10 } },
    { template: 'conditional', place: 'london', calendar: 'gregorian', years: { from: 1950, to: 2025 }, trigger: { period: { kind: 'month', month: 2 }, event: { variable: 'wind', stat: 'days_ge', threshold: 30, k: 3 } }, outcome: { period: { kind: 'range', m1: 3, d1: 1, m2: 3, d2: 31 }, event: { variable: 'precip', stat: 'days_ge', threshold: 1, k: 10 } } },
  ];
  for (const s of specs) {
    const v = validateSpec(s); assert.ok(v.ok, v.errors.join());
    const back = paramsToSpec(specToParams(v.spec)); assert.ok(back.ok, back.errors.join());
    assert.equal(canonicalSpec(back.spec), canonicalSpec(v.spec));
  }
  for (const junk of ['t=rank&p=cairo&c=coptic&m=<script>&v=tmin&s=mean&d=lowest', 't=__proto__&p=cairo&c=coptic', 't=rank&p=cairo&c=coptic&y1=NaN&y2=1', '']) {
    assert.equal(paramsToSpec(new URLSearchParams(junk)).ok, false, junk);
  }
});

test('CSV export has a header, one row per used year, and flags excluded years', () => {
  const r = runExperiment(rank({}), series('cairo'));
  const lines = resultToCSV(r).trim().split('\n');
  assert.equal(lines.length, 1 + r.rows.length + r.excluded.length);
  assert.match(lines[0], /^year,target_value,rank_of_12/);
});

test('conclusion keys avoid verdict words; below/overlaps/above only', () => {
  const r = runExperiment(rank({}), series('cairo'));
  assert.equal(conclusionKey(r), 'rank_above');
});
