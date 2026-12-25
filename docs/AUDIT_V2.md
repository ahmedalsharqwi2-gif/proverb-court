# AUDIT V2: data integrity, re-derivation and property tests

Date: 2026-12-02. Branch `kiro/kiroween-audit`. Scope: Egyptian places (Alexandria and Aswan in depth, Cairo as a control), the frozen `data/*.json` files, `claims/`, `engine/`, `app/`. No frozen data file, claim file, `app/verdicts.json` or `app/yearly.json` was changed (`git diff --stat main -- data claims app/verdicts.json app/yearly.json` prints nothing).

## Summary of findings

| # | Finding | Severity | Status |
|---|---|---|---|
| F1 | All 12 stored Egyptian verdicts (C1, C2-a, C2-b, C3 x Cairo, Alexandria, Aswan) re-derive exactly from the frozen data with independent code: hit counts, Wilson intervals, verdict keys | none | verified |
| F2 | Place ids, coordinates, timezones, coverage and manifest metadata agree across `data/*.json`, `data/locations.json`, `engine/locations.js` (map), the Lab place list and the verdict/yearly keys, for all 13 places | none | verified |
| F3 | The per-year hit lists behind the strip charts (`app/yearly.json`) equal the independently derived hit years for all 12 Egyptian entries, and equal the verdict counts | none | verified |
| F4 | Engine bug: a rank or gale-day year could become a hit because another ranked month was missing (a missing month was ignored, so the target could win by default). Reproduced: blanking the winning rival month turned 3 of 72 non-hit Cairo C2-b years into hits. The frozen data has no missing values, so no published verdict was affected | medium, latent | fixed in `engine/metrics.js`; covered by property tests |
| F5 | The Aswan mean-wind limitation was in `DATA_PROVENANCE.md` only. Nothing in the app told a reader | medium | fixed: note under the Aswan C2-b result in the Evidence Explorer (EN and AR) and under the home verdict table; plain statement added to `DATA_PROVENANCE.md` |
| F6 | `DATA_PROVENANCE.md` said "all five files" and tabulated five places. The manifest has 13 files | low | fixed in the manifest paragraph; the table still lists the original five, with a sentence pointing to `data/locations.json` for the other eight |
| F7 | Ranking scope: the C1 text says "among all 12 regular months", but `claims/C1.json` and C2-a use the default 13-month scope (the 5 or 6 intercalary days take part). Hit counts are identical under both scopes in all three cities. C2-b pins 12 and differs by scope (Alexandria 14 with 12 months, 12 with 13) | low | documented; code aligned in "Review follow-up" below |
| F8 | `n` in `computeMetric` counts every tested year, including years skipped for incomplete target data. A skipped year is a non-hit in the denominator rather than dropped. Conservative, and it has no effect today (zero missing values) | low | documented |
| F9 | `app/verdicts.json` field meaning differs by claim: for G1 `lower`/`upper` are the interval of a rate difference (can be negative), and `hitYears` is a count there but a list in `computeMetric` output; UK1 stores `hitYears` 0 of n 76 with a Welch interval | low | documented; property test restricts rate checks to the 12 rate-type entries |
| F10 | Six entries have `verdict_key` different from `interval_verdict_key` (all C2): the Wilson interval clears or straddles the 1/12 chance rate, while the frozen 50% bar says not supported. The stamp follows `verdict_key` (pinned by an existing test). This matches METHODOLOGY and is not an error | info | documented |
| F11 | Winchester has one day with mean wind above gust (1963-02-22, wind 11.4, gust 10.8 km/h). No other file has any. Winchester wind is used by UK2 only as a secondary place, so no published verdict is touched | info | documented, data not changed |
| F12 | `sun` is in hours in the five original files and seconds in the eight later files (London included). Unused by every verdict; the manifest unit field says "s" where applicable | info | documented |
| F13 | Counts in `README.md` said 230 tests; it is now 250 | trivial | fixed in README |

## Not verified

- The Aswan refetch results quoted in `DATA_PROVENANCE.md` (tmin/tmax about 0.77 C lower, mean wind different, gust and precipitation identical). Audit v2 made no request to Open-Meteo, so none of that was reproduced here. The statement that constant shifts cannot change C1/C3 rankings is a property of the ranking rule, shown by the code, not a measurement.
- Whether the frozen Aswan mean wind is "right". No external station or second reanalysis was consulted. The C2-b Aswan result (2/75) is exactly as unverifiable as before. Wind values are plausible in range (6.9 to 49.1 km/h, mean 20.56) but Aswan's mean wind is higher than Cairo's (17.98) and its gust-to-wind ratio (1.69) is lower than Cairo's (1.99) or Alexandria's (2.17); that is a pattern worth a second source, not a proof of error.
- The Coptic calendar start rule used by the independent code (1 Thout = 11 September of Gregorian year Y+283, or 12 September when Y+284 is a Gregorian leap year) agrees with `engine/calendar.js` on every year tested. It was not checked against a third source.
- The new Aswan note was checked by syntax check, by the existing i18n purity test (no Latin letters or digits in the Arabic string) and the full test suite. It was not looked at in a browser.
- FR-01/FR-03 (France), G1, UK1, UK2 and the supplementary baselines were not re-derived. Alexandria and Aswan were the audit target; Cairo was run as a control. The existing SciPy cross-checks in `validation/` were not re-run.
- Pre-registration order (METHODOLOGY says it cannot be proven from history). Not testable here.

## What was run, with exact output

### 1. Baseline before any change (on `main`)

```
$ node --test tests/*.test.js     # on main
# tests 230
# pass 230
# fail 0
```

### 2. Independent re-derivation of verdicts (F1)

`validation/audit_v2.py` uses only the Python standard library, does not import or port `engine/*.js`, and builds Coptic months from `datetime` dates. It reads frozen data and compares to `app/verdicts.json`.

```
$ python3 validation/audit_v2.py alexandria aswan cairo
OK   C1/C1-a/alexandria       derived 50/75 [55.4,76.3] supported      stored 50/75 [55.4,76.3] supported skipped=0 | alt scope 12: 50/75
OK   C2/C2-a/alexandria       derived 11/75 [8.4,24.4] not_supported  stored 11/75 [8.4,24.4] not_supported skipped=0 | alt scope 12: 11/75
OK   C2/C2-b/alexandria       derived 14/75 [11.5,28.9] not_supported  stored 14/75 [11.5,28.9] not_supported skipped=0 | alt scope 13: 12/75
OK   C3/C3-a/alexandria       derived 75/75 [95.1,100.0] supported      stored 75/75 [95.1,100.0] supported skipped=0
OK   C1/C1-a/aswan            derived 47/75 [51.4,72.7] supported      stored 47/75 [51.4,72.7] supported skipped=0 | alt scope 12: 47/75
OK   C2/C2-a/aswan            derived 2/75 [0.7,9.2] not_supported  stored 2/75 [0.7,9.2] not_supported skipped=0 | alt scope 12: 2/75
OK   C2/C2-b/aswan            derived 2/75 [0.7,9.2] not_supported  stored 2/75 [0.7,9.2] not_supported skipped=0 | alt scope 13: 2/75
OK   C3/C3-a/aswan            derived 75/75 [95.1,100.0] supported      stored 75/75 [95.1,100.0] supported skipped=0
OK   C1/C1-a/cairo            derived 53/75 [59.6,79.8] supported      stored 53/75 [59.6,79.8] supported skipped=0 | alt scope 12: 53/75
OK   C2/C2-a/cairo            derived 13/75 [10.4,27.4] not_supported  stored 13/75 [10.4,27.4] not_supported skipped=0 | alt scope 12: 13/75
OK   C2/C2-b/cairo            derived 3/75 [1.4,11.1] not_supported  stored 3/75 [1.4,11.1] not_supported skipped=0 | alt scope 13: 3/75
OK   C3/C3-a/cairo            derived 75/75 [95.1,100.0] supported      stored 75/75 [95.1,100.0] supported skipped=0
MISMATCHES: 0
```

`skipped=0` means all 75 Coptic years 1667 to 1741 (1 Thout 1667 = 1950-09-11 through the last day of 1741 = 2025-09-10) lie inside the data record. "alt scope" is the same claim ranked over the other month scope (F7).

### 3. Places, coordinates, coverage and keys (F2)

```
$ node validation/audit_v2_places.mjs
ok   cairo            30   31.25 1950-01-01..2025-12-31 n=27759
ok   alexandria       31      30 1950-01-01..2025-12-31 n=27759
ok   aswan            24      33 1950-01-01..2025-12-31 n=27759
ok   winchester       51   -1.25 1950-01-01..2025-12-31 n=27759
ok   london         51.5   -0.25 1950-01-01..2025-12-31 n=27759
ok   tanta         30.75      31 1950-01-01..2025-12-31 n=27759
ok   paris         48.75    2.25 1950-01-01..2025-12-31 n=27759
ok   tokyo         35.75  139.75 1950-01-01..2025-12-31 n=27759
ok   new_delhi      28.5   77.25 1950-01-01..2025-12-31 n=27759
ok   new_york      40.75     -74 1950-01-01..2025-12-31 n=27759
ok   sydney       -33.75  151.25 1950-01-01..2025-12-31 n=27759
ok   casablanca     33.5    -7.5 1950-01-01..2025-12-31 n=27759
ok   cape_town       -34    18.5 1950-01-01..2025-12-31 n=27759
verdict keys 16, yearly keys 15, locations 13, manifest files 13
PROBLEMS: 0
```

Each line checked: file `place` equals id; lat, lon, tz equal `data/locations.json`/`engine/locations.js`; manifest metadata equals; coverage start and computed end equal; latitude and longitude in range and on the 0.25 degree grid; the Lab place list contains the id. The last lines check every `verdicts.json` and `yearly.json` key names a known place.

### 4. File-level integrity (F3, F11, F12)

Run inline in Python over `data/*.json` (SHA-256 against `data/MANIFEST.json`, array lengths, nulls, derived end date, `tmin <= tmax`, `wind <= gust`, `precip >= 0`, `date` array against start + index for the eight files that carry one). Result: all 13 SHA-256 values match the manifest; every variable has 27,759 values; 0 nulls and 0 non-numeric entries; end date 2025-12-31 for all; `tmin > tmax` on 0 days; `precip < 0` on 0 days; `wind > gust` on 1 day (Winchester, see below); date arrays 0 mismatches.

```
winchester wind>gust on 1963-02-22 wind 11.4 gust 10.8
```

Yearly hit lists against independent derivation (inline run): all 12 Egyptian entries `same set True`, with 75 years 1667 to 1741 each, and hit counts equal to the verdict counts (C1: 53/50/47, C2-a: 13/11/2, C2-b: 3/14/2, C3: 75/75/75 for Cairo/Alexandria/Aswan).

Interval versus frozen-bar disagreements (F10), from `app/verdicts.json`:

```
verdict_key != interval_verdict_key: C2/C2-a/cairo not_supported vs supported
verdict_key != interval_verdict_key: C2/C2-a/alexandria not_supported vs supported
verdict_key != interval_verdict_key: C2/C2-a/aswan not_supported vs inconclusive
verdict_key != interval_verdict_key: C2/C2-b/cairo not_supported vs inconclusive
verdict_key != interval_verdict_key: C2/C2-b/alexandria not_supported vs supported
verdict_key != interval_verdict_key: C2/C2-b/aswan not_supported vs inconclusive
```

### 5. Missing-data probe that led to F4

Before the fix, blanking the winning rival month (all days set to null) in each non-hit Cairo C2-b year:

```
{ tested: 72, hitsCreatedByBlankingRivalMonth: 3 }
```

After the fix in `engine/metrics.js` such years are never hits. The new property test `blanking a rival month never creates a hit in a rank or gale-day claim` and `scattered missing days only ever remove hits from rank and gale-day claims` fail on the original engine (checked by stashing the fix: 18 pass, 2 fail) and pass on the fixed one.

### 6. Property tests (`tests/properties.test.js`)

Only `node:test`, `node:assert` and a seeded mulberry32 generator (seed 20261202 plus a fixed offset per property; a failing assertion prints the iteration and seed). 20 tests in 6 suites:

```
$ node --test tests/properties.test.js
# Subtest: P1/P2 rates and Wilson intervals
    ok 1 - for random (k, n) the interval is ordered, inside [0,1], and contains k/n
    ok 2 - the extremes k=0 and k=n still give a non-degenerate, bounded interval
    ok 3 - rejects impossible counts instead of returning an interval
    ok 4 - verdict statistics from real metric output keep rate and interval ordered
ok 1 - P1/P2 rates and Wilson intervals
# Subtest: P3 hit counts versus tested years
    ok 1 - hits are distinct tested years, at most n, with hitRate = hits / n
    ok 2 - holds for random sub-ranges of years, including a single year
ok 2 - P3 hit counts versus tested years
# Subtest: P4 determinism
    ok 1 - the same input gives the identical metric and verdict, also from a deep copy
    ok 2 - the set of hit years does not depend on the order years are supplied
    ok 3 - the rule functions are pure: repeated calls agree
ok 3 - P4 determinism
# Subtest: P5 monotonicity under tightening rules
    ok 1 - raising supported_min, partial_min or min_lift never upgrades a verdict
    ok 2 - a higher observed rate never lowers the verdict under fixed rules
    ok 3 - a higher chance baseline never upgrades the interval verdict
    ok 4 - with more hits (fixed n) the interval verdict never falls
    ok 5 - applying a frozen rule set to the real claims reproduces the stored ordering when the bar rises
ok 4 - P5 monotonicity under tightening rules
# Subtest: P6 missing values are never counted as hits
    ok 1 - a series that is entirely missing produces no hits for any claim
    ok 2 - a year whose target month is missing is never a hit
    ok 3 - a missing comparison month (Thout) does not turn a C3 year into a hit
    ok 4 - blanking a rival month never creates a hit in a rank or gale-day claim
    ok 5 - scattered missing days only ever remove hits from rank and gale-day claims
ok 5 - P6 missing values are never counted as hits
# Subtest: invariants on the stored verdicts
    ok 1 - every numeric stored verdict has rate, interval and counts that obey P1-P3
ok 6 - invariants on the stored verdicts
# tests 20
# suites 6
# pass 20
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 20398.287579
```

Properties: P1/P2 Wilson rate and interval in [0,1], ordered and containing k/n (5000 random cases, extremes, invalid counts rejected); P3 hits are distinct tested years and at most n, also over random year ranges; P4 identical input gives identical metric and verdict (also from a deep copy and in shuffled year order); P5 tightening `supported_min`, `partial_min` or `min_lift_over_chance` never upgrades a verdict, more hits never lower it, a higher baseline never upgrades the interval verdict; P6 missing values are never hits (all-missing series, missing target month, missing Thout for C3, blanked rival month, scattered missing days).

P5 limitation: "tightens" is tested on the verdict rules and baselines, which are monotone by construction. The hit set of a rank claim is not monotone in a gale-day threshold (a higher threshold can move the winning month), so that is not asserted.

### 7. Full suite after all changes

```
$ node --test tests/*.test.js
# tests 250
# suites 29
# pass 250
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 20714.093184
```

The 230 existing tests all still pass; 20 are new.

## Changes made

- `validation/audit_v2.py`, `validation/audit_v2_places.mjs`: read-only audit scripts.
- `engine/metrics.js`: rank and gale-day years need every ranked month to pass the completeness gate (F4). Zero effect on the frozen data.
- `app/explorer.js`, `app/index.html`: Aswan mean-wind limitation text (F5).
- `DATA_PROVENANCE.md`: 13-file wording and the plain Aswan statement (F5, F6).
- `tests/properties.test.js`: 20 property tests.
- `README.md`: test count.

# UX pass: deep links, mobile nav cue, number consistency, contrast

Date: 2026-12-02. Branch `kiro/kiroween-ux` (from `kiro/kiroween-audit`). Source of the findings: an independent clean-browser test at 1280px and 375px. No file in `data/`, `claims/`, `app/verdicts.json` or `app/yearly.json` was changed.

## Fixes

| # | Problem | Fix | Where |
|---|---|---|---|
| U1 | Bare-hash links (`#atlas`, `#calendar`, `#lab`, `#challenge`, `#france`, `#classroom`) did nothing | New `normalizeHash()` rewrites a bare word to `screen=<word>` before parsing; `#c2` also opens claim C2; `#home` opens the cases list. The canonical `#lang=en&screen=atlas` form is returned unchanged and is still what the app writes | `app/route.js`, `app/main.js`, `tests/route.test.js` |
| U2 | 375px nav is a sideways scroll strip, France and Classroom hidden without a cue | Teal fade plus a chevron at whichever edge still has hidden links, shown only at 520px and below and only when the strip overflows. Mirrored in RTL. The chevrons are `aria-hidden` and `tabindex=-1`, so tab order is unchanged and focusing a link scrolls it into view. The current page link is scrolled into view on every render. Nav links and the language toggle have a 44px minimum target | `app/index.html`, `app/main.js`, `app/style.css`, `app/d3.css` |
| U3 | Number consistency | See the table below | various |
| U4 | Contrast | Language toggle hover was 3.69:1 (white on a 26% white overlay on teal). Overlays changed to 10% and 16%: 5.16:1 and 4.53:1. All other measured pairs already passed | `app/d3.css`, `scripts/contrast_check.mjs` |

## U3: number changes

Rule applied: 1950-2025 is 76 calendar years (data record). 1667-1741 A.M. is 75 complete Coptic years (the tested sample). A 75 stays where it is a computed count from the code.

| File | Before | After | Reason |
|---|---|---|---|
| `app/i18n.js` (EN) | home stat "7 sayings on trial" | "9" | 7 proverbs + 2 French sayings |
| `app/i18n.js` (AR) | `٧` | `٩` | same |
| `app/index.html` (no-JS summary) | "seven folk sayings, Egyptian and British" | adds "plus two French sayings tested on Paris (nine sayings in all)" | same |
| `README.md` (2 places) | seven + two French | adds "(nine sayings in all)" | same |
| `SUBMISSION.md` tagline | seven + two French | adds "(nine sayings in all)" | same |
| `SUBMISSION.md` "What it does" | "7 proverbs plus two French sayings" | "7 proverbs plus 2 French sayings (9 sayings in all)" | same |
| `METHODOLOGY.md` selection-bias limitation | "The six tested sayings (C6 is not testable)" | "The eight tested sayings (six of the seven proverbs, since C6 is not testable, plus the two French sayings)" | C1, C2, C3, G1, UK1, UK2, FR-01, FR-03 are tested |
| `app/lab_i18n.js` (EN, AR) | "About 75 years is a short record" | "At most 76 years ..." | Base strings were stale. They are already overridden at load by `app/ar_overrides.js`, which says 76, so the visible text did not change |
| `DEMO_STORYBOARD.md` voice-over | "We took 75 years of weather" | "76 years" | data record |
| `.kiro/specs/proverb-court/requirements.md` | "against 75 years of daily weather data" | "76 years" | data record |

Checked against the code and left at 75 (computed values): all `x/75` hit counts and `n = 75` (the 75 Coptic years 1667-1741, `engine/metrics.js`); "75 year-pairs" in FR-01 (`candidateYears` = 75 in `engine/fr.js`, tested by `tests/fr.test.js`); "other 74 years" (75 minus the winner year); "75 Coptic years" in the storyboard and `DATA_PROVENANCE.md`; "walk the 75 years" in the explorer; the bootstrap statements "75 years is a short record" in `METHODOLOGY.md` and `validation/SENSITIVITY.md`, which describe the 75-point hit series that was resampled; the 2/75 Aswan figures. The title of the external dev.to post in `COMPETITIVE_ANALYSIS.md` ("can-75-years...") is a quoted URL and was not touched. `tests/numbers_consistency.test.js` pins the 76 and 9 figures.

## U4: contrast results (WCAG AA, 4.5:1 for text)

Run `node scripts/contrast_check.mjs`. The same colour tokens are used in English and Arabic (no `html[lang=ar]` colour overrides exist except the brand text, white on teal), so the ratios apply to both. Computed from the CSS values, not measured in a browser.

| Pair | Ratio | Result |
|---|---|---|
| Nav link idle, #E2F3EE on teal | 5.59 | pass |
| Nav link hover, white on teal+12% white | 4.94 | pass |
| Nav link current, chevron, brand text: white on teal | 6.42 | pass |
| Language toggle, white on teal+10% white (was 16%: 4.53) | 5.16 | pass |
| Language toggle hover, white on teal+16% white (was 26%: 3.69) | 4.53 | fixed |
| Place chip idle / active | 6.35 / 5.59 | pass |
| Lab and drill chip pressed, claim-number chip | 5.59 | pass |
| Called-it chip | 5.19 | pass |
| Source box body / hint, original, transliteration / label chip | 13.72 / 5.93 / 6.35 | pass |
| Warning note, not-supported tint | 5.23 / 5.11 | pass |

Not checked: the 1px chip borders (#EDDFC9 on white, about 1.3:1) against the 3:1 non-text rule. The chip text identifies each control, but a strict reading of WCAG 1.4.11 could flag them. No change made.

## Not run in this session

- No browser was available in this sandbox (no Chrome, Chromium or Firefox; Playwright could not be installed, npm returned 403). The scripts in `e2e/` and `e2e/audits/` need one, so none were run. The nav cue, RTL mirroring, chevron visibility and hash routing in a real page were **not seen in a browser**. Evidence for them is syntax checks, the pure-function tests for hash routing, and the CSS and contrast arithmetic. Someone with Chrome should open `/app/#atlas`, `/app/#classroom` at 375px in English and Arabic before merging.
- axe-core was not re-run after these changes.

## Test output

`node --test tests/*.test.js`: 256 tests, 256 pass, 0 fail (250 before, plus 4 route tests and 2 number-consistency tests). `node scripts/contrast_check.mjs`: all pairs at or above 4.5:1.

## Review follow-up (Sourcery comments on PR #1, 2026-12-03)

### A. "Intercalary gaps give conflicting results": comment is right about the code, no number changes

Checked against the code before any edit:

- `engine/metrics.js` `computeMetric` (rank): `month_scope ?? 13`, so C1-a ranked 13 months, and a year was only a hit if all 13 months passed `checkCompleteness` (more than 1% missing in month 13 made the year a non-hit). `count_days` (C2-a) ignored `month_scope` altogether: 13 months, 13 completeness checks.
- `engine/lab.js` `runRank` (used by the Lab and by `app/drill.js`, so also by the Evidence Explorer): `for (let m = 1; m <= 12; m++)`, and a gap in any of those 12 months excludes the year. Month 13 is never read.
- `engine/verdicts.js` `chanceBaseline`: rank and count_days use 1/12, which only matches a 12-month ranking.

So for C1-a and C2-a the same interpretation had two scopes and two completeness rules. `node scripts/check_scope_consistency.mjs` shows the real-data result: for C1-a, C2-a and C2-b at Cairo, Alexandria and Aswan, metric hit years equal Lab hit years (53/50/47, 13/11/2, 3/14/2). The frozen data has no missing values and month 13 never wins or ties these rankings, so no published number could differ. A synthetic test did show a divergence: with a gap in month 13, the old metric lost hits that the Lab kept (`P7` failed on the old code at `iter 1 C2-a: metric moved`).

Fix: `computeMetric` now ranks the 12 regular months by default for both `rank` and `count_days` and only checks those 12 for completeness. An interpretation can still opt in with `comparison.month_scope: 13`. I chose 12 (not 13 in the Lab) because the baseline is 1/12, the Lab's uniform reference is 1/12, C1's own text says "12 regular months", and C2-b v2 had already moved to 12. `claims/` was not edited (C2-b already sets `month_scope: 12`; C1-a and C2-a rely on the new default). `tests/metrics.test.js` had one test that assumed the 13-month default; it now sets `month_scope: 13` explicitly. New property test `P7` in `tests/properties.test.js`: with random gaps in any of months 1-13, metric hit years equal Lab hit years for C1-a, C2-a, C2-b; a gap only in month 13 changes neither; `month_scope: 13` still works.

Verdict files: `node scripts/compute_verdicts.mjs` then `git diff --exit-code app/verdicts.json app/yearly.json data claims` shows no difference.

Limit: `delta` aggregation still wraps month 1 to month 13 as its "preceding month". No current claim uses that wrap with a rank scope, and it is not a ranking, so I left it.

### B. `validation/audit_v2.py` root path: comment is right

`ROOT = __file__.rsplit('/validation/', 1)[0]` fails with Windows separators (`C:\repo\validation\audit_v2.py` is returned whole). On Python 3.9 and later `__file__` of a script is already absolute, so the relative-path case only fails on older Pythons; I could not reproduce that here (Python 3.11). Now `ROOT = Path(__file__).resolve().parent.parent`, and file reads use `ROOT / ...`. Run from the repo root, from `validation/` and from `/tmp` with an absolute path: all print `MISMATCHES: 0`.

### C. Yearly hit lists compared by key and count only: comment is right

`audit_v2.py` compared derived hits with `verdicts.json` counts and never read `app/yearly.json`; `audit_v2_places.mjs` compared yearly keys only. Both now compare the derived set of hit years with `app/yearly.json[key].hits`. The Python audit derives independently of `engine/`. The JS audit uses `computeMetric`, so it checks the stored lists against the engine, not independently. Negative checks: `python3 validation/audit_v2.py --self-test` and `node validation/audit_v2_places.mjs --corrupt` swap one year in memory (same key, same count) and must fail; `tests/yearly_audit.test.js` does the same in the suite. No file is written.
