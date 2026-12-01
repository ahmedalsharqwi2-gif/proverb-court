# METHODOLOGY — frozen definitions and thresholds

Definitions, thresholds and verdict rules are frozen and published in
`claims/*.json`. Freeze status per claim, stated honestly:

- **Frozen blind, before the metric first ran:** C3, G1, UK1, UK2.
- **NOT blind-frozen:** C1 and C2. Exploratory runs on 2026-11-30 (inside the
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

The 50% bar used for rank claims is a **declared decision threshold we froze** for
testing a most-years/dominance wording — it is our judging criterion, not a number
the proverb itself mathematically entails. A dominance saying could in principle be
tested against any plurality bar; we declared 50% plus a 2x lift over chance up front
and report results against that declared bar.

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

### C3 — Baba «بابة خش واقفل الدرابة»
- Frozen definition: Baba (Paopi, Coptic month 2) mean daily tmin is lower than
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
  Richard Inwards, "Weather Lore" (1893), via Project Gutenberg #46338.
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
