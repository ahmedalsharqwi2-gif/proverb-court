# Phase 1 — Comprehensive Audit

**Status: historical record, superseded by RELEASE_READINESS.md.**

**Date:** 2026-12-01
**Baseline:** `main` @ 4967aef (Muse design system shipped and approved),
work continues on branch `dev/final-upgrade`.
**App:** https://ahmedalsharqwi2-gif.github.io/proverb-court/app/
**Test baseline:** 121 tests green → 131 after this phase
(`node --test 'tests/*.test.js'`). CI: tests + verdict reproducibility.

## Baseline inventory (exists — do not duplicate)

- 7 proverb claims, 16 verdict entries (15 numeric + C6 catalog-only),
  frozen verdicts with Wilson/Newcombe/Welch intervals and 25-year
  period blocks.
- Predict-before-reveal bet gate (mandatory, approved), stamp verdict
  animation, called-it chip, auto-scroll.
- Bilingual EN/AR-RTL with strict language purity (Eastern Arabic digits
  in AR; citations translated per mode) enforced by
  `tests/i18n_purity.test.js`.
- Source accordion per claim with cited wording variant; Arabic citations
  for all 7 claims.
- Exploratory threshold playground, methodology page, honest-criteria
  framing (our declared 50% bar + 2× lift), ERA5 reanalysis caveat on
  every verdict.
- Kiro docs: root `/.kiro` specs committed; KIRO_USAGE_LOG.md with 14
  genuine sessions (quota exhausted 2026-12-01 00:21; later work by hand,
  logged as such).

## Findings

| # | Severity | Finding | Evidence | Fix |
|---|---|---|---|---|
| A1 | **High (scientific)** | Student-t helpers broken: `_logGamma` missing `/z` divisor; `_betacf` even-step denominator used `qap` not `qam`; convergence test wrong. t₀.₉₇₅(30) computed as 2.3726 vs true 2.0423 → UK1 Welch interval too wide. | Independent reimplementation (`validation/validate.py`) flagged UK1 bounds; JS `t975` reproduced wrong values directly. | Fixed in `engine/student_t.js`; `app/verdicts.json` regenerated (only UK1 `welch_lower/upper` changed; **no verdict key changed**); regression tests `tests/student_t.test.js`; disclosure in SCIENTIFIC_VALIDATION.md. |
| A2 | Low | G1's frozen entry omits the `kind` field that UK1/UK2 entries carry. | `validation/report.json` diff. | Cosmetic; validator treats `kind` as informational. Optional tidy-up. |
| A3 | Low (dev-experience) | `node --test tests/` fails on the fixtures dir; the working invocation is the glob `node --test 'tests/*.test.js'`. | Reproduced locally. | Document; CI already uses the glob. |
| A4 | Info | UK1 trigger group is 4/76 years (Welch df ≈ 3.8) and G1's conditional n = 24 — wide intervals are inherent, not defects. | validator output. | Stated in-app and in SCIENTIFIC_VALIDATION.md limitations. |
| A5 | Pending | Real-device mobile sweep (Android Chrome, 360 px) and full a11y pass pending — delegated to Sanad with a checklist; desktop/responsive self-check in Phase 4. | This document. | Phase 4. |

## Existing-feature mapping for the brief (improve, don't rebuild)

| Brief request | Status |
|---|---|
| Predict-before-reveal / belief challenge | Exists (bet gate). P1 "challenge mode" extends it. |
| Exploratory thresholds | Exists (playground). |
| Methodology + honesty | Exists (methodology page, per-verdict caveats). |
| Independent validation | **Done this phase** (validation/validate.py). |
| Geographic comparison, evidence explorer, shareable verdict cards, classroom mode | Do not exist — P1/P2 build items. |
