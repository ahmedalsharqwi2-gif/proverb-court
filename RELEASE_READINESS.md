# Release readiness

Date: 2026-12-01 (Cairo). Branch `dev/global-expansion`, deployed to `main`. **Gate: GO. The final full code review is reported (AUDIT.md; all critical and high findings fixed with regression tests, 230/230 green), the science v2 final audit is GO, and the deploy-35 recheck passed. Demo recording cleared against commit 2ad0377.**

## Hard facts

| Item | State |
|---|---|
| Deadline | Dec 4 2026, 2:00 PM Pacific = Dec 5, 00:00 Cairo (rules page read live). Internal freeze about Dec 4, 12:00 Cairo |
| Tests | 230/230, independent Python validation 16/16 |
| Live app | https://ahmedalsharqwi2-gif.github.io/proverb-court/app/ |
| Repo and license | public, MIT; `.kiro` is not gitignored |
| Third-party requests | none (fonts self-hosted) |
| Accessibility | axe 0 on audited screens. Not a certification |
| Kiro evidence | Kiro CLI only, 14 logged sessions. No IDE, Web or Crew claims |

## Spec items

See `docs/SPEC_CHECKLIST.md` (the completion matrix). Summary of what is not fully complete:

- Phase 5 Evidence Explorer: partial (no dated trigger and outcome windows, no raw daily values for the UK claims).
- Phase 1.6: the Aswan refetch gap cannot be closed and is disclosed.
- Phase 7 cards: checked by eye, not by script.
- Phase 11: static classroom only. No live board.
- Phase 10: no manual screen-reader pass, no certification.
- Phase 12: COMPETITIVE_ANALYSIS QA open.
- Phase 14 to 18: Kiro write-up, video v4 and the submission package belong to other owners and are tracked in the checklist.

## Known limits to state publicly

- ERA5 reanalysis (about 25 km grid) is not station data.
- C1 and C2 are pinned after exploratory looks; C3, G1, UK1 and UK2 were committed with their first verdicts and not pre-registered. Only FR-01 and FR-03 were registered before computation.
- Five Arabic renderings in the calendar are reconstructed from Latin transliterations and labelled as such. An-Nasi has no sourced saying and is shown as a gap.
- The partially supported label exists in the engine but no shipped result uses it.

## Before the video is recorded

1. Final full code review report (gate) — DONE (AUDIT.md; gate flipped to GO above).
2. Verify on the deployed page every on-screen string the script quotes.
3. Segment 6 (cards) only after the card layout is confirmed on the deployed build.
