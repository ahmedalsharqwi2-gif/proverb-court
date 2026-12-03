# Proverb Court: product roadmap (DRAFT for Awn)

Status: draft for Awn's side to review, merge and commit. Everything below is a plan under consideration. Nothing is a commitment, a schedule or a promise of delivery. No payment system, customer, partner or revenue exists, and none is implied.

Sources used: the final spec text from Awn (Phase 11 classroom mode and Phase 12 commercial roadmap), the repo SUBMISSION.md "What's next", and the published dev.to article "What I would do next". Items in this file come only from those. Features the request listed but the spec and published text do not contain are in "Not in the source text" at the end.

## Where the project is today

- Seven sayings plus two French sayings, 13 places with validated climate data (6 host a tested saying), ERA5 daily reanalysis (Open-Meteo, CC BY 4.0), 1950 to 2025: 76 dataset years, 75 complete Coptic years for the Egyptian claims.
- Four verdicts appear in the published results: supported, not supported under this definition, inconclusive, not testable (6, 6, 3 and 1 of 16 stored results). A fifth label, partially supported, exists in the engine for rate rules; no shipped result uses it. Definitions are labelled frozen (locked before the first computation) or pinned (locked after an exploratory look).
- Static hosting on GitHub Pages, free tools only, no accounts, no tracking.
- Built and deployed (verified on the live site, 1 Dec 2026): the Science Lab (exploratory, never a verdict), "The evidence file" with a year-by-year drilldown and an Evidence Explorer view, same-saying geographic comparison with intervals and a schematic place map, "How to read this verdict", the exploratory playground, SVG and PNG share cards (1080x1080 and 1080x1920), a Coptic calendar with computed dates and sourced sayings only, a Belief Challenge, and a static classroom mode (class link, printable worksheet and answer sheet).
- Era-interval bars are built (Exhibit C of the Evidence Explorer: three 25-year eras on one scale, rate-type claims only). Not built: dated trigger and outcome windows, a live classroom board with join codes (needs a server), any account or payment system.

The public educational experience stays free. That is a stated constraint in the spec, and this roadmap keeps to it.

## Stage 1: content and evidence quality

Plans under consideration. Source: SUBMISSION.md "What's next" and the dev.to article.

1. More sayings, each with its own written definition and a cited wording source.
2. More places, subject to the data covering them and to a check that the metric is comparable across places.
3. A check of every proverb wording against a printed collection. Today the wordings are attested from Egyptian press and, for Candlemas, Inwards (3rd ed., 1898), and the claims files say so.
4. Community-submitted sayings, each with its own frozen definition. Open questions: who reviews a submission, how a definition is frozen, and how a submitted claim is kept apart from the published ones so that the provenance labels stay honest.
5. Closing the data provenance gap. The Aswan refetch came back about 0.8 C cooler by default and within 0.1 C with elevation=95, but the wind series could not be reproduced, so the original pull's parameters could not be fully reconstructed. A dataset manifest with checksums is in the repo (data/MANIFEST.json, checked by a test). The Aswan refetch gap itself cannot be closed and stays disclosed.

Evidence of readiness: per-year data and the comparison surface already exist, per SUBMISSION.md. Gap: no evidence yet that adding sayings is cheap, since each needs a source, a definition and a statistical check.

## Stage 1b: interface plans

Built items are listed above. What remains here is under consideration and none of it is promised.

- Dated trigger and outcome windows and raw daily values for the UK claims in the Explorer (not built).
- A true city map using openly licensed map data and no paid map service. Today's comparison shows a schematic dot map only. The spec asks that visual differences between places not be presented as statistical significance.
- More sayings for the Coptic calendar, each with a printed source. Months without a sourced saying, such as an-Nasi, stay marked as a gap.

## Stage 2: classroom use

Source: spec Phase 11. A static version is built: a teacher picks cases, copies one class link (the case list lives in the URL hash), and prints a worksheet and an answer and explanation sheet. Students predict before the verdict is shown; their answers stay in their own browser and the teacher does not see them. The six learning objectives (hypothesis formation, evidence interpretation, statistical uncertainty, critical thinking, cultural heritage, climate literacy) are listed on the page.

Under consideration, not built: a live board where a teacher sees class bets. It needs a server, which conflicts with the free, static, no-accounts constraint.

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
