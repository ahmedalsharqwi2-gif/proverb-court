# Share card data contract (Phase 7)

Owner of the generator: the cards agent, branch `dev/cards` (cut from dev/spec-final at the commit that adds this file).
Owner of everything else (app shell, main.js, ui.js, i18n.js, style.css, lab, explorer): the integrator on `dev/spec-final`.

## Files the cards agent may edit
`app/sharecard.js`, new `app/cardpng.js` (raster export), new `app/share.css` (already linked from index.html; put every `.share-*` rule there), `tests/sharecard*.test.js`, `docs/CARDS.md`, new `app/fonts/` (only OFL fonts, with license files).
Do not edit `app/main.js`, `app/ui.js`, `app/i18n.js`, `app/style.css`, `app/index.html`, `engine/*`, `claims/*`, `app/verdicts.json`. If a change is needed there, write it in `docs/CARDS.md` under "Requests to integrator". `ui.js` calls `buildSharePanel(...)`; keep that signature.

## Inputs (read-only, already in the app)
`shareCardSVG({ claim, interp, place, v, lang, size, claimIndex })`, `allCards(...)`, `buildSharePanel({ claim, interp, place, v, bet, claimIndex, t })` stay as they are today. Add a raster path: `renderCardPNG(card, {scale}) -> Promise<Blob>` and make the panel offer PNG + SVG + native share + copy link.

| Input | Source | Fields the card may read |
|---|---|---|
| claim | `claims/<ID>.json` | `id`, `proverb.ar`, `proverb.en` (original saying and translation), `title`, `places[]` |
| interp | `claim.interpretations[]` | `id`, `name`/`definition` text (operational interpretation, EN and AR) |
| place | place id string | one of cairo, alexandria, aswan, winchester, london; localized name via `PLACES[place]` in `app/i18n.js` |
| v | `app/verdicts.json[key]` | `verdict_key`, `interval_verdict_key`, `hitYears`, `n`, `hitRate`, `lower`, `upper`, `chance_baseline`, and for conditional kinds `conditional_rate`, `base_rate`, `diff_lower`, `diff_upper`, `base_n`; the stamp text comes from `STAMP_TEXT` in `engine/verdicts.js` |
| bet | caller | cards exist only after a bet + reveal (keep) |

Verdict keys: `supported`, `not_supported`, `inconclusive`, `not_testable` (plus `partially_supported`, `insufficient_data` kept in the color map). A `not_testable` claim has no card and no number. Never invent or recompute a number on a card: every figure comes from `v`.

## Output
- Sizes: 1080 x 1080 (`square`) and 1080 x 1920 (`story`), EN and AR (the AR card is the full mirror: RTL, Eastern Arabic digits, Arabic stamp). Muse's older note mentions 1080 x 1350; Ahmed's spec says 1080 x 1080, so use 1080 x 1080.
- PNG at scale 1 (exact pixel size, assert the decoded dimensions) and an optional 2x.
- Filename: `proverb-court-<claimId>-<place>-<lang>-<size>.png`.
- QR: encodes the live deep link built by the app (`<origin><path>#lang=<lang>&claim=<id>&interp=<id>&place=<place>`), error correction M, quiet zone at least 4 modules. The shown short URL under it must be the same string without the hash. Placeholder URLs such as proverbcourt.app are not allowed.

## Required content on every card (spec Phase 7)
Proverb (original), operational interpretation where space permits, city, verdict stamp, observed statistic, n, 95% interval where applicable, chance baseline, one short scientific qualification (reanalysis, not station data), data attribution (ERA5 / Open-Meteo, CC BY 4.0), Proverb Court branding, QR, URL.

Wording rules that already bind the app: no "proves"; the freeze disclosure is never "all frozen before any metric ran"; labels per the AR glossary (frozen = مُجمَّد, pinned = مُثبَّت). Arabic card text goes through `app/i18n.js` strings or a card string table reviewed by Sanad.

## Design
D2 "The Courtroom Paper" print style from Muse's board (`/downloads/muse_dir2_board-54f2e2a3.png`). Placeholder percentages on that board are not data: only Cairo 71% (53/75, chance 8.3%) is real.

## Acceptance (must be demonstrated, not claimed)
1. Real PNGs produced in a headless browser for all 4 cards of at least C1/Cairo (supported), C2-a/Cairo (not supported), UK2/London (inconclusive), plus one conditional (G1) card.
2. Decoded size check, QR decoded back to the exact URL (use a decoder in the workspace), no missing glyphs (fonts embedded or inlined as data URLs; license listed), no clipped or overlapping text (inspect pixels, attach images).
3. Arabic shaping and RTL checked by eye on every AR card.
4. Works on Android Chrome emulation: download works, `navigator.share` with files where supported, else copy link, else download.
5. Tests: node tests for text fitting and contract, plus the headless-browser script saved under `e2e/` with its output.
