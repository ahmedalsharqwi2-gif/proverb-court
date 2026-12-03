# Architecture

Proverb Court is a static site with no build step. Frozen data goes into a pure
engine, the engine writes stored verdicts, and the browser app renders those
verdicts and re-runs the same engine for the Lab. This page lists real files only.

```mermaid
flowchart LR
  subgraph DATA["data (frozen, SHA-256 in data/MANIFEST.json)"]
    D["data/*.json: 13 places, ERA5 daily series 1950-2025<br/>data/locations.json (registry)"]
    C["claims/*.json: C1 C2 C3 C6 G1 UK1 UK2<br/>claims/definitions/FR-01-v1.0.md, FR-03-v1.1.md"]
  end
  subgraph ENGINE["engine/ (pure ESM, no DOM, no I/O)"]
    E1["calendar.js (Coptic dates)"]
    E2["metrics.js (loadSeries, metrics, rank, hit years)"]
    E3["intervals.js (Wilson)<br/>student_t.js (Welch)"]
    E4["verdicts.js (verdict vocabulary and rules)"]
    E5["fr.js (FR-01, FR-03)<br/>lab.js (Science Lab)<br/>locations.js (generated)"]
  end
  subgraph STORED["stored verdicts (app/)"]
    V["verdicts.json, yearly.json<br/>fr_results.json, seasonal_baseline.json"]
  end
  subgraph APP["app/ (static HTML/JS/CSS)"]
    A1["index.html, main.js, route.js"]
    A2["ui.js (home, claim), tour.js"]
    A3["compare.js, explorer.js, reading.js, atlas.js,<br/>france.js, calendar.js, challenge.js, classroom.js, lab.js"]
  end
  subgraph EXPORTS["exports (client side)"]
    X1["share cards: sharecard.js, cardpng.js (PNG, SVG)"]
    X2["CSV: drill.js (year table), lab.js (Lab result)"]
    X3["deep links: hash routes (#lang=..&claim=..&place=..)"]
  end
  D --> E2
  C --> E2
  E1 --> E2
  E2 --> E4
  E3 --> E4
  E2 --> E5
  E4 -->|"scripts/compute_verdicts.mjs"| V
  E5 -->|"scripts/gen_fr_results.mjs"| V
  V --> A1
  A1 --> A2
  A2 --> A3
  E5 -->|"imported in the browser"| A3
  A2 --> X1
  A3 --> X2
  A1 --> X3
```

## How a verdict is made

1. `scripts/compute_verdicts.mjs` reads `claims/*.json` and `data/*.json`,
   converts dates with `engine/calendar.js`, computes hit years with
   `engine/metrics.js`, intervals with `engine/intervals.js` or
   `engine/student_t.js`, and the verdict key with `engine/verdicts.js`.
   It writes `app/verdicts.json` and `app/yearly.json`.
2. `scripts/gen_fr_results.mjs` does the same for the two French sayings
   (`engine/fr.js`, `data/paris.json`) and writes `app/fr_results.json`.
3. `app/main.js` fetches those files and `claims/*.json`, and `app/ui.js`
   renders them. The verdict is hidden until the visitor bets.
4. Independent Python re-computations live in `validation/` (`validate.py`,
   `validate_fr.py`, `validate_datasets.py`, and others). They are not run by
   `node --test`; `tests/phase1_integrity.test.js` reads some of their stored output.

## Claim to test that guards it

Test titles below are copied from the test files. Run all of them with
`node --test tests/*.test.js`.

| Claim | Guarding test (file: title) |
| --- | --- |
| Frozen data files are never silently swapped | `tests/phase1_integrity.test.js`: data files match the SHA-256 manifest (frozen data never silently swapped) |
| Every stored verdict follows from the frozen rules | `tests/claims_consistency.test.js`: every stored verdict_key equals the frozen claim rules recomputed from the stats |
| Interval-based verdicts (Welch, conditional Wilson) follow their frozen rules | `tests/claims_consistency.test.js`: CI-based verdicts (Welch / Wilson-conditional) match their frozen supported_if rules |
| A not-supported rank verdict never has an interval above the 50% bar | `tests/claims_consistency.test.js`: a not_supported rank verdict never carries an interval above the 50% bar |
| Published hit counts match an independent re-derivation | `tests/phase1_integrity.test.js`: seasonal baseline: proverb-month hits equal the frozen verdict hit counts (C1-a, C2-a, all cities) |
| The Lab reproduces the frozen verdicts | `tests/lab.test.js`: Lab reproduces frozen C1 (Touba coldest, Cairo/Alexandria/Aswan) hit counts exactly |
| The year drill-down reproduces the frozen hit years | `tests/drill.test.js`: drilldown mapping reproduces the frozen hit YEARS exactly (C1-a, C2-a, C2-b v2 x 3 cities) |
| Engine and published table agree on random year subsets | `tests/verdict_table_property.test.js`: P14 engine on random year subsets agrees with the published verdict table |
| Coptic calendar round-trips on all 27 759 days | `tests/calendar.test.js`: fromCoptic(toCoptic(d)) === d for all 27 759 fixture dates |
| Wilson interval matches published reference values | `tests/intervals.test.js`: s=50, n=100 (p̂=0.50) → ≈ [0.4038, 0.5962] |
| Wilson bounds stay ordered for random inputs | `tests/generative.test.js`: 0 <= lower <= k/n <= upper <= 1 for random (k, n) |
| Welch interval reproduces a hand-checkable case | `tests/student_t.test.js`: welchMeanDiff reproduces a hand-checkable case |
| French results file equals what the generator writes | `tests/france.test.js`: app/fr_results.json is exactly what scripts/gen_fr_results.mjs writes |
| French thresholds equal the committed definition files | `tests/fr.test.js`: frozen thresholds are the ones in the committed definition files |
| The place registry matches the generated engine file | `tests/locations.test.js`: engine/locations.js is in sync with data/locations.json |
| English UI has no Arabic characters | `tests/i18n_purity.test.js`: EN strings contain no Arabic characters |
| Arabic UI has no Latin letters or ASCII digits | `tests/i18n_purity.test.js`: AR strings contain no Latin letters (except product names) and no ASCII digits |
| Share card stamp follows the stored verdict, not the interval | `tests/sharecard.test.js`: stamp follows verdict_key, not interval_verdict_key (C2/Cairo is NOT SUPPORTED) |
| The verdict stays sealed until the bet | `tests/betgate.test.js`: compare section seals the takeaway before the bet (one test per claim and interpretation) |
| Headline numbers (76 years, 9 sayings) are used consistently | `tests/numbers_consistency.test.js`: record length: 1950-2025 is 76 years, never "75 years of data" |
| Bare hash links route to the right screen | `tests/route.test.js`: every bare screen hash routes to screen=<name> |
| Every tour link is a real route and never pre-places a bet | `tests/tour.test.js`: every tour link is a canonical hash that the router leaves unchanged; no tour link pre-places a bet (the visitor bets themselves) |

## Not covered by `node --test`

- Rendering in a real browser (no e2e script runs in `node --test`).
- The Python validation scripts in `validation/`.
- `scripts/fetch_data.py` against the live Open-Meteo API.
