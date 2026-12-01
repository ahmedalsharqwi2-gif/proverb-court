# No-JS static summary — design

## Approach

Progressive enhancement, no framework:

- A `.static-summary` block inside `#screen-home` carries the description,
  the frozen-verdicts table and the links as ordinary HTML.
- `renderHome` (app/ui.js) already clears its container with
  `container.textContent = ''` before rendering, so the static block is
  removed on boot with zero extra code. The claim screen was already
  `hidden` and stays so.
- `<html lang="en" dir="ltr">` is the static default; `applyDocumentLang()`
  (app/i18n.js) already flips `lang`/`dir` when Arabic is active.
- Small CSS block in `app/style.css` (`.static-summary …`) keeps the table
  readable in the seconds before boot; stylesheet cache-bust bumped.

## Numbers in the table

Copied from the shipped `app/verdicts.json` / `claims/*.json` only — the
same numbers the app displays. If a stored verdict ever changes (it should
not; verdicts are frozen), the table must be updated in the same commit.

## Out of scope

- Localizing the static block (it is English-first, matching the default
  language; the Arabic wording of each saying appears beside its English).
- Server-side rendering.
