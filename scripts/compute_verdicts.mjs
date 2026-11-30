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
 * C6 is not_testable (no interpretations) — a catalog entry with reason
 * is included but no numeric output.
 *
 * G1 uses conditional_wilson_ci: Wilson CI of the difference
 * (conditional − base rate) via the Newcombe (1998) method.
 * Verdict: "supported" iff the lower bound of the difference CI > 0.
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

const CLAIM_FILES = ['claims/C1.json', 'claims/C2.json', 'claims/C3.json', 'claims/G1.json', 'claims/C6.json'];
const COPTIC_PLACES = ['cairo', 'alexandria', 'aswan'];

// The 75 complete Coptic years (design §R9, metrics.js PERIOD_BLOCKS).
const COPTIC_YEARS = [];
for (let y = 1667; y <= 1741; y++) COPTIC_YEARS.push(y);

// ─── Helpers ──────────────────────────────────────────────────────────────────

const pct = (x) => `${(x * 100).toFixed(1)}%`;

/**
 * Newcombe (1998) Wilson-score CI for the difference of two independent
 * proportions p1 − p2.
 *
 * Uses the method from:
 *   Newcombe RG. "Interval estimation for the difference between independent
 *   proportions: comparison of eleven methods." Stat Med 1998;17:873-890.
 *   Method 10 (the recommended Wilson-score based method).
 *
 * @param {number} x1  successes group 1
 * @param {number} n1  total group 1
 * @param {number} x2  successes group 2
 * @param {number} n2  total group 2
 * @returns {{ lower: number, upper: number, estimate: number }}
 */
function newcombe95(x1, n1, x2, n2) {
  const { lower: l1, upper: u1, estimate: p1 } = wilson95(x1, n1);
  const { lower: l2, upper: u2, estimate: p2 } = wilson95(x2, n2);

  const estimate = p1 - p2;
  const lower = estimate - Math.sqrt((p1 - l1) ** 2 + (u2 - p2) ** 2);
  const upper = estimate + Math.sqrt((u1 - p1) ** 2 + (p2 - l2) ** 2);

  return { lower, upper, estimate };
}

/**
 * Handle G1's conditional_wilson_ci method.
 * Returns a result object compatible with the standard entry format.
 */
function evalConditional(interp, metricResult) {
  if (!metricResult || metricResult.condN === 0 || metricResult.n === 0) {
    return {
      hitYears: metricResult?.condHits ?? 0,
      n: metricResult?.condN ?? 0,
      hitRate: null,
      lower: null,
      upper: null,
      base_n: metricResult?.n ?? 0,
      base_hits: metricResult?.baseHits ?? 0,
      base_rate: metricResult?.baseRate ?? null,
      conditional_rate: null,
      diff_lower: null,
      diff_upper: null,
      diff_estimate: null,
      chance_baseline: metricResult?.baseRate ?? null,
      verdict_key: 'insufficient_data',
      interval_verdict_key: 'insufficient_data',
      blocks: null,
    };
  }

  const condHits = metricResult.condHits;
  const condN    = metricResult.condN;
  const baseHits = metricResult.baseHits;
  const baseN    = metricResult.n;

  // Wilson CIs for each proportion
  const { estimate: condRate } = wilson95(condHits, condN);
  const { estimate: baseRate } = wilson95(baseHits, baseN);

  // Newcombe CI for difference (conditional − base)
  const diff = newcombe95(condHits, condN, baseHits, baseN);

  // Verdict: supported iff lower bound of difference CI > 0
  let verdict_key;
  if (diff.lower > 0) {
    verdict_key = 'supported';
  } else if (diff.upper < 0) {
    verdict_key = 'not_supported';
  } else {
    verdict_key = 'inconclusive';
  }

  return {
    // For display / catalog: show conditional counts
    hitYears: condHits,
    n: condN,
    hitRate: condRate,
    lower: diff.lower,
    upper: diff.upper,
    base_n: baseN,
    base_hits: baseHits,
    base_rate: baseRate,
    conditional_rate: condRate,
    diff_lower: diff.lower,
    diff_upper: diff.upper,
    diff_estimate: diff.estimate,
    chance_baseline: baseRate,
    verdict_key,
    interval_verdict_key: verdict_key,
    blocks: null,  // period blocks not meaningful for Gregorian conditional
  };
}

/**
 * Evaluate a standard (non-conditional) interpretation.
 */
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

// Load all required series
const allPlaces = [...new Set([...COPTIC_PLACES, 'winchester'])];
const seriesByPlace = {};
for (const p of allPlaces) {
  const raw = readFileSync(join(ROOT, 'data', `${p}.json`), 'utf8');
  seriesByPlace[p] = loadSeries(JSON.parse(raw));
}

const claims = CLAIM_FILES.map((f) =>
  JSON.parse(readFileSync(join(ROOT, f), 'utf8')),
);

const results = {};
const rows = [];

for (const claim of claims) {
  // Determine which places apply to this claim
  const claimPlaces = claim.places ?? COPTIC_PLACES;

  // C6-style: claim-level not_testable with no interpretations
  if (claim.testability === 'not_testable') {
    results[`${claim.id}`] = {
      id: claim.id,
      verdict_key: 'not_testable',
      not_testable_reason: claim.not_testable_reason,
      hitYears: null,
      n: null,
      hitRate: null,
      lower: null,
      upper: null,
      chance_baseline: null,
      blocks: null,
    };
    continue;
  }

  for (const interp of claim.interpretations) {
    if (interp.testability === 'not_testable') {
      for (const p of claimPlaces) {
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

    const isConditional = interp.metric?.aggregation === 'conditional';

    for (const p of claimPlaces) {
      let r;
      if (isConditional) {
        const metricResult = computeMetric(interp, seriesByPlace[p], COPTIC_YEARS);
        r = evalConditional(interp, metricResult);
      } else {
        r = evalCombination(interp, seriesByPlace[p]);
      }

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
        // G1 extras
        ...(isConditional ? {
          base_rate: r.base_rate,
          base_n: r.base_n,
          base_hits: r.base_hits,
          conditional_rate: r.conditional_rate,
          diff_estimate: r.diff_estimate,
          diff_lower: r.diff_lower,
          diff_upper: r.diff_upper,
        } : {}),
        isConditional,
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

function fmtCell(s, w) {
  s = String(s ?? '—');
  return s + ' '.repeat(Math.max(0, w - s.length));
}

let out = '';
out += fmtCell('claim', 6) + fmtCell('interp', 7) + fmtCell('place', 12)
  + fmtCell('hits/n', 10) + fmtCell('rate', 7) + fmtCell('CI (Wilson 95%)', 26)
  + 'verdict\n';
out += '-'.repeat(95) + '\n';

for (const r of rows) {
  let rate, ci;
  if (r.isConditional) {
    // For G1: show conditional rate and difference CI
    rate = r.conditional_rate == null ? '—' : pct(r.conditional_rate);
    ci = r.diff_lower == null ? '—'
      : `diff:[${pct(r.diff_lower)}, ${pct(r.diff_upper)}]`;
  } else {
    rate = r.hitRate == null ? '—' : pct(r.hitRate);
    ci = r.lower == null ? '—' : `[${pct(r.lower)}, ${pct(r.upper)}]`;
  }
  out += fmtCell(r.claim, 6) + fmtCell(r.interp, 7) + fmtCell(r.place, 12)
    + fmtCell(`${r.hitYears}/${r.n}`, 10) + fmtCell(rate, 7) + fmtCell(ci, 26)
    + `${r.verdict_key} / ${r.interval_verdict_key}\n`;
}

out += '\nPeriod blocks (25 Coptic years each, own Wilson 95% intervals):\n';
for (const r of rows.filter(r => r.blocks)) {
  out += `  ${r.claim}/${r.interp}/${r.place}:\n`;
  for (const b of r.blocks) {
    const bs = b.hitRate === null
      ? 'no data'
      : `${(b.hitRate * 100).toFixed(1)}%  [${(b.lower * 100).toFixed(1)}%, ${(b.upper * 100).toFixed(1)}%]  n=${b.n}  overlap=${b.overlap}`;
    out += `    ${b.label}: ${bs}\n`;
  }
}

console.log(out);

// ─── Summary ──────────────────────────────────────────────────────────────────

const numericKeys = Object.keys(results).filter(k => {
  const v = results[k];
  return v.hitRate !== null || (v.verdict_key !== 'not_testable' && v.verdict_key !== 'insufficient_data' && v.n !== null);
});
const totalKeys = Object.keys(results).length;

console.log(`Wrote ${outPath}`);
console.log(`Total entries: ${totalKeys}  (numeric: ${rows.length}, catalog-only not_testable: ${totalKeys - rows.length})`);

// Print C3 and G1 result lines only
console.log('\n─── C3 and G1 result lines ───');
for (const r of rows.filter(r => r.claim === 'C3' || r.claim === 'G1')) {
  let rate, ci;
  if (r.isConditional) {
    const condR = r.conditional_rate == null ? '—' : pct(r.conditional_rate);
    const baseR = r.base_rate == null ? '—' : pct(r.base_rate);
    const dEst  = r.diff_estimate == null ? '—' : pct(r.diff_estimate);
    const dCI   = r.diff_lower == null ? '—'
      : `[${pct(r.diff_lower)}, ${pct(r.diff_upper)}]`;
    console.log(
      `${r.claim}/${r.interp}/${r.place}  ` +
      `cond_hits=${r.hitYears}  cond_n=${r.n}  cond_rate=${condR}  ` +
      `base_hits=${r.base_hits}  base_n=${r.base_n}  base_rate=${baseR}  ` +
      `diff=${dEst}  diff_CI=${dCI}  ` +
      `verdict=${r.verdict_key}`
    );
  } else {
    rate = r.hitRate == null ? '—' : pct(r.hitRate);
    ci = r.lower == null ? '—' : `[${pct(r.lower)}, ${pct(r.upper)}]`;
    console.log(
      `${r.claim}/${r.interp}/${r.place}  ` +
      `hits=${r.hitYears}  n=${r.n}  rate=${rate}  CI=${ci}  ` +
      `verdict=${r.verdict_key} / ${r.interval_verdict_key}`
    );
  }
}
