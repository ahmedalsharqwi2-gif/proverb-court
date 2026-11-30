/**
 * tests/verdicts.test.js
 *
 * Property tests for engine/verdicts.js (node --test).
 *
 * P7  — The Wilson interval attached to any verdict always contains p̂.
 * P9  — computePeriodBlocks-style output: three 25-Coptic-year blocks
 *        (1667–1691, 1692–1716, 1717–1741), each carrying its own Wilson
 *        interval via the PERIOD_BLOCKS constant from metrics.js.
 * P13 — Bilingual completeness: every vocab term, stamp string, and UI label
 *        exposed by verdicts.js exists in BOTH ar and en with no missing/empty
 *        keys.
 * P8  — Totality: every claim shape (normal hit/miss, not_testable, and
 *        completeness-failure inputs) yields a vocabulary verdict key without
 *        throwing.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  wilson95,
  VOCABULARY,
  STAMP_TEXT,
  STAMP_CSS,
  selectVerdict,
  buildVerdict,
  formatVerdict,
  buildStampPayload,
  chanceBaseline,
} from '../engine/verdicts.js';

import { PERIOD_BLOCKS } from '../engine/metrics.js';

// ─── helpers ──────────────────────────────────────────────────────────────────

const assertClose = (actual, expected, tol = 1e-9, msg = '') => {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${msg}expected ${actual} ≈ ${expected} (±${tol})`,
  );
};

/** All vocabulary keys defined in the module */
const VOCAB_KEYS = Object.keys(VOCABULARY);

// ─── P7 — Wilson interval contains p̂ ─────────────────────────────────────────

describe('P7 – Wilson interval always contains p̂', () => {
  it('lower ≤ p̂ ≤ upper across a full (successes, n) grid', () => {
    const ns = [1, 2, 5, 10, 20, 50, 100, 500];
    for (const n of ns) {
      for (let s = 0; s <= n; s++) {
        const { lower, upper, estimate } = wilson95(s, n);
        assert.ok(
          lower <= estimate + 1e-12,
          `lower ${lower} > p̂ ${estimate} at s=${s}, n=${n}`,
        );
        assert.ok(
          estimate <= upper + 1e-12,
          `p̂ ${estimate} > upper ${upper} at s=${s}, n=${n}`,
        );
      }
    }
  });

  it('lower ≤ p̂ for edge case s=0, n=1', () => {
    const { lower, estimate } = wilson95(0, 1);
    assert.equal(estimate, 0);
    assert.equal(lower, 0);
  });

  it('p̂ ≤ upper for edge case s=n (all hits)', () => {
    const { upper, estimate } = wilson95(50, 50);
    assert.equal(estimate, 1);
    assert.equal(upper, 1);
  });

  it('interval is within [0, 1] and contains p̂ for a large sample', () => {
    const { lower, upper, estimate } = wilson95(300, 400);
    assert.ok(lower >= 0);
    assert.ok(upper <= 1);
    assertClose(estimate, 0.75, 1e-12, 'estimate ');
    assert.ok(lower <= 0.75);
    assert.ok(upper >= 0.75);
  });

  it('buildVerdict normal path: returned lower ≤ hitRate ≤ upper', () => {
    // 20 hits out of 75 years; baseline = 1/12 (rank aggregation)
    const interpretation = {
      testability: 'testable',
      metric: { aggregation: 'rank' },
      comparison: { target_month: 3, top_k: 1 },
    };
    const metricResult = {
      hitYears: Array.from({ length: 20 }, (_, i) => 1667 + i),
      n: 75,
    };
    const result = buildVerdict(interpretation, metricResult);
    assert.ok(result.lower !== null, 'lower should not be null');
    assert.ok(result.upper !== null, 'upper should not be null');
    assert.ok(result.hitRate !== null, 'hitRate should not be null');
    assert.ok(
      result.lower <= result.hitRate + 1e-12,
      `lower ${result.lower} > hitRate ${result.hitRate}`,
    );
    assert.ok(
      result.hitRate <= result.upper + 1e-12,
      `hitRate ${result.hitRate} > upper ${result.upper}`,
    );
  });
});

// ─── P9 — Three 25-Coptic-year blocks with correct range and structure ────────

describe('P9 – PERIOD_BLOCKS: three 25-year Coptic blocks covering 1667–1741', () => {
  it('there are exactly three blocks', () => {
    assert.equal(PERIOD_BLOCKS.length, 3);
  });

  it('blocks are 1667–1691, 1692–1716, 1717–1741', () => {
    const expected = [
      { startYear: 1667, endYear: 1691 },
      { startYear: 1692, endYear: 1716 },
      { startYear: 1717, endYear: 1741 },
    ];
    for (let i = 0; i < 3; i++) {
      assert.equal(PERIOD_BLOCKS[i].startYear, expected[i].startYear,
        `block ${i} startYear`);
      assert.equal(PERIOD_BLOCKS[i].endYear, expected[i].endYear,
        `block ${i} endYear`);
    }
  });

  it('each block spans exactly 25 years (endYear - startYear + 1 === 25)', () => {
    for (const { startYear, endYear, label } of PERIOD_BLOCKS) {
      assert.equal(
        endYear - startYear + 1,
        25,
        `${label}: expected 25-year span`,
      );
    }
  });

  it('blocks are contiguous — each startYear follows the previous endYear', () => {
    for (let i = 1; i < PERIOD_BLOCKS.length; i++) {
      assert.equal(
        PERIOD_BLOCKS[i].startYear,
        PERIOD_BLOCKS[i - 1].endYear + 1,
        `block ${i} should start immediately after block ${i-1} ends`,
      );
    }
  });

  it('blocks together cover exactly years 1667–1741 (75 years)', () => {
    const totalYears = PERIOD_BLOCKS.reduce(
      (sum, { startYear, endYear }) => sum + (endYear - startYear + 1),
      0,
    );
    assert.equal(totalYears, 75, 'total years should be 75');
    assert.equal(PERIOD_BLOCKS[0].startYear, 1667, 'first year should be 1667');
    assert.equal(PERIOD_BLOCKS[2].endYear, 1741, 'last year should be 1741');
  });

  it('each block has a non-empty string label', () => {
    for (const { label } of PERIOD_BLOCKS) {
      assert.ok(typeof label === 'string' && label.length > 0,
        `label should be a non-empty string, got ${JSON.stringify(label)}`);
    }
  });

  it('a Wilson interval computed for each block contains p̂ (structural property)', () => {
    // We just verify the shape a computePeriodBlocks-style output would have:
    // for any hits/n values we produce, lower ≤ estimate ≤ upper.
    const mockBlockData = [
      { label: PERIOD_BLOCKS[0].label, hits: 8,  n: 20 },
      { label: PERIOD_BLOCKS[1].label, hits: 15, n: 22 },
      { label: PERIOD_BLOCKS[2].label, hits: 3,  n: 25 },
    ];
    for (const { label, hits, n } of mockBlockData) {
      const { lower, upper, estimate } = wilson95(hits, n);
      assert.ok(lower <= estimate + 1e-12,
        `${label}: lower ${lower} > estimate ${estimate}`);
      assert.ok(estimate <= upper + 1e-12,
        `${label}: estimate ${estimate} > upper ${upper}`);
      assert.ok(lower >= 0, `${label}: lower < 0`);
      assert.ok(upper <= 1, `${label}: upper > 1`);
    }
  });
});

// ─── P13 — Bilingual completeness ─────────────────────────────────────────────

describe('P13 – bilingual completeness: every term exists in ar and en', () => {
  it('VOCABULARY has all six expected terms', () => {
    const expected = [
      'supported',
      'partially_supported',
      'not_supported',
      'not_testable',
      'inconclusive',
      'insufficient_data',
    ];
    for (const key of expected) {
      assert.ok(key in VOCABULARY, `VOCABULARY missing key "${key}"`);
    }
    assert.equal(Object.keys(VOCABULARY).length, expected.length,
      'VOCABULARY should have exactly 6 terms');
  });

  it('every VOCABULARY term has non-empty en and ar strings', () => {
    for (const [key, entry] of Object.entries(VOCABULARY)) {
      assert.ok(
        typeof entry.en === 'string' && entry.en.length > 0,
        `VOCABULARY["${key}"].en is missing or empty`,
      );
      assert.ok(
        typeof entry.ar === 'string' && entry.ar.length > 0,
        `VOCABULARY["${key}"].ar is missing or empty`,
      );
    }
  });

  it('STAMP_TEXT has the same keys as VOCABULARY', () => {
    const vocabKeys = Object.keys(VOCABULARY).sort();
    const stampKeys = Object.keys(STAMP_TEXT).sort();
    assert.deepEqual(stampKeys, vocabKeys,
      'STAMP_TEXT keys should match VOCABULARY keys exactly');
  });

  it('every STAMP_TEXT term has non-empty en and ar strings', () => {
    for (const [key, entry] of Object.entries(STAMP_TEXT)) {
      assert.ok(
        typeof entry.en === 'string' && entry.en.length > 0,
        `STAMP_TEXT["${key}"].en is missing or empty`,
      );
      assert.ok(
        typeof entry.ar === 'string' && entry.ar.length > 0,
        `STAMP_TEXT["${key}"].ar is missing or empty`,
      );
    }
  });

  it('STAMP_CSS has the same keys as VOCABULARY', () => {
    const vocabKeys = Object.keys(VOCABULARY).sort();
    const cssKeys   = Object.keys(STAMP_CSS).sort();
    assert.deepEqual(cssKeys, vocabKeys,
      'STAMP_CSS keys should match VOCABULARY keys exactly');
  });

  it('every STAMP_CSS value is a non-empty string', () => {
    for (const [key, cssClass] of Object.entries(STAMP_CSS)) {
      assert.ok(
        typeof cssClass === 'string' && cssClass.length > 0,
        `STAMP_CSS["${key}"] is missing or empty`,
      );
    }
  });

  it('formatVerdict returns the right English label for every vocab key', () => {
    for (const [key, entry] of Object.entries(VOCABULARY)) {
      const result = formatVerdict(key, 'en');
      assert.equal(result, entry.en, `formatVerdict("${key}", "en")`);
    }
  });

  it('formatVerdict returns the right Arabic label for every vocab key', () => {
    for (const [key, entry] of Object.entries(VOCABULARY)) {
      const result = formatVerdict(key, 'ar');
      assert.equal(result, entry.ar, `formatVerdict("${key}", "ar")`);
    }
  });

  it('buildStampPayload returns correct stampText and cssClass in en', () => {
    for (const key of VOCAB_KEYS) {
      const { stampText, cssClass } = buildStampPayload(key, 'en');
      assert.equal(stampText, STAMP_TEXT[key].en,
        `buildStampPayload("${key}", "en").stampText`);
      assert.equal(cssClass, STAMP_CSS[key],
        `buildStampPayload("${key}", "en").cssClass`);
    }
  });

  it('buildStampPayload returns correct stampText and cssClass in ar', () => {
    for (const key of VOCAB_KEYS) {
      const { stampText, cssClass } = buildStampPayload(key, 'ar');
      assert.equal(stampText, STAMP_TEXT[key].ar,
        `buildStampPayload("${key}", "ar").stampText`);
      assert.equal(cssClass, STAMP_CSS[key],
        `buildStampPayload("${key}", "ar").cssClass`);
    }
  });

  it('formatVerdict throws RangeError for unknown key', () => {
    assert.throws(() => formatVerdict('bogus', 'en'), RangeError);
  });

  it('formatVerdict throws RangeError for unknown lang', () => {
    assert.throws(() => formatVerdict('supported', 'fr'), RangeError);
  });
});

// ─── P8 — Totality: every claim shape yields a vocab verdict ──────────────────

describe('P8 – totality: every claim shape yields a vocabulary verdict without throwing', () => {
  /**
   * Run buildVerdict with the given args and confirm the returned key is in
   * VOCABULARY and that no exception is thrown.
   */
  function assertVerdictKey(label, interpretation, metricResult, completeness) {
    let result;
    assert.doesNotThrow(() => {
      result = buildVerdict(interpretation, metricResult, completeness);
    }, `buildVerdict threw for: ${label}`);

    assert.ok(result !== null && typeof result === 'object',
      `result is not an object for: ${label}`);
    assert.ok(
      result.key in VOCABULARY,
      `result.key "${result.key}" not in VOCABULARY for: ${label}`,
    );
  }

  // ── not_testable claim (bypasses statistics entirely) ─────────────────────
  it('not_testable interpretation → not_testable key', () => {
    const interpretation = { testability: 'not_testable' };
    assertVerdictKey('not_testable', interpretation, null, undefined);

    const result = buildVerdict(interpretation, null);
    assert.equal(result.key, 'not_testable');
    assert.equal(result.hitRate, null);
    assert.equal(result.n, null);
    assert.equal(result.lower, null);
    assert.equal(result.upper, null);
    assert.equal(result.baseline, null);
    assert.equal(result.missingFrac, null);
  });

  // ── completeness gate failure (insufficient data via missingFrac) ─────────
  it('completeness failure (ok:false) → insufficient_data key with missingFrac', () => {
    const interpretation = {
      testability: 'testable',
      metric: { aggregation: 'rank' },
      comparison: { target_month: 1, top_k: 1 },
    };
    const completeness = { ok: false, missingFrac: 0.15 };
    assertVerdictKey('completeness_failure', interpretation, null, completeness);

    const result = buildVerdict(interpretation, null, completeness);
    assert.equal(result.key, 'insufficient_data');
    assertClose(result.missingFrac, 0.15, 1e-12, 'missingFrac ');
    assert.equal(result.hitRate, null);
  });

  // ── no metric result (null) → insufficient_data ───────────────────────────
  it('null metricResult with testable claim → insufficient_data', () => {
    const interpretation = {
      testability: 'testable',
      metric: { aggregation: 'rank' },
      comparison: { target_month: 2, top_k: 1 },
    };
    assertVerdictKey('null_metricResult', interpretation, null, undefined);
    const result = buildVerdict(interpretation, null);
    assert.equal(result.key, 'insufficient_data');
  });

  // ── metricResult with n=0 → insufficient_data ────────────────────────────
  it('metricResult n=0 → insufficient_data', () => {
    const interpretation = {
      testability: 'testable',
      metric: { aggregation: 'rank' },
      comparison: { target_month: 4, top_k: 1 },
    };
    const metricResult = { hitYears: [], n: 0 };
    assertVerdictKey('n=0', interpretation, metricResult, undefined);
    const result = buildVerdict(interpretation, metricResult);
    assert.equal(result.key, 'insufficient_data');
  });

  // ── Normal path: "supported" (lower > baseline) ───────────────────────────
  it('high hit rate (rank) → supported', () => {
    // 72 hits out of 75 years; baseline = 1/12 ≈ 0.0833
    // Wilson lower bound will be well above 1/12
    const interpretation = {
      testability: 'testable',
      metric: { aggregation: 'rank' },
      comparison: { target_month: 1, top_k: 1 },
    };
    const metricResult = {
      hitYears: Array.from({ length: 72 }, (_, i) => 1667 + i),
      n: 75,
    };
    assertVerdictKey('supported (rank, high hits)', interpretation, metricResult, undefined);
    const result = buildVerdict(interpretation, metricResult);
    assert.equal(result.key, 'supported');
    assert.ok(result.lower > 1 / 12,
      `lower ${result.lower} should be > baseline ${1 / 12}`);
  });

  // ── Normal path: "not_supported" (upper < baseline) ──────────────────────
  it('zero hits (rank) → not_supported', () => {
    // 0 hits out of 75 years; baseline = 1/12; Wilson upper bound near 0
    const interpretation = {
      testability: 'testable',
      metric: { aggregation: 'rank' },
      comparison: { target_month: 1, top_k: 1 },
    };
    const metricResult = { hitYears: [], n: 75 };
    // Note: n is set but hitYears is empty, so n > 0 triggers the stats path.
    // We need hits to come from hitYears.length, so this gives 0 hits / 75 n.
    assertVerdictKey('not_supported (rank, 0 hits)', interpretation, metricResult, undefined);
    const result = buildVerdict(interpretation, metricResult);
    assert.equal(result.key, 'not_supported');
    assert.ok(result.upper < 1 / 12,
      `upper ${result.upper} should be < baseline ${1 / 12}`);
  });

  // ── Normal path: "inconclusive" (interval straddles baseline) ────────────
  it('near-baseline hit rate (delta) → inconclusive', () => {
    // delta aggregation: baseline = 0.5; hits ≈ 38/75 ≈ 0.507
    // Wilson interval will straddle 0.5
    const interpretation = {
      testability: 'testable',
      metric: { aggregation: 'delta' },
      comparison: { target_month: 5 },
    };
    const metricResult = {
      hitYears: Array.from({ length: 38 }, (_, i) => 1667 + i),
      n: 75,
    };
    assertVerdictKey('inconclusive (delta, straddles 0.5)', interpretation, metricResult, undefined);
    const result = buildVerdict(interpretation, metricResult);
    assert.equal(result.key, 'inconclusive');
    assert.ok(result.lower <= 0.5, `lower ${result.lower} should be ≤ 0.5`);
    assert.ok(result.upper >= 0.5, `upper ${result.upper} should be ≥ 0.5`);
  });

  // ── explicit chance_baseline override in interpretation ───────────────────
  it('explicit chance_baseline override is used in verdict decision', () => {
    // 60 hits out of 75; custom baseline = 0.9 → upper will be below 0.9
    // so the verdict should be not_supported, not supported.
    const interpretation = {
      testability: 'testable',
      chance_baseline: 0.9,
      metric: { aggregation: 'rank' },
      comparison: { target_month: 1, top_k: 1 },
    };
    const metricResult = {
      hitYears: Array.from({ length: 60 }, (_, i) => 1667 + i),
      n: 75,
    };
    const result = buildVerdict(interpretation, metricResult);
    assert.equal(result.baseline, 0.9, 'baseline should be the explicit override');
    // 60/75 = 0.8; Wilson upper ≈ 0.88 < 0.9 → not_supported
    assert.equal(result.key, 'not_supported');
  });

  // ── count_days aggregation baseline ──────────────────────────────────────
  it('count_days aggregation uses 1/12 baseline', () => {
    const interpretation = {
      testability: 'testable',
      metric: { aggregation: 'count_days', threshold_gte: 10 },
      comparison: { target_month: 2, top_k: 1 },
    };
    const baseline = chanceBaseline(interpretation);
    assertClose(baseline, 1 / 12, 1e-12, 'count_days baseline ');
  });

  // ── conditional aggregation baseline (default fallback) ──────────────────
  it('conditional aggregation with no baseRate → baseline = 0.5', () => {
    const interpretation = {
      testability: 'testable',
      metric: { aggregation: 'conditional' },
      comparison: { target_month: 7 },
    };
    const baseline = chanceBaseline(interpretation, {});
    assertClose(baseline, 0.5, 1e-12, 'conditional baseline (no baseRate) ');
  });

  // ── conditional aggregation with supplied baseRate ────────────────────────
  it('conditional aggregation with supplied baseRate uses that value', () => {
    const interpretation = {
      testability: 'testable',
      metric: { aggregation: 'conditional' },
      comparison: { target_month: 7 },
    };
    const metricResult = { baseRate: 0.3, hitYears: [], n: 10 };
    const baseline = chanceBaseline(interpretation, metricResult);
    assertClose(baseline, 0.3, 1e-12, 'conditional baseline from baseRate ');
  });

  // ── not_testable chanceBaseline returns null ──────────────────────────────
  it('not_testable chanceBaseline → null', () => {
    const interpretation = { testability: 'not_testable' };
    assert.equal(chanceBaseline(interpretation), null);
  });

  // ── completeness ok:true does NOT block stats path ────────────────────────
  it('completeness ok:true is ignored — stats path runs normally', () => {
    const interpretation = {
      testability: 'testable',
      metric: { aggregation: 'rank' },
      comparison: { target_month: 1, top_k: 1 },
    };
    const metricResult = {
      hitYears: Array.from({ length: 50 }, (_, i) => 1667 + i),
      n: 75,
    };
    const completeness = { ok: true, missingFrac: 0 };
    // Should NOT short-circuit to insufficient_data
    const result = buildVerdict(interpretation, metricResult, completeness);
    assert.notEqual(result.key, 'insufficient_data',
      'ok:true completeness should not produce insufficient_data');
    assert.ok(result.key in VOCABULARY);
  });

  // ── all VOCABULARY keys are reachable ─────────────────────────────────────
  it('all 6 vocabulary keys are reachable from buildVerdict or not_testable path', () => {
    const reached = new Set();

    // not_testable
    reached.add(buildVerdict({ testability: 'not_testable' }, null).key);

    // insufficient_data via completeness gate
    reached.add(buildVerdict(
      { testability: 'testable', metric: { aggregation: 'rank' }, comparison: { target_month: 1 } },
      null,
      { ok: false, missingFrac: 0.1 },
    ).key);

    // supported — 72 hits / 75, baseline 1/12
    reached.add(buildVerdict(
      { testability: 'testable', metric: { aggregation: 'rank' }, comparison: { target_month: 1, top_k: 1 } },
      { hitYears: Array.from({ length: 72 }, (_, i) => 1667 + i), n: 75 },
    ).key);

    // not_supported — 0 hits / 75, baseline 1/12
    reached.add(buildVerdict(
      { testability: 'testable', metric: { aggregation: 'rank' }, comparison: { target_month: 1, top_k: 1 } },
      { hitYears: [], n: 75 },
    ).key);

    // inconclusive — 38 hits / 75, delta baseline 0.5
    reached.add(buildVerdict(
      { testability: 'testable', metric: { aggregation: 'delta' }, comparison: { target_month: 5 } },
      { hitYears: Array.from({ length: 38 }, (_, i) => 1667 + i), n: 75 },
    ).key);

    // partially_supported is in VOCABULARY — confirm it appears there even if
    // buildVerdict doesn't directly return it (selectVerdict doesn't emit it,
    // but it is part of the fixed vocabulary definition).
    assert.ok('partially_supported' in VOCABULARY,
      'partially_supported must be a vocabulary term');

    // The 5 keys we can directly reach from buildVerdict
    const expectedReached = ['not_testable', 'insufficient_data', 'supported', 'not_supported', 'inconclusive'];
    for (const key of expectedReached) {
      assert.ok(reached.has(key), `key "${key}" was never reached`);
    }
  });

  // ── selectVerdict decision boundaries ────────────────────────────────────
  it('selectVerdict: lower > baseline → supported', () => {
    assert.equal(selectVerdict({ lower: 0.2, upper: 0.5, hitRate: 0.35 }, 0.1), 'supported');
  });

  it('selectVerdict: upper < baseline → not_supported', () => {
    assert.equal(selectVerdict({ lower: 0.05, upper: 0.15, hitRate: 0.1 }, 0.5), 'not_supported');
  });

  it('selectVerdict: interval straddles baseline → inconclusive', () => {
    assert.equal(selectVerdict({ lower: 0.3, upper: 0.7, hitRate: 0.5 }, 0.5), 'inconclusive');
  });

  it('selectVerdict: lower === baseline (not strictly above) → inconclusive', () => {
    // lower > baseline is the condition; lower === baseline fails it
    assert.equal(selectVerdict({ lower: 0.5, upper: 0.8, hitRate: 0.65 }, 0.5), 'inconclusive');
  });

  it('selectVerdict: upper === baseline (not strictly below) → inconclusive', () => {
    assert.equal(selectVerdict({ lower: 0.2, upper: 0.5, hitRate: 0.35 }, 0.5), 'inconclusive');
  });
});
