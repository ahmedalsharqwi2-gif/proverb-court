# Kiro usage log — Proverb Court (Kiroween 2026)

One line per significant Kiro interaction. Honest record; entries added as they happen.

- 2026-11-30 23:10 Cairo — Project setup: requirements spec v0.2 authored from Ahmed's approved plan (5 proverbs, Frankenstein category, predict-before-reveal). Data pipeline (scripts/build_data.py + compaction) and Coptic calendar algorithm developed and verified in an exploratory pre-phase (disclosed in README/METHODOLOGY as pre-existing analysis). Kiro CLI 3.8.0 confirmed logged in (Builder ID). Spec phase in Kiro starts next.

## 2026-11-30 23:10 EET — Session 2: spec design + task plan (kiro-cli 3.8.0 headless)
- Prompt: read requirements.md, produce design.md + tasks.md, no implementation.
- Kiro inspected data/cairo.json structure itself, then wrote:
  - .kiro/specs/proverb-court/design.md (202 lines): module layout (4 pure-ESM engine modules), data contract, Coptic calendar algorithm (JDN epoch 284-08-29, leap = year mod 4 == 3), predict-before-reveal flow (sessionStorage belief gate), RTL/LTR via logical CSS, CSS-only stamp, URL scheme, methodology page, full file tree.
  - .kiro/specs/proverb-court/tasks.md (186 lines): 34 tasks in 6 phases, each with verification step and "Maps:" line to R0-R17 / P1-P13.
- Kiro noted R9 blocks (1667-1741 A.M.) map to ~1950-2025 Gregorian, matching data range.

## 2026-11-30 23:12 EET — Session 3: calendar engine + intervals (kiro-cli headless)
- Kiro found and flagged a spec bug: tasks.md spot-check "1950-01-01 → 1666/5/17" is wrong; correct is 1666/4/23 (matches RD 103605 epoch and 2025-09-11=1742/1/1 anchor). I independently verified with Python: JDN(epoch)=1825030, 1950-01-01 → 1666/4/23. Correct.
- Built: engine/calendar.js (JDN-based), scripts/gen_fixture.py, tests/fixtures/coptic_fixture.json (27,759 rows), engine/intervals.js (Wilson).
- Next session: removed dead buggy line from calendar.js, wrote tests/calendar.test.js (21 tests, P1-P5 + full-fixture P4) and tests/intervals.test.js (18 tests, textbook values + bounds + monotonicity).
- Result: 39 tests, 9 suites, 0 failures.

## 2026-11-30 23:16 EET — Sessions 5-6: metrics engine + property tests
- Session 5 (killed at sandbox limit mid-run): wrote engine/metrics.js (432 lines: loadSeries, copticMonthWindows, checkCompleteness, computeMetric with rank/count_days/delta/conditional, computePeriodBlocks).
- Session 6: tests/metrics.test.js (17 tests: P6 monotonicity, P10 strict ties, P11 threshold boundary, P12 delta sign incl. month-wrapping). No engine bugs found.
- Full suite: 56 pass, 0 fail.

## 2026-11-30 23:22 EET — Sessions 7-8: verdicts module + tests
- Session 7 (killed at limit after writing): engine/verdicts.js — fixed bilingual vocabulary, selectVerdict (supported if lower>baseline, not_supported if upper<baseline, else inconclusive; not-testable bypasses stats; completeness failure -> insufficient_data with missingFrac), buildStampPayload (plain-text + CSS class).
- Session 8: tests/verdicts.test.js — P7 (3 tests), P9 blocks (7), P13 bilingual completeness (12), P8 totality (19).
- Final vocabulary: supported / partially_supported / not_supported ("not supported under this definition") / not_testable / inconclusive / insufficient_data.

## 2026-11-30 23:37 EET — Session 9: verdict runner + first real numbers
- Kiro wrote scripts/compute_verdicts.mjs and found a claim-schema bug: C1 needed rank_direction 'lowest' (engine defaulted to 'highest', giving 0/75).
- Real results: C1 Touba supported in all 3 Egyptian cities (Cairo 70.7% [59.6-79.8]); C2 Amshir not supported under gale-day definition (Cairo 17.3% [10.4-27.4], above chance but under the 50% bar). I updated C1/C2 source citations to the verified press attestations myself (load-bearing wording data, not delegated).

## 2026-11-30 23:57 EET — Sessions 10-11: claims C3/C6/G1 + full verdict run
- Kiro wrote claims C3 (Baba, delta-negative), C6 (Baramhat, not-testable), G1 (St Swithin, conditional), added per-claim places, extended compute_verdicts.
- Real results: C3 supported 75/75 = 100% [95.1-100%] at all 3 Egyptian cities (Paopi colder than Thout every year — climatologically expected, shown with its definition). G1 inconclusive at Winchester: wet Jul 15 years (24) had 0% >=20-wet-day follow-through vs 7.9% base rate; Newcombe CI of difference [-16.2%, +6.5%] straddles 0.
- I verified the Candlemas wording independently: "When the wind's in the east on Candlemas day, there it will stick till the second of May" — Sanad's window (Feb 3 - May 2) matches the rhyme exactly.

## 2026-12-01 00:13 EET — Sessions 12-14: UK metrics + claims UK1/UK2 + freeze log
- Kiro added 'conditional_share' (Candlemas) and 'tercile_conditional' (lion/lamb) aggregations, fixed its own purity violation (cached climatology on the series object -> rebuilt per call), added composite='storminess' (z of precip + z of wind vs per-calendar-day climatology, per the frozen definition).
- Claims UK1/UK2 written with thresholds FROZEN before first run; METHODOLOGY.md created with freeze entries.
- Real London results: UK1 inconclusive (only 4/76 years had an easterly dominant direction on Feb 2; trigger-year mean easterly share 21.9% vs 19.7% non-trigger; Welch diff +2.2pp CI [-9.8, +14.3]). UK2 inconclusive (P(lamb|lion) = 7/25 = 28.0%, Wilson CI [14.3%, 47.6%] vs 1/3).
- KNOWN GAP (fix next): uk_metrics.test.js not yet written; new aggregations currently lack dedicated tests (99 older tests green).

## 2026-12-01 00:40 EET — Post-limit hand work (NO Kiro; monthly quota exhausted 00:21)
The following was completed by hand after Kiro CLI returned UsageLimitReachedError:
- Visual identity v2 (seal SVG, display typography, engraved cards, stamp slam animation), hash deep-links, mobile pass.
- Muse design critique round 1+2 folded in (verdict vocabulary unified stamp==headline, court-register bet/banner wording, named sources, contrast, range-bar interval visualization).
- UK1 wording reconciled to the frozen east-wind test (Inwards 1893 via Gutenberg #46338); fair/bright wording removed.
- tests/claims_consistency.test.js + tests/i18n_purity.test.js written by hand (106 tests green across 6 files).
- METHODOLOGY.md (freeze log) restored — the 00:13 session referenced it but it was never committed.

## 2026-12-01 ~00:52-00:55 Cairo — light-theme redesign (hand work, post-quota)

Ahmed's design direction changed: minimalist, light, cheerful colors replacing the
dark/gold ornamental theme. Rewrote the palette and surfaces by hand in
`app/style.css` (variable-driven swap: warm paper background, amber accent, flat
cards, soft neutral shadows; removed vignettes, glows, engraved frames), recolored
`app/seal.svg`, cache-busted the stylesheet (`style.css?v=light1`), fixed a real
bug the capture work exposed (`writeHash` dropped `location.search`). No Kiro
session involved — monthly quota exhausted. Commits e6acd60, 663f3a7, e0302b2.

## 2026-12-01 ~01:10–01:20 Cairo — Muse design-system implementation (hand work)
After Ahmed rejected the light-amber recolor, the redesign direction came from a
Muse (muse.ai) design consultation: full "friendly case file" system (palette
hexes, Fraunces/El Messiri/IBM Plex pairing, stamp spec, bet-gate, home grid).
Implemented by hand in app/style.css (full rewrite), app/index.html (font swap,
scales line-icon), app/ui.js (stamp sub-line, verdict-tagged range bar).
Kiro CLI remained quota-limited; logged here per the honesty rule. 121 tests green.

## 2026-12-01 ~01:37-01:45 Cairo — independent scientific validation + fixes (hand work, post-quota)
Per Ahmed's 15-phase brief (01:35). No Kiro session — monthly quota still exhausted; logged per the honesty rule.
- validation/validate.py: from-scratch Python reimplementation of the whole verdict pipeline (own JDN Coptic calendar, Wilson/Newcombe/Welch, terciles, tie-rule ranking, R10 gate, period blocks). Reproduces all 16 frozen entries exactly (validation/report.json).
- REAL BUG FOUND + FIXED: three defects in the JS Student-t helpers (logGamma missing /z, betacf qam/qap, convergence test) inflated t quantiles; UK1's Welch interval was too wide. Corrected bounds disclosed in SCIENTIFIC_VALIDATION.md; no verdict key changed. Helpers extracted to engine/student_t.js, pinned by tests/student_t.test.js.
- validation/sensitivity.py + SENSITIVITY.md: G1 disjoint-groups check, 20k-rep block bootstrap, UK2 window shifts, St Swithin literal 40/40 test (0 hits in 76 years).
- DATA_PROVENANCE.md + scripts/fetch_data.py; Open-Meteo CC BY 4.0 license verified live; footer now links source + license in EN and AR.
- Refetch gap disclosed: gust/precip reproduce exactly, tmin/tmax/wind do not; original pull config not fully recoverable.
- 131 tests green (was 121).

## 2026-12-01 ~01:50-02:45 Cairo — comparison, evidence explorer, share cards (hand work, post-quota)
Continuation of Ahmed's 15-phase brief. No Kiro session — monthly quota still exhausted; logged per the honesty rule.
- Geographic comparison (app/compare.js): one saying side by side across its places, bet-aware reveal, generated takeaway sentence. Muse P1 spec §1.
- Evidence explorer (app/explorer.js + app/yearly.json generated by the pipeline): every tested year as a tick strip, the labeled interval, three 25-year eras on one scale. Muse P1 spec §2.
- Shareable verdict cards (app/sharecard.js): 1080×1080 and 1080×1920 SVG cards in EN and AR with a scannable QR back to the claim page. QR encoding uses a vendored copy of the MIT-licensed qrcode-generator (Kazuhiko Arase) at app/vendor/qrcode.js — no service, no network call. Muse P1 spec §3.
- Fixes the verification passes caught: mini-stamp text fit in EN+AR, tick-strip label stagger near band ends (both languages, 360px), C3 claim was missing its places list so its comparison never rendered.
- 152 tests green (was 131).

## 2026-12-01 ~10:20 Cairo — Kiro surface widened, by hand, pending credits (post-quota)
Ahmed's repo review (10:17) found the Kiro footprint thin in variety: only spec
files under .kiro/, no steering, no hooks. Response, all hand work — monthly
quota still exhausted, logged per the honesty rule:
- .kiro/steering/proverb-court.md: steering file distilled from the repo's own
  conventions (honesty architecture, language purity, design system, test gate).
- .kiro/hooks/test-on-save.kiro.hook: agent hook that runs the full test suite
  when engine/app/claims/tests files are saved.
- .kiro/specs/no-js-summary/: one new feature (static no-JS summary + lang/dir
  fix) written in Kiro's spec format (requirements/design/tasks) and shipped.
- tests/generative.test.js: true seeded-random generative property tests
  (calendar round-trip, Wilson bounds, Wilson monotonicity), answering the
  review's "property-based is misnamed" point; the older suites are renamed
  "property-structured".
- 157 tests green (was 154).
If Kiro credits land, these files are ready to be adopted in a real session;
that session will be logged here the same way.

## 2026-12-01 Cairo — Calendar, Belief Challenge, Classroom mode, D3 re-skin, card generator, fonts, docs (hand work, no Kiro session)
No Kiro session was run for any of this work. It was written by hand by the Instinct agents with Ahmed's direction and native-Arabic string reviews from Sanad, with the Kiro monthly quota still exhausted. Logged per the honesty rule. The only Kiro CLI sessions on record are the 14 logged above.

## 2026-12-01 Cairo (afternoon) — Global expansion + France page + polish (hand work, no Kiro session)
No Kiro session for any of this; the monthly quota stayed exhausted. Hand work by the Instinct agents with Ahmed's direction:
- France page: FR-01 and FR-03 engines, hash-frozen definitions (FR-01 v1.0, FR-03 v1.1), engine/fr.js, validation/validate_fr.py, app/france.js.
- Global expansion: 8 more cities fetched from Open-Meteo (Tanta, Paris, Tokyo, New Delhi, New York, Sydney, Casablanca, Cape Town), data/MANIFEST.json regenerated, validation/validate_datasets.py (all 13 cities PASS), engine/locations.js generator.
- Atlas screen (app/atlas.js): list + schematic map + per-city climate charts, all from the committed data files.
- Native-Arabic review by Sanad applied in full (France, Atlas, Lab, reading and compare strings); design polish review by Muse applied (P0 + most of P1); bet-first leak in the compare takeaway found via Muse's flag and fixed.
- Browser testing widened: Firefox smoke sweep added (44/44 views clean); Safari plainly documented as untested.
The only Kiro CLI sessions on record remain the 14 logged above.

## 2026-12-02 Kiro Web session — UX pass (deep links, mobile nav cue, numbers, contrast)
A Kiro Web (Vibe mode) session on branch `kiro/kiroween-ux`, started from `kiro/kiroween-audit`. Kiro read the steering file, then: added `app/route.js` so bare hashes (`#atlas`, `#france`, ...) route, with `tests/route.test.js`; added a fade-and-chevron cue to the sideways-scrolling header nav (RTL aware, 44px targets, tab order unchanged); searched every "75" and sayings count across the docs and app and changed only the ones that mean the 76-year record or the 9 sayings (table in docs/AUDIT_V2.md); computed WCAG contrast for the nav, chips and source box and fixed one failure (language toggle hover); added `scripts/contrast_check.mjs` and `tests/numbers_consistency.test.js`. The full suite ran green (256 tests).
What could not be run: this sandbox has no browser and Playwright could not be installed, so no e2e or axe script ran and the nav cue was never seen on a 375px screen in English or Arabic. Contrast values are computed from the CSS, not measured in a page. Those checks still need a person with Chrome.

## 2026-12-02 Kiro Web session — Kiro depth (steering, hook, custom agent, property test)
A Kiro Web (Vibe mode) session on branch `kiro/kiroween-kiro-depth`, created from `kiro/kiroween-ux`. `main`, `data/` and `claims/` were not touched. One entry per item:

1. **Steering.** I read `.kiro/steering/proverb-court.md` with a file-read tool. How I can tell it was loaded: I cannot show that Kiro Web injected it automatically. The session's system prompt did not contain the file's text, so I opened it myself, and everything below follows from that read, not from automatic loading. Rule applied: "Never invent a fact that is not in the source" plus "run `node --test tests/*.test.js` after any ... change; all tests must stay green". The real change: README.md said `# 250 tests`, the suite actually reports 256 before my change and 258 after adding the new test file, so README now says 258 (commit "README: correct test count").
2. **Hook.** I read `.kiro/hooks/test-on-save.kiro.hook` (trigger `fileEdited` on engine/app/claims/tests globs, command `node --test tests/*.test.js`). Kiro Web did not run it in this session: I created and edited `tests/verdict_table_property.test.js` and edited `README.md`, and no test run or hook output appeared. Kiro's docs list file-save triggers as IDE/CLI only (not Web), and `.kiro.hook` is not the documented v2 format (`.kiro/hooks/<id>.json`). I ran the same command by hand instead; result: 258 tests, 258 pass, 0 fail, 29 suites.
3. **Custom agent.** Checked the documented format first (kiro.dev/docs/custom-agents/configuration-reference): current format uses `tools`, `excludedTools` and `permissions.rules`. Created `.kiro/agents/evidence-auditor.json` (read-only: no write tool, `fs_write` denied for `**`, shell limited to read/test commands). I did not launch it as a separate agent: this session had no way to start a named custom agent, so I followed its written procedure myself. Findings on the four headline numbers:
   - Years of data: MATCH. `data/cairo.json` has n=27759 days from 1950-01-01 to 2025-12-31 = 76 calendar years; all 13 data files have the same n and start; 75 complete Coptic years (1667-1741) are used by the verdict table.
   - Sayings: MATCH. 7 claim files (C1, C2, C3, C6, G1, UK1, UK2) plus FR-01 and FR-03 in engine/fr.js = 9.
   - Places: MATCH. `data/locations.json` lists 13 places in 9 country codes; MANIFEST lists 13 files.
   - Test count: MISMATCH found. README.md line 105 said 250; actual 256 (before this session's test file). Fixed. SUBMISSION.md states no test count.
4. **MCP / Powers.** None used. The only tools present were the sandbox helper tools (resource storage), which are not relevant to this work, and I did not add any.
5. **Property test.** Added `tests/verdict_table_property.test.js` (P14). It was not covered by `tests/properties.test.js`, which uses synthetic data and does not read `app/verdicts.json`. For the 9 rate rows (C1-a, C2-a, C2-b at cairo/alexandria/aswan) it checks, over 25 seeded random year subsets each on the real data: engine hit years equal the published hit years in `app/yearly.json` restricted to the subset, and the verdict key from the engine path equals the key from the published hits; the full set reproduces the published `verdict_key`, hits and n. First run failed on my own extra assertion (Wilson lower bound was a float epsilon above a 0 rate); I added a 1e-12 tolerance. It does not cover conditional, tercile or Welch rows.
6. **Result.** Full suite after all changes: 258 tests, 258 pass, 0 fail.

## 2026-12-02 Kiro Web session — Impact framing, guided tour, architecture, fresh-clone check
A Kiro Web (Vibe mode) session on branch `kiro/kiroween-impact`, created from `kiro/kiroween-kiro-depth`. `main`, `data/` and `claims/` were not touched. I read `.kiro/steering/proverb-court.md` by hand and ran `node --test tests/*.test.js` after each change. Final suite: 268 tests, 268 pass, 0 fail (was 258).

1. **Hook format.** I fetched kiro.dev/docs/hooks (page dated Nov 15, 2026) and kiro.dev/docs/hooks/types. The documented format is `.kiro/hooks/<id>.json` with `version: "v1"` and a `hooks` array (`name`, `trigger`, `matcher`, `action`, `timeout`). I deleted `.kiro/hooks/test-on-save.kiro.hook` (old `when`/`then` format) and added `.kiro/hooks/test-on-save.json`: trigger `PostFileSave`, matcher regex equal to the old globs (engine/app `.js`, claims `.json`, tests `.js`), same command `node --test tests/*.test.js`. I checked the matcher against sample paths. The hook types page says file triggers run in the IDE and CLI V3 only, and Kiro Web runs Prompt Submit, Agent Stop, Session Start, Pre Tool Use and Post Tool Use. So I added a second hook in the same file, `test-after-agent-turn` (trigger `Stop`), which calls `scripts/hook_run_tests.sh`: it runs the suite only when watched files have uncommitted changes, is silent on success and exits 1 with the log tail on failure. I ran that script by hand for the clean, changed-and-passing and forced-failure cases. **Not verified:** neither hook has been seen firing in a real session (hooks load at session start, and this session started before they existed). The docs page on the Stop exit-code contract is thin; the exit-1-on-failure behavior comes from Kiro's tool description, not from that page.
2. **"Why this matters" block.** Added to the home page in English and Arabic. The example is built at render time from `app/verdicts.json` (`C2/C2-a/cairo`): Amshir, gale days, Cairo, Coptic years 1667 to 1741, 13 of 75, 17.3%, interval 10.4% to 27.4%, verdict Not supported. I checked the rendered text in Node with a DOM stub, not in a browser. The existing `tests/i18n_purity.test.js` passes (my first draft used `{y0}` placeholders, which the test flagged as Latin plus digits; I renamed them `{from}`/`{to}`). Trade-off: this shows one verdict before any bet, so the tour uses a different case (Touba, C1, Cairo) to keep that bet blind.
3. **60 second tour.** `app/tour.js` (pure logic) and a collapsed, dismissible block on the home page: toggle button with `aria-expanded`, an ordered list, real `<a href>` links to existing hash routes, and a Dismiss button (stored in `localStorage`, safe if storage is blocked). Steps: pick a saying and place (focuses the place buttons), bet (link to Touba in Cairo, no `bet=` param), read the evidence and interval (same page), open the Science Lab or the Classroom. `tests/tour.test.js` has 10 tests for the route logic. **Not run:** no browser here, so keyboard behavior, focus after Dismiss and layout at 375px in both languages were never seen.
4. **Architecture.** `docs/ARCHITECTURE.md` has one Mermaid diagram and a claim-to-test table. I wrote the test titles from the test files and ran a script that confirmed every quoted title exists in its file. The diagram was not rendered; I only checked the file names against the repo.
5. **Fresh-clone check.** `scripts/fresh_clone_check.sh` clones, runs the tests, serves with `python3 -m http.server`, and fetches `app/`, the main script of each route from `BARE_SCREENS`, the data files, and every module reachable by static imports from `main.js`. Direct `https://github.com/...` returned 403 from this sandbox, so I ran it against the sandbox's git gateway (`REPO_URL=$(git remote get-url origin)`), on the pushed branch: 268 tests pass, every URL returned 200. It does not test the real GitHub URL or GitHub Pages.
6. **Other.** README test count 258 to 268; KIRO_CONTRIBUTION.md hook paragraph updated.

## 2026-12-03 Kiro Web session — France page: no sideways scroll on mobile
A Kiro Web (Vibe mode) session on branch `kiro/kiroween-france-mobile`, created from `kiro/kiroween-impact`. `main`, `data/` and `claims/` were not touched. I read `.kiro/steering/proverb-court.md` by hand first.

- **Bug (reported from an outside Playwright run, 375x812, EN and AR):** `#france` had `scrollWidth` 437 vs `clientWidth` 375; the `<dt>`/`<dd>` pairs of the France stats block ended at x=437.
- **Cause found in the CSS (by reading, not measuring):** `app/france.js` builds `<dl class="city-stats fr-stats">`. A later rule in `app/style.css` set `.fr-stats { grid-template-columns: max-content auto; }`, so the label column never shrinks below its longest label on one line, and the grid items had the default `min-width: auto`. I believe this produces the overflow, but I could not reproduce the 437 px figure here.
- **Fix (CSS only, no markup or data change):** appended rules to `app/style.css`: `min-inline-size: 0` and `overflow-wrap: anywhere` on `.fr-stats dt/dd`; below 560px the block becomes one column (label above value). Logical properties only, so Arabic mirrors. No rule applies at 560px and wider, so desktop is unchanged by construction. No content is hidden.
- **Test:** `tests/france_mobile_css.test.js` (5 tests, static CSS check) fails if a fixed px `min-width`/`width` or `white-space: nowrap` returns on `.fr-stats`, if the narrow single-column rule disappears, or if left/right properties are used. I confirmed it fails (2 of 5) when I temporarily added `white-space: nowrap; min-width: 200px`, then reverted that.
- **Suite:** `node --test tests/*.test.js`: 273 tests, 273 pass, 0 fail (was 268). README test count updated.
- **Not verified here:** this sandbox cannot render the page (no browser), so the fix was never seen at 375px or 1280px in English or Arabic. The visual result, including that `scrollWidth` now equals `clientWidth`, must be verified outside Kiro by re-running the Playwright check.

## 2026-12-03 Kiro Web session — Review follow-ups to PR #1 (Sourcery)
A Kiro Web (Vibe mode) session on branch `kiro/kiroween-review-fixes`, created from `main`. `data/`, `claims/`, `app/verdicts.json` and `app/yearly.json` were not touched; I re-ran `node scripts/compute_verdicts.mjs` and `git diff --exit-code` on those paths: no diff. I checked each review comment against the code before editing.

- **A (scope).** The comment was right about the code. `computeMetric` ranked 13 months by default (and `count_days` ignored `month_scope`), while `engine/lab.js` `runRank` and the drilldown rank 12; the completeness rule differed the same way. On the real data the hit years are identical (`scripts/check_scope_consistency.mjs`), so nothing published could change. With synthetic gaps in month 13 the old code diverged from the Lab (new property test P7 failed on the old code, passes now). Fix: default scope 12 in `computeMetric` for rank and count_days, `month_scope: 13` still possible. One older test assumed the 13-month default and now sets it explicitly. I did not edit `claims/`.
- **B (root path).** Right for Windows separators. On Python 3.11 a relative invocation already worked because `__file__` is absolute there, so I could not reproduce the relative-path failure. ROOT is now `Path(__file__).resolve().parent.parent`; ran from the repo root, `validation/` and `/tmp`.
- **C (yearly sets).** Both audits now compare derived hit-year sets with `app/yearly.json`. Negative checks: `audit_v2.py --self-test`, `audit_v2_places.mjs --corrupt`, and `tests/yearly_audit.test.js`. The JS audit derives with the engine, so it is not independent; the Python one is.
- **Python audit default scope** switched to 12 for C1-a and C2-a (alt 13 still printed) to match the engine.
- **Suite:** 279 tests, 279 pass, 0 fail (was 273). README test count updated. Details in `docs/AUDIT_V2.md`, section "Review follow-up".
- **Not done:** no browser was used; nothing in this change touches the UI. CI was not seen running on the PR at the time of writing.
