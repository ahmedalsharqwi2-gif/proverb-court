# Kiro contribution summary (Devpost)

How Kiro was actually used to build Proverb Court. The full session-by-session
record is `KIRO_USAGE_LOG.md`; the specs Kiro wrote live in
`/.kiro/specs/proverb-court/` (requirements 111 lines, design 202, tasks 186).
Nothing here is retrofitted: every claim below traces to a log entry written
at the time.

## What Kiro built (14 CLI sessions, 2026-11-30 23:10 → 2026-12-01 00:21 Cairo)

- **Requirements spec** (`requirements.md`): 18 requirements R0–R17 from the
  approved product plan.
- **Architecture design** (`design.md`): four pure-ESM engine modules, data
  contract, the JDN-based Coptic calendar algorithm, the
  predict-before-reveal flow, RTL/LTR strategy, URL scheme.
- **Task decomposition** (`tasks.md`): 34 tasks in 6 phases, each mapped to
  requirements with a verification step.
- **Calendar engine** (`engine/calendar.js`): Coptic↔Gregorian conversion
  (epoch JDN 1825030; leap = year mod 4 == 3). Kiro caught a spec bug here:
  a wrong spot-check anchor (1666/5/17 vs the correct 1666/4/23), verified
  independently.
- **Statistical engine** (`engine/intervals.js`, `engine/metrics.js`,
  `engine/verdicts.js`): Wilson intervals, rank/count/delta/conditional
  metrics, verdict classification, period blocks. Later sessions added the
  `conditional_share` and `tercile_conditional` aggregations and the
  storminess composite.
- **Verdict runner** (`scripts/compute_verdicts.mjs`): Kiro wrote it and
  found a real claim-schema bug (C1 needed `rank_direction: 'lowest'`).
- **Test design**: the property-structured suites (P1–P13) — calendar anchors,
  strict tie handling, threshold boundaries, delta sign, interval
  monotonicity, bilingual completeness. (Post-quota, hand work added true
  generative, seeded-random property tests: `tests/generative.test.js` —
  calendar round-trip, Wilson bounds, Wilson monotonicity.)

## What was done by hand (disclosed, no Kiro)

Kiro's monthly quota ran out at 00:21 on Dec 1 (`UsageLimitReachedError`).
Everything after is hand work and says so in the log: the visual design
system implementation, the i18n purity and claims-consistency test files,
the Dec 1 independent scientific validation (which found and fixed a
real Student-t bug in the verdict runner — see `SCIENTIFIC_VALIDATION.md`),
the France page (FR-01/FR-03 with hash-frozen definitions), the global
expansion (13 validated cities, the Atlas screen, dataset validation), and
the Sanad native-Arabic and Muse design reviews applied on Dec 1.

## Honesty statement

No Kiro sessions, prompts, or contributions are fabricated or exaggerated;
the quota-exhausted portion is explicitly labeled. Freeze status is disclosed
per claim in `METHODOLOGY.md`: C3, G1, UK1 and UK2 were committed together with
their first verdicts and not pre-registered; C1 and C2 were pinned after exploratory reads (seen
2026-11-30) and say so. No verdict was ever changed to a nicer result.

## How Kiro was used (Kiro Web session, 2026-12-02, `kiro/kiroween-kiro-depth`)

What actually ran, and what did not. Detail is in `KIRO_USAGE_LOG.md`.

- **Steering:** the agent read `.kiro/steering/proverb-court.md` and applied its
  "never invent a fact" and "run the tests after any change" rules to fix a stale
  test count in the README (250 -> 258). We cannot show that Kiro Web loaded the file
  automatically; the agent opened it by hand.
- **Hook:** the old `.kiro/hooks/test-on-save.kiro.hook` used a retired format and never
  fired in Kiro Web. It was replaced by `.kiro/hooks/test-on-save.json` (documented v1
  format: `PostFileSave`, IDE and CLI V3 only) plus a `Stop` hook that Kiro Web does
  support. Neither has been seen firing yet; hooks load at session start. The same command
  was run manually.
- **Custom agent:** `.kiro/agents/evidence-auditor.json` is a read-only agent that
  re-checks README/SUBMISSION numbers. It was not launched as a separate agent in this
  session; its procedure was followed by hand. It found one real error (the test count).
- **MCP / Powers:** none used; nothing relevant was available.
- **Property test:** `tests/verdict_table_property.test.js` ties `app/verdicts.json`
  and `app/yearly.json` to engine output on random year subsets.
- **Suite:** 258 tests, 258 pass.
