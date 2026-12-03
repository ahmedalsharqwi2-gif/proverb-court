# Test report

Date: 2026-12-04 (counts re-run on `main` at a019574; earlier versions of this file said 230). Deployed from `main`.

## Unit and consistency tests

Command: `node --test tests/*.test.js`
Result: **273 tests, 29 suites, 273 pass, 0 fail, 0 skipped**.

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
| Bet gate | betgate.test.js | regression: no verdict text, takeaway or Atlas pill renders before the bet |
| France | fr.test.js, france.test.js | FR-01/FR-03 engine (computus, thresholds) against the frozen definitions; the France screen equals a fresh engine run |
| Science Lab edge cases | lab_edge.test.js | impossible or ambiguous configurations rejected before running |
| Places | locations.test.js | location registry in sync with the data files, coordinates and manifest |
| Android layout | android_review.test.js | small-screen layout rules |
| Small-screen and routing | france_mobile_css.test.js, route.test.js, tour.test.js | France stats block CSS guard (static text check, no browser), hash routing, guided tour steps |
| Property-style checks | properties.test.js, verdict_table_property.test.js, numbers_consistency.test.js | seeded property tests (no external library), published verdict table versus the live engine, headline numbers (76 years, 75 Coptic years, 9 sayings) agree across app and docs |

Independent check: `python3 validation/validate.py` reproduces 16 of 16 stored entries without importing the JavaScript engine.

## Browser tests (Playwright: Chrome and Firefox)

Browsers actually tested: Chrome (Chromium) and Firefox, both run here with Playwright. The Firefox sweep (ff-smoke.mjs) loaded all 11 screens (home/cases list, C3 and C1 case detail, Science Lab, Calendar, Belief Challenge, Classroom, France, Atlas list, map and city views) in EN and AR at 390 and 1280 px: 44/44 views with no console errors, no page errors and no horizontal overflow.

Safari (WebKit) was NOT tested: the sandbox cannot install its required system libraries (libgtk-4, libevent-2.1, gstreamer codec parsers, libavif). Safari support is assumed from standard CSS/JS only, not verified.

Scripts live in `e2e/audits/`. They need Playwright and axe-core and a local server (`python3 -m http.server 8123` in the repo root), or `BASE` pointed at the live site. They are not part of CI.

| Script | Covers |
|---|---|
| audit.mjs | layout overflow and axe at widths 320 to 1440, EN and AR |
| lab-audit.mjs | Science Lab flow |
| drill-audit.mjs | year drilldown |
| geo-audit.mjs | geographic comparison |
| cal-audit.mjs | Coptic calendar, EN and AR at 390 and 1280 |
| fr-audit.mjs | France page (FR-01, FR-03), EN and AR |
| atlas-audit.mjs | Atlas list, map and city profiles, EN and AR at 390 and 1280 |
| ff-smoke.mjs | Firefox sweep: all 11 screens, EN and AR at 390 and 1280 |
| ch-audit.mjs | Belief Challenge full 7-case run, persistence |
| cl-audit.mjs | Classroom mode, class link, student run, print PDFs |
| net2.mjs | list of hosts requested and any non-GET request |
| perf.mjs | load measurements |

Latest results: axe 0 violations, no horizontal overflow, no console errors on the audited screens.

## Not tested

- Safari (WebKit): cannot run in this sandbox (missing system libraries). Firefox was tested; Chrome was tested; Safari was not.
- Real phones: only desktop browsers and mobile viewport emulation were used.
- Screen readers by hand.
- The Kiro save hook firing inside Kiro.
- PNG card pixel checks by script (needs OpenCV). The 60 cards were checked by eye.
