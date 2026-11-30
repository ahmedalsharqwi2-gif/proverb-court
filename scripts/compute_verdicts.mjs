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

const CLAIM_FILES = ['claims/C1.json', 'claims/C2.json', 'claims/C3.json', 'claims/G1.json', 'claims/C6.json',
  'claims/UK1.json', 'claims/UK2.json'];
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

// ─── Student-t machinery (Welch CI, UK1) ───────────────────────────────────────

/** Lanczos approximation of ln Γ(z). */
function _logGamma(z) {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let x = z;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += g[j] / ++x;
  return -tmp + Math.log(2.5066282746310005 * ser);
}

/** Continued-fraction evaluation for the regularized incomplete beta. */
function _betacf(a, b, x) {
  const MAXIT = 200, EPS = 3e-14, FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qap + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    if (Math.abs(h * c - 1) < EPS) break;
  }
  return h;
}

/** Regularized incomplete beta function I_x(a, b). */
function _regIncBeta(a, b, x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    _logGamma(a + b) - _logGamma(a) - _logGamma(b)
    + a * Math.log(x) + b * Math.log(1 - x),
  );
  if (x < (a + 1) / (a + b + 2)) return bt * _betacf(a, b, x) / a;
  return 1 - bt * _betacf(b, a, 1 - x) / b;
}

/** CDF of Student's t with df degrees of freedom at t. */
function _tCdf(t, df) {
  const x = df / (df + t * t);
  const p = 0.5 * _regIncBeta(df / 2, 0.5, x);
  return t > 0 ? 1 - p : p;
}

/** Two-sided 97.5% quantile of Student's t (by bisection on the CDF). */
function _t975(df) {
  if (!Number.isFinite(df) || df <= 0) return 1.959964;
  let lo = 0, hi = 1000;
  for (let i = 0; i < 300; i++) {
    const mid = (lo + hi) / 2;
    if (_tCdf(mid, df) < 0.975) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Welch (unpooled) 95% CI for mean(x1) − mean(x2), with the
 * Welch–Satterthwaite approximation for the degrees of freedom.
 *
 * @param {number[]} xs  sample 1 (trigger years, UK1)
 * @param {number[]} ys  sample 2 (non-trigger years, UK1)
 * @returns {{ diff, lower, upper, se, df, n1, n2, m1, m2 } | null}
 */
function welchMeanDiff(xs, ys) {
  const n1 = xs.length, n2 = ys.length;
  if (n1 < 2 || n2 < 2) return null;
  const m1 = xs.reduce((s, v) => s + v, 0) / n1;
  const m2 = ys.reduce((s, v) => s + v, 0) / n2;
  const v1 = xs.reduce((s, v) => s + (v - m1) ** 2, 0) / (n1 - 1);
  const v2 = ys.reduce((s, v) => s + (v - m2) ** 2, 0) / (n2 - 1);
  const se1 = v1 / n1, se2 = v2 / n2;
  const se = se1 + se2;
  if (se === 0) {
    return { diff: m1 - m2, lower: m1 - m2, upper: m1 - m2,
             se: 0, df: 0, n1, n2, m1, m2 };
  }
  const df = se * se / (se1 * se1 / (n1 - 1) + se2 * se2 / (n2 - 1));
  const t = _t975(df);
  return {
    diff: m1 - m2,
    lower: m1 - m2 - t * Math.sqrt(se),
    upper: m1 - m2 + t * Math.sqrt(se),
    se, df, n1, n2, m1, m2,
  };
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
 * UK1 (Candlemas, conditional_share): verdict = Welch 95% CI of the
 * mean-share difference (trigger years − non-trigger years) excludes 0.
 * Baseline reported is the all-years mean window share.
 */
function evalConditionalShare(interp, metricResult) {
  if (!metricResult || metricResult.n === 0) {
    return {
      kind: 'conditional_share',
      hitYears: metricResult?.condN ?? 0,
      n: metricResult?.n ?? 0,
      cond_n: metricResult?.condN ?? 0,
      trigger_mean_share: null,
      nontrigger_mean_share: null,
      all_years_mean_share: null,
      welch_diff: null, welch_lower: null, welch_upper: null, welch_df: null,
      chance_baseline: null,
      verdict_key: 'insufficient_data',
      interval_verdict_key: 'insufficient_data',
      blocks: null,
    };
  }

  const triggerShares = [];
  const nonTriggerShares = [];
  for (const y of metricResult.yearly) {
    (y.triggerInSector ? triggerShares : nonTriggerShares).push(y.share);
  }

  const allMean = metricResult.baseShare;
  const trigMean = triggerShares.length
    ? triggerShares.reduce((s, v) => s + v, 0) / triggerShares.length : null;
  const nonTrigMean = nonTriggerShares.length
    ? nonTriggerShares.reduce((s, v) => s + v, 0) / nonTriggerShares.length : null;

  const w = welchMeanDiff(triggerShares, nonTriggerShares);

  let verdict_key;
  if (!w) {
    verdict_key = 'insufficient_data';
  } else if (w.lower > 0) {
    verdict_key = 'supported';          // east on Candlemas → more east after
  } else if (w.upper < 0) {
    verdict_key = 'not_supported';       // significantly reversed
  } else {
    verdict_key = 'inconclusive';
  }

  return {
    kind: 'conditional_share',
    hitYears: metricResult.condHits,
    n: metricResult.n,
    cond_n: metricResult.condN,
    trigger_mean_share: trigMean,
    nontrigger_mean_share: nonTrigMean,
    all_years_mean_share: allMean,
    welch_diff: w ? w.diff : null,
    welch_lower: w ? w.lower : null,
    welch_upper: w ? w.upper : null,
    welch_df: w ? w.df : null,
    chance_baseline: allMean,
    verdict_key,
    interval_verdict_key: verdict_key,
    blocks: null,
  };
}

/**
 * UK2 (lion/lamb, tercile_conditional): verdict = P(lamb | lion) with a
 * Wilson 95% CI that must exclude 1/3. Supported iff lower bound > 1/3;
 * not_supported iff upper bound < 1/3; else inconclusive.
 */
function evalTercileConditional(interp, metricResult) {
  const THIRD = 1 / 3;
  if (!metricResult || metricResult.condN === 0 || metricResult.n === 0) {
    return {
      kind: 'tercile_conditional',
      hitYears: null, n: metricResult?.n ?? 0, cond_n: metricResult?.condN ?? 0,
      lion_n: metricResult?.condN ?? 0, lion_lamb_hits: metricResult?.condHits ?? 0,
      p_lamb_given_lion: null, lower: null, upper: null,
      base_outcome_rate: null, chance_baseline: THIRD,
      verdict_key: 'insufficient_data',
      interval_verdict_key: 'insufficient_data',
      blocks: null,
    };
  }

  const x = metricResult.condHits;
  const n = metricResult.condN;
  const { lower, upper, estimate } = wilson95(x, n);

  let verdict_key;
  if (lower > THIRD) verdict_key = 'supported';
  else if (upper < THIRD) verdict_key = 'not_supported';
  else verdict_key = 'inconclusive';

  return {
    kind: 'tercile_conditional',
    hitYears: x,
    n: metricResult.n,
    cond_n: n,
    lion_n: n,
    lion_lamb_hits: x,
    p_lamb_given_lion: estimate,
    lamb_lion_lower: lower,
    lamb_lion_upper: upper,
    lower, upper,
    base_outcome_rate: metricResult.baseRate,
    chance_baseline: THIRD,
    verdict_key,
    interval_verdict_key: verdict_key,
    blocks: null,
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
const allPlaces = [...new Set([...COPTIC_PLACES, 'winchester', 'london'])];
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

    const aggregation = interp.metric?.aggregation;
    const isConditional = aggregation === 'conditional';
    const isShare = aggregation === 'conditional_share';
    const isTercile = aggregation === 'tercile_conditional';

    for (const p of claimPlaces) {
      let r;
      if (isConditional || isShare || isTercile) {
        const metricResult = computeMetric(interp, seriesByPlace[p], COPTIC_YEARS);
        if (isConditional)      r = evalConditional(interp, metricResult);
        else if (isShare)       r = evalConditionalShare(interp, metricResult);
        else /* tercile */      r = evalTercileConditional(interp, metricResult);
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
        hitRate: r.hitRate ?? r.p_lamb_given_lion ?? null,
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
        // UK1 extras
        ...(isShare ? {
          cond_n: r.cond_n,
          trigger_mean_share: r.trigger_mean_share,
          nontrigger_mean_share: r.nontrigger_mean_share,
          all_years_mean_share: r.all_years_mean_share,
          welch_diff: r.welch_diff,
          welch_lower: r.welch_lower,
          welch_upper: r.welch_upper,
          welch_df: r.welch_df,
        } : {}),
        // UK2 extras
        ...(isTercile ? {
          cond_n: r.cond_n,
          lion_n: r.lion_n,
          lion_lamb_hits: r.lion_lamb_hits,
          p_lamb_given_lion: r.p_lamb_given_lion,
          lamb_lion_lower: r.lamb_lion_lower,
          lamb_lion_upper: r.lamb_lion_upper,
          base_outcome_rate: r.base_outcome_rate,
        } : {}),
        isConditional, isShare, isTercile,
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
