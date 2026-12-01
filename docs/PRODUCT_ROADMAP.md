# Proverb Court: product roadmap (DRAFT for Awn)

Status: draft for Awn's side to review, merge and commit. Everything below is a plan under consideration. Nothing is a commitment, a schedule or a promise of delivery. No payment system, customer, partner or revenue exists, and none is implied.

Sources used: the final spec text from Awn (Phase 11 classroom mode and Phase 12 commercial roadmap), the repo SUBMISSION.md "What's next", and the published dev.to article "What I would do next". Items in this file come only from those. Features the request listed but the spec and published text do not contain are in "Not in the source text" at the end.

## Where the project is today

- Seven sayings, five places, ERA5 daily reanalysis (Open-Meteo, CC BY 4.0), 1950 to 2025: 76 dataset years, 75 complete Coptic years for the Egyptian claims.
- Four verdicts: supported, not supported under this definition, inconclusive, not testable. Definitions are labelled frozen (locked before the first computation) or pinned (locked after an exploratory look).
- Static hosting on GitHub Pages, free tools only, no accounts, no tracking.
- Built, per the builder (1 Dec): the Science Lab, "The evidence file" (Exhibits A, B, C), "Same saying, other ground", "How to read this verdict", the exploratory playground and SVG share cards. [PLACEHOLDER - builder to confirm each is on the deployed site]
- In progress on a branch: PNG verdict cards (1080x1080 and 1080x1920).
- Not built: a city map, a Coptic calendar view, a Belief Challenge, a classroom mode, year-by-year drilldown and era-interval bars in the evidence file.

The public educational experience stays free. That is a stated constraint in the spec, and this roadmap keeps to it.

## Stage 1: content and evidence quality

Plans under consideration. Source: SUBMISSION.md "What's next" and the dev.to article.

1. More sayings, each with its own written definition and a cited wording source.
2. More places, subject to the data covering them and to a check that the metric is comparable across places.
3. A check of every proverb wording against a printed collection. Today the wordings are attested from Egyptian press and, for Candlemas, Inwards (1893), and the claims files say so.
4. Community-submitted sayings, each with its own frozen definition. Open questions: who reviews a submission, how a definition is frozen, and how a submitted claim is kept apart from the published ones so that the provenance labels stay honest.
5. Closing the data provenance gap. The Aswan refetch came back about 0.77 C cooler, so the original pull's parameters could not be fully reconstructed. A dataset checksum and acquisition manifest are in the spec's provenance phase. [PLACEHOLDER - builder to confirm status]

Evidence of readiness: per-year data and the comparison surface already exist, per SUBMISSION.md. Gap: no evidence yet that adding sayings is cheap, since each needs a source, a definition and a statistical check.

## Stage 1b: interface plans (not built)

Plans under consideration, all from the spec. None is built and none is promised.

- Year-by-year drilldown in the evidence file: tap a year to see the measurements behind it.
- Era-interval bars in the evidence file.
- A city map using openly licensed map data and no paid map service. The spec asks that visual differences between places not be presented as statistical significance.
- An interactive Coptic calendar view with a verified source for any proverb shown. The sourced cultural notes already exist (1 Dec 2026). Their cautions would apply: show date ranges computed from the Coptic year, label documented history apart from folklore, keep scholarly name origins and avoid the popular god-of-storms etymologies, show proverb wording variants, and note that the crop calendar describes the basin-irrigation era.
- A Belief Challenge: a guided run through cases with three-or-more-way predictions (supported, not supported, inconclusive, not testable), a final summary and local progress only.

## Stage 2: classroom use

Source: spec Phase 11. In the spec this is conditional: it is built only after the main release items are stable, and the fallback is a polished downloadable activity.

Under consideration:
- A teacher picks a set of cases and gets a shareable activity.
- Questions appear before the evidence is revealed.
- A printable worksheet and an answer and explanation sheet.
- Learning objectives: hypothesis formation, evidence interpretation, statistical uncertainty, critical thinking, cultural heritage, climate literacy.

Constraints from the spec: no student accounts, no collection of children's personal information, compatible with static hosting.

Open questions: age range, curriculum fit in Egypt and elsewhere, language of materials (the app is English and Egyptian Arabic; classroom text may need formal Arabic), and whether teachers want this at all. No teacher has been interviewed, so there is no evidence of demand.

## Stage 3: possible applications

Source: spec Phase 12. Listed as places the product might be useful, not as places it is used.

- Schools and teachers.
- Museums and science centers.
- Educational content creators.
- Cultural institutions.

Why they might fit: the project combines folklore, climate evidence, reproducible statistics, transparent uncertainty, user predictions and bilingual text. Why that is not yet shown: none of these groups has been approached, and the project has no pilot, usage figures or feedback beyond its authors and reviewers.

## Stage 4: possible sustainability models

Source: spec Phase 12. These are options to examine later. None is implemented, priced or offered, and no payment system will be added before the competition.

- Institutional licensing.
- Premium classroom resources.
- Custom regional folklore collections.
- Museum installations.
- Educational partnerships.

For each, the first step would be a conversation with a real prospective user to find out whether the need exists. Nothing in this file should be read as market validation.

## What would change the plan

- Teacher or museum feedback that classroom use is not wanted.
- A finding that the data cannot support a place or saying without breaking comparability.
- Licence or attribution limits on the data or fonts.
- Time. This is a hackathon project with a small team.

## Not in the source text

The request mentioned more calendars, an API and classroom expansion. The spec and the published text contain classroom mode (included above) but no plan for additional calendars beyond the Coptic and Gregorian calendars the app already uses, and no API. The spec in fact lists "unnecessary backend infrastructure" as something to avoid. I did not add either as a roadmap item. [AWN: add them only if you want them stated, with your own reasoning.]

## Things I did not write

No competitor claims, because COMPETITIVE_ANALYSIS.md needs verified sources and I did not research competitors. No pricing, revenue, user counts, partner names or timelines.
