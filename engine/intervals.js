/**
 * engine/intervals.js — Wilson score confidence interval
 *
 * Thin, self-contained module so tests can import it directly without pulling
 * in the full verdicts engine (Phase 3).  When verdicts.js is implemented it
 * will re-export `wilson95` from here.
 *
 * Reference: Wilson (1927), "Probable Inference, the Law of Succession,
 *   and Statistical Inference." JASA 22(158):209-212.
 *   Interval: (p̂ + z²/2n ± z√(p̂(1-p̂)/n + z²/4n²)) / (1 + z²/n)
 *   where z = 1.96 for 95% two-sided coverage.
 *
 * Property P9: for all valid (successes, n):
 *   0 <= lower <= p̂ <= upper <= 1
 *   width never grows as n grows at a fixed rate p̂
 */

/** z-score for a 95% two-sided Wilson interval. */
const Z95 = 1.96;

/**
 * Wilson score 95% confidence interval.
 *
 * @param {number} successes  Number of hits  (0 ≤ successes ≤ n)
 * @param {number} n          Total trials    (n ≥ 1)
 * @param {number} [z=1.96]   z-score (override for testing other CIs)
 * @returns {{ lower: number, upper: number, estimate: number }}
 *   All values in [0, 1].  `estimate` is the raw proportion successes/n.
 */
export function wilson95(successes, n, z = Z95) {
  if (n < 1) throw new RangeError(`wilson95: n must be >= 1, got ${n}`);
  if (successes < 0 || successes > n) {
    throw new RangeError(`wilson95: successes ${successes} out of range [0, ${n}]`);
  }

  const p   = successes / n;
  const z2  = z * z;
  const denom = 1 + z2 / n;
  const centre = (p + z2 / (2 * n)) / denom;
  const spread = (z / denom) * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));

  const lower = Math.max(0, centre - spread);
  const upper = Math.min(1, centre + spread);

  return { lower, upper, estimate: p };
}
