#!/usr/bin/env node
/**
 * Compares the ranked-month scope and completeness rule of computeMetric
 * (engine/metrics.js) with the Lab / Evidence Explorer drilldown
 * (engine/lab.js runRank via app/drill.js) for C1-a and C2-a, on the real data.
 * Read-only. Usage: node scripts/check_scope_consistency.mjs
 */
import { readFileSync } from 'node:fs';
import { loadSeries, computeMetric } from '../engine/metrics.js';
import { drillRows } from '../app/drill.js';

const rd = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const years = []; for (let y = 1667; y <= 1741; y++) years.push(y);
let bad = 0;
for (const [c, i] of [['C1', 'C1-a'], ['C2', 'C2-a'], ['C2', 'C2-b']]) {
  const claim = rd(`../claims/${c}.json`);
  const interp = claim.interpretations.find((x) => x.id === i);
  for (const p of ['cairo', 'alexandria', 'aswan']) {
    const series = loadSeries(rd(`../data/${p}.json`));
    const m = computeMetric(interp, series, years);
    const d = drillRows(c, i, p, series);
    const lab = d.res.rows.filter((r) => r.hit).map((r) => r.year);
    const same = JSON.stringify(m.hitYears) === JSON.stringify(lab);
    if (!same) bad++;
    console.log(`${i}/${p}: metric month_scope=${interp.comparison.month_scope ?? '(absent)'} agg=${interp.metric.aggregation} hits=${m.hitYears.length} | lab ranked months=${d.res.rows[0].monthValues.length} usable years=${d.res.rows.length} hits=${lab.length} | identical=${same}`);
  }
}
process.exit(bad ? 1 : 0);
