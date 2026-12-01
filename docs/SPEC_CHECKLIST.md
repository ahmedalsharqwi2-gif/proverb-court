# Final-release spec checklist (live tracker)

Source: Ahmed's "Final Excellence, Innovation & Competition Release" spec (received 2026-12-01).
Statuses: VERIFIED COMPLETE / IMPLEMENTED BUT NOT VERIFIED / PARTIALLY COMPLETE / BLOCKED / NOT STARTED.
Nothing is VERIFIED COMPLETE without evidence named in the Evidence column. Updated at each commit.
Branch: dev/spec-final (baseline tag baseline-4bae099). Deadline verified: 2026-12-04 14:00 PT = 2026-12-05 00:00 Cairo.

| # | Item | Status | Evidence / note |
|---|------|--------|-----------------|
| 0.1 | Inspect recent commits and branches | VERIFIED COMPLETE | main and dev/final-upgrade at 4bae099, 60 commits |
| 0.2 | Read existing specs, methodology, validation, provenance, submission, design docs | PARTIALLY COMPLETE | METHODOLOGY, DATA_PROVENANCE read; others re-read in Phase 18 pass |
| 0.3 | Run complete test suite | VERIFIED COMPLETE | 157/157 on baseline, 162/162 after Phase 1 |
| 0.4 | Run independent Python validation | VERIFIED COMPLETE | 16/16 entries reproduced |
| 0.5 | Recompute all verdicts | NOT STARTED | run scripts/compute_verdicts.mjs and diff app/verdicts.json |
| 0.6 | Inspect deployed app in a real browser | NOT STARTED | |
| 0.7 | Desktop and mobile screenshots | NOT STARTED | |
| 0.8 | Test every existing interaction | NOT STARTED | |
| 0.9 | Identify incomplete features and regressions | NOT STARTED | |
| 0.10 | Dedicated branch + recoverable baseline | VERIFIED COMPLETE | tag baseline-4bae099, branch dev/spec-final pushed |
| 1.1 | Independent validation incl. SciPy/R cross-check | PARTIALLY COMPLETE | t, Welch, Wilson vs SciPy (validation/supplementary.json). Still to list: tie handling, units, wind direction, period blocks |
| 1.2 | Better baselines (seasonal/out-of-sample) | PARTIALLY COMPLETE | leave-one-out climatology for C1/C2 (METHODOLOGY). Not yet for C3, G1, UK1, UK2; not yet in the app UI |
| 1.3 | Dependence, overlap, small sample, multiple comparisons, sensitivity, leakage | PARTIALLY COMPLETE | G1 disjoint, autocorrelation, block bootstrap, Bonferroni note done. Threshold sensitivity exists in validation/SENSITIVITY.md; leakage review to write |
| 1.4 | Honest hypothesis provenance preserved everywhere | PARTIALLY COMPLETE | grep over README, SUBMISSION, METHODOLOGY, KIRO_CONTRIBUTION, DEMO_STORYBOARD, app strings: blind (C3,G1,UK1,UK2) vs pinned (C1,C2) consistent; SUBMISSION "Pre-registration" line corrected; in-app rule-history row added. Devpost text and v4 demo still to re-check |
| 1.5 | Verdict interpretation: what tested, what it does not prove, inconclusive != false | IMPLEMENTED BUT NOT VERIFIED | in-app panel EN/AR (app/reading.js), screenshots checked, axe clean on it; AR wording awaiting native review via Sanad |
| 1.6 | Data provenance, checksums, manifest, refetch gap | PARTIALLY COMPLETE | MANIFEST.json + test done; Aswan refetch gap cannot be closed (disclosed) so BLOCKED for that sub-point |
| 2.1-2.5 | Science Lab (builder, live preview EN/AR, workflow, output, save/share/export) | IMPLEMENTED, VERIFIED IN BROWSER (EN/AR, 390 and 1280 px, axe 0, no console errors). PARTIAL on variables: wind direction not exposed (London only). | engine/lab.js, app/lab.js, 13 engine tests; e2e/lab-audit.mjs; screenshots e2e/shots/lab-*. Lock is local, not pre-registration. Web Worker not used: compute measured at ~tens of ms. |
| 3.1-3.4 | Interactive Coptic Calendar | IMPLEMENTED, VERIFIED (content is a first cut) | Calendar screen: 13 month tiles with Gregorian ranges computed from the chosen Coptic year (engine/calendar.js; matches the 1900-2099 ranges in the notes), today highlighted, year stepper, per-month panel with documented/press-labelled sayings, source, reconstructed-script flag, season, link to the cases for Baba, Touba, Amshir. Month 13 states that no saying was found. Not included: crop lists, etymologies, month foods, press folk etymologies (deliberately kept out). |
| 4.1-4.4 | Belief Challenge | NOT STARTED | |
| 5 | Evidence Explorer upgrade | PARTIALLY COMPLETE. Done: click/tap a year, supporting/opposing filter, year table as accessible alternative, year-level CSV, ranking and the 12 months of the selected year for Touba (C1-a) and Amshir (C2-a) (computed by the Lab engine, tests prove the mapping reproduces the frozen hit years in 3 cities), recorded per-year flags for G1/UK1/UK2/C3/C2-b, tie and exclusion explanations. Not done: raw daily values for conditional UK claims, trigger and outcome windows shown as dated windows, missing-data reasons beyond 'more than 1% missing days', C2-b month comparison (Lab rank does not reproduce its frozen hit years in Alexandria). | app/drill.js, app/explorer.js, tests/drill.test.js (+3), e2e/drill-audit.mjs: EN/AR x 390/1280 on C1, C2, G1, UK2: 0 console errors, axe 0. Nested-interactive on the year strip fixed (role=group). Heading order fixed (h1 proverb, h2 sections). |
| 6 | Geographic comparison refinement | IMPLEMENTED, VERIFIED ON LOCAL BUILD | Same 0-100% scale for all bars; 95% interval, chance rate, observed-minus-chance (descriptive, no significance test), n per city; schematic lat/lon dot map (no basemap, never mirrored in AR), coloured by the engine verdict; method caveat and no-causal-explanation note; nav between case, Explorer, Lab. Only places with a computed verdict appear; unavailable cities are not compared. Axe 0, EN/AR, 390/1280. Gap: no Leaflet/real basemap (deliberate, no paid map). |
| 7 | PNG verdict cards 1080x1080 and 1080x1920 EN/AR | NOT STARTED | SVG + QR already shipped |
| 8.1-8.5 | Visual design, homepage, courtroom flow, motion, mobile widths 320-1440 | NOT STARTED | |
| 9 | Arabic/English language excellence | NOT STARTED | existing i18n purity test passes |
| 10 | Accessibility (WCAG 2.2 AA target) | NOT STARTED | |
| 11 | Classroom mode / printable activity | NOT STARTED | |
| 12 | COMPETITIVE_ANALYSIS.md, PRODUCT_ROADMAP.md | NOT STARTED | |
| 13 | Performance, reliability, security | NOT STARTED | |
| 14 | Kiro integration and evidence, hook check | PARTIALLY COMPLETE | hook file read: runs node --test on save of engine/app/claims/tests files. Not yet verified to fire in Kiro (no Kiro IDE here) |
| 15 | Comprehensive release testing + Playwright e2e | NOT STARTED | |
| 16 | Competition compliance | PARTIALLY COMPLETE | rules read live 2026-12-01: deadline, license, /.kiro, public repo, video <3 min, new-project window OK. Kiro-use write-up and Frankenstein statement still to write |
| 17 | Demo video v4 | NOT STARTED | v3 (2:16.6) is the fallback |
| 18 | Submission package (16 documents) | NOT STARTED | |
