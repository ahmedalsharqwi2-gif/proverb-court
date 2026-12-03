// verdict_table_property.test.js — seeded property test linking the published
// verdict table (app/verdicts.json, app/yearly.json) to the live engine.
//
// P14  for random subsets of the 75 Coptic years, on the real data files:
//      (a) the engine's hit years equal the published hit years restricted to
//          the subset, and n equals the subset size;
//      (b) the verdict key the engine path produces equals the verdict key
//          derived from the published per-year hits (same frozen rules);
//      (c) the full year set reproduces the published verdict_key, hitYears, n.
// A failure message carries the key, iteration and seed so it reproduces.
//
// Scope: the rate-type claims C1-a, C2-a, C2-b at cairo/alexandria/aswan
// (9 table rows). Conditional, tercile and Welch rows are not covered here.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSeries, computeMetric } from '../engine/metrics.js';
import { wilson95 } from '../engine/intervals.js';
import { applyVerdictRules } from '../engine/verdicts.js';

const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const verdicts = J('../app/verdicts.json');
const yearly = J('../app/yearly.json');
const ALL_YEARS = Array.from({ length: 75 }, (_, i) => 1667 + i);
const SEED = 20261202;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const interps = {};
for (const cid of ['C1', 'C2']) {
  for (const i of J(`../claims/${cid}.json`).interpretations) interps[`${cid}/${i.id}`] = i;
}
const keys = Object.keys(verdicts).filter((k) => yearly[k]?.kind === 'rate' && interps[k.split('/').slice(0, 2).join('/')]);

test('P14 setup: the 9 rate rows are present', () => {
  assert.equal(keys.length, 9, keys.join(', '));
});

test('P14 engine on random year subsets agrees with the published verdict table', () => {
  const rng = mulberry32(SEED + 14);
  for (const key of keys) {
    const [cid, iid, place] = key.split('/');
    const interp = interps[`${cid}/${iid}`];
    const series = loadSeries(J(`../data/${place}.json`));
    const published = new Set(yearly[key].hits);

    // (c) full set reproduces the table row
    const full = computeMetric(interp, series, ALL_YEARS);
    assert.equal(full.n, verdicts[key].n, `${key} full n`);
    assert.equal(full.hitYears.length, verdicts[key].hitYears, `${key} full hits`);
    const fullKey = applyVerdictRules(interp.verdict_rules, full.hitYears.length / full.n, full.n, interp.chance_baseline);
    assert.equal(fullKey, verdicts[key].verdict_key, `${key} full verdict`);

    for (let it = 0; it < 25; it++) {
      const size = 5 + Math.floor(rng() * 70);
      const pool = [...ALL_YEARS];
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      const subset = pool.slice(0, size);
      const where = `${key} iter ${it} seed ${SEED + 14}`;

      const m = computeMetric(interp, series, subset);
      const expectedHits = subset.filter((y) => published.has(y)).sort((a, b) => a - b);
      assert.equal(m.n, subset.length, `${where}: n`);
      assert.deepEqual([...m.hitYears].sort((a, b) => a - b), expectedHits, `${where}: hit years`);

      const rate = m.hitYears.length / m.n;
      const viaEngine = applyVerdictRules(interp.verdict_rules, rate, m.n, interp.chance_baseline);
      const viaTable = applyVerdictRules(interp.verdict_rules, expectedHits.length / subset.length, subset.length, interp.chance_baseline);
      assert.equal(viaEngine, viaTable, `${where}: verdict key`);
      const ci = wilson95(m.hitYears.length, m.n);
      assert.ok(ci.lower <= rate + 1e-12 && rate <= ci.upper + 1e-12, `${where}: CI contains rate`);
    }
  }
});
