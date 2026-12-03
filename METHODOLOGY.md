# METHODOLOGY — frozen definitions and thresholds

Definitions, thresholds and verdict rules are frozen and published in
`claims/*.json`. Freeze status per claim, stated honestly:

- **Committed together with their first verdicts, not pre-registered:** C3, G1, UK1, UK2. Their definitions are frozen in `claims/*.json`, but no record outside our own shows they were set before the numbers.
- **Pre-registered (hash and timestamp recorded before any computation):** FR-01 v1.0 and FR-03 v1.1, the France tests only. FR-03 v1.1 was frozen at 14:20:55, AFTER the Paris data file had been downloaded (14:16:22) but BEFORE any metric was computed. The change was wording, sourcing and the origin-region removal. The test (trigger, window, outcome, statistics, decision rule, minimum sample, missing-data rule) is unchanged from v1.0. FR-01 v1.0 and FR-03 v1.0 were frozen before the download.
- **Pinned after exploratory reads:** C1 and C2. Exploratory runs on 2026-11-30 (inside the
  hackathon window) showed Touba ~70% and Amshir ~8% under the mean-wind
  definition before those two definitions were pinned; C2's primary
  interpretation was then changed from mean wind to gusts. The definitions
  below are the pinned ones the shipped verdicts use, and no exploratory
  output was shipped as a verdict.

What the CI check proves: `tests/claims_consistency.test.js` re-derives every
stored verdict from the frozen rules and the shipped statistics — the verdicts
reproduce exactly from the published rules. It does not prove the order in
which the rules were frozen, and the git history cannot prove it either
(claims and verdicts were committed together, e.g. 802ce15 / 1a38ab9).

Data: ERA5 reanalysis via Open-Meteo,
daily series 1950–2025 (76 years) per city; reanalysis, not station records; ~25 km grid.

Verdict rules are frozen per interpretation in `claims/*.json` (`verdict_rules`).

The 50% bar used for rank claims is a **declared decision threshold** for testing a
most-years/dominance wording. It is our judging criterion, not a number the proverb
itself mathematically entails. A dominance saying could in principle be tested against
any plurality bar. We declared 50% plus a 2x lift over chance as the decision bar for
this claim type, and published it with the pinned definitions. For C1 and C2 the
repository history shows the thresholds committed before the first verdict run, but it
cannot show that they were set before the exploratory looks described above. Results
are reported against the declared bar.

## Egyptian claims (Coptic calendar, Cairo / Alexandria / Aswan)

### C1 — Touba «طوبة تخلي الشابة كركوبة»
- Frozen definition: Touba (Coptic month 5) has the lowest monthly mean of daily
  minimum temperature among all 12 regular Coptic months (metric: rank of tmin mean).
- Chance baseline: 1/12 = 8.3%. Verdict rule: supported iff hit rate >= 50% and
  lift >= 2x over chance (supported_min 0.5, min_lift 2.0, partial_min 0.25).
- Result: SUPPORTED. Cairo 53/75 = 70.7% [59.6-79.8]; Alexandria 66.7%; Aswan 62.7%.

### C2 — Amshir «أمشير أبو الزعابيب الكتير ياخد العجوزة ويطير»
- Interpretation C2-a (primary): Amshir (Coptic month 6) has the most gale days
  (wind gust >= 50 km/h) of any Coptic month. ERA5 gust field, frozen after the
  Amshir review replaced mean-wind with gusts.
- Interpretation C2-b (secondary): highest monthly mean of daily mean wind speed.
- Chance baseline 1/12 = 8.3%; same verdict rule as C1.
- Result: NOT SUPPORTED (both interpretations, all three cities). C2-a Cairo:
  Amshir ranked first in only 13/75 = 17.3% of years [10.4-27.4]. That is 2.1x
  the chance rate but far under the frozen 50% decision bar (declared for a
  most-years claim, see above) — another month tops the ranking in about 5 of 6
  years. The proverb overstates Amshir's dominance even though Amshir is windier
  than a random month.

### C3 — Babah «بابة خش واقفل الدرابة»
- Frozen definition: Babah (Paopi, Coptic month 2) mean daily tmin is lower than
  the preceding month Thout (month 1); delta < 0.
- Chance baseline 50%; verdict rule supported_min 0.62, partial_min 0.45, lift 1.1.
- Result: SUPPORTED, 75/75 = 100% [95.1-100] in all three cities.

### C6 — Baramhat «برمهات روح الغيط وهات»
- NOT TESTABLE with weather data: the proverb is about the harvest season and
  agriculture, not weather. Catalog entry carries the reason; no numbers shown.

## Foreign claims (Gregorian calendar)

### G1 — St Swithin «لو نزل مطر يوم سان سويثن هيفضل ينزل أربعين يوم» (Winchester)
- Frozen definition: if 15 July is wet (precip >= 1 mm), the probability of
  >= 20 wet days in the following 40 days exceeds the unconditional base rate;
  Newcombe 95% CI of the difference must exclude 0.
- Result: INCONCLUSIVE. Conditional rate 0% vs 7.9% base; CI of the difference
  [-16.2, +6.5] includes 0.

### UK1 — Candlemas wind lore (London only; Boston cut as not cheap)
- Wording (the variant actually tested): "When the wind's in the east on
  Candlemas Day, there it will stick till the second of May." Print attestation:
  Richard Inwards, "Weather Lore" (3rd ed., London: Elliot Stock, 1898), p. 21, via the Internet Archive (https://archive.org/details/weatherlorecolle00inwa).
  NOTE: the better-known fair/bright Candlemas rhyme is a different proverb;
  an earlier draft paired that wording with this wind test — wording, source,
  and definition were reconciled to the east-wind variant on 2026-12-01.
- Frozen definition: if the dominant wind direction on Feb 2 is easterly
  (sector 45-135 degrees), the mean share of easterly-wind days over the following
  89 days (Feb 3 - May 2) exceeds the all-years baseline mean share; Welch 95% CI
  of the difference (trigger minus non-trigger years) must exclude 0.
- Result: INCONCLUSIVE. Only 4/76 years had an easterly Candlemas; trigger-year
  mean share 21.9% vs 19.7%; Welch diff +2.2pp [-9.8, +14.3] includes 0.

### UK2 — March lion/lamb (London; Winchester secondary)
- Frozen definition: storminess = z(precip) + z(wind) vs per-calendar-day
  climatology; "in" = Mar 1-7, "out" = Mar 25-31; lion = upper tercile,
  lamb = lower tercile. Supported iff P(lamb out | lion in) > 1/3 with the
  Wilson 95% CI excluding 1/3.
- Result: INCONCLUSIVE. P(lamb|lion) = 7/25 = 28.0% [14.3, 47.6], CI straddles 1/3.

## Period blocks (R9)
Egyptian verdicts are additionally reported in three 25-Coptic-year blocks
(1667-1691 / 1692-1716 / 1717-1741 A.M.) with overlapping intervals; no trend
over time is claimed when the block intervals overlap (they do, everywhere).

## Supplementary baselines and dependence checks (added 2026-12-01, after the frozen verdicts)

These checks were added after the verdicts were frozen. They do not change any published
verdict. Scripts: `scripts/seasonal_baseline.mjs`, `validation/supplementary.py`. Outputs:
`validation/seasonal_baseline.json`, `validation/supplementary.json`. Pinned by
`tests/phase1_integrity.test.js`.

**Which baseline answers which question.**
- Uniform random reference (1/12 = 8.3%): "is the proverb's month picked more often than a month
  drawn at random?" It is a reference, not evidence of predictive skill.
- Seasonal climatological forecast (new): "does the proverb tell us more than the historical
  record of which month usually wins?" Computed leave-one-year-out: for each year, the forecast
  is the month that won most often in the other 74 years.

**C1 (Touba coldest month).** The climatological forecast is Touba itself in all three
cities, and it scores exactly the proverb's rate (Cairo 53/75 = 70.7%, Alexandria 50/75,
Aswan 47/75). So the proverb names the climatologically coldest month. That is a correct
statement of the seasonal cycle, not a prediction that beats climatology. Neighbouring
months do win: in Cairo Kiahk wins in 15 of 75 years and Amshir in 7; in Aswan Kiahk wins in 22.

**C2-a (Amshir most gale days).** Amshir tops the gale-day ranking in 13/75 (Cairo), 11/75
(Alexandria) and 2/75 (Aswan) years. Ties for first are not hits (the frozen strict rule).
In Cairo the month that wins most often is Baramhat (22/75); Amshir is second at 13. The
climatological forecast (Baramhat) scores 29.3% in Cairo, above Amshir's 17.3%.

**G1 overlap.** The frozen G1 comparison sets the 24 trigger years (0 hits) against the base
rate over all 76 years (6 hits), so the trigger years sit inside the reference. A disjoint
comparison, trigger years vs the 52 non-trigger years, gives 0/24 vs 6/52 (11.5%): difference
-11.5 points, Newcombe 95% interval [-23.0, +3.6], Fisher exact p = 0.17. The interval still
includes zero, so the verdict stays INCONCLUSIVE. Inconclusive means the data cannot settle
the saying, not that it is false.

**FR-01 overlap.** The frozen FR-01 comparison sets the 30 trigger years (12 cold Easters)
against the base rate over all 75 year-pairs (34), so the trigger years sit inside the
reference. A disjoint comparison, trigger years vs the 45 non-trigger years, gives 12/30
(40.0%) vs 22/45 (48.9%): difference -8.9 points, Newcombe 95% interval [-29.8, +13.6],
Fisher exact p = 0.486. The interval still includes zero, so the verdict stays INCONCLUSIVE.
The frozen trigger-vs-all-years interval is narrower because the groups overlap; it stays as
the published verdict.

**Temporal dependence.** Lag-1 autocorrelation of the yearly hit series is small (C1 Cairo
-0.21, Alexandria -0.01, Aswan -0.24; C2 Cairo -0.12). A moving-block bootstrap (block length
5, 4000 resamples, fixed seed) gives intervals close to the Wilson intervals (C1 Cairo
[62.7, 78.7] vs Wilson [59.6, 79.8]). The iid assumption is not obviously harmful here, but 75
years is a short record and trends (for example warming) are not modelled.

**Multiple comparisons.** The release reports 15 numeric verdict entries. Verdicts use fixed
decision rules on 95% intervals rather than p-value thresholds. At a 5% per-entry error rate
about 0.8 entries could be mis-flagged by chance; a Bonferroni-equivalent per-entry level
would be 0.0033. Readers should treat single entries as descriptive.

**Reference implementation cross-check.** Against SciPy 1.15.3: Student-t 0.975 quantile max
abs error 2.6e-10 over 14 degrees of freedom; Welch interval and degrees of freedom max abs
error 2e-14; Wilson intervals for the 12 rate entries max abs error 2.1e-6 (JS uses z = 1.96,
SciPy 1.959964). Newcombe has no SciPy implementation; it is checked by hand formula in
`validation/validate.py` and in `supplementary.py`.

## Baselines used, per claim

Seven kinds of reference are kept apart. None is shown as predictive skill unless it is out-of-sample.

1. Uniform random reference: 1/12 for rank claims, 50% for the C3 comparison. A reference, never evidence of skill.
2. Seasonal climatological expectation: what the historical record says usually happens in that month.
3. Historical observed frequency: the share seen in the other years, or in non-trigger years.
4. Out-of-sample predictive skill: leave-one-year-out forecast scored on the held-out year.
5. Statistical significance: an interval on a difference (Newcombe, Welch), or Fisher exact where noted.
6. Practical significance: the size of the difference in the saying's own units.
7. Developer-defined decision threshold: the declared bar in the frozen verdict rule.

"Not computed" means we did not compute it. "Does not apply" means the baseline answers a different question than the claim asks.

| Claim | Uniform | Seasonal | Observed frequency | Out-of-sample | Significance | Practical | Decision threshold |
|---|---|---|---|---|---|---|---|
| C1 Touba, 3 cities | 1/12 reference | Touba is the climatological winner, same rate as the proverb | Neighbouring months win in other years (Cairo: Kiahk 15/75, Amshir 7/75) | Leave-one-year-out forecast equals the proverb's rate | Wilson interval, no test | Hit rate vs 8.3% | 50% and 2x lift |
| C2-a Amshir gales, 3 cities | 1/12 reference | Baramhat is the climatological winner in Cairo (29.3% vs Amshir 17.3%) | Cairo: Baramhat 22/75, Amshir 13/75 | Leave-one-year-out forecast scores above the proverb in Cairo | Wilson interval, no test | Hit rate vs 8.3% | 50% and 2x lift |
| C2-b Amshir mean wind | 1/12 reference | Not computed | Rank frequencies stored in the verdict file | Not computed | Wilson interval, no test | Hit rate vs 8.3% | 50% and 2x lift |
| C3 Babah vs Thout, 3 cities | 50% reference | Applies, not computed. Expected to explain most or all of the 75/75, because Babah follows Thout into the cooler season. The C3 result is a seasonal fact, not evidence of forecasting skill | Not computed beyond the 75/75 count | Not computed | Wilson interval, no test | Mean tmin difference | Frozen bar (supported_min 0.62) |
| C6 Baramhat | Does not apply | Does not apply | Does not apply | Does not apply | Does not apply | Does not apply | Does not apply: not testable with weather data |
| G1 St Swithin | Does not apply | Not computed | Base rate over all years, and non-trigger years (disjoint check) | Not computed | Newcombe interval; Fisher exact on the disjoint check | Difference in percentage points | Newcombe interval must exclude 0 |
| UK1 Candlemas wind | Does not apply | Not computed | Non-trigger years' mean share | Not computed | Welch interval | Difference in percentage points | Welch interval must exclude 0 |
| UK2 lion/lamb | 1/3 reference | Not computed | Tercile frequencies | Not computed | Wilson interval vs 1/3 | Difference from 1/3 | Wilson interval must exclude 1/3 |

The table groups the 15 numeric verdict entries and C6 by claim, so places share a row. Per-place figures sit in `validation/supplementary.json` and `validation/seasonal_baseline.json`.

## Information leakage and selection

- C1 and C2 definitions were pinned after exploratory reads of the same 76-year series (2026-11-30), so they are not confirmatory. C2's primary interpretation changed from mean wind to gusts after those reads.
- The shipped fixtures and verdicts were regenerated after the C2 change. No exploratory output was shipped as a verdict. Every stored verdict re-derives from the frozen rules by `tests/claims_consistency.test.js`.
- Claims and first verdicts for G1, C3, UK1 and UK2 were committed together. No pre-registration exists for them. Only FR-01 and FR-03 were frozen with a hash before computation.
- FR-01 and FR-03 were frozen with a recorded hash and timestamp before any Paris metric was computed.
- Selection bias: we chose which sayings to test and which cities to use. A saying that failed the first sanity read might have been dropped without a record. The eight tested sayings (six of the seven proverbs, since C6 is not testable, plus the two French sayings) are not a random sample of folklore, and the verdicts do not generalise to proverbs as a class.
- The 1991-2020 normals used by FR-01 include tested years (see the declared limitation below).

## Declared limitation: FR-01 normals overlap the tested years

FR-01 (Noël au balcon, Pâques au tison) measures each day against the 1991-2020 normal of that calendar day. Those thirty years are also among the years being tested (1950-2025), so the baseline is not independent of the data it judges. This follows Météo-France's own convention, which is what makes the result comparable with their published count, and the frozen definition fixes it in advance. Single-day normals are also noisy. The effect is small next to the sampling uncertainty shown by the interval, but it is a stated limitation, not a solved one.
