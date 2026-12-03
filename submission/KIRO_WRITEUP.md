# How Kiro was used (DRAFT for the owner, not submitted)

Everything below is taken from `KIRO_USAGE_LOG.md`, `KIRO_CONTRIBUTION.md` and the files named. Where something was not seen working, it says so.

## Summary

| Kiro feature | Used? | Evidence |
|---|---|---|
| Specs | Yes (Kiro CLI wrote the main spec set; a second spec was written in spec format by hand) | `.kiro/specs/proverb-court/`, `.kiro/specs/no-js-summary/` |
| Steering | Yes, file exists and was read by hand each Web session; automatic loading was not demonstrated | `.kiro/steering/proverb-court.md` |
| Hooks | Written, never seen firing | `.kiro/hooks/test-on-save.json` |
| Custom agent | Written, never launched as a separate agent | `.kiro/agents/evidence-auditor.json` |
| Property-based tests | Yes | `tests/properties.test.js`, `tests/generative.test.js`, `tests/verdict_table_property.test.js` |
| MCP | Not used | none |
| Powers | Not used | none |
| Kiro CLI | Yes, 14 sessions | `KIRO_USAGE_LOG.md` |
| Kiro Web (Vibe mode) | Yes, several sessions on 2026-12-02 and 2026-12-03 | `KIRO_USAGE_LOG.md` |
| Kiro IDE | Not used | none |

## Specs

`.kiro/specs/proverb-court/` has `requirements.md` (18 requirements, R0 to R17), `design.md` and `tasks.md` (34 tasks in 6 phases, each mapped to requirements with a verification step). The requirements came from the owner's approved plan. In CLI session 2 (2026-11-30) Kiro read `data/cairo.json`, then wrote `design.md` and `tasks.md`. In session 3 it flagged a wrong spot-check in `tasks.md` (1950-01-01 should be Coptic 1666/4/23, not 1666/5/17), which the owner checked independently with Python.

Later sessions built from those specs: the calendar engine, intervals, metrics, verdicts and the verdict runner. Phase 4 of `tasks.md` (UI) describes the first UI plan only. The shipped interface was redesigned by hand after the quota ran out, and `tasks.md` says so.

`.kiro/specs/no-js-summary/` (requirements, design, tasks) is a second spec for a static no-JS summary. It was written by hand in Kiro's spec format while the quota was exhausted. It was not produced in a Kiro spec session.

## Steering

`.kiro/steering/proverb-court.md` holds the product rules: the honesty architecture (never invent a fact, frozen verdicts never change), language purity, the approved design system, and the rule to run `node --test tests/*.test.js` before every commit. It was written by hand from the repo's own conventions.

What we can and cannot say: in each Kiro Web session the agent opened the file itself with a file-read tool. We could not show that Kiro Web injected it automatically, because the session prompt did not contain its text. The one concrete effect on record: the "run the tests after any change" rule led to a real run that showed the README test count was stale (250 vs 256), which was then fixed.

## Hooks

`.kiro/hooks/test-on-save.json` (documented v1 format, found on kiro.dev/docs/hooks) has two hooks:

1. `test-on-save`: trigger `PostFileSave`, runs `node --test tests/*.test.js` when engine, app, claims or test files are saved. Kiro's hook-types page lists file triggers for the IDE and CLI V3 only.
2. `test-after-agent-turn`: trigger `Stop`, runs `scripts/hook_run_tests.sh`. The script runs the suite only when those files have uncommitted changes, prints nothing on success and exits 1 with the log tail on failure. This is the hook meant for Kiro Web.

What ran: the earlier file, `.kiro/hooks/test-on-save.kiro.hook`, was in a retired format and did not fire in Kiro Web (no test run appeared after edits); it was deleted. The new `.json` file has not been seen firing in any session, because hooks load at session start and the session that added them started before they existed. `scripts/hook_run_tests.sh` was run by hand for three cases: clean tree, changed and passing, and a forced failure. What could not run in Kiro Web: the `PostFileSave` hook (IDE and CLI only). The exit-1-on-failure behaviour of `Stop` comes from Kiro's tool description, not from the docs page, which is thin on it.

## Custom agent

`.kiro/agents/evidence-auditor.json` is a read-only agent. It has no write tool, `fs_write` is denied for `**`, and shell is limited to `node --test`, `node -e`, `cat`, `grep`, `ls` and read-only git. Its job is to re-check every numeric claim in `README.md` and `SUBMISSION.md` against the data and a real test run, and to report mismatches without fixing them. The format was checked against kiro.dev's custom-agent configuration reference.

It was never launched as a separate agent: the Web session had no way to start a named custom agent. The Web agent followed its written procedure by hand and found one real mismatch (README said 250 tests, the run said 256). It also confirmed 76 calendar years, 9 sayings and 13 places in 9 countries.

## Property-based tests

- `tests/properties.test.js` (20 tests, seeded `mulberry32`, a failing case prints the iteration and seed): rates and Wilson intervals stay in [0,1] and contain k/n, hits are distinct tested years, results are deterministic and order-independent, tightening a rule never upgrades a verdict, and missing values are never counted as hits. Its record is in `docs/AUDIT_V2.md`. The audit branch has no entry in `KIRO_USAGE_LOG.md`, so we do not claim here which tool wrote it.
- The bug these tests pin down (`docs/AUDIT_V2.md`, F4): in rank and gale-day claims, a year with a missing month among the ranked months could count as a hit, because the missing month was ignored and the target month won by default. In a probe, blanking the winning rival month turned 3 of 72 non-hit Cairo C2-b years into hits. Two of the new property tests fail on the old engine and pass on the fixed `engine/metrics.js`. The frozen data has no missing values, so no published verdict changed.
- `tests/verdict_table_property.test.js` (written in a Kiro Web session): over 25 seeded random year subsets for the 9 rate rows (C1-a, C2-a, C2-b at three cities), engine hit years must equal the published hit years in `app/yearly.json`, and the verdict key must agree. It covers rate rows only, not conditional, tercile or Welch rows.
- `tests/generative.test.js` (calendar round trip, Wilson bounds, monotonicity) was written by hand after the quota ran out, in answer to a review point that the earlier "property" suites were not truly random. The Kiro CLI suites P1 to P13 (calendar anchors, strict ties, threshold boundaries, delta sign, bilingual completeness) are structured example tests and are labelled "property-structured".

## MCP and Powers

None were used for building Proverb Court. No MCP server was configured and no Power was installed for the project. The Web sessions had sandbox helper tools only, which were not relevant, and none were added.

## Kiro CLI, Web and IDE

- **CLI** (kiro-cli 3.8.0, headless, signed in with a Builder ID): 14 sessions between 2026-11-30 23:10 and 2026-12-01 00:21 Cairo. It wrote the spec design and tasks, the calendar, intervals, metrics and verdict engines, the verdict runner and the early tests. Sessions 5 and 7 were killed at a sandbox limit mid-run. It ended with `UsageLimitReachedError`.
- **Web** (Vibe mode): sessions on 2026-12-02 and 2026-12-03, each on its own branch. They did the UX pass (deep links, nav cue, contrast), the hook format fix, the evidence-auditor agent, a property test, the "Why this matters" block, the tour, `docs/ARCHITECTURE.md`, the fresh-clone check and these submission drafts. There is no browser in the Web sandbox, so nothing was seen in a real page, and file-save hooks do not run there.
- **IDE:** not used. Anything that depends on IDE-only features (file-save hooks firing, the spec UI) was therefore not exercised.

## Credit usage and quota

`KIRO_USAGE_LOG.md` does not record a credit number, so none is given here. The log states that Kiro's monthly quota was exhausted at 00:21 Cairo on 2026-12-01 after the 14 CLI sessions, and that the work from then on was done by hand. After the quota ran out, the log lists the visual design system, the i18n and claims-consistency tests, the scientific validation, the France page, the global expansion, the calendar, challenge and classroom screens, and the docs as hand work with no Kiro session. The owner can add the exact credit figure from the Kiro account page before submitting.

## What not to claim

- Do not say Kiro built the whole app. The log says the opposite.
- Do not say hooks or the custom agent were demonstrated. They exist and are configured per the docs, but were not seen running.
- Do not say steering was auto-loaded in Kiro Web.
- Do not say MCP, Powers or the IDE were used.
- The first exploratory analysis and its scripts were written by Claude (Anthropic), not Kiro.
