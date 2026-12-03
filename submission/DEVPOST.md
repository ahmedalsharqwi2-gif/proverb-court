# Devpost submission text (DRAFT for the owner, not submitted)

Numbers were re-checked against branch `kiro/kiroween-submission` on 2026-12-03. Source of each number is in the "Number sources" table at the end.

## Project title

Proverb Court

## Tagline

Nine weather sayings on trial against 76 years of daily data. You bet first, then the verdict lands.

## Elevator pitch

Proverb Court tests folk weather sayings against ERA5 reanalysis for 1950 to 2025 (76 calendar years). Seven proverbs (Egyptian, tied to the Coptic calendar, and British) and two French sayings, nine in all, each get a published, frozen definition, and the app returns a verdict with its definition, years tested, chance baseline and 95% interval. You place a belief bet before you see the result. It is a static site in English and Egyptian Arabic, with no tracking and no third-party requests.

## Inspiration

Sayings such as "Touba makes the young woman hunch over" and "Amshir, father of many gales" make confident claims about the sky. People repeat them and almost nobody checks them. The same is true of British lore (Candlemas, St Swithin's Day, March lion and lamb) and of two French sayings. We wanted to treat each saying as a defendant: a fixed charge sheet, the evidence in the open, and a verdict a reader can audit. Coptic-calendar months are a good fit because they are exact dates, so a saying about a month can be turned into a testable rule.

## What it does

- **Verdicts.** Nine sayings: seven proverbs (C1, C2, C3, C6, G1, UK1, UK2) and two French sayings (FR-01, FR-03). Each has a frozen definition in `claims/*.json` (France in `engine/fr.js`). One proverb (C6, Baramhat) is marked NOT TESTABLE. The vocabulary is SUPPORTED / NOT SUPPORTED / INCONCLUSIVE / NOT TESTABLE.
- **Predict before reveal.** You bet on whether the saying holds, then the verdict is shown.
- **Geographic comparison.** The same saying side by side at its places (for the Egyptian sayings: Cairo, Alexandria, Aswan) with a generated takeaway.
- **Evidence explorer.** Every tested year as a tick strip, the labelled interval, and three 25-year eras on one scale.
- **Science Lab.** You write your own rule for a saying and run it. Results are labelled exploratory and never replace a published verdict.
- **Belief Challenge.** Seven cases: predict first, then see the verdict, the numbers and the claim's published rule. It shows a match tally, not a score.
- **Classroom mode.** Pick cases, share one class link, print a worksheet and an answer sheet. Static: no accounts and no live board.
- **Coptic Calendar.** Thirteen months with Gregorian dates computed for the chosen Coptic year, listing only sayings that have a printed source.
- **Atlas.** The 13 places in 9 countries as a list, a schematic map and per-city climate charts, all from the committed data files.
- **France.** The two French sayings tested on Paris, with hash-registered definitions.
- **Share cards.** 1080x1080 and 1080x1920 cards (SVG and PNG, English and Arabic) with a QR code back to the claim page.
- **60 second tour and "Why this matters" block** on the home page.
- Full English / Egyptian Arabic UI with strict language separation, enforced by `tests/i18n_purity.test.js`.

## How we built it

- **Architecture.** No build step. Static HTML, JS and CSS in `app/`; pure ES-module engine in `engine/`; frozen definitions in `claims/`; frozen data in `data/`; precomputed `app/verdicts.json` and `app/yearly.json`. A diagram and a claim-to-test table are in `docs/ARCHITECTURE.md`.
- **Data.** ERA5 daily reanalysis via the Open-Meteo archive API (CC BY 4.0): tmin, tmax, mean wind, gusts and precipitation (plus wind direction for London), 1950-01-01 to 2025-12-31, 27,759 days per file, 13 places in 9 countries (Egypt, UK, France, Japan, India, USA, Australia, Morocco, South Africa). A SHA-256 manifest (`data/MANIFEST.json`) is checked by `tests/phase1_integrity.test.js`. Provenance and a refetch gap are in `DATA_PROVENANCE.md`.
- **Engine.** A JDN-based Coptic calendar, Wilson and Newcombe/Welch intervals, rank / count-days / delta / conditional metrics, and a verdict rule with a 50% decision bar plus a 2x lift over chance. Egyptian claims use the 75 complete Coptic years 1667 to 1741 inside the 76-calendar-year record.
- **Checks.** `tests/claims_consistency.test.js` re-derives every stored verdict from the frozen rules. A separate Python reimplementation (`validation/validate.py`) reproduced all 16 stored entries; `validation/audit_v2.py` re-derived the 12 Egyptian ones again with code that does not import the JS engine.
- **Tools.** Kiro (CLI and Web) for specs, engine, tests and later passes; see `submission/KIRO_WRITEUP.md`. Muse (design consultation) and Sanad (a colleague's AI assistant, used as reviewer) are disclosed in the README.

## Real-world impact

Nobody has used the app in a study, so we claim no measured outcomes. Here is what it is built for.

- **Teachers.** Classroom mode gives a class one link, a printable worksheet and an answer sheet. Students predict, then check against data. The lesson is how to read a sample size and an interval, using sayings they already know.
- **Journalists and fact-checkers.** Every verdict states its definition, n, chance baseline, 95% interval and the reanalysis caveat, and a share card carries a QR code to the exact claim page. A reader can see what was tested and how.
- **General readers.** The bet before the verdict shows how confident you were against what the data says.

A real stored verdict (`app/verdicts.json`, key `C2/C2-a/cairo`): the saying "Amshir, father of many gales", under the gale-day definition, at Cairo. Amshir had the most gale days in 13 of 75 Coptic years (17.3%, 95% interval 10.4% to 27.4%) against a chance rate of 8.3% (1 month in 12). The verdict is NOT SUPPORTED, because the frozen bar for "supported" is 50% and a 2x lift. The interval clears the chance rate, so the saying beats guessing but does not meet our declared criterion. The app shows both numbers. That bar is our own criterion, not a mathematical requirement of the proverb.

## Innovation

- Verdicts that show their work: definition, n, baseline, interval and caveat on every result.
- Disclosure of freeze status per claim. C3, G1, UK1 and UK2 were committed with their first verdicts (not pre-registered). C1 and C2 were pinned after exploratory reads. Only FR-01 and FR-03 were hash-registered before computation. This is in `METHODOLOGY.md`.
- Predict-before-reveal as the main interaction.
- A Coptic-calendar engine that turns month-based sayings into testable rules.
- A privacy position: no analytics, cookies or third-party requests. Fonts and the QR library are served from the site.

## Challenges

- Turning sayings into statistics without inventing facts the sources do not contain. Each saying's wording source is cited in `claims/*.json`. C2's main interpretation was changed from mean wind to gusts after an exploratory read, and that change is disclosed.
- Honesty while the Kiro quota ran out: the log records exactly where, and the work after that point is labelled hand work.
- Bugs found by checking. A from-scratch Python reimplementation exposed three defects in the JS Student-t helpers (no verdict key changed; `SCIENTIFIC_VALIDATION.md`). Audit v2 found an engine bug in which a year with an incomplete ranked month could count as a hit. The frozen data has no missing values, so no published verdict changed (`docs/AUDIT_V2.md`, F4).
- Arabic that reads as Arabic, with no Latin letters or digits mixed in, enforced by a test.

## Testing and reproducibility

Requires Node.js 20 or newer for tests and scripts. The app needs only a static file server.

```sh
git clone https://github.com/ahmedalsharqwi2-gif/proverb-court.git
cd proverb-court
node --test tests/*.test.js          # 268 tests, 29 suites, 0 failures (run on 2026-12-03)
node scripts/compute_verdicts.mjs    # recompute app/verdicts.json from data/
python3 validation/validate.py       # independent Python re-derivation of the frozen verdicts
python3 validation/audit_v2.py alexandria aswan cairo   # independent check of the 12 Egyptian verdicts
python3 -m http.server 8000          # then open http://localhost:8000/ (redirects to /app/)
```

`scripts/fresh_clone_check.sh` clones, tests, serves and fetches the routes. It was last run against a git gateway, not the public GitHub URL or GitHub Pages (`KIRO_USAGE_LOG.md`).

## Known limitations

- **ERA5 is a reanalysis, not a station record.** It is a ~25 km grid model product. Every verdict says so. Values are grid-cell averages, and Alexandria's cell includes marine influence (`DATA_PROVENANCE.md`).
- **Aswan mean wind.** The frozen Aswan daily mean wind cannot be re-downloaded with the same values, and no bound can be given for it. It feeds one result only: C2-b (Amshir, mean-wind interpretation) at Aswan, 2/75, NOT SUPPORTED. The app shows this note beside that result. Aswan gusts and precipitation reproduce exactly; tmin/tmax differ by about 0.77 C unless elevation is set. The Aswan wind source was not checked against a second source (`docs/AUDIT_V2.md`, F5).
- **Safari (WebKit) was not tested.** Chrome and Firefox were (`TEST_REPORT.md`).
- **Not browser-tested in the latest sessions.** The mobile nav cue, the 60 second tour and the new home blocks were checked by syntax, pure-function tests and computed CSS values, not by eye at 375px in English and Arabic (`KIRO_USAGE_LOG.md`).
- **Not formally pre-registered** except FR-01 and FR-03, and even their order rests on our own timestamps. C1 and C2 are not confirmatory (`METHODOLOGY.md`).
- **FR-01 normals overlap the tested years.** The 1991-2020 normals include years being judged (`METHODOLOGY.md`).
- **Other items from `docs/AUDIT_V2.md`:** ranking scope for C1 (text says 12 months, code uses 13; hit counts are identical) and C2-b depends on scope (F7); `n` counts years skipped for incomplete data as non-hits, which is conservative and has no effect today (F8); `verdicts.json` field meanings differ for G1 (F9); six C2 entries show a Wilson interval that disagrees with the frozen 50% bar, and the stamp follows the bar (F10); Winchester has one day with mean wind above gust, not used by any published verdict (F11); `sun` units differ between files and are unused (F12). Audit v2 did not re-derive France, G1, UK1 or UK2.
- **Hooks and the custom agent were never seen firing in a real session** (see `submission/KIRO_WRITEUP.md`).
- Not tested with real users.

## Category and bonus prizes

**Category: Frankenstein.** The project stitches together things that do not usually go together: a Coptic-calendar engine, ERA5 reanalysis, folk-saying text, a frequentist verdict engine and a betting game, in two languages.

| Bonus prize | Status |
|---|---|
| Blog prize | Expected to be met. A public dev.to post exists (https://dev.to/ahmed_alsharqwi_54618cbb4/can-75-years-of-weather-judge-a-proverb-building-proverb-court-with-kiro-1ln1) and, per the owner, states it was written as part of Kiroween 2026. This session could not open dev.to (HTTP 403), so the owner must re-confirm that line. The URL title says "75 years"; the project's numbers are 76 calendar years and 75 complete Coptic years. |
| Social Blitz | Not met yet. Nothing has been posted. Drafts are in `submission/SOCIAL_POST.md`. |
| Startup | Not claimed |
| Student | Not claimed |
| Ghost | Not claimed |
| Crew | Not claimed |

## Pre-existing work disclosure

The Egyptian proverbs and the Coptic-calendar framing come from an exploratory analysis by the same author, run on 2026-11-30. Its scripts and the first Coptic-calendar code were written by Claude (Anthropic), not Kiro. That exploration looked at raw weather patterns around Coptic months, with no frozen definitions and no verdicts. It also shaped two claims: exploratory numbers for C1 (Touba, about 70%) and C2 (Amshir, about 8% under mean wind) were seen before those definitions were pinned, and C2's main interpretation changed from mean wind to gusts afterwards. All fixtures were regenerated from the raw ERA5 pulls and every stored verdict is re-derived from the frozen rules. This matches `README.md` ("Provenance and prior work") and `METHODOLOGY.md`.

Date note for the owner: the repo dates this exploration 2026-11-30. The Kiroween 2026 submission period is October 30 to December 4, 2026 per [the Devpost page](https://kiroween.devpost.com/), so by the repo's own dates the exploration is inside the period, not before it. Do not write "before the submission period" unless the exploration actually took place before October 30; if it did, the README, METHODOLOGY and the usage log dates are wrong and must be corrected first.

## Number sources

| Number | Where it comes from |
|---|---|
| 268 tests, 29 suites, 0 failed | `node --test tests/*.test.js` run on this branch, 2026-12-03 |
| 76 calendar years, 1950 to 2025 | `data/MANIFEST.json`; every data file has 27,759 days, 1950-01-01 to 2025-12-31 |
| 75 complete Coptic years (1667 to 1741) | `app/verdicts.json` n=75 for the Egyptian claims; `docs/AUDIT_V2.md` |
| 9 sayings = 7 proverbs + 2 French | 7 files in `claims/` (C1, C2, C3, C6, G1, UK1, UK2) + FR-01 and FR-03 in `engine/fr.js` |
| 13 places in 9 countries | `data/locations.json`: 13 entries, country codes EG, GB, FR, JP, IN, US, AU, MA, ZA |
| 16 stored verdict entries | `app/verdicts.json` |
| Cairo C2-a: 13/75, 17.3%, [10.4%, 27.4%], baseline 8.3%, not_supported | `app/verdicts.json` key `C2/C2-a/cairo` |
