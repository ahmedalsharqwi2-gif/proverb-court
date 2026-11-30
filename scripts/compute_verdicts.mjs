#!/usr/bin/env node
/**
 * scripts/compute_verdicts.mjs — Run the real engine over every claim ×
 * interpretation × place and write app/verdicts.json.
 *
 * For each combination, over the 75 complete Coptic years 1667–1741:
 *   - engine/metrics.js  computeMetric()
 *   - engine/intervals.js wilson95() for the 95% CI
 *   - engine/verdicts.js selectVerdict() (interval-based) and
 *     applyVerdictRules() (claim's verdict_rules + chance_baseline)
 *   - computePeriodBlocks() — 3 × 25 Coptic years, own Wilson intervals
 *
 * Output keyed "claimId/interpId/place" with:
 *   { hitYears, n, hitRate, lower, upper, chance_baseline,
 *     verdict_key, blocks }
 *
 * verdict_key is the claim-rules verdict (applyVerdictRules); the
 * interval-based selectVerdict key is reported alongside as
 * interval_verdict_key.
 *
 * Usage: node scripts/compute_verdicts.mjs
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

import { loadSeries, computeMetric, computePeriodBlocks } from '../engine/metrics.js';
import { wilson95 } from '../engine/intervals.js';
import { selectVerdict, applyVerdictRules } from '../engine/verdicts.js';

// ─── Inputs ───────────────────────────────────────────────────────────────────

const CLAIM_FILES = ['claims/C1.json', 'claims/C2.json'];
const PLACES = ['cairo', 'alexandria', 'aswan'];

// The 75 complete Coptic years (design §R9, metrics.js PERIOD_BLOCKS).
const COPTIC_YEARS = [];
for (let y = 1667; y <= 1741; y++) COPTIC_YEARS.push(y);

// ─── Helpers ──────────────────────────────────────────────────────────────────

const pct = (x) => `${(x * 100).toFixed(1)}%`;

function evalCombination(interp, series) {
  const metricResult = computeMetric(interp, series, COPTIC_YEARS);
  if (!metricResult || metricResult.n === 0) {
    return {
      hitYears: 0,
      n: 0,
      hitRate: null,
      lower: null,
      upper: null,
      chance_baseline: interp.chance_baseline,
      verdict_key: 'insufficient_data',
      interval_verdict_key: 'insufficient_data',
      blocks: computePeriodBlocks(interp, series),
    };
  }

  const hits = metricResult.hitYears.length;
  const n = metricResult.n;
  const { lower, upper, estimate: hitRate } = wilson95(hits, n);

  const baseline = interp.chance_baseline;
  const intervalKey = selectVerdict({ lower, upper, hitRate }, baseline);
  const rulesKey = applyVerdictRules(interp.verdict_rules, hitRate, n, baseline);

  const blocks = computePeriodBlocks(interp, series);

  return {
    hitYears: hits,
    n,
    hitRate,
    lower,
    upper,
    chance_baseline: baseline,
    verdict_key: rulesKey,
    interval_verdict_key: intervalKey,
    blocks,
  };
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const seriesByPlace = {};
for (const p of PLACES) {
  const raw = readFileSync(join(ROOT, 'data', `${p}.json`), 'utf8');
  seriesByPlace[p] = loadSeries(JSON.parse(raw));
}

const claims = CLAIM_FILES.map((f) =>
  JSON.parse(readFileSync(join(ROOT, f), 'utf8')),
);

const results = {};
const rows = [];

for (const claim of claims) {
  for (const interp of claim.interpretations) {
    if (interp.testability === 'not_testable' || claim.testability === 'not_testable') {
      for (const p of PLACES) {
        results[`${claim.id}/${interp.id}/${p}`] = {
          hitYears: null,
          n: null,
          hitRate: null,
          lower: null,
          upper: null,
          chance_baseline: interp.chance_baseline ?? null,
          verdict_key: 'not_testable',
          blocks: null,
        };
      }
      continue;
    }

    for (const p of PLACES) {
      const r = evalCombination(interp, seriesByPlace[p]);
      results[`${claim.id}/${interp.id}/${p}`] = r;
      rows.push({
        claim: claim.id,
        interp: interp.id,
        place: p,
        hitYears: r.hitYears,
        n: r.n,
        hitRate: r.hitRate,
        lower: r.lower,
        upper: r.upper,
        verdict_key: r.verdict_key,
        interval_verdict_key: r.interval_verdict_key,
        blocks: r.blocks,
      });
    }
  }
}

// ─── Write app/verdicts.json ─────────────────────────────────────────────────

const appDir = join(ROOT, 'app');
mkdirSync(appDir, { recursive: true });
const outPath = join(appDir, 'verdicts.json');
writeFileSync(outPath, JSON.stringify(results, null, 2) + '\n');

// ─── Print results table ──────────────────────────────────────────────────────

const W = [6, 7, 12, 11, 8, 8, 22, 24];
const header = ['claim', 'interp', 'place', 'hitYears/75', 'rate', '', '95% CI (Wilson)', 'verdict'];

function fmtCell(s, w) {
  s = String(s);
  return s + ' '.repeat(Math.max(0, w - s.length));
}

let out = '';
out += fmtCell('claim', 6) + fmtCell('interp', 7) + fmtCell('place', 12)
  + fmtCell('hits/75', 10) + fmtCell('rate', 7) + fmtCell('CI (Wilson 95%)', 26)
  + 'verdict\n';
out += '-'.repeat(95) + '\n';

for (const r of rows) {
  const rate = r.hitRate === null ? '—' : pct(r.hitRate);
  const ci = r.lower === null ? '—' : `[${pct(r.lower)}, ${pct(r.upper)}]`;
  out += fmtCell(r.claim, 6) + fmtCell(r.interp, 7) + fmtCell(r.place, 12)
    + fmtCell(`${r.hitYears}/${r.n}`, 10) + fmtCell(rate, 7) + fmtCell(ci, 26)
    + `${r.verdict_key} / ${r.interval_verdict_key}\n`;
}

out += '\nPeriod blocks (25 Coptic years each, own Wilson 95% intervals):\n';
for (const r of rows) {
  out += `  ${r.claim}/${r.interp}/${r.place}:\n`;
  for (const b of r.blocks) {
    const bs = b.hitRate === null
      ? 'no data'
      : `${(b.hitRate * 100).toFixed(1)}%  [${(b.lower * 100).toFixed(1)}%, ${(b.upper * 100).toFixed(1)}%]  n=${b.n}  overlap=${b.overlap}`;
    out += `    ${b.label}: ${bs}\n`;
  }
}

console.log(out);
console.log(`Wrote ${outPath} (${Object.keys(results).length} entries).`);
