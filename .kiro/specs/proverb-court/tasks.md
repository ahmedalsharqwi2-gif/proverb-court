# Proverb Court — Tasks (v0.1)

Each task is independently verifiable. "Verify" means a command or manual check that passes.
Requirements (R) and properties (P) are per `.kiro/specs/proverb-court/requirements.md`.

> **Superseded lines (note added 2026-12-01; the original text below is left unchanged as the historical Kiro output).**
> - T2 and its Verify line, and the T18 catalog check, say "5 proverbs / 5 claims". What shipped is **7 claims**: C1, C2, C3, C6, G1, UK1, UK2 (C6 is "not testable"). See `claims/*.json`.
> - T4's spot-check "1950-01-01 -> Coptic 1666/5/17" is **wrong**. The correct value is **1666/4/23**. Kiro flagged this in its own plan in session 3, during the calendar-engine work (see `KIRO_USAGE_LOG.md`).
> - T5-T9 are named "property" tests and T34 "Full PBT sweep". The shipped suites are **property-structured** (fixed, enumerated cases, some exhaustive over 27,759 dates); no random-input property-based test library was used. Seeded generative tests were added by hand later: `tests/generative.test.js`.
> - Phase 4 describes the first UI plan. The shipped interface was redesigned and completed by hand after the Kiro quota ran out (00:21 Dec 1), per `KIRO_USAGE_LOG.md`.


## Phase 0 — data and claims

### T1. Data README and provenance
Add `data/README.md` describing variables, units, source (Open-Meteo / ERA5), and date range (1950-01-01, n=27759).
Verify: `ls data/README.md` and file lists all 5 variables present in each `data/*.json`.
Maps: R12, R13.

### T2. Claim JSONs for all 5 proverbs
Create `claims/C1.json`, `C2.json`, `C3.json`, `C6.json`, `G1.json` following the §2 schema. Include `text_ar`, `text_en` (placeholder strings until Sanad's verified wording arrives, marked `wording_verified:false`), `source.citation`, `testability`, and for each an `interpretations[]` array with at least one interpretation per testable claim. C2 has both primary (gust-day count) and secondary (mean wind) interpretations, secondary labeled proxy.
Verify: `for f in claims/*.json; do jq -e '.id and .text_ar and .text_en and .source' $f; done` — all pass.
Maps: R1, R3, R7.

### T3. Claim schema validator
Create `claims/schema.json` (JSON Schema) and a small Node script `scripts/validate_claims.js` that checks each claim file against it and rejects missing Arabic or English strings.
Verify: `node scripts/validate_claims.js` exits 0 with all 5 claims valid; corrupting one field makes it exit 1.
Maps: P13, R3.

## Phase 1 — calendar engine

### T4. Coptic calendar core
Implement `engine/calendar.js`: `toCoptic`, `fromCoptic`, `isCopticLeap`, `copticMonthLength`, `copticMonthName` (ar/en), `gregDateToCopticYear`.
Verify: manual spot-checks (Coptic 1/1/1 = Julian 284-08-29; 1950-01-01 → Coptic 1666/5/17).
Maps: R11, P2.

### T5. Round-trip property test (P1)
`tests/calendar.test.js`: for every Gregorian date 1900-01-01..2099-12-31 (73,150 dates), `fromCoptic(toCoptic(d)) === d`.
Verify: `node --test tests/calendar.test.js` green.
Maps: P1, R11.

### T6. Month length property test (P2)
Same test file: for each Coptic year 1616..1816, months 1–12 have 30 days; month 13 has 6 days iff `year % 4 === 3`.
Verify: `node --test tests/calendar.test.js` green.
Maps: P2, R11.

### T7. Consecutive-day advance property (P3)
For each consecutive Gregorian day pair in 1950-2025, the Coptic date advances by 1 day or rolls month/year.
Verify: `node --test tests/calendar.test.js` green.
Maps: P3, R11.

### T8. Fixture differential (P5)
Generate `tests/fixtures/coptic_fixture.json` (27,759 rows: Gregorian → Coptic, from the exploratory Python converter, committed as a fixture). Add test asserting `toCoptic` agrees on every row.
Verify: `node --test tests/calendar.test.js` green; fixture file committed.
Maps: P5, R11.

### T9. Month window partition property (P4)
`tests/calendar.test.js`: for a complete Coptic year, `copticMonthWindows` returns 13 windows whose union is the year's days and which are pairwise disjoint.
Verify: `node --test tests/calendar.test.js` green.
Maps: P4, R3, R9.

## Phase 2 — metrics engine

### T10. Series loader
`engine/metrics.js`: `loadSeries(dataJson) → Series` with `get(isoDate, variable)`, and `checkCompleteness` implementing the 1%-missing gate (R10).
Verify: unit test on synthetic data with 0% and 2% missing; 2% case sets `ok:false`.
Maps: R10, P11.

### T11. Metric implementations
Implement `computeMetric` dispatch for `rank`, `count_days`, `delta`, and `conditional` aggregations, driven entirely by the interpretation object (no hard-coded thresholds).
Verify: unit tests on synthetic series with known outcomes (e.g., a year where target month is clearly extreme → hit; a tie year → no hit per P10).
Maps: R2, R7, P10.

### T12. Period blocks (R9)
Implement `computePeriodBlocks` returning 3 blocks of 25 Coptic years (1667–1691, 1692–1716, 1717–1741 A.M.) each with hit rate, n, Wilson interval, and an `overlap: bool` flag.
Verify: unit test: synthetic data with clearly different hit rates per block; overlap flag correctly true when intervals intersect.
Maps: R9, P9.

## Phase 3 — verdict engine

### T13. Wilson interval (P9)
Implement `wilson95(successes, n)` in `engine/verdicts.js`. Test: `0 <= lower <= p <= upper <= 1` over a grid of (s, n); width shrinks or stays equal as n grows at fixed rate.
Verify: `node --test tests/verdicts.test.js` green.
Maps: P9, R4.

### T14. Verdict rules (P7)
Implement `applyVerdictRules` + `chanceBaseline` (1/12 for rank-among-12, 1/2 for delta). Test: for each verdict key, a synthetic input produces exactly that key; verdict invariant to year ordering (shuffle input, same verdict).
Verify: `node --test tests/verdicts.test.js` green.
Maps: R4, R5, R7.

### T15. Monotonicity properties (P6, P8)
Tests: appending a hit year never lowers hit rate; appending a fail year never raises it; raising `threshold_gte` never increases hit count.
Verify: `node --test tests/metrics.test.js` green.
Maps: P6, P8, R8.

### T16. Not-testable guard (P12)
Test: a `not_testable` claim (C6) produces no numeric result fields when passed through `computeMetric`/render; the function returns a `null` result with `reason`.
Verify: `node --test tests/metrics.test.js` green.
Maps: R6, P12.

### T17. Bilingual verdict strings (P13)
`engine/verdicts.js` exports `formatVerdict(key, lang)` with the four fixed vocabulary strings plus their Arabic translations; test both languages return non-empty strings for all keys.
Verify: `node --test tests/verdicts.test.js` green.
Maps: R14, P13.

## Phase 4 — app shell and UI

### T18. HTML shell and catalog
`index.html` + `app/main.js`: render the catalog grouped by pack, with Arabic and English text and source citation per claim. C6 renders with `testability: not_testable` badge and no numeric fields.
Verify: open `index.html` via `python3 -m http.server`; catalog shows 5 claims in both languages.
Maps: R1, R6.

### T19. Router and place selection
`app/router.js`: hash routes `#/claim/<id>/place/<place>`; place selector with Cairo, Alexandria, Aswan, Winchester; switching place re-runs `computeMetric` with only that place's data.
Verify: navigate to `#/claim/C1/place/aswan`; engine reads only `data/aswan.json` (assert via network tab: exactly one data fetch).
Maps: R2, R15.

### T20. Interpretation list with definitions
`app/ui.js`: before any result, render every interpretation of a claim with its plain-language definition (`label_en` plus Arabic label), plus "proxy" label where applicable (C2 secondary).
Verify: claim page shows definitions and proxy label; no numbers visible before belief gate.
Maps: R3, R7.

### T21. Predict-before-reveal gate (R0)
Belief widget with [Believe] [Doubt] [Skip] buttons; verdict panel hidden until answered or skipped; answer stored in `sessionStorage`; after reveal, a banner states whether the data agreed with the user's bet.
Verify: fresh page load on a testable claim shows no verdict until a button is clicked; clicking "Believe" reveals verdict + agreement banner.
Maps: R0.

### T22. Verdict panel with stamp
`app/ui.js` + `app/style.css`: stamp visual (circular, colored by verdict, animated reveal), fixed vocabulary text, hit rate, n, chance baseline, Wilson interval, and attribution line (Open-Meteo + Copernicus ERA5) on every results screen.
Verify: verdict panel displays all five fields; exact verdict wording matches the fixed vocabulary; attribution visible.
Maps: R4, R5, R13, R17.

### T23. Adjustable definition sliders (R8)
Render sliders for `threshold_gte` and `top_k` where the interpretation declares them adjustable; on change, re-clone the interpretation object and re-run `computeMetric` synchronously, update the panel in place without a network call or page reload.
Verify: change threshold slider; verdict updates within one frame; network tab shows no new request.
Maps: R8.

### T24. Period blocks display
Render three period blocks with Coptic-year labels (e.g., "1667–1691 A.M."), hit rates, and intervals. If intervals overlap, suppress any trend language.
Verify: claim page shows 3 blocks; no trend text when `overlap: true`.
Maps: R9.

### T25. Completeness refusal
When `checkCompleteness` fails, show a message explaining why and no verdict.
Verify: unit test in `tests/metrics.test.js` for the refusal path (P11), plus manual check with a deliberately gapped data file loaded in a test harness.
Maps: R10, P11.

### T26. Bilingual UI (R14)
`app/i18n.js`: all UI strings in `{ar, en}`; language toggle button; `<html>` `dir` and `lang` switch live; all layout uses logical CSS properties.
Verify: toggle to Arabic; text switches to Arabic, direction becomes RTL, no layout breakage on claim and catalog pages.
Maps: R14, P13.

### T27. Shareable URL (R15)
On every change (claim, interpretation, place, slider, language), update the hash query string so the full state is encoded; on load, parse the hash and restore state.
Verify: set sliders, copy URL, open in fresh tab; state restored exactly.
Maps: R15.

### T28. Methodology page (R16)
`app/methodology.html` with all six sections (data source, resolution, verdict rules, disclosure, threshold log link, +2 offset caveat) and attribution.
Verify: page renders all sections; linked from every results screen.
Maps: R13, R16.

## Phase 5 — content, integration, deploy

### T29. Verified Arabic wording
Replace placeholder `text_ar`/`text_en` for C1, C2, C3, C6 with Sanad's cited variants; set `wording_verified:true`; add citations.
Verify: `node scripts/validate_claims.js` green; all 4 claims show `wording_verified: true`.
Maps: R1, P13.

### T30. Attribution wording
Fetch exact attribution wording from open-meteo.com licence page and hard-code it in `app/ui.js` (attribution line) and `app/methodology.html`.
Verify: grep shows identical strings in both places; matches the licence page.
Maps: R13.

### T31. METHODOLOGY.md and README
Create both: methodology page links to `METHODOLOGY.md` for the threshold change log; README includes pre-existing analysis disclosure, run instructions, and data build steps.
Verify: `ls METHODOLOGY.md README.md`; README contains the disclosure sentence.
Maps: R16, steering 7.

### T32. GitHub Actions CI
`.github/workflows/ci.yml`: on push, `npm test` (which runs `node --test tests/*.test.js`).
Verify: push to a branch; CI check runs green.
Maps: (process requirement, no R).

### T33. GitHub Pages deploy
Enable Pages from `main`; verify site serves at the Pages URL, claim page works, and no network calls to weather APIs.
Verify: open deployed site; DevTools network tab shows only static JSON fetches.
Maps: R12.

### T34. Full PBT sweep
Run `node --test` and confirm P1–P13 all covered by at least one green test (map listed in each task's "Maps" line).
Verify: `npm test` exits 0; every P-id appears in at least one test name or assertion comment.
Maps: P1–P13.
