# Sensitivity Analyses (separately versioned — frozen verdicts untouched)

**Date:** 2026-12-01 · **Code:** `validation/sensitivity.py` ·
**Data:** `validation/sensitivity.json` · Seed 20261201, 20,000 bootstrap
reps, 5-year circular blocks.

These analyses probe declared weaknesses of the frozen methodology. **No
frozen verdict changes class under any of them.**

## S1 — G1 (St Swithin's): disjoint comparison groups

The frozen method compares wet-Jul-15 years against **all** years, so the
24 conditional years overlap the 76-year baseline. Recomputed against
**dry** Jul-15 years only (disjoint):

| Group | ≥20 wet days in next 40 |
|---|---|
| Jul 15 wet (n=24) | 0 (0.0%) |
| Jul 15 dry (n=52) | 6 (11.5%) |

Newcombe 95% CI for the difference: **[−0.230, +0.036] → inconclusive**,
matching the frozen verdict class. The point direction is adverse (dry
trigger years saw *more* prolonged wet spells), so no reasonable grouping
supports the proverb.

## S1b — FR-01 (Noël au balcon): disjoint comparison groups

The frozen method compares warm-Christmas trigger years against **all** 75
year-pairs, so the 30 trigger years overlap the baseline. Recomputed against
**non-trigger** year-pairs only (disjoint):

| Group | Cold Easter |
|---|---|
| Trigger (warm Christmas, n=30) | 12 (40.0%) |
| Non-trigger (n=45) | 22 (48.9%) |

Newcombe 95% CI for the difference: **[−29.8, +13.6] points**, Fisher exact
p = 0.486 → **inconclusive**, matching the frozen verdict class. The frozen
trigger-vs-all-years interval is narrower because the groups overlap, and it
stays as the published verdict.

## S2 — Block bootstrap vs Wilson (temporal dependence)

The frozen Wilson intervals assume independent years. A circular block
bootstrap (5-year blocks) over each annual hit series gives
dependence-tolerant intervals for all twelve Coptic entries:

- C1 (supported): bootstrap lower bounds 0.55–0.64, **still above** the
  frozen 0.50 decision bar in all three cities.
- C3 (supported, 75/75): degenerate interval [1.000, 1.000] — no
  variability to resample. The degenerate interval reflects zero observed variability in 75 years, not certainty about the future.
- C2 (not_supported): bootstrap upper bounds stay at or near the 0.25
  partial-support bar in two entries (C2-a Cairo and C2-b Alexandria, both 0.253) and well below it in the rest.

Bootstrap intervals are equal to or narrower than Wilson in almost every entry. One exception is C2-b Alexandria (bootstrap interval width 0.173 against Wilson width 0.165), so the comparison does not hold everywhere. Overall there is no clear evidence that year-to-year dependence was hiding extra uncertainty.

Narrower bootstrap intervals do not prove the years are independent. A block bootstrap with a fixed block length only tolerates dependence up to that length, and 75 years is a short record. The result says the dependence we could measure did not widen the intervals, nothing more.

## S3 — UK2 (lion/lamb): window-shift robustness

Early/late March windows shifted by −2…+2 days:

| Shift | P(lamb \| lion) | 95% Wilson | Class |
|---|---|---|---|
| −2 | 0.320 | [0.172, 0.516] | inconclusive |
| −1 | 0.320 | [0.172, 0.516] | inconclusive |
| 0 (frozen) | 0.280 | [0.143, 0.476] | inconclusive |
| +1 | 0.280 | [0.143, 0.476] | inconclusive |
| +2 | 0.280 | [0.143, 0.476] | inconclusive |

Verdict class is stable; the estimate never approaches the 1/3 baseline's
upper decision edge.

## S4 — St Swithin's LITERAL vs relaxed interpretation (Phase 2.3)

The frozen test is a **relaxed operational interpretation**: ≥20 of the
next 40 days wet (≥1 mm), not literal continuous rain. The literal reading
— rain on Jul 15 followed by rain on **each** of the next 40 days:

- Conditional (Jul 15 wet, n=24): **0 literal hits**
- Unconditional (all 76 years): **0 literal hits**

In 76 years of ERA5 at Winchester the literal event never occurred at all,
which is exactly why the frozen methodology declares its ≥20-of-40
relaxation. Both interpretations are shown so the relaxation is a stated
choice, not a hidden one.

## Methodology statement (Phase 2.2)

- The frozen 1/12 baseline for rank claims is a **uniform-chance
  reference**, never presented as predictive skill; the rank metric is
  season-adjusted by construction (months compete within the same year).
- The frozen 50% decision bar and 2× lift are **developer-defined
  thresholds**, declared as such in-app.
- Alternative computations above are versioned in this file and
  `sensitivity.json`; `app/verdicts.json` is untouched.
