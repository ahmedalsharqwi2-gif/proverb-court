# Proverb Court «محكمة الأمثال»

Are weather proverbs true? Proverb Court puts seven folk sayings — Egyptian
(Coptic-calendar) and British — plus two French sayings tested on Paris (nine sayings in all), on trial against ERA5 daily reanalysis
(1950–2025: 76 calendar years, 75 complete Coptic years), and returns a verdict with the numbers in the open:
definition, years tested, chance baseline, 95% interval, and the reanalysis
caveat.

**Live:** https://ahmedalsharqwi2-gif.github.io/proverb-court/app/

Built for Kiroween 2026. Free tools only; no paid services.

## The question

A weather proverb is a prediction with no sample size attached. «طوبة تخلي الشابة كركوبة» ("Touba makes the young woman hunch over") is a claim about which month is coldest; «أمشير أبو الزعابيب» is a claim about wind. People repeat them for decades and nobody checks whether the month they name is actually the coldest one in the record. Proverb Court checks, and it publishes the check so a reader can disagree with it: the exact rule the saying was reduced to, the years tested, what chance alone would give, and a 95% interval. When the data cannot separate the saying from chance, the verdict is INCONCLUSIVE, not a headline.


## What it does

- Seven proverbs, plus two French sayings tested on Paris (nine sayings in all), each with a
  published, frozen statistical definition
  (see `claims/*.json` and `METHODOLOGY.md`). Freeze status is disclosed per
  claim: C3, G1, UK1 and UK2 were committed together with their first
  verdicts and were not pre-registered; C1 and C2 were pinned after exploratory reads (see the disclosure
  below). No threshold was tuned after the frozen verdicts shipped.
- `tests/claims_consistency.test.js` re-derives every stored verdict from
  the frozen rules and the shipped statistics. That check proves the
  verdicts reproduce from the published rules; it does not prove the order
  in which they were frozen, and neither does the git history (claims and
  verdicts were committed together, e.g. 802ce15 / 1a38ab9).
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
- Shareable verdict cards: 1080×1080 and 1080×1920, as SVG and PNG, in both
  languages, with a scannable QR back to the claim page (`app/sharecard.js`,
  `app/cardpng.js`).
- Science Lab: write your own rule for a saying and run it. Results are
  labelled exploratory and never replace a published verdict (`app/lab.js`).
- Coptic calendar: thirteen months with Gregorian dates computed from the
  chosen Coptic year, and only sayings that have a printed source
  (`app/calendar.js`).
- Belief Challenge: seven cases, predict first, then see the verdict, the
  numbers and the claim's published rule. A match tally, not a score
  (`app/challenge.js`).
- Classroom mode: pick cases, share one class link, print a worksheet and an
  answer sheet. Static; no accounts; no live board (`app/classroom.js`).
- The app makes no third-party requests: fonts are served from the site, and
  there are no analytics or cookies.
- Full bilingual UI (English / Egyptian Arabic) with strict language
  separation — no mixing, enforced by `tests/i18n_purity.test.js`.

## Example: one verdict, end to end

Every verdict is stored with the numbers behind it, so the claim can be re-checked without re-running anything. From `app/verdicts.json`, the first interpretation of the Touba saying in Cairo:

```json
"C1/C1-a/cairo": {
  "hitYears": 53, "n": 75,
  "hitRate": 0.7067,
  "lower": 0.5956, "upper": 0.7976,
  "chance_baseline": 0.0833,
  "verdict_key": "supported",
  "blocks": [ { "label": "1667-1691 A.M.", "hitRate": 0.72, "n": 25, "overlap": true } ]
}
```

Read it as: in 53 of 75 complete Coptic years the month the saying names was the coldest of the twelve by mean daily minimum temperature, against a 1-in-12 baseline (8.3%), with a 95% interval of 59.6-79.8% that does not reach chance. The three 25-year eras are shown with their own intervals so a reader can see whether the effect is stable or an artefact of one stretch.

To recompute that file from the raw pulls and the frozen rules:

```sh
node scripts/compute_verdicts.mjs       # rewrites app/verdicts.json
git diff --exit-code app/verdicts.json  # no diff means the shipped numbers reproduce
```

CI runs those two commands on every push (`.github/workflows/ci.yml`), so a rule change that no longer matches the shipped statistics fails the build.

## Data

Weather data: ERA5 reanalysis (ECMWF/Copernicus Climate Change Service), accessed via the Open-Meteo Historical Weather API. Sources: [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api) (data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); [terms](https://open-meteo.com/en/terms)), [ERA5 on the Copernicus Climate Data Store](https://doi.org/10.24381/cds.adbb2d47) ([Copernicus licence](https://cds.climate.copernicus.eu/licences/licence-to-use-copernicus-products)). Contains modified Copernicus Climate Change Service information 2026. Neither the European Commission nor ECMWF is responsible for any use that may be made of the Copernicus information or data it contains.

ERA5 reanalysis via the Open-Meteo archive API: daily tmin, tmax, mean wind,
gusts, precipitation (and wind direction for London), 1950–2025,
for 13 places in 9 countries. Reanalysis (~25 km grid),
not station records — stated on every verdict.

The data covers 1950 to 2025; the plan is to extend it as each new full year
completes.

## Provenance and prior work (disclosure)

- The Egyptian proverbs and the Coptic-calendar framing come from an
  exploratory analysis by the same author, run on 2026-11-30, inside the
  hackathon window. Its scripts and the first Coptic-calendar code were
  written by Claude (Anthropic), not Kiro. That exploration looked at raw
  weather patterns around Coptic months with no frozen definitions and no
  verdicts.
- Freeze status is not uniform, and it is disclosed per claim. C3, G1, UK1
  and UK2 were committed together with their first verdicts and were not
  pre-registered. Only FR-01 and FR-03 (France) were registered with a hash
  before any computation. C1 and C2 were also pinned late: exploratory numbers (Touba ~70%; Amshir
  ~8% under the mean-wind definition) were seen before those two definitions
  were pinned, and C2's primary interpretation was changed from mean wind to
  gusts after that result. For this entry, all fixtures were regenerated
  from the raw ERA5 pulls, and every stored verdict is re-derived from the
  frozen rules by the consistency test above. No exploratory output was
  shipped as a verdict.
- Wording sources for each proverb are cited in `claims/*.json` (press usage
  attestations for the Egyptian sayings; Inwards, *Weather Lore* (3rd ed., London: Elliot Stock, 1898, p. 21)
  via the Internet Archive for Candlemas; Met Office and BBC for St Swithin's;
  Wikipedia, MetLink (Royal Meteorological Society) and Farmers' Almanac for
  lion/lamb).

## How it was built

- **Kiro** was used for spec drafting, the initial engine/scaffold, and test
  design (14 genuine sessions; see `KIRO_USAGE_LOG.md` for the honest log,
  including where the monthly quota ran out and remaining work was completed
  by hand).
- **Muse** (an AI design-consultation tool) contributed design direction
  and two rounds of critique (verdict vocabulary, interval visualization,
  the predict-before-reveal bet). The final design was implemented in this
  repo by the author; Muse's output is used as advice, not copied assets.
- **Sanad** (a colleague's AI assistant, acting as an independent reviewer)
  reviewed wording, design, and the demo script. All final decisions and all
  shipped code and copy are the author's.
- Root `.kiro/` directory contains the specs and steering used.

## Development

```sh
node --test tests/*.test.js   # 279 tests
node scripts/compute_verdicts.mjs   # recompute app/verdicts.json from data/
```

No build step; the app is static HTML/JS/CSS served from `app/` (+ `index.html`
redirect at the root).

### Run it locally

Requires Node.js 20 or newer for the tests and scripts (CI runs Node 20; the
tests also pass on Node 24). The app itself needs only a static file server and
a modern browser. Serve the repository root, not `app/`, because the app loads
`../data/*.json`:

```sh
python3 -m http.server 8000   # or: npx serve .
# then open http://localhost:8000/   (redirects to /app/)
```

## Repository layout

```
app/            the static app: index.html, UI modules (compare.js, explorer.js, lab.js,
                sharecard.js, calendar.js, challenge.js, classroom.js), i18n, verdicts.json,
                yearly.json, vendored d3 and fonts
engine/         the statistics: metrics.js, intervals.js, student_t.js, verdicts.js,
                calendar.js (Coptic month to Gregorian), locations.js, fr.js, lab.js
claims/         one frozen JSON definition per proverb: text in both languages, wording
                sources, the testable interpretation(s), thresholds and chance baseline
data/           per-place daily series pulled from ERA5 via Open-Meteo, plus locations.json
validation/     independent audit scripts and reports (sensitivity, supplementary, datasets)
scripts/        compute_verdicts.mjs (rebuild verdicts), fetch_data.py, generators, checks
tests/          node:test suite: claims consistency, intervals, calendar, i18n purity, cards
e2e/            headless-browser checks for the card and Android layouts
docs/           architecture, product notes, card data contract, design specs
.kiro/          the specs and steering used while building with Kiro
```

## License

MIT (code). Proverb texts are folklore; press sources are cited for usage
attestation only.
