# Proverb Court — Requirements (v0.2, corrected)

Category: **Frankenstein** (folklore text + Coptic calendar + reanalysis climate data, stitched into one app).
Built with Kiro CLI (spec-driven). Corrections from the Nov 30 exploratory review are folded in:
ERA5 has `wind_gusts_10m_max` (verified live), R9 blocks are defined in Coptic years, fixture numbers corrected,
scope set to 7 proverbs (4 Egyptian, 3 British), and predict-before-reveal is a mandatory gate before every verdict.

## 0. Product in one paragraph
Pick a weather saying, a place, and a definition of what the saying means. First you place a bet: do you believe it?
Then the app tests the saying against 75 years of daily weather data and stamps a verdict **with the definition,
sample size, chance baseline and uncertainty shown** — and shows whether your bet was right. You can change the
definition and watch the verdict move, instantly, with no network call.
Verdict vocabulary (fixed): `supported` / `partially supported` / `not supported under this definition` / `not testable with this data`.

## 1. Proverb pack (5 total)

| ID | Saying (short) | Pack | Type | Places | Source status |
|----|----------------|------|------|--------|---------------|
| C1 | طوبة تخلي الصبية كركوبة (Touba = coldest month) | EG | rank (monthly mean of daily tmin) | Cairo, Alexandria, Aswan | wording research pending (Sanad) |
| C2 | أمشير أبو الزعابير الكتير (Amshir = month of gales) | EG | PRIMARY: gust-day counting per Coptic month (days with wind_gusts_10m_max >= adjustable threshold). SECONDARY (labeled): rank by monthly mean of wind_speed_10m_max | same | wording research pending (Sanad) |
| C3 | بابة خش واقفل البوابة (Paopi = cold arrives) | EG | delta: mean tmin in Paopi vs preceding month Hathor, per year | same | wording research pending (Sanad) |
| C6 | برمهات روح الغيط وهات قمحات عدسات بصلات (Baramhat harvest saying) | EG | not testable (showcase) | — | wording research pending (Sanad) |
| G1 | St Swithin's Day: rain on 15 July → 40 wet days | Global | conditional: P(at least 40 wet days in the 40 days following Jul 15 | Jul 15 wet) vs base rate | Winchester, UK | Met Office weather-lore page + BBC religion page (English rhyme, traditional) |

Dropped per gates: C4 (weak blog source), C5 (meaning unresolved), G2 (optional extra, cut for scope).

## 2. Claim schema (data contract)
```json
{
  "id": "C2",
  "text_ar": "...", "text_en": "...",
  "source": {"citation": "...", "wording_verified": false},
  "testability": "testable | proxy | not_testable",
  "not_testable_reason": null,
  "interpretations": [{
    "id": "C2-a",
    "label_en": "Amshir has the most gale days of any Coptic month",
    "calendar": "coptic",
    "metric": {"variable": "gust", "aggregation": "count_days", "threshold_gte": 50},
    "comparison": {"type": "rank", "target_month": 6, "top_k": 1},
    "verdict_rules": {"supported_min": 0.50, "partial_min": 0.25, "min_lift_over_chance": 2.0},
    "adjustable": ["threshold_gte", "top_k"]
  }]
}
```
Thresholds are written **before** the claim is first run; changes are logged in `METHODOLOGY.md` with a reason.
**Disclosure:** C1 and C2 were run once in an exploratory script (Nov 30) before these defaults were set; they were
not blind. This is stated on the methodology page and in the README (pre-existing analysis disclosure).

## 3. Requirements (EARS)

**R0 Predict-before-reveal.** WHEN the user opens a testable claim, the system SHALL ask for their belief
(believe / doubt / skip) BEFORE showing any verdict, and SHALL show afterward whether the data agreed with them.
**R1 Catalog.** The system SHALL list all claims, grouped by pack, with Arabic and English text and a source citation.
**R2 Place selection.** WHEN the user selects a place, the system SHALL evaluate the claim using that place's data only.
**R3 Interpretation.** The system SHALL show every interpretation of a claim with its plain-language definition BEFORE any result.
**R4 Verdict.** WHEN a claim is testable, the system SHALL display exactly one verdict from the fixed vocabulary, plus hit rate, n, chance baseline, and a 95% Wilson interval.
**R5 Chance baseline.** The system SHALL report the hit rate pure chance would give for the claim type (e.g. 1/12 for "month X is the extreme of 12").
**R6 Not testable.** WHEN a claim cannot be tested with the available variables, the system SHALL state the reason and SHALL NOT display any numeric verdict.
**R7 Proxy label.** WHEN a claim is tested through a proxy variable, the system SHALL label it "proxy" and explain the substitution.
**R8 Adjustable definition.** WHERE an interpretation declares adjustable parameters, the system SHALL let the user change them and SHALL recompute the verdict client-side, without a network request.
**R9 Period comparison.** The system SHALL show hit rates for three blocks of 25 COPTIC years (1667–1691, 1692–1716, 1717–1741 A.M.) with intervals, labeled as Coptic years. IF the intervals overlap, THEN the system SHALL NOT describe a trend.
**R10 Data completeness.** IF a series has more than 1% missing days in the analysed windows, THEN the system SHALL refuse to produce a verdict for it and say why. (Current data: 0 nulls on all variables, all 4 places, 1950-2025.)
**R11 Calendar correctness.** The system SHALL convert Gregorian dates to Coptic dates and back losslessly for every date 1900-01-01 to 2099-12-31. Leap rule: Coptic year y is leap iff y mod 4 == 3; the leap day is the 6th day of month 13 (Nasi).
**R12 Static data.** The system SHALL ship all weather data as static files (4 place JSONs, ~0.75MB gzipped total) and SHALL NOT call any weather API at runtime.
**R13 Attribution.** The system SHALL show data attribution on every results screen: Open-Meteo.com and Copernicus ERA5 (exact wording from open-meteo.com licence page).
**R14 Bilingual.** The system SHALL provide all interface text in Arabic (RTL) and English, switchable live.
**R15 Shareable result.** The system SHALL encode claim, interpretation, place and adjusted parameters in the URL.
**R16 Methodology page.** The system SHALL include a page stating: data source (reanalysis, not station records), resolution (~25km ERA5), verdict rules, the section-2 disclosure, and the fixed +2 timezone offset caveat (Open-Meteo pins the UTC offset at request time; historical day boundaries may shift one hour).
**R17 Verdict stamp.** The verdict display SHALL have a distinct visual "court stamp" identity, but the fixed vocabulary text stays exact.

## 4. Correctness properties (PBT targets)

> Note (2026-12-01): these properties are implemented as property-structured tests (enumerated and exhaustive cases), plus seeded generative tests in `tests/generative.test.js`. No property-based testing library was used.

| ID | Property | Maps to |
|----|----------|---------|
| P1 | For every Gregorian date in [1900, 2099]: `fromCoptic(toCoptic(d)) == d` | R11 |
| P2 | In every complete Coptic year, months 1-12 have 30 days; month 13 has 6 days iff year mod 4 == 3, else 5 | R11 |
| P3 | Consecutive Gregorian days advance the Coptic date by exactly one day, or roll month/year | R11 |
| P4 | Monthly windows of a Coptic year partition its days: no overlap, no gap | R3, R9 |
| P5 | Differential: `toCoptic` agrees with the exploratory Python converter on the 27,759-date fixture (1950-2025) | R11 |
| P6 | Adding a year where the claim holds never lowers the hit rate; adding a failing year never raises it | R4 |
| P7 | Verdict is total and deterministic: any valid input gives exactly one verdict, independent of year order | R4 |
| P8 | Raising a "greater-than" threshold never increases the hit count | R8 |
| P9 | Wilson interval: `0 <= lower <= rate <= upper <= 1`; width never grows as n grows at fixed rate | R4 |
| P10 | Ties never count as a hit for a strict "extreme" claim; tie handling documented | R4 |
| P11 | A series failing R10 produces no verdict | R10 |
| P12 | A `not_testable` claim never renders numeric result fields | R6 |
| P13 | Every claim and verdict label has non-empty Arabic and English text | R14 |

Baseline fixtures (regenerated after the gust fix; exploratory run values were Touba coldest 52/75 = 69%,
Amshir windiest-by-mean-wind 3/75 = 4% vs 8.3% chance — the fixture exists because R5 exists).

## 5. Design constraints
- Static site on GitHub Pages (free). One JS engine (calendar, metrics, verdicts) shared by the browser app and Node tests.
- Data build script `scripts/build_data.py` (already run) writes `data/<place>.json`; the raw Open-Meteo responses are not committed.
- No runtime network for data (R12); system or self-hosted fonts only.
- Premium visual bar: deliberate typography, a real court/stamp identity, smooth predict → reveal motion. Design critique rounds with Muse before final.

## 6. Steering summary (`.kiro/steering/product.md`)
1. Never show a verdict without: definition, n, chance baseline, interval, reanalysis caveat.
2. Never show a verdict before the belief gate (R0) is answered or explicitly skipped.
3. Verdict wording is fixed; no "busted/confirmed" text. A stamp visual may sit beside the fixed wording.
4. Thresholds live in `claims/*.json` only; never hard-coded in UI or engine.
5. Arabic and English strings ship together; logical CSS properties for RTL.
6. No runtime weather API calls. No secrets in the repo.
7. Every threshold/interpretation change gets a `METHODOLOGY.md` entry.

## 7. Open items
- Arabic wording variants + citations for C1, C2, C3, C6 (Sanad, ETA ~00:10 Cairo); one cited variant per proverb, verified-seen vs not.
- Exact Open-Meteo attribution wording (from their licence page).
- Demo video + final review with Ahmed before submission.
