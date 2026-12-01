/**
 * engine/student_t.js — Student-t distribution and Welch's t interval
 *
 * Extracted from scripts/compute_verdicts.mjs so tests can import it.
 * Fixed during independent scientific validation (validation/validate.py):
 *   1. _logGamma dropped the `/ z` divisor from the Lanczos series return
 *      (NR gammln divides ser by the original argument).
 *   2. _betacf used (qap + m2) in the even-step denominator where the
 *      Numerical Recipes form is (qam + m2).
 *   3. _betacf's convergence test compared h*c to 1 instead of the last
 *      multiplier del = d*c.
 * All three inflated the t quantiles (t975(30) was 2.37 vs true 2.0423),
 * widening UK1's Welch interval. Verdict keys were unaffected.
 */

export function _logGamma(z) {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let x = z;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += g[j] / ++x;
  return -tmp + Math.log(2.5066282746310005 * ser / z);
}

/** Continued-fraction evaluation for the regularized incomplete beta. */
export function _betacf(a, b, x) {
  const MAXIT = 200, EPS = 3e-14, FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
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
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

/** Regularized incomplete beta function I_x(a, b). */
export function _regIncBeta(a, b, x) {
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
export function tCdf(t, df) {
  const x = df / (df + t * t);
  const p = 0.5 * _regIncBeta(df / 2, 0.5, x);
  return t > 0 ? 1 - p : p;
}

/** Two-sided 97.5% quantile of Student's t (by bisection on the CDF). */
export function t975(df) {
  if (!Number.isFinite(df) || df <= 0) return 1.959964;
  let lo = 0, hi = 1000;
  for (let i = 0; i < 300; i++) {
    const mid = (lo + hi) / 2;
    if (tCdf(mid, df) < 0.975) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}


/**
 * Welch (unpooled) 95% CI for mean(x1) − mean(x2), with the
 * Welch–Satterthwaite approximation for the degrees of freedom.
 *
 * @param {number[]} xs  sample 1 (trigger years, UK1)
 * @param {number[]} ys  sample 2 (non-trigger years, UK1)
 * @returns {{ diff, lower, upper, variance, df, n1, n2, m1, m2 } | null}
 *   `variance` is the variance of the difference (v1/n1 + v2/n2). The standard error is its square root.
 */
export function welchMeanDiff(xs, ys) {
  const n1 = xs.length, n2 = ys.length;
  if (n1 < 2 || n2 < 2) return null;
  const m1 = xs.reduce((s, v) => s + v, 0) / n1;
  const m2 = ys.reduce((s, v) => s + v, 0) / n2;
  const v1 = xs.reduce((s, v) => s + (v - m1) ** 2, 0) / (n1 - 1);
  const v2 = ys.reduce((s, v) => s + (v - m2) ** 2, 0) / (n2 - 1);
  const se1 = v1 / n1, se2 = v2 / n2;
  const variance = se1 + se2;
  if (variance === 0) {
    return { diff: m1 - m2, lower: m1 - m2, upper: m1 - m2,
             variance: 0, df: 0, n1, n2, m1, m2 };
  }
  const df = variance * variance / (se1 * se1 / (n1 - 1) + se2 * se2 / (n2 - 1));
  const t = t975(df);
  return {
    diff: m1 - m2,
    lower: m1 - m2 - t * Math.sqrt(variance),
    upper: m1 - m2 + t * Math.sqrt(variance),
    variance, df, n1, n2, m1, m2,
  };
}
