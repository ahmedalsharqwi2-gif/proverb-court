# Kiroween 2026 submission — Proverb Court

Source material for the Devpost entry. Ahmed reviews wording sources and the
final demo video before anything is submitted. Nothing here is submitted from
this document.

## Links

- Live app: https://ahmedalsharqwi2-gif.github.io/proverb-court/app/
- Repo: https://github.com/ahmedalsharqwi2-gif/proverb-court
- Independent validation: validation/report.json (all 16 frozen verdicts
  reproduced exactly by an independent Python reimplementation)

## Tagline

Seven weather proverbs, plus two French sayings (nine sayings in all), on trial against 76 years of
daily reanalysis. You bet
before the verdict lands.

## Inspiration

Egyptian sayings pinned to the Coptic calendar ("Touba makes the young woman
hunch over", "Amshir, father of many gales") and British weather lore
(Candlemas, St Swithin's, March lion/lamb) make confident claims about the
sky. Everyone repeats them; almost nobody checks them. Proverb Court treats
each saying as a defendant: a frozen charge sheet, the full evidence in the
open, and a verdict you can audit.

## What it does

- Puts 7 proverbs plus 2 French sayings (9 sayings in all) on trial against ERA5 daily reanalysis,
  1950–2025 (76 years), via the free Open-Meteo archive API. 13 places in
  9 countries have validated climate data; 6 of them host a tested saying.
  Each saying is tested only at the 1 to 3 places
  its folklore belongs to (C1/C2/C3 at three Egyptian cities, G1 at
  Winchester, UK1/UK2 at London, the two French sayings at Paris), never at
  all 13. "Validated" means coverage, consistency, checksum and plausibility
  checks on the file, not a comparison with local weather stations.
- Every claim has a published, frozen statistical definition (C3, G1, UK1,
  UK2 committed with their first verdicts, not pre-registered; C1 and C2 pinned after exploratory reads — disclosed per
  claim in METHODOLOGY.md); the consistency test re-derives every verdict
  from the frozen rules.
- Predict-before-reveal: you place a belief bet, then the verdict lands.
- Every verdict shows its numbers: definition, years tested, chance baseline,
  95% interval, and the reanalysis caveat.
- Geographic comparison: the same saying side by side in Cairo, Alexandria
  and Aswan, with a generated takeaway of where it holds and where it fails.
- Evidence explorer: every tested year as a tick strip, the labeled interval,
  and three 25-year eras on one scale.
- Shareable verdict cards (square and story format, English and Arabic) with
  a QR back to the exact claim page.
- Fully bilingual: English and Egyptian Arabic with strict language
  separation, enforced by test.

## How we built it

- Kiro: spec drafting (.kiro/specs/proverb-court), the initial engine and
  scaffold, and test design — 14 genuine sessions, logged honestly in
  KIRO_USAGE_LOG.md, including the point where the monthly quota ran out
  (Dec 1, 00:21 Cairo) and the remaining work was completed by hand and
  logged as such.
- Muse (an AI design-consultation tool): design direction and critique rounds (verdict
  vocabulary, interval visualization, bet gate, the light "friendly case
  file" system). Used as advice only; the design was implemented by hand in
  this repo, no Muse-generated assets ship.
- Sanad (a colleague's AI assistant, independent reviewer): wording, design
  and demo-script review.
- Independent validation: a from-scratch Python reimplementation of the whole
  verdict pipeline (validation/validate.py) reproduces all 16 frozen verdicts
  exactly; it also caught a real bug in the JS Student-t helpers (found,
  fixed, disclosed in SCIENTIFIC_VALIDATION.md — no verdict key changed).
- Data provenance and the refetch gap are disclosed in DATA_PROVENANCE.md.
- Free tools only; the share-card QR uses a vendored MIT-licensed
  qrcode-generator (app/vendor/qrcode.js), no paid service anywhere.

## Challenges

- Turning folk sayings into testable statistics without inventing facts the
  sources don't contain; one interpretation (Amshir) was corrected to gusts
  after review.
- Wording attestation: every proverb's source is cited in claims/*.json
  (Egyptian press usage; Inwards 1898 (3rd ed., p. 21) via the Internet Archive for Candlemas;
  Met Office and BBC for St Swithin's; Wikipedia, MetLink and Farmers' Almanac for lion/lamb).
- Honesty under a quota limit: the Kiro quota ran out mid-build; the log says
  exactly where, and everything after is marked hand work.

## What we learned

Freezing definitions before looking is a feature, not paperwork: it is what
makes "the data rules" mean anything, and it is what let an independent
pipeline confirm every verdict. Four claims (C3, G1, UK1, UK2) were committed together with their first
verdicts, C1 and C2 were pinned after exploratory reads, and only the two France
tests (FR-01, FR-03) were registered with a hash before computation. This is
disclosed everywhere and is not formal external pre-registration. Neither novelty claims nor
dialect-fidelity claims survived testing, so the story is pattern + honesty
architecture + audience, not "never been done."

## What's next

Per-year data and the comparison surface are ready for more proverbs, more
cities, and community-submitted sayings with their own frozen definitions.

## Built with

Vanilla HTML/CSS/JS (no framework, no build step), GitHub Pages, Open-Meteo
archive API (ERA5, CC BY 4.0), Python validation pipeline, Kiro, Muse.
