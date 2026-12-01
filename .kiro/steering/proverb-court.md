# Proverb Court — steering

Product rules that every change must respect.

## Honesty architecture (non-negotiable)

- Never invent a fact that is not in the source. Every verdict shows its
  definition, sample size n, chance baseline, 95% interval, and the
  reanalysis caveat.
- Frozen verdicts never change for a prettier result. Definitions,
  thresholds and verdict rules live in `claims/*.json`; the record of what
  was committed with its first verdict (C3, G1, UK1, UK2), pinned late (C1, C2) and pre-registered (FR-01, FR-03) is in
  `METHODOLOGY.md` and must stay accurate.
- An alternative methodology is shipped only as a separately versioned
  interpretation, never by editing a frozen one.
- Verdict explanations cite the frozen criterion (50% decision bar + 2x
  lift) as OUR declared criterion, never as the proverb's mathematical
  requirement.

## Language purity

- English mode is fully English; Arabic mode is fully Arabic, including
  Eastern Arabic digits. No mixing. Exceptions: Latin "n =" and URLs in AR,
  and the original wording + transliteration inside the collapsed source
  details. Enforced by `tests/i18n_purity.test.js`.

## Design system

- The light "friendly case file" system is approved: warm paper background,
  Fraunces / El Messiri display, IBM Plex Sans (+ Arabic) body, teal accent,
  stamp motifs. Dark/gold ornamental and pale-amber recolors were rejected;
  do not reintroduce them.

## Engineering

- No build step: static HTML/JS/CSS in `app/`, data in `claims/`, `data/`,
  `app/verdicts.json`, `app/yearly.json`.
- Run `node --test tests/*.test.js` after any engine, data, or UI change;
  all tests must stay green before a commit.
- `tests/claims_consistency.test.js` re-derives every stored verdict from
  the frozen rules; if it fails, the data or the rules moved — stop and
  reconcile, never edit the stored verdict to match.
