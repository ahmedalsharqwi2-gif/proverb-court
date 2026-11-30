/**
 * engine/verdicts.js — Verdict engine for Proverb Court
 *
 * Implements the fixed four-term verdict vocabulary (R4, R6, P13) with both
 * Arabic (ar) and English (en) labels for every term, verdict selection from
 * Wilson-interval statistics, the R10 insufficient-data verdict, and the
 * stamp payload builder.
 *
 * Decision rules (design §2 / requirements R4):
 *   given Wilson stats { hitRate, lower, upper } and claim's chanceBaseline:
 *   - "supported"       — lower > baseline
 *   - "not_supported"   — upper < baseline
 *   - "inconclusive"    — otherwise (interval straddles baseline)
 *   - "not_testable"    — claim bypasses stats; never shows numbers (R6)
 *   - "insufficient_data" — completeness failure (R10); carries missingFrac
 *
 * Re-exports wilson95 from intervals.js so callers that only need the
 * interval can import from either module.
 */

export { wilson95 } from './intervals.js';
import { wilson95 } from './intervals.js';

// ─── Vocabulary ───────────────────────────────────────────────────────────────

/**
 * Fixed verdict vocabulary.
 *
 * Every key maps to both an `ar` (Arabic, RTL) and an `en` (English) string.
 * These are the EXACT strings the UI renders as plain text beneath the stamp.
 * The stamp graphic is decorative (design §6, aria-hidden).
 *
 * The vocabulary exactly matches the requirements R4 wording:
 *   "supported / partially supported /
 *    not supported under this definition / not testable with this data"
 * plus the R10 completeness failure term and an inconclusive term.
 */
export const VOCABULARY = {
  supported: {
    en: 'supported',
    ar: 'مدعوم',
  },
  partially_supported: {
    en: 'partially supported',
    ar: 'مدعوم جزئياً',
  },
  not_supported: {
    en: 'not supported under this definition',
    ar: 'غير مدعوم وفق هذا التعريف',
  },
  not_testable: {
    en: 'not testable with this data',
    ar: 'لا يمكن اختباره بهذه البيانات',
  },
  inconclusive: {
    en: 'inconclusive',
    ar: 'نتيجة غير حاسمة',
  },
  insufficient_data: {
    en: 'insufficient data',
    ar: 'بيانات غير كافية',
  },
};

/**
 * Fixed stamp strings — decorative text rendered inside the visual stamp.
 * These are intentionally shorter / more graphic than the vocabulary labels.
 * The stamp graphic is aria-hidden; the full vocabulary string appears as
 * plain text beside it.
 */
export const STAMP_TEXT = {
  supported: {
    en: 'SUPPORTED',
    ar: 'مدعوم',
  },
  partially_supported: {
    en: 'PARTIAL',
    ar: 'جزئي',
  },
  not_supported: {
    en: 'NOT SUPPORTED',
    ar: 'مرفوض',
  },
  not_testable: {
    en: 'NOT TESTABLE',
    ar: 'غير قابل للاختبار',
  },
  inconclusive: {
    en: 'INCONCLUSIVE',
    ar: 'غير حاسم',
  },
  insufficient_data: {
    en: 'INSUFFICIENT DATA',
    ar: 'بيانات ناقصة',
  },
};

/** CSS classes applied to the stamp element, keyed by verdict term. */
export const STAMP_CSS = {
  supported:          'stamp--supported',
  partially_supported: 'stamp--partial',
  not_supported:      'stamp--not-supported',
  not_testable:       'stamp--not-testable',
  inconclusive:       'stamp--inconclusive',
  insufficient_data:  'stamp--insufficient',
};

// ─── Chance baseline ──────────────────────────────────────────────────────────

/**
 * Derive the pure-chance hit probability from an interpretation object.
 *
 * Rules:
 *   aggregation === 'rank'       → 1 / 12  (target month ranked top among 12)
 *   aggregation === 'count_days' → 1 / 12  (same: best-of-12 Coptic months)
 *   aggregation === 'delta'      → 1 / 2   (sign is positive or negative)
 *   aggregation === 'conditional'→ supplied as baseRate in the metric result;
 *                                   fall back to 0.5 if not provided
 *   not_testable                 → null    (no numeric result)
 *
 * If a claim provides an explicit `chance_baseline` override in the
 * interpretation object that value takes precedence.
 *
 * @param {object} interpretation  Claim interpretation object
 * @param {object} [metricResult]  Result from computeMetric (for conditional)
 * @returns {number|null}
 */
export function chanceBaseline(interpretation, metricResult) {
  if (interpretation.testability === 'not_testable') return null;

  // Explicit override wins
  if (typeof interpretation.chance_baseline === 'number') {
    return interpretation.chance_baseline;
  }

  const agg = interpretation.metric?.aggregation;

  if (agg === 'rank' || agg === 'count_days') return 1 / 12;
  if (agg === 'delta') return 0.5;
  if (agg === 'conditional') {
    // For conditional (G1), the baseline is the unconditional base rate
    if (metricResult && typeof metricResult.baseRate === 'number') {
      return metricResult.baseRate;
    }
    return 0.5;
  }

  // Unknown aggregation — 50/50 as a conservative fallback
  return 0.5;
}

// ─── Core decision rule ───────────────────────────────────────────────────────

/**
 * Apply the claim's own verdict rules (requirements §2 schema) to a result.
 *
 * Rules (all fields required in the claim JSON):
 *   supported_min        — minimum hit rate for "supported"
 *   partial_min          — minimum hit rate for "partially supported"
 *   min_lift_over_chance — minimum hitRate / chanceBaseline ratio for
 *                          "supported" (guards against a high hit rate that
 *                          is still indistinguishable from chance)
 *
 * @param {{ supported_min: number, partial_min: number, min_lift_over_chance: number }} rules
 * @param {number} hitRate        Observed hit rate in [0, 1].
 * @param {number} n              Sample size (years).
 * @param {number} chanceBaseline Pure-chance hit probability.
 * @returns {'supported'|'partially_supported'|'not_supported'|'insufficient_data'}
 */
export function applyVerdictRules(rules, hitRate, n, chanceBaseline) {
  if (!rules || !Number.isFinite(hitRate) || n === 0 || !chanceBaseline) {
    return 'insufficient_data';
  }
  const lift = hitRate / chanceBaseline;
  if (hitRate >= rules.supported_min && lift >= rules.min_lift_over_chance) {
    return 'supported';
  }
  if (hitRate >= rules.partial_min) {
    return 'partially_supported';
  }
  return 'not_supported';
}

/**
 * Select a verdict key from Wilson-interval statistics and claim baseline.
 *
 * Decision rule (from design.md §2 / requirements R4):
 *   lower > baseline  → "supported"
 *   upper < baseline  → "not_supported"
 *   otherwise         → "inconclusive"
 *
 * Note: "not_testable" and "insufficient_data" are assigned BEFORE this
 * function is called (they bypass numeric stats entirely).
 *
 * @param {{ lower: number, upper: number, hitRate: number }} stats
 *   Wilson interval and observed hit rate.  All in [0, 1].
 * @param {number} baseline  Pure-chance probability for this claim type.
 * @returns {'supported'|'not_supported'|'inconclusive'}
 */
export function selectVerdict(stats, baseline) {
  const { lower, upper } = stats;
  if (lower > baseline) return 'supported';
  if (upper < baseline) return 'not_supported';
  return 'inconclusive';
}

// ─── Full verdict builder ─────────────────────────────────────────────────────

/**
 * Build a complete verdict result object from an interpretation and
 * its metric result (or lack thereof).
 *
 * Handles all five scenarios:
 *   1. not_testable claim — returns key="not_testable", no numbers (R6/P12).
 *   2. insufficient_data  — returns key="insufficient_data" + missingFrac (R10).
 *   3. metric result with n=0 — insufficient data (no years evaluated).
 *   4. Normal path — Wilson interval → selectVerdict.
 *
 * @param {object}      interpretation  Claim interpretation object.
 * @param {object|null} metricResult    Return value of computeMetric(), or null.
 * @param {object}      [completeness]  Return value of checkCompleteness()
 *                                      when the data gate failed; must have
 *                                      { ok: false, missingFrac: number }.
 * @returns {VerdictResult}
 *
 * @typedef {object} VerdictResult
 * @property {string}       key         Vocabulary key (see VOCABULARY).
 * @property {number|null}  hitRate     Observed hit rate, or null.
 * @property {number|null}  n           Sample size, or null.
 * @property {number|null}  lower       Wilson CI lower bound, or null.
 * @property {number|null}  upper       Wilson CI upper bound, or null.
 * @property {number|null}  baseline    Chance baseline, or null.
 * @property {number|null}  missingFrac Fraction of missing data (R10), or null.
 */
export function buildVerdict(interpretation, metricResult, completeness) {
  // ── 1. not_testable claim ──────────────────────────────────────────────────
  if (interpretation.testability === 'not_testable') {
    return {
      key: 'not_testable',
      hitRate: null, n: null, lower: null, upper: null,
      baseline: null, missingFrac: null,
    };
  }

  // ── 2. Completeness gate failed (R10) ─────────────────────────────────────
  if (completeness && !completeness.ok) {
    return {
      key: 'insufficient_data',
      hitRate: null, n: null, lower: null, upper: null,
      baseline: null,
      missingFrac: completeness.missingFrac,
    };
  }

  // ── 3. No metric result or empty sample ───────────────────────────────────
  if (!metricResult || metricResult.n === 0) {
    return {
      key: 'insufficient_data',
      hitRate: null, n: metricResult?.n ?? null, lower: null, upper: null,
      baseline: null, missingFrac: null,
    };
  }

  // ── 4. Normal stats path ──────────────────────────────────────────────────
  const { hitYears, n } = metricResult;
  const hits = hitYears.length;

  const { lower, upper, estimate: hitRate } = wilson95(hits, n);
  const baseline = chanceBaseline(interpretation, metricResult);

  const key = selectVerdict({ lower, upper, hitRate }, baseline);

  return {
    key, hitRate, n, lower, upper, baseline, missingFrac: null,
  };
}

// ─── Localisation helpers ─────────────────────────────────────────────────────

/**
 * Return the vocabulary string for a verdict key in the given language.
 *
 * @param {string} key   Vocabulary key (e.g. 'supported').
 * @param {'ar'|'en'} lang
 * @returns {string}  Fixed plain-text label.
 * @throws {RangeError} if key or lang is unknown.
 */
export function formatVerdict(key, lang) {
  const entry = VOCABULARY[key];
  if (!entry) throw new RangeError(`formatVerdict: unknown verdict key "${key}"`);
  const text = entry[lang];
  if (text === undefined) throw new RangeError(`formatVerdict: unknown lang "${lang}"`);
  return text;
}

/**
 * Build the stamp payload for the UI's visual stamp component.
 *
 * Returns the decorative stamp string (short, all-caps for en) and CSS class.
 * The stamp graphic is decorative (aria-hidden).  The full vocabulary string
 * is rendered separately via formatVerdict().
 *
 * @param {string} key   Vocabulary key.
 * @param {'ar'|'en'} lang
 * @returns {{ stampText: string, cssClass: string }}
 */
export function buildStampPayload(key, lang) {
  const entry = STAMP_TEXT[key];
  if (!entry) throw new RangeError(`buildStampPayload: unknown verdict key "${key}"`);
  const text = entry[lang];
  if (text === undefined) throw new RangeError(`buildStampPayload: unknown lang "${lang}"`);
  return {
    stampText: text,
    cssClass: STAMP_CSS[key] ?? 'stamp--unknown',
  };
}
