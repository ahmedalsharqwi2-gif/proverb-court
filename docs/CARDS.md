# Share cards (Phase 7), Direction 2 "The Courtroom Paper"

Branch `dev/cards`. Files: `app/sharecard.js` (model, layout, SVG, panel), `app/cardpng.js` (fonts, canvas PNG,
SVG with embedded fonts, download, native share), `app/share.css`, `app/fonts/` (OFL, see `LICENSES.md`),
`tests/sharecard.test.js`, `e2e/`.

## How it works
- One **scene** (flat list of drawing ops) is built per card by `buildCardScene({claim, interp, place, v, lang, size, claimIndex})`.
  The SVG (preview, SVG download) and the PNG (canvas) are both drawn from that scene, so they cannot drift apart.
- **PNG** is drawn directly on a canvas, not by rasterising an SVG image (an SVG loaded through `<img>` cannot fetch
  webfonts). Fonts are the OFL files in `app/fonts/`, loaded with `FontFace` before measuring or drawing. Arabic shaping
  and RTL come from canvas text with `ctx.direction = 'rtl'`. Letter-spaced Latin caps are placed glyph by glyph
  (`ctx.letterSpacing` is missing in some browsers). `renderCardPNG` decodes its own output and throws if the size is wrong.
- **SVG download** embeds the fonts it uses as base64 (about 0.9 MB), so it renders the same outside the app.
- Layout is measured (real canvas metrics once fonts load; a calibrated estimate in node tests and on first paint, after
  which the panel previews are rebuilt with real metrics).
- Every figure comes from `v` through `cardModel(v, lang)`. Nothing is recomputed or hard-coded.

## Content rules that were decided here
- The stamp and colour use `v.verdict_key` (what the verdict page stamps). The first version used
  `interval_verdict_key`, which disagrees for C2/Cairo, C2/Alexandria, C2-b/Alexandria (interval says supported, the
  ruling is NOT SUPPORTED). Fixed and covered by a test.
- Ledger rows per metric kind: hit-rate claims (years hit of n, chance baseline, 95% interval), G1 (condition years that
  hit of n, base rate, 95% interval of the difference), UK1 (condition years of n, share in other years, interval of the
  difference in points), UK2 (lamb endings after lion starts, chance 33.3%, 95% interval).
- Attribution + qualification line on every card: ERA5 reanalysis via Open-Meteo (CC BY 4.0), 1950-2025, a model
  estimate, not station records, result for this definition only. No "proves".
- Inconclusive and insufficient-data verdicts get a warn stamp and "The data cannot decide." Not-testable claims have no card.
- The tested definition is shown **whole or not at all** (never clipped, so it cannot misstate what was tested). It fits on
  roughly half the square cards and most story cards; the proverb always wins the space.
- A saying that needs more than 3 lines steps down 4px at a time (floor about 72% of the spec size) instead of being cut.
  Today only UK1 EN needs this (60px instead of 64/76). `validateScene` fails the build if it is still cut.
- Sizes: Ahmed's spec (1080x1080, 1080x1920) over Muse's 1350. Story keeps all text inside y 200..1680. The stamp is 320px
  on story (Muse said 360; 360 did not leave room for the ledger on 3-line AR sayings) and 300px on square.
- File names: `proverb-court-<claim>-<place>-<lang>-<size>.png`; a claim's non-default interpretation adds its id
  (`proverb-court-C2-C2-b-cairo-...`) so two downloads never overwrite each other.
- QR encodes `<origin><path>#lang=..&claim=..&interp=..&place=..` (error correction M, whole-pixel modules, quiet zone
  at least 4 modules, tested). The short URL printed beside it is the same string without the hash. Outside http(s)
  (file://) it falls back to the GitHub Pages URL.

## Panel states (`buildSharePanel`)
- No bet: one disabled button "Bet first to share" (AR: راهن الأول عشان تشارك), no previews, no numbers.
- Ready: 4 previews, per-card "Download PNG" and "SVG", then Share, Copy link, Download all 4.
- Generating: the clicked button reads "Preparing…" and is disabled until the file is ready; failures show a status line.
- Share order: native share with the PNG file (story size, current language) -> native share of the link -> copy link ->
  download. Cancelling the sheet is not an error.

## Verification (all re-runnable)
- `node --test tests/*.test.js` (182 pass: layout over all 15 verdicts x 4 variants, contract, stamp rule, Eastern digits,
  no Latin in AR, QR url, file names).
- `e2e/run_cards.sh` renders every card (60) to PNG in headless Chrome, then `e2e/verify_cards.py` checks: exact pixel size,
  QR decoded with OpenCV equals the card's URL, glyph coverage of every drawn string against the font's cmap, no ink outside
  the 60px safe band / story safe zone, scene overlap checks, OCR finds the proverb on EN cards. Output in `e2e/out/verify.txt`.
- `e2e/run_android.sh`: mobile Android UA, download anchor behaviour, the four share paths, panel states, and screenshots of
  the real app with a bet placed. Limitation: headless Chrome here has no device-emulation protocol, so the viewport floor is
  500px wide and touch events are not simulated; real-device Android Chrome is not tested.

## Requests to integrator
1. `docs/CARD_DATA_CONTRACT.md` lists `claim.proverb.ar/en` and `interp.name/definition`; the real fields are
   `text_ar`, `text_en`, `label_ar`, `label_en`. The generator uses the real ones.
2. RESOLVED 2026-12-01: `app/explorer.js` colours the band and blocks with `verdict_key` (the published verdict), so the Explorer, the stamp and the cards agree. `interval_verdict_key` is stored in verdicts.json only and is not shown anywhere.
3. Arabic card strings (`CARD_STR.ar` in `app/sharecard.js`) need Sanad's review. Short list: التعريف المُختبَر, شوف الأدلة,
   السنوات المصيبة, احتمال الصدفة, فاصل ٩٥٪, سنوات الشرط المصيبة, البيانات لا تحسم, the attribution line, and the
   "Bet first" label.
4. `index.html` still loads the same fonts from Google Fonts; exports no longer depend on that.
5. D3 re-skin: share cards are intentionally D2 print style and do not read app CSS tokens at runtime (hex values mirror
   `:root` in `C` at the top of `sharecard.js`). Only `app/share.css` (panel chrome) needs the D3 look.
