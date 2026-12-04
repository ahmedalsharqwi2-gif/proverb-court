// properties.test.js — seeded property-based tests of the analytical invariants.
//
// Only node:test and a small seeded PRNG (mulberry32). Every property runs over
// pseudo-random inputs from a fixed seed, so a failure reproduces exactly: the
// failing assertion message carries the iteration and seed.
//
// Invariants covered:
//   P1  probabilities and rates lie in [0, 1]
//   P2  confidence intervals are ordered and contain the point estimate
//   P3  hit counts never exceed tested years (and hits are distinct tested years)
//   P4  verdicts are deterministic for the same input
//   P5  verdicts change monotonically as threshold rules tighten
//   P6  missing values are never counted as hits

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wilson95 } from '../engine/intervals.js';
import { loadSeries, computeMetric } from '../engine/metrics.js';
import { copticMonthWindows } from '../engine/calendar.js';
import { runExperiment } from '../engine/lab.js';
import { drillSpec } from '../app/drill.js';
import { applyVerdictRules, selectVerdict, buildVerdict } from '../engine/verdicts.js';

// ─── seeded generator ────────────────────────────────────────────────────────
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SEED = 20261202;
const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

// ─── synthetic data in the real file shape ───────────────────────────────────
const START = '1950-01-01';
const N_DAYS = 27759; // 1950-01-01 .. 2025-12-31, same as data/*.json
const YEARS = Array.from({ length: 75 }, (_, i) => 1667 + i);
const T0 = Date.UTC(1950, 0, 1);
const idxOf = (iso) => Math.round((Date.parse(iso + 'T00:00:00Z') - T0) / 86400000);

/** Random place data with a seasonal signal plus noise. No missing values. */
function makeData(rng) {
  const phase = rng() * 365;
  const noise = 1 + rng() * 6;
  const vars = { tmin: [], tmax: [], gust: [], wind: [], precip: [], sun: [] };
  for (let i = 0; i < N_DAYS; i++) {
    const s = Math.sin(((i + phase) / 365.25) * 2 * Math.PI);
    const tmin = 14 + 8 * s + (rng() - 0.5) * noise * 2;
    vars.tmin.push(+tmin.toFixed(1));
    vars.tmax.push(+(tmin + 8 + rng() * 4).toFixed(1));
    vars.wind.push(+(10 + 6 * rng() + 4 * s * rng()).toFixed(1));
    vars.gust.push(+(20 + 40 * rng() + 8 * s).toFixed(1));
    vars.precip.push(rng() < 0.9 ? 0 : +(rng() * 10).toFixed(1));
    vars.sun.push(+(rng() * 12).toFixed(1));
  }
  return { place: 'synthetic', start: START, n: N_DAYS, vars };
}
const clone = (d) => structuredClone(d);

// ─── frozen claim interpretations ────────────────────────────────────────────
const interp = (cid, iid) =>
  JSON.parse(readFileSync(new URL(`../claims/${cid}.json`, import.meta.url))).interpretations.find((i) => i.id === iid);
const INTERPS = {
  'C1-a': interp('C1', 'C1-a'),
  'C2-a': interp('C2', 'C2-a'),
  'C2-b': interp('C2', 'C2-b'),
  'C3-a': interp('C3', 'C3-a'),
};
const VARIABLE = { 'C1-a': 'tmin', 'C2-a': 'gust', 'C2-b': 'wind', 'C3-a': 'tmin' };
const RANKED = ['C1-a', 'C2-a', 'C2-b']; // rank / count_days claims

const run = (id, data, years = YEARS) => computeMetric(INTERPS[id], loadSeries(data), years);
const datesOf = (cy, m) => copticMonthWindows(cy).get(m);
const blank = (data, variable, dates) => { for (const d of dates) data.vars[variable][idxOf(d)] = null; };

// Pre-build a few synthetic datasets once (generation is the slow part).
const rngData = mulberry32(SEED);
const DATASETS = Array.from({ length: 4 }, () => makeData(rngData));

// ─── P1 / P2: rates and intervals ────────────────────────────────────────────
describe('P1/P2 rates and Wilson intervals', () => {
  it('for random (k, n) the interval is ordered, inside [0,1], and contains k/n', () => {
    const rng = mulberry32(SEED + 1);
    for (let it = 0; it < 5000; it++) {
      const n = int(rng, 1, 600);
      const k = int(rng, 0, n);
      const { lower, upper, estimate } = wilson95(k, n);
      const ctx = `iter ${it} seed ${SEED + 1} k=${k} n=${n}`;
      assert.ok(estimate >= 0 && estimate <= 1, `rate in [0,1]: ${ctx}`);
      assert.ok(lower >= 0 && upper <= 1, `bounds in [0,1]: ${ctx}`);
      assert.ok(lower <= upper, `lower <= upper: ${ctx}`);
      assert.ok(lower <= estimate + 1e-12 && estimate <= upper + 1e-12, `contains estimate: ${ctx}`);
    }
  });

  it('the extremes k=0 and k=n still give a non-degenerate, bounded interval', () => {
    const rng = mulberry32(SEED + 2);
    for (let it = 0; it < 500; it++) {
      const n = int(rng, 1, 600);
      const lo = wilson95(0, n);
      const hi = wilson95(n, n);
      assert.ok(Math.abs(lo.lower) < 1e-12, `k=0 n=${n}`);
      assert.ok(lo.upper > 0 && lo.upper <= 1, `k=0 n=${n}`);
      assert.ok(Math.abs(hi.upper - 1) < 1e-12, `k=n n=${n}`);
      assert.ok(hi.lower >= 0 && hi.lower < 1, `k=n n=${n}`);
    }
  });

  it('rejects impossible counts instead of returning an interval', () => {
    const rng = mulberry32(SEED + 3);
    for (let it = 0; it < 200; it++) {
      const n = int(rng, 1, 100);
      assert.throws(() => wilson95(n + int(rng, 1, 5), n), RangeError);
      assert.throws(() => wilson95(-int(rng, 1, 5), n), RangeError);
    }
    assert.throws(() => wilson95(0, 0), RangeError);
  });

  it('verdict statistics from real metric output keep rate and interval ordered', () => {
    for (const [di, data] of DATASETS.entries()) {
      for (const id of Object.keys(INTERPS)) {
        const m = run(id, data);
        const v = buildVerdict(INTERPS[id], m);
        const ctx = `dataset ${di} ${id}`;
        assert.ok(v.hitRate >= 0 && v.hitRate <= 1, `rate: ${ctx}`);
        assert.ok(v.lower >= 0 && v.upper <= 1 && v.lower <= v.hitRate + 1e-12 && v.hitRate <= v.upper + 1e-12, `CI: ${ctx}`);
        assert.ok(v.baseline > 0 && v.baseline < 1, `baseline is a probability: ${ctx}`);
      }
    }
  });
});

// ─── P3: hits never exceed tested years ──────────────────────────────────────
describe('P3 hit counts versus tested years', () => {
  it('hits are distinct tested years, at most n, with hitRate = hits / n', () => {
    for (const [di, data] of DATASETS.entries()) {
      for (const id of Object.keys(INTERPS)) {
        const m = run(id, data);
        const ctx = `dataset ${di} ${id}`;
        assert.equal(m.n, 75, ctx);
        assert.ok(m.hitYears.length <= m.n, `hits <= n: ${ctx}`);
        assert.equal(new Set(m.hitYears).size, m.hitYears.length, `distinct: ${ctx}`);
        for (const y of m.hitYears) assert.ok(YEARS.includes(y), `hit year ${y} was tested: ${ctx}`);
        assert.equal(m.hitRate, m.hitYears.length / m.n, ctx);
      }
    }
  });

  it('holds for random sub-ranges of years, including a single year', () => {
    const rng = mulberry32(SEED + 4);
    for (let it = 0; it < 60; it++) {
      const data = DATASETS[int(rng, 0, DATASETS.length - 1)];
      const a = int(rng, 0, 74);
      const b = int(rng, a, 74);
      const years = YEARS.slice(a, b + 1);
      for (const id of Object.keys(INTERPS)) {
        const m = run(id, data, years);
        assert.equal(m.n, years.length, `iter ${it} ${id}`);
        assert.ok(m.hitYears.length <= m.n, `iter ${it} ${id} seed ${SEED + 4}`);
        for (const y of m.hitYears) assert.ok(years.includes(y), `iter ${it} ${id}`);
      }
    }
  });
});

// ─── P4: determinism ─────────────────────────────────────────────────────────
describe('P4 determinism', () => {
  it('the same input gives the identical metric and verdict, also from a deep copy', () => {
    for (const [di, data] of DATASETS.entries()) {
      for (const id of Object.keys(INTERPS)) {
        const a = run(id, data);
        const b = run(id, clone(data));
        assert.deepEqual(a, b, `metric dataset ${di} ${id}`);
        assert.deepEqual(buildVerdict(INTERPS[id], a), buildVerdict(INTERPS[id], b), `verdict dataset ${di} ${id}`);
      }
    }
  });

  it('the set of hit years does not depend on the order years are supplied', () => {
    const rng = mulberry32(SEED + 5);
    for (let it = 0; it < 12; it++) {
      const data = DATASETS[it % DATASETS.length];
      const shuffled = [...YEARS];
      for (let i = shuffled.length - 1; i > 0; i--) { const j = int(rng, 0, i); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
      for (const id of Object.keys(INTERPS)) {
        const x = run(id, data).hitYears.slice().sort((p, q) => p - q);
        const y = run(id, data, shuffled).hitYears.slice().sort((p, q) => p - q);
        assert.deepEqual(x, y, `iter ${it} ${id}`);
      }
    }
  });

  it('the rule functions are pure: repeated calls agree', () => {
    const rng = mulberry32(SEED + 6);
    for (let it = 0; it < 2000; it++) {
      const rules = { supported_min: rng(), partial_min: rng(), min_lift_over_chance: 1 + rng() * 3 };
      const rate = rng(); const n = int(rng, 1, 100); const base = 0.01 + rng() * 0.98;
      assert.equal(applyVerdictRules(rules, rate, n, base), applyVerdictRules(rules, rate, n, base));
      const lo = rng() * 0.5; const stats = { lower: lo, upper: lo + rng() * 0.5, hitRate: lo };
      assert.equal(selectVerdict(stats, base), selectVerdict(stats, base));
    }
  });
});

// ─── P5: monotonicity as rules tighten ───────────────────────────────────────
const ORDER = { not_supported: 0, partially_supported: 1, supported: 2 };
const ORDER_CI = { not_supported: 0, inconclusive: 1, supported: 2 };

describe('P5 monotonicity under tightening rules', () => {
  it('raising supported_min, partial_min or min_lift never upgrades a verdict', () => {
    const rng = mulberry32(SEED + 7);
    for (let it = 0; it < 4000; it++) {
      const rate = rng(); const n = int(rng, 1, 100); const base = 0.02 + rng() * 0.9;
      let rules = { supported_min: rng(), partial_min: rng() * 0.5, min_lift_over_chance: 1 + rng() * 2 };
      let prev = ORDER[applyVerdictRules(rules, rate, n, base)];
      for (let step = 0; step < 6; step++) {
        const key = ['supported_min', 'partial_min', 'min_lift_over_chance'][int(rng, 0, 2)];
        rules = { ...rules, [key]: rules[key] + rng() * 0.3 };
        const cur = ORDER[applyVerdictRules(rules, rate, n, base)];
        assert.ok(cur <= prev, `iter ${it} step ${step} seed ${SEED + 7}: ${key} tightened but verdict rose (${prev} -> ${cur})`);
        prev = cur;
      }
    }
  });

  it('a higher observed rate never lowers the verdict under fixed rules', () => {
    const rng = mulberry32(SEED + 8);
    for (let it = 0; it < 500; it++) {
      const rules = { supported_min: rng(), partial_min: rng() * 0.5, min_lift_over_chance: 1 + rng() * 2 };
      const base = 0.02 + rng() * 0.9;
      let prev = -1;
      for (let k = 0; k <= 75; k++) {
        const cur = ORDER[applyVerdictRules(rules, k / 75, 75, base)];
        assert.ok(cur >= prev, `iter ${it} k=${k}`);
        prev = cur;
      }
    }
  });

  it('a higher chance baseline never upgrades the interval verdict', () => {
    const rng = mulberry32(SEED + 9);
    for (let it = 0; it < 2000; it++) {
      const n = int(rng, 1, 200); const k = int(rng, 0, n);
      const ci = wilson95(k, n);
      let base = rng() * 0.5; let prev = ORDER_CI[selectVerdict(ci, base)];
      for (let s = 0; s < 8; s++) {
        base = Math.min(1, base + rng() * 0.15);
        const cur = ORDER_CI[selectVerdict(ci, base)];
        assert.ok(cur <= prev, `iter ${it} k=${k} n=${n} base=${base}`);
        prev = cur;
      }
    }
  });

  it('with more hits (fixed n) the interval verdict never falls', () => {
    const rng = mulberry32(SEED + 10);
    for (let it = 0; it < 300; it++) {
      const n = int(rng, 1, 200); const base = 0.02 + rng() * 0.9;
      let prev = -1;
      for (let k = 0; k <= n; k++) {
        const cur = ORDER_CI[selectVerdict(wilson95(k, n), base)];
        assert.ok(cur >= prev, `iter ${it} n=${n} k=${k}`);
        prev = cur;
      }
    }
  });

  it('applying a frozen rule set to the real claims reproduces the stored ordering when the bar rises', () => {
    const rng = mulberry32(SEED + 11);
    for (const id of Object.keys(INTERPS)) {
      const base = INTERPS[id].chance_baseline;
      const metrics = DATASETS.map((d) => run(id, d));
      for (let it = 0; it < 200; it++) {
        const m = metrics[it % metrics.length];
        const rules = INTERPS[id].verdict_rules;
        const tighter = { ...rules, supported_min: Math.min(1, rules.supported_min + rng() * 0.3), partial_min: Math.min(1, rules.partial_min + rng() * 0.3) };
        assert.ok(ORDER[applyVerdictRules(tighter, m.hitRate, m.n, base)] <= ORDER[applyVerdictRules(rules, m.hitRate, m.n, base)], `${id} iter ${it}`);
      }
    }
  });
});

// ─── P6: missing values are never hits ───────────────────────────────────────
describe('P6 missing values are never counted as hits', () => {
  it('a series that is entirely missing produces no hits for any claim', () => {
    for (const id of Object.keys(INTERPS)) {
      const data = clone(DATASETS[0]);
      data.vars[VARIABLE[id]] = data.vars[VARIABLE[id]].map(() => null);
      const m = run(id, data);
      assert.deepEqual(m.hitYears, [], id);
      assert.equal(m.n, 75, `${id}: missing years stay in the denominator, they are not dropped`);
    }
  });

  it('a year whose target month is missing is never a hit', () => {
    const rng = mulberry32(SEED + 12);
    const target = { 'C1-a': 5, 'C2-a': 6, 'C2-b': 6, 'C3-a': 2 };
    for (let it = 0; it < 30; it++) {
      const data = clone(DATASETS[it % DATASETS.length]);
      const id = Object.keys(INTERPS)[it % 4];
      const year = YEARS[int(rng, 0, 74)];
      blank(data, VARIABLE[id], datesOf(year, target[id]));
      assert.ok(!run(id, data).hitYears.includes(year), `iter ${it} ${id} year ${year}`);
    }
  });

  it('a missing comparison month (Thout) does not turn a C3 year into a hit', () => {
    const rng = mulberry32(SEED + 13);
    for (let it = 0; it < 24; it++) {
      const data = clone(DATASETS[it % DATASETS.length]);
      const year = YEARS[int(rng, 0, 74)];
      blank(data, 'tmin', datesOf(year, 1));
      assert.ok(!run('C3-a', data).hitYears.includes(year), `iter ${it} year ${year}`);
    }
  });

  it('blanking a rival month never creates a hit in a rank or gale-day claim', () => {
    const rng = mulberry32(SEED + 14);
    const target = { 'C1-a': 5, 'C2-a': 6, 'C2-b': 6 };
    let blanked = 0;
    for (let it = 0; it < 90; it++) {
      const id = RANKED[it % 3];
      const data = clone(DATASETS[it % DATASETS.length]);
      const clean = new Set(run(id, data).hitYears);
      const year = YEARS[int(rng, 0, 74)];
      if (clean.has(year)) continue;
      let m = int(rng, 1, 12);
      if (m === target[id]) m = (m % 12) + 1;
      blank(data, VARIABLE[id], datesOf(year, m));
      blanked++;
      assert.ok(!run(id, data).hitYears.includes(year), `iter ${it} ${id} year ${year} blanked month ${m} seed ${SEED + 14}`);
    }
    assert.ok(blanked > 40, `exercised the property (${blanked} cases)`);
  });

  it('scattered missing days only ever remove hits from rank and gale-day claims', () => {
    const rng = mulberry32(SEED + 15);
    for (let it = 0; it < 30; it++) {
      const id = RANKED[it % 3];
      const data = clone(DATASETS[it % DATASETS.length]);
      const before = new Set(run(id, data).hitYears);
      const variable = VARIABLE[id];
      for (let k = 0; k < 400; k++) data.vars[variable][int(rng, 0, N_DAYS - 1)] = null;
      for (const y of run(id, data).hitYears) assert.ok(before.has(y), `iter ${it} ${id}: year ${y} became a hit only after data went missing`);
    }
  });
});

// ─── P7: metric and Lab/Explorer rank the same months with the same completeness rule ───
describe('P7 computeMetric and the Lab rank the same months (review follow-up)', () => {
  const CLAIM_OF = { 'C1-a': 'C1', 'C2-a': 'C2', 'C2-b': 'C2' };
  const labHits = (id, data) => {
    const spec = drillSpec(CLAIM_OF[id], id, 'cairo');
    return runExperiment(spec, loadSeries(data)).rows.filter((r) => r.hit).map((r) => r.year);
  };

  it('with random gaps in any of months 1-13, metric hit years equal Lab hit years', () => {
    const rng = mulberry32(SEED + 7);
    for (let it = 0; it < 12; it++) {
      const id = RANKED[it % RANKED.length];
      const data = clone(DATASETS[it % DATASETS.length]);
      const variable = VARIABLE[id];
      for (let k = 0; k < 6; k++) blank(data, variable, datesOf(YEARS[int(rng, 0, 74)], int(rng, 1, 13)));
      assert.deepEqual(run(id, data).hitYears, labHits(id, data), `iter ${it} ${id} seed ${SEED + 7}`);
    }
  });

  it('a gap confined to the intercalary month 13 changes neither the metric nor the Lab', () => {
    const rng = mulberry32(SEED + 8);
    for (let it = 0; it < 9; it++) {
      const id = RANKED[it % RANKED.length];
      const data = clone(DATASETS[it % DATASETS.length]);
      const base = run(id, data).hitYears;
      const baseLab = labHits(id, data);
      for (let k = 0; k < 20; k++) blank(data, VARIABLE[id], datesOf(YEARS[int(rng, 0, 74)], 13));
      assert.deepEqual(run(id, data).hitYears, base, `iter ${it} ${id}: metric moved`);
      assert.deepEqual(labHits(id, data), baseLab, `iter ${it} ${id}: Lab moved`);
    }
  });

  it('an interpretation can still opt in to 13 ranked months with month_scope: 13', () => {
    const data = clone(DATASETS[0]);
    const wide = { ...INTERPS['C1-a'], comparison: { ...INTERPS['C1-a'].comparison, month_scope: 13 } };
    const y = YEARS[3];
    blank(data, 'tmin', datesOf(y, 13));
    assert.ok(!computeMetric(wide, loadSeries(data), [y]).hitYears.includes(y), 'gap in month 13 blocks a 13-month ranking');
  });
});

// ─── real frozen data: the same invariants hold on every verdict ─────────────
describe('invariants on the stored verdicts', () => {
  const verdicts = JSON.parse(readFileSync(new URL('../app/verdicts.json', import.meta.url)));
  it('every numeric stored verdict has rate, interval and counts that obey P1-P3', () => {
    let checked = 0;
    for (const [key, v] of Object.entries(verdicts)) {
      // G1 stores the interval of a DIFFERENCE in lower/upper (can be negative); UK1
      // has no rate interval. Only rate-type entries carry a Wilson interval here.
      if (!Number.isFinite(v.hitRate) || !Number.isFinite(v.lower) || 'diff_lower' in v || v.kind === 'conditional_share') continue;
      checked++;
      assert.ok(v.hitRate >= 0 && v.hitRate <= 1, key);
      assert.ok(v.lower >= 0 && v.upper <= 1 && v.lower <= v.upper, key);
      if (typeof v.hitYears === 'number') {
        assert.ok(v.hitYears <= v.n, `${key}: hits ${v.hitYears} > n ${v.n}`);
        assert.ok(Math.abs(v.hitYears / v.n - v.hitRate) < 1e-12, key);
        assert.ok(v.lower <= v.hitRate + 1e-12 && v.hitRate <= v.upper + 1e-12, key);
      }
    }
    assert.ok(checked === 12, `checked ${checked} numeric verdicts`);
  });
});
