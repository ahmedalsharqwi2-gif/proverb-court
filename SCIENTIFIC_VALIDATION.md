# Independent Scientific Validation

**Date:** 2026-12-01
**Validator:** `validation/validate.py` — a from-scratch Python 3 (stdlib only,
no scipy) reimplementation of the entire verdict pipeline, written directly
from the documented statistical definitions rather than translated from the
JavaScript. Reference: `validation/report.json` (machine-readable diff).

## Result

**All 16 frozen verdict entries reproduce exactly** (relative tolerance 1e-9)
against the corrected pipeline. Every verdict key is unchanged.

| Entry | Verdict | Status |
|---|---|---|
| C1/C1-a × cairo, alexandria, aswan | supported ×3 | reproduced |
| C2/C2-a × 3 places | not_supported ×3 | reproduced |
| C2/C2-b × 3 places | not_supported ×3 | reproduced |
| C3/C3-a × 3 places | supported ×3 | reproduced |
| C6 | not_testable | reproduced |
| G1/G1-a winchester | inconclusive | reproduced |
| UK1/UK1-a london | inconclusive | reproduced (see correction below) |
| UK2/UK2-a london | inconclusive | reproduced |

## What was independently re-derived

- **Coptic ↔ Gregorian calendar.** Own Julian Day Number code (Fliegel &
  Van Flandern forward, Richards inverse), epoch JDN 1825030. Self-checked
  against documented anchors (1742/1/1 A.M. = 2025-09-11; 1666/1/1 =
  1949-09-11; 1667/1/1 = 1950-09-11) plus a full-year round-trip.
- **All metric kinds.** Strict top-k ranking with the tie-group rule (rank,
  count_days + rank), month-over-month delta (C3), conditional probability
  (G1: wet Jul 15 → ≥20 wet days in the next 40), conditional share
  (UK1: Candlemas wind sector 45–135°, 89-day window share), tercile
  conditional (UK2: March storminess z-score composite, lower/upper tercile
  membership with inclusive extreme boundaries).
- **All intervals.** Wilson score 95% (Wilson 1927), Newcombe method 10 for
  the difference of proportions, Welch two-sample t interval with
  Welch–Satterthwaite degrees of freedom. Student-t CDF/quantiles via own
  Lanczos log-gamma + continued-fraction regularized incomplete beta.
- **The R10 missing-data gate** (>1% missing inside an evaluated window
  skips that year), the frozen decision rules (supported_min / partial_min /
  min_lift_over_chance), the interval-only classification, and the three
  25-year period blocks per Coptic claim.
- **Dataset coverage.** cairo / alexandria / aswan / winchester / london:
  27,759 daily values per variable, 1950-01-01 → 2025-12-31 (ERA5,
  0.25° grid).

## One real defect found and corrected

The independent run flagged exactly one numeric mismatch: **UK1's Welch
interval bounds**. Root cause was three defects in the JavaScript
statistics helpers (then in `scripts/compute_verdicts.mjs`, now extracted
to `engine/student_t.js`):

1. `_logGamma` dropped the `/ z` divisor from the Lanczos series return
   (Numerical Recipes `gammln` divides `ser` by the original argument).
   Every log-gamma was off by `+ln(z)`.
2. `_betacf` used `(qap + m2)` in the even-step denominator where the
   Numerical Recipes form is `(qam + m2)` (`qam` was declared and unused).
3. `_betacf`'s convergence test compared `h*c` to 1 instead of the last
   multiplier `del = d*c` (harmless, but wrong).

Effect: t quantiles were inflated — t₀.₉₇₅(30) evaluated to 2.3726 instead
of the published 2.0423 — so UK1's 95% Welch interval was **too wide**:

| Field | Frozen (before) | Corrected |
|---|---|---|
| welch_lower | −0.09796 | **−0.06562** |
| welch_upper | 0.14259 | **0.11025** |

The point estimate, group means, degrees of freedom (3.769), and the
**verdict key (inconclusive) are unchanged** — the interval contains zero
under both computations, so no frozen verdict flipped. The correction makes
the displayed interval more accurate, not more favorable.

The corrected helpers are pinned by `tests/student_t.test.js` against
published Student-t quantiles (df = 1, 2, 4, 10, 30, 1000) so this class
of bug cannot regress.

## Method notes

- Tolerance: absolute 1e-12 or relative 1e-9 per field, whichever is larger.
- The validator recomputes from `data/*.json` + `claims/*.json` only; it
  never imports the JavaScript engine.
- Frozen-verdict policy kept: verdicts were not altered to reach this
  result. The single corrected quantity is disclosed above with before and
  after values.
- Reproduce: `python3 validation/validate.py` (exit 0 = full match),
  `node scripts/compute_verdicts.mjs` (regenerates `app/verdicts.json`),
  `node --test 'tests/*.test.js'` (190 tests as of 2026-12-01).

## Known limitations (unchanged, by design)

- Verdicts are associational, not causal; ERA5 is a reanalysis, not direct
  observation (stated in-app on every verdict).
- G1's conditional sample is small (24 wet St Swithin's Days in 76 years);
  its interval is correspondingly wide.
- UK1's trigger group is 4 of 76 years (Welch df ≈ 3.8); the interval is
  wide for that reason, not because of any defect.
