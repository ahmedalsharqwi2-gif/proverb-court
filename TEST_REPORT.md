# Test report

Date: 2026-12-01. Branch `dev/spec-final`, deployed to `main`.

## Unit and consistency tests

Command: `node --test tests/*.test.js`
Result: **213 tests, 23 suites, 213 pass, 0 fail, 0 skipped** (about 3.5 s).

| Area | File | What it checks |
|---|---|---|
| Verdict rules and vocabulary | verdicts.test.js | four-label vocabulary, interval and rule-based verdicts, insufficient-data gate |
| Intervals | intervals.test.js, student_t.test.js | Wilson, Newcombe, Welch, Student t values |
| Metrics | metrics.test.js, uk_metrics.test.js | rank, count, delta, conditional, tercile and share metrics |
| Published results | claims_consistency.test.js | every stored verdict re-derived from the claims' published rules and the shipped statistics |
| Integrity | phase1_integrity.test.js, generative.test.js | provenance, manifest checks, generated cases (property-structured, not a property-based framework) |
| Science Lab | lab.test.js | lab engine, lock tags, exploratory output |
| Explorer, drilldown, comparison | explorer.test.js, drill.test.js, compare.test.js, explore_params.test.js | per-year data, drilldown strings, geo comparison statistics and text |
| Calendar | calendar.test.js | Coptic date computation, month ranges, leap years, cultural-note limits |
| Challenge | challenge.test.js | match and uncertainty notes, rule family, class case subset |
| Cards | sharecard.test.js | card scenes, copy and layout |
| Language | i18n_purity.test.js | EN has no Arabic, AR has no Latin except ERA5, Open-Meteo, CC BY 4.0 |
| Android layout | android_review.test.js | small-screen layout rules |

Independent check: `python3 validation/validate.py` reproduces 16 of 16 stored entries without importing the JavaScript engine.

## Browser tests (Playwright, Chrome)

Scripts live in `e2e/audits/`. They need Playwright and axe-core and a local server (`python3 -m http.server 8123` in the repo root), or `BASE` pointed at the live site. They are not part of CI.

| Script | Covers |
|---|---|
| audit.mjs | layout overflow and axe at widths 320 to 1440, EN and AR |
| lab-audit.mjs | Science Lab flow |
| drill-audit.mjs | year drilldown |
| geo-audit.mjs | geographic comparison |
| cal-audit.mjs | Coptic calendar, EN and AR at 390 and 1280 |
| ch-audit.mjs | Belief Challenge full 7-case run, persistence |
| cl-audit.mjs | Classroom mode, class link, student run, print PDFs |
| net2.mjs | list of hosts requested and any non-GET request |
| perf.mjs | load measurements |

Latest results: axe 0 violations, no horizontal overflow, no console errors on the audited screens.

## Not tested

- Safari, Firefox and real phones. Only Chrome and its mobile emulation were used.
- Screen readers by hand.
- The Kiro save hook firing inside Kiro.
- PNG card pixel checks by script (needs OpenCV). The 60 cards were checked by eye.
