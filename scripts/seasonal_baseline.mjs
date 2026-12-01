#!/usr/bin/env node
/**
 * scripts/seasonal_baseline.mjs — Phase 1.2 additional baseline (does NOT change any frozen verdict).
 * For the two rank claims (C1 coldest month by mean tmin, C2-a most gale days (gust>=50 km/h)),
 * report, over the 75 complete Coptic years:
 *   - how often each regular Coptic month wins (the empirical "seasonal climatology" of the winner),
 *   - the leave-one-year-out climatological forecast hit rate (forecast = the month that won most
 *     often in the OTHER 74 years; out-of-sample),
 *   - the proverb's month hit rate (the frozen result, recomputed here from the same data).
 * Output: validation/seasonal_baseline.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSeries, copticMonthWindows, checkCompleteness } from '../engine/metrics.js';
import { wilson95 } from '../engine/intervals.js';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const defs = [
  { id: 'C1-a', variable: 'tmin', stat: 'mean', dir: 'lowest', target: 5 },
  { id: 'C2-a', variable: 'gust', stat: 'count_ge_50', dir: 'highest', target: 6 },
];
const out = {};
for (const place of ['cairo', 'alexandria', 'aswan']) {
  const s = loadSeries(JSON.parse(readFileSync(join(ROOT, 'data', place + '.json'))));
  for (const d of defs) {
    const winners = [];
    for (let cy = 1667; cy <= 1741; cy++) {
      const w = copticMonthWindows(s, cy);
      const vals = [];
      let ok = true;
      for (let m = 1; m <= 12; m++) {
        const dates = w.get(m);
        if (!checkCompleteness(dates, s, d.variable).ok) { ok = false; break; }
        const xs = dates.map((x) => s.get(x, d.variable)).filter((v) => v !== null);
        vals.push(d.stat === 'mean' ? xs.reduce((a, b) => a + b, 0) / xs.length : xs.filter((v) => v >= 50).length);
      }
      if (!ok) continue;
      const best = d.dir === 'lowest' ? Math.min(...vals) : Math.max(...vals);
      const ties = vals.filter((v) => v === best).length;
      winners.push({ cy, month: ties > 1 ? 0 : vals.indexOf(best) + 1, ties }); // 0 = tie for first (never a hit, same strict rule as the frozen engine)
    }
    const n = winners.length;
    const count = {};
    winners.forEach((x) => { count[x.month] = (count[x.month] || 0) + 1; });
    // leave-one-out climatological pick
    let loo = 0;
    for (const x of winners) {
      const c = { ...count }; c[x.month]--;
      const pick = Object.entries(c).filter(([m]) => m !== '0').sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
      if (Number(pick) === x.month) loo++;
    }
    const hit = count[d.target] || 0;
    out[`${d.id}/${place}`] = {
      n, proverb_month: d.target, proverb_hits: hit, proverb_rate: hit / n, proverb_ci: wilson95(hit, n),
      winners_by_month: Object.fromEntries(Object.entries(count).sort((a, b) => b[1] - a[1])),
      top_month: Number(Object.entries(count).filter(([m]) => m !== '0').sort((a, b) => b[1] - a[1])[0][0]),
      loo_climatology_hits: loo, loo_climatology_rate: loo / n, loo_ci: wilson95(loo, n),
      uniform_chance: 1 / 12,
    };
  }
}
writeFileSync(join(ROOT, 'validation', 'seasonal_baseline.json'), JSON.stringify(out, null, 1));
writeFileSync(join(ROOT, 'app', 'seasonal_baseline.json'), JSON.stringify(out, null, 1)); // served copy for the in-app seasonal check
for (const [k, v] of Object.entries(out)) console.log(k, 'n', v.n, 'proverb', v.proverb_hits, (v.proverb_rate * 100).toFixed(1) + '%', 'top', v.top_month, JSON.stringify(v.winners_by_month), 'LOO-clim', (v.loo_climatology_rate * 100).toFixed(1) + '%');
