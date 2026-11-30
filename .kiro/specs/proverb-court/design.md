# Proverb Court — Design (v0.1)

## 1. High-level architecture

```
browser                        shared JS engine (ESM)              static assets
┌─────────────────────┐        ┌────────────────────────────┐      ┌───────────────┐
│  app/               │        │  engine/                   │      │  data/        │
│  ├── index.html     │◄──────►│  ├── calendar.js           │      │  cairo.json   │
│  ├── main.js        │  ESM   │  ├── metrics.js            │      │  alexandria.  │
│  ├── ui.js          │        │  ├── verdicts.js           │      │  aswan.json   │
│  ├── router.js      │        │  └── intervals.js          │      │  winchester.  │
│  ├── i18n.js        │        └────────────────────────────┘      └───────────────┘
│  └── style.css      │
└─────────────────────┘        claims/
                                ├── C1.json  C2.json  C3.json
                                ├── C6.json  G1.json
                                └── (schema §2 of requirements)

tests/                         Node 18+ test runner (node --test)
├── calendar.test.js           P1–P5
├── metrics.test.js            P6–P8, P10–P12
├── verdicts.test.js           P7, P9, P13
└── fixtures/
    └── coptic_fixture.json    27,759-row Gregorian→Coptic table
```

The engine modules are plain ESM with no browser or Node globals. `import` paths are relative so they
work from both `app/main.js` and `tests/*.test.js` without a bundler.

---

## 2. Engine modules

### engine/calendar.js
Exports:
- `toCoptic(isoString) → {year, month, day}` — converts a Gregorian ISO date.
- `fromCoptic({year, month, day}) → isoString` — inverse (P1).
- `copticMonthName(month, lang) → string` — 'ar'|'en', months 1–13.
- `isCopticLeap(year) → bool` — `year % 4 === 3`.
- `copticMonthLength(year, month) → 5|6|30` — (P2).
- `gregDateToCopticYear(isoString) → number` — shortcut for period block assignment (R9).

Algorithm: epoch is Coptic year 1 month 1 day 1 = Julian 284-08-29. Count elapsed days from the fixed Julian Day Number, then divide into 4-year cycles (1460 days / 1461 for leap cycle). No external library needed; all arithmetic in pure JS with BigInt-free integers.

### engine/metrics.js
Exports:
- `loadSeries(placeData) → Series` — wraps the parallel arrays with a typed accessor: `get(isoDate, variable) → number|null`.
- `copticMonthWindows(series, copticYear) → Map<month, isoDate[]>` — returns all dates in each Coptic month for one Coptic year.
- `checkCompleteness(dates, series, variable) → {ok, missingCount, missingFrac}` — R10 gate.
- `computeMetric(interpretation, series, copticYears) → {hitYears, totalYears, hitRate, n}` — dispatches on `interpretation.metric.aggregation`:
  - `rank` — for each Coptic year, rank months by their aggregate value; hit if `target_month` is in top `top_k` (P10: strict, ties excluded from top position).
  - `count_days` — for each Coptic year, count days in target month where variable ≥ threshold; hit if that month ranks top `top_k` among all months.
  - `delta` — sign of (target_month aggregate − preceding_month aggregate); hit if positive.
  - `conditional` — G1: P(≥40 wet days in next 40 | Jul 15 wet) vs base rate.
- `computePeriodBlocks(interpretation, series) → Block[3]` — three 25-Coptic-year blocks (R9), each produces its own `{hitRate, n, lower, upper}`.

All functions are pure (no I/O, no globals). The `threshold_gte` and `top_k` parameters come from the interpretation object so sliders in the UI only need to clone and mutate that object, then call `computeMetric` again (R8, no network).

### engine/verdicts.js
Exports:
- `wilson95(successes, n) → {lower, upper}` — Wilson score interval (P9).
- `applyVerdictRules(rules, hitRate, n, chanceBaseline) → verdictKey` — returns one of four fixed keys (P7):
  - `"supported"` — hitRate ≥ rules.supported_min AND hitRate / chanceBaseline ≥ rules.min_lift_over_chance.
  - `"partially_supported"` — hitRate ≥ rules.partial_min.
  - `"not_supported"` — otherwise.
  - `"not_testable"` — bypassed; claim-level flag prevents this path being reached.
- `chanceBaseline(interpretation) → number` — 1/12 for rank-among-12, 1/2 for delta, computed from interpretation schema.
- `formatVerdict(key, lang) → string` — exact fixed strings from requirements §3 R4 vocabulary (P13).

### engine/intervals.js
Thin wrapper; exports only `wilson95` re-exported from verdicts.js for direct test import.

---

## 3. Data flow — predict-before-reveal

```
user opens claim page
        │
        ▼
router loads claim JSON + place data (fetch, one-time per session, cached)
        │
        ▼
ui.js shows: Arabic text, English text, source, definition, proxy label if any
        │
        ▼ [R0 gate]
Belief widget: "Do you believe this saying?" [Believe] [Doubt] [Skip]
  → answer stored in sessionStorage keyed by claimId+placeId
        │
        ▼
computeMetric() runs client-side → result object
        │
        ▼
Verdict panel animates in (stamp reveal)
  ┌─────────────────────────────────────┐
  │  COURT STAMP (visual, R17)          │
  │  Verdict: "supported"               │
  │  Hit rate: 69%  n=75  chance=8.3%   │
  │  95% CI: [58%, 78%]                 │
  │  ERA5 reanalysis · Open-Meteo (R13) │
  └─────────────────────────────────────┘
        │
        ▼
Bet result banner: "You said: Believe ✓ The data agreed" (R0 outcome)
        │
        ▼
Definition slider (adjustable params, R8) → triggers re-compute in-place, no stamp re-animation
Period blocks (R9) rendered below stamp
```

---

## 4. Bilingual RTL/LTR UI (R14)

- One HTML document; `<html lang="ar" dir="rtl">` / `<html lang="en" dir="ltr">` toggled by i18n.js.
- All layout via CSS logical properties (`margin-inline-start`, `padding-inline-end`, `border-inline-start`, etc.); no `left`/`right` in layout rules.
- `i18n.js` maintains a `translations` object keyed `{ar, en}` for every string. UI elements carry `data-i18n="key"` attributes; a single `applyLang(lang)` call updates all `textContent` values.
- Arabic font: system Arabic stack (`'Noto Naskh Arabic', 'Cairo', system-ui`). Latin: `system-ui`. No external font network calls.
- Coptic month names shipped in both languages in `engine/calendar.js`.
- Language preference stored in `localStorage`; reflected in URL hash (e.g., `#lang=ar`) for shareability.

---

## 5. URL scheme (R15)

```
/index.html#/claim/C2/place/cairo?interp=C2-a&threshold_gte=50&top_k=1&lang=ar
```

`router.js` reads the hash on load and on `hashchange`. All parameters are URL-safe; the router rebuilds the
hash whenever a slider or select changes so the URL stays in sync. No server-side routing needed.

---

## 6. Verdict / stamp presentation (R17)

The stamp is a CSS-only component (`div.stamp`):
- Circular border with `border-radius: 50%` and a double-rule inner ring.
- Text inside is the verdict key rendered in smallcaps, rotated ±5 ° with `rotate()`.
- Color: `supported` → deep green, `partially_supported` → amber, `not_supported` → burgundy, `not_testable` → slate.
- Reveal animation: stamp starts at `opacity:0; scale:1.3` → `opacity:1; scale:1.0` over 400 ms (CSS `@keyframes`), triggered by adding class `.revealed`.
- The exact fixed vocabulary text is always rendered as plain `<p>` text beneath the stamp graphic; the stamp graphic is decorative (`aria-hidden="true"`).

---

## 7. Methodology page (R16)

Static `app/methodology.html`. Contains:
1. Data source: ERA5 reanalysis via Open-Meteo historical API; not station records; ~25 km grid.
2. UTC offset caveat (fixed +2 offset; day boundaries may shift 1 hour).
3. Verdict rules table (reproduced from claims JSON `verdict_rules`).
4. Pre-existing analysis disclosure (C1, C2 exploratory run on Nov 30 before defaults were written).
5. Threshold change log (links to `METHODOLOGY.md`).
6. Attribution: exact Open-Meteo / Copernicus ERA5 wording (placeholder; to be filled from licence page, open item §7 of requirements).

---

## 8. File layout

```
proverb-court/
├── index.html                # SPA shell; claim list + routing
├── app/
│   ├── main.js               # bootstrap: load claims, attach router
│   ├── router.js             # hash-based routing
│   ├── ui.js                 # render functions (catalog, claim page, verdict, sliders)
│   ├── i18n.js               # bilingual strings + lang switcher
│   └── style.css             # design tokens, stamp, logical layout
├── app/methodology.html      # static methodology page
├── engine/
│   ├── calendar.js
│   ├── metrics.js
│   ├── verdicts.js
│   └── intervals.js
├── claims/
│   ├── C1.json  C2.json  C3.json  C6.json  G1.json
│   └── schema.json           # JSON Schema for claim files
├── data/
│   ├── cairo.json  alexandria.json  aswan.json  winchester.json
│   └── README.md             # variable list, units, provenance
├── tests/
│   ├── calendar.test.js
│   ├── metrics.test.js
│   ├── verdicts.test.js
│   └── fixtures/
│       └── coptic_fixture.json
├── scripts/
│   └── build_data.py         # already run; not re-run at runtime
├── METHODOLOGY.md
├── README.md
└── package.json              # {"type":"module"}, scripts: test, build
```

---

## 9. Build and deploy

- `npm test` → `node --test tests/*.test.js` (no transpiler).
- No bundler required; the browser loads ESM directly from the repo (GitHub Pages serves static files).
- `scripts/build_data.py` is run offline; outputs are committed. Raw Open-Meteo responses are not committed.
- GitHub Actions: on push to `main`, run `npm test`; if green, deploy `gh-pages` from repo root.
