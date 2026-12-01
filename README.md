# Proverb Court «محكمة الأمثال»

Are weather proverbs true? Proverb Court puts seven folk sayings — Egyptian
(Coptic-calendar) and British — on trial against 76 years of ERA5 daily
reanalysis (1950–2025), and returns a verdict with the numbers in the open:
definition, years tested, chance baseline, 95% interval, and the reanalysis
caveat.

**Live:** https://ahmedalsharqwi2-gif.github.io/proverb-court/app/

Built for Kiroween 2026. Free tools only; no paid services.

## What it does

- Seven proverbs, each with a frozen, pre-registered statistical definition
  (see `claims/*.json` and `METHODOLOGY.md`).
- Every threshold was frozen before the corresponding metric was first run;
  no threshold was tuned after seeing results. `tests/claims_consistency.test.js`
  re-derives every stored verdict from the frozen rules and the shipped
  statistics.
- Verdict vocabulary: SUPPORTED / NOT SUPPORTED / INCONCLUSIVE / NOT TESTABLE
  «مدعوم / غير مدعوم / غير حاسم / لا يُختبر».
- A belief bet before the reveal: you predict whether the proverb will hold,
  then the verdict lands.
- Geographic comparison: every verdict is shown side by side for Cairo,
  Alexandria and Aswan, with a generated takeaway of where the saying holds
  and where it fails (`app/compare.js`).
- An evidence file under each verdict: every tested year as a tick strip,
  the interval with all its labels, and the three 25-year eras on one scale
  (`app/explorer.js`, per-year data in `app/yearly.json`).
- Shareable verdict cards: 1080×1080 and 1080×1920 SVG cards in both
  languages, with a scannable QR back to the claim page (`app/sharecard.js`).
- Full bilingual UI (English / Egyptian Arabic) with strict language
  separation — no mixing, enforced by `tests/i18n_purity.test.js`.

## Data

ERA5 reanalysis via the Open-Meteo archive API: daily tmin, tmax, mean wind,
gusts, precipitation (and wind direction for Winchester/London), 1950–2025,
for Cairo, Alexandria, Aswan, Winchester, London. Reanalysis (~25 km grid),
not station records — stated on every verdict.

## Provenance and prior work (disclosure)

- The Egyptian proverbs and the Coptic-calendar framing come from an earlier
  exploratory analysis by the same author (pre-hackathon). That exploration
  looked at raw weather patterns around Coptic months with no frozen
  definitions and no verdicts. For this entry, every claim definition,
  threshold and verdict rule was re-frozen from scratch before any metric was
  run (see the freeze log in `METHODOLOGY.md`), the Amshir interpretation was
  corrected to gusts after review, and all fixtures were regenerated from the
  raw ERA5 pulls. No exploratory result was reused as a verdict.
- Wording sources for each proverb are cited in `claims/*.json` (press usage
  attestations for the Egyptian sayings; Inwards, *Weather Lore*, 1893 via
  Project Gutenberg #46338 for Candlemas; Met Office and BBC for St Swithin's;
  Farmers' Almanac for lion/lamb).

## How it was built

- **Kiro** was used for spec drafting, the initial engine/scaffold, and test
  design (14 genuine sessions; see `KIRO_USAGE_LOG.md` for the honest log,
  including where the monthly quota ran out and remaining work was completed
  by hand).
- **Muse** contributed design direction and two rounds of critique (verdict
  vocabulary, interval visualization, the predict-before-reveal bet).
- **Sanad** reviewed wording, design, and the demo script.
- Root `.kiro/` directory contains the specs and steering used.

## Development

```sh
node --test tests/*.test.js   # 152 tests
node scripts/compute_verdicts.mjs   # recompute app/verdicts.json from data/
```

No build step; the app is static HTML/JS/CSS served from `app/` (+ `index.html`
redirect at the root).

## License

MIT (code). Proverb texts are folklore; press sources are cited for usage
attestation only.
