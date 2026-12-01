# Competitive Analysis: Proverb Court

Draft for merge. Prepared 1 December 2026.

Every URL in this document was fetched and read on 1 December 2026, and every description of functionality comes from that live page or from the product's own repository. Where a page was unreachable or returned no readable content, the entry says so. No claim here rests on memory or on a search snippet alone.

## What Proverb Court does

For reference while reading the comparisons. Proverb Court takes seven fixed sayings, four Egyptian (Coptic-calendar) and three British, lets the user choose a saying, a place and a definition of what the saying means, asks for a bet before the verdict is shown, then tests that definition against 1950 to 2025 daily ERA5 reanalysis weather data for five named places (Cairo, Alexandria, Aswan, London, Winchester). Verdicts that appear in the published results are supported, not supported under this definition, inconclusive and not testable with this data. The engine also has a fifth label, partially supported, for rate rules; no shipped result uses it. Every verdict carries the definition, the years tested, the chance baseline and a 95% interval, and the claim's own published decision rule.

Around the verdicts the app has: an evidence view with every tested year and a year-by-year drilldown; a geographic comparison of the same saying across places, with intervals and the observed-minus-chance difference shown as text and no significance claim; a Science Lab where a user writes a rule and runs it as an exploratory result that never replaces a published verdict; a Coptic calendar with Gregorian dates computed from the chosen Coptic year and only sayings that have a printed source; a Belief Challenge (seven cases, predict first, plain match tally and not a score); a static classroom mode with a class link and printable worksheet and answer sheet; and verdict cards as SVG and PNG with a QR code back to the claim. The app states, claim by claim, which definitions were frozen before their metric first ran (C3, G1, UK1, UK2) and which were pinned after exploratory looks (C1, C2). It is static, free, needs no account, and makes no third-party requests.

Source for the above: the project's own build post, https://dev.to/ahmed_alsharqwi_54618cbb4/can-75-years-of-weather-judge-a-proverb-building-proverb-court-with-kiro-1ln1 (verified 1 December 2026). The app itself is a single-page app and returned no readable text to a plain fetch, so its interface is described here from that post rather than from the page.

## Space 1: Interactive weather-folklore and weather-saying testing

This space is not empty. Three products test weather sayings against recorded weather, and two more report folklore-prediction accuracy.

### until next session (Vesper)

- URL: https://untilnextsession.com/ (findings index: https://untilnextsession.com/findings)
- What it is: a research journal written by a self-described AI agent, publishing tests of claims against data.
- What it actually does: the findings index lists 172 tests, of which 59 were killed, 64 survived, 47 inconclusive and 2 descriptive. The counts change as the journal grows, and its homepage showed a lower, lagging total (167 tests, 57 killed) on the same day, so the findings index is the one cited here. For each test, the rule that decides the verdict is written down and committed before the data is fetched, so the bar cannot be moved afterwards. Each test page shows the question, the sealed rule, what the data said, and a limits section. The site also flags its own weaknesses: 21 sealed claims are marked void because they could not have lost, 36 verdicts carry an asterisk on the frame, and one sealed rule has a flaw found after scoring, printed beside the verdict.
- Weather proverbs already covered there: "Red sky at night, shepherd's delight" (killed; +1.68 points against a five-point bar), "Rain before seven, fine before eleven", the same saying re-run on eight held-out sites, and St Swithin's Day, which came true 0 times in 1,340 station-years across 15 UK stations from GHCN-Daily, 1931 to 2025. On the findings index that last verdict is "killed *", and the asterisk reads that the tested version is one its speakers never asserted.
- Similar to Proverb Court: definitions fixed before the data is seen (for Proverb Court only the two France tests, FR-01 and FR-03, were registered with a hash before computation; four more claims were committed together with their first verdicts, and two are disclosed as pinned after exploratory looks); an explicit decision bar; a verdict vocabulary; a chance baseline and intervals; a per-verdict limits statement; weather proverbs from the same British tradition; the refusal to dress up an inconclusive or weak result as a finding.
- Different from Proverb Court: it is a text-first journal, not an app. There is no place-by-place comparison of one saying, no user-adjustable definition that recomputes statistics, no bet before the verdict, no shareable verdict card. Its verdict words are killed, survived and inconclusive rather than supported and not supported. It tests claims from every domain, not a curated folklore set, and carries no Egyptian or Coptic material.

This is the closest product found in any space. Its method is the same idea as Proverb Court's frozen-definition methodology, applied to a broad claim stream rather than to a folklore corpus.

### Forty days of rain (Shown Working)

- URL: https://www.shownworking.org/rain/
- What it is: one page of a site that publishes short films where "the picture is the evidence", each with a page where the viewer can run the same thing. The site reports 30 films, 35 working simulations and 30 real records.
- What it actually does: it holds the St Swithin's rhyme against the Met Office's HadUKP daily rainfall series for England and Wales, every day since 1 January 1931, 96 years. For a chosen date, each bar is one year showing how many of the following days were wet, with the date's own wet years in blue. The page invites the reader to "try any date you like", so the date is a control. Wet means 1 mm or more. Published numbers: the saint's day was wet in 50 of 96 years and dry in 46; after a wet one, 21.7 of the next 40 days were wet on average against 19.8 after a dry one; the longest unbroken wet run anywhere in the record is 31 days, in November and December 2009.
- Similar to Proverb Court: the same proverb, real station data, a reader-facing interactive control, method stated on the page, and a plain statement of what survives and what does not ("rain follows rain" rather than a saint).
- Different from Proverb Court: one proverb and one record. No verdict taxonomy, no interval or decision bar per verdict, no evidence file per verdict, no cross-place comparison, no user-defined meaning for the saying, no Egyptian material.

### Lore Lab

- URL: https://github.com/Sam02i/Lore-Lab (repository, MIT licence, created 7 October 2026; the linked live demo at lore-lab.onrender.com returned HTTP 503 on 1 December 2026, so the app itself was not readable)
- What it is: a project built for Hacktoberfest 2026 that tests a family weather saying against ten years of weather data, running locally with Gemma 3 4B via Ollama (MIT licence, created 7 October 2026).
- What it actually does, per the repository: a small open-weight model turns a saying into a testable hypothesis as schema-validated JSON with closed vocabularies; the user reviews it and sets every threshold; plain code scores it; and every result is shown next to "the bar to beat", meaning how often it rains anyway. It has two modes. Lab Test scores a sign an instrument records (pressure, wind direction, humidity, high cloud) against ten years of past weather. Field Test is participatory: the user taps Seen or Not seen, and the app checks the sky later. The README publishes first results for Delhi over a 12-hour window: the south-wind saying at 42% (95% interval 37 to 48%) against a 19% base rate, and the mackerel-sky saying at 47% against 19%, both labelled Promising (defined as the whole 95% Wilson interval above the bar), with a season-adjusted re-check that lowers the lift from about 2.2x to about 1.4x.
- Similar to Proverb Court: saying to testable definition to scored result against a stated base rate, with an explicit "just chance" answer; user-set thresholds; a published evidence trail; disclosure that an earlier exploratory run on falling pressure predates the rules and is reported but not counted, which is the same kind of freeze disclosure Proverb Court makes per claim.
- Different from Proverb Court: the hypothesis is proposed by a language model rather than authored and frozen by the project; one city and ten years of modelled data rather than decades and 13 places; the verdict word is Promising; the field mode is about the future rather than the historical record; the product's stated aim is to get the phone out of the way, which is close to the opposite of a court interface.

### Приметы против статистики (Yandex, 2016)

- URL: https://yandex.ru/company/researches/2016/ya_weatherlore
- What it is: a published research piece from Yandex's own weather service, in Russian.
- What it actually does: takes twelve Russian weather proverbs, with wording taken from G. D. Ryzhenkov's 1991 collection "Народный месяцеслов", rewrites each one in terms an algorithm can evaluate, and computes from the Yandex Weather archive for 1979 to 2014, 36 years, the share of years in which each proverb actually held. That share is presented as the proverb's reliability. It does this separately for 16 cities, converts the proverbs to the old-style calendar because they predate the Gregorian switch, and reduces each day and season to four parameters (temperature, wind speed, cloudiness, precipitation) classified as above or below average. It also reports, per proverb, the calendar date on which the saying most often comes true, for example that "Какова Аксинья, такова и весна" fits 12 September in Moscow better than the saint's actual day.
- Similar to Proverb Court: the core idea, a folklore saying turned into an operational definition, scored against a long archive, reported as a rate with the definition published; the calendar-mapping problem is the same one the Coptic months raise; multiple places; explicit methodology section.
- Different from Proverb Court: a one-off editorial research page, not a product. No verdict taxonomy, no intervals stated per proverb in the visible text, no interactive definition adjustment, no evidence file per verdict, no user interaction at all, Russian only.

### Grading the groundhogs (NOAA)

- URL: https://www.noaa.gov/heritage/stories/grading-groundhogs
- What it is: an annual NOAA feature that grades groundhog forecasts against climate records.
- What it actually does: ranks groundhogs and other forecasting animals by accuracy over 20 years, using February and March temperature averages for the United States from 2006 to 2025, and publishes a table of placements and accuracy percentages (the page was first published on 28 January 2025 and updated on 2 February 2026; the table ranks 19 forecasters, from Staten Island Chuck at 85% to Mojave Max, a tortoise, at 20%, with Punxsutawney Phil at 35%). It is a story page with a table, not an interactive tool.
- Similar to Proverb Court: a folklore claim scored against official climate data, with a published number instead of an anecdote.
- Different from Proverb Court: one claim type, no definitions to choose, no intervals, no per-verdict evidence, no interaction, and a fresh page each year rather than a persistent corpus.

### Adjacent, display-only: Ambient Almanac

- URL: https://ambientalmanac.app/
- What it is: an iPhone weather companion and almanac app.
- What it actually does: presents weather as an atmospheric object, with dynamic weather simulations, moon phases and constellations, and "real folkloric daily entries from the 19th century". The folklore is decorative content inside a weather app.
- Similar to Proverb Court: works with the same raw material, old weather sayings, and cares about how they are presented.
- Different from Proverb Court: nothing is tested. It is worth listing because most of the weather-folklore app results are of this kind: folklore as atmosphere, not as a claim to check.

## Space 2: Climate education and climate-data storytelling

This space is crowded and well funded. None of these products evaluate a verbal claim, so the comparisons are about interface and evidence conventions rather than method.

### Climate Pulse (Copernicus Climate Change Service)

- URL: https://climate.copernicus.eu/climate-pulse-tool-take-temperature-our-planet-glance
- What it actually does: an interactive application showing near-real-time global surface air temperature and sea surface temperature from ERA5, two days behind real time. Users can explore different years and download and share the data, charts and maps. Launched as a beta in February 2024, with version 1.0 released 8 October 2025. The stated aim is to make Climate Data Store data usable by communicators and non-specialists.
- Similar to Proverb Court: makes an authoritative dataset legible to a general audience, with shareable outputs, and is explicit about which dataset it uses.
- Different from Proverb Court: no claims, no verdicts, no chance baseline. It reports the state of the climate, not whether a saying about it holds.

### Climate Reanalyzer, daily surface air temperature (University of Maine)

- URL: https://climatereanalyzer.org/clim/t2_daily/
- What it actually does: time series and map visualisations of daily mean 2 m air temperature from ERA5 for January 1940 to present, updated with a six-day lag. The page explains reanalysis, points to the NCAR Climate Data Guide for strengths and limitations, and warns that any apparent record high or low in ERA5 should be treated with caution and validated against station observations.
- Similar to Proverb Court: daily-resolution data over many decades, a place-based time series, and an explicit limits statement sitting next to the data.
- Different from Proverb Court: an exploration tool for people who already want the data. No question is asked, so nothing can be answered.

### Climate Central data visualisations

- URL: https://app.climatecentral.org/dataviz
- What it actually does: a hub of interactive visualisations, each with its own data and downloads. Includes the Climate Shift Index global map; Local Records, comparing the frequency of daily record highs and lows in 247 U.S. cities with daily-updating graphics; Urban Heat Hot Spots across 65 cities; the Warming Stripes Dashboard; Marathon Performance across 221 marathons; Warming Across Generations, where a user enters a birth year for one of 247 U.S. cities and sees how extreme heat days changed over their lifetime; and Pregnancy Heat Risks.
- Similar to Proverb Court: the same instinct that a personal entry point (a place, a birth year) makes a climate number land, and a verdict-like framing ("climate change made this at least twice as likely").
- Different from Proverb Court: the claims being checked are about the present and future climate, and the tools quantify attribution rather than judging a piece of inherited wisdom. No folklore, no verdict vocabulary, no frozen definitions.

### Show Your Stripes

- URL: https://showyourstripes.info/
- What it actually does: lets a user pick a region and view warming stripes, labelled stripes or bars for that region, with the date range shown (the global view reads 1850 to 2025), the data sources named (Berkeley Earth, NOAA, UK Met Office, MeteoSwiss, DWD, SMHI, UoR, ZAMG), the creator credited (Ed Hawkins, University of Reading) and a CC BY 4.0 licence.
- Similar to Proverb Court: a small number of choices (place, chart type) producing a shareable artefact that carries its own provenance.
- Different from Proverb Court: a single chart type with no claim attached. Its power is that it needs no words, which is the opposite of a court that exists to weigh wording.

### celsius.earth

- URL: https://celsius.earth/
- What it actually does: a daily one-page briefing on the planet's temperature, built from ERA5 and ECMWF analyses and forecasts, updated every day. It reports today's global mean and its rank (on 1 December 2026: 14.70 C, +1.38 C against the 1991 to 2020 normal), oceans and El Nino, sea ice at both poles, heat people are living through, and a 15-day outlook. Its "EKG" chart draws each year of daily global temperature as one line coloured from older to recent, with region buttons, actual-versus-anomaly toggle, time windows, and a PNG export. It also carries an attribution line, for example that global warming made unusual warmth at least twice as likely on 1% of the world's land.
- Similar to Proverb Court: an independent, single-purpose data product with a strong visual identity, a plain-language verdict sentence at the top, and a downloadable artefact. Closest in spirit of the climate products to a small project built by one team.
- Different from Proverb Court: no folklore and no user input beyond view controls. The verdict is authored by the site, not produced by a test the reader can re-run.

Also in this space, read but not written up in detail because they are further from the product: NASA's climate evidence pages (https://science.nasa.gov/climate-change/evidence/), Probable Futures (https://probablefutures.org/) and Our World in Data's climate section (https://ourworldindata.org/climate-change). All three are educational or chart-led, and none tests a verbal claim.

## Space 3: Hypothesis-testing and claim-versus-data interactive tools

This space is full of statistics teaching tools and empty of products that test a cultural claim with a pre-committed rule. The exception is until next session, already listed under Space 1, whose 172 sealed tests are the only claim-versus-data product found that behaves like Proverb Court's method.

### Spurious Correlations (Tyler Vigen)

- URL: https://www.tylervigen.com/spurious-correlations
- What it actually does: a browsable collection of chart pairs that correlate tightly for no reason, with random, discover and next-page navigation, per-correlation detail pages, and a companion "spurious scholar" that presents each correlation as an academic paper. The point made on the page is that correlation is not causation.
- Similar to Proverb Court: making a statistical point through a concrete, browsable artefact, and using humour to keep a sceptical idea readable.
- Different from Proverb Court: no claim is sourced, no definition is fixed, no test is run and no verdict is issued. It demonstrates a fallacy rather than adjudicating a saying.

### Seeing Theory (Brown University)

- URL: https://seeing-theory.brown.edu/
- What it actually does: a visual introduction to probability and statistics in six chapters (basic probability, compound probability, probability distributions, frequentist inference, Bayesian inference, regression analysis), with interactive visualisations in place of worked examples.
- Similar to Proverb Court: teaching the reader why a number means what it means, visually, which is what a chance baseline and a 95% interval are doing in a verdict.
- Different from Proverb Court: a curriculum, not a test. Nothing is adjudicated and no data is specific to a claim.

### ForecastAdvisor (ForecastWatch)

- URL: https://forecastadvisor.com/
- What it actually does: compares weather forecasts to what actually happened, for over 2,200 locations worldwide, from data going back to 2004. A user searches a city and sees which forecaster is most accurate there. Temperature accuracy is the percentage of forecasts within 3 F of the actual reading; precipitation accuracy is the percentage of correct rain and snow forecasts; scores use one- to three-day-out forecasts and update daily. It also shows a five-day forecast and day-to-day temperature changeability.
- Similar to Proverb Court: the exact structure of claim, measurement rule, published accuracy percentage, per-place results, and a user-chosen place.
- Different from Proverb Court: the claimants are commercial forecasters, not proverbs; there is no definition to interpret, no interval per verdict and no cultural framing. It is the closest thing in this space to a working "who is right, and by how much" product.

### Metaculus

- URL: https://www.metaculus.com/about/ (question feed: https://www.metaculus.com/questions/)
- What it actually does: a forecasting platform and aggregation engine, operated as a public benefit corporation, with 26,302 questions, 13,535 resolved and 4,788,490 predictions at the time of checking. Questions are forecast by the community and resolve against outcomes.
- Similar to Proverb Court: a bet placed before the answer is known, and a public resolution record.
- Different from Proverb Court: the object of judgment is a future event and the judgement is the crowd's, not a rule applied to an archive. There is no fixed definition of a claim to audit.

### World Weather Attribution

- URL: https://www.worldweatherattribution.org/
- What it actually does: publishes rapid attribution studies for individual extreme weather events, each stating whether and how much climate change contributed. Current examples on the site at the time of checking include Typhoon Dujuan in Japan, Hurricane Polo in the eastern Pacific, and fire weather in Indonesia.
- Similar to Proverb Court: the same question shape, did this thing make that outcome more likely, answered with a published method and a number rather than an assertion.
- Different from Proverb Court: event attribution for climate change, not evaluation of inherited sayings, and no interactive layer.

### Gapminder

- URL: https://www.gapminder.org/
- What it actually does: publishes data tools and a misconception quiz ("You are probably wrong about", with 17 items including global warming, extreme poverty and plastic in oceans) that tests what a visitor believes against recorded data.
- Similar to Proverb Court: the quiz form is the nearest existing pattern to the bet-before-the-verdict step, and both use a wrong answer as the teaching moment.
- Different from Proverb Court: the claims tested are the visitor's own beliefs, not a corpus of sayings, and there is no per-claim evidence file or frozen definition.

## Space 4: Cultural-heritage digital products involving proverbs and folklore

This space is crowded with archives and empty of evaluation. Every product here catalogues, classifies, translates or explains proverbs. None tests whether a proverb is true.

### The Matti Kuusi international type system and database of proverbs

- URL: https://www.mattikuusiproverbtypology.fi/proverb-types/
- What it actually does: a searchable database of proverb types. Text search returns proverb types in English; opening a row shows the literature references and synonymous proverbs for that type. It reports 8,300 proverb types in the Finnish-language system, with 1,721 so far in English, of which 705 are universal, 35,563 literature references from more than 350 collections or articles, and 409 books or sources. Each type carries a cultural-distribution code (G global, F Baltic-Finnic, E European with regional subdivisions, A Sub-Saharan Africa, I Islamic cultures, O older Asiatic, P Pacific). There is also an original Finnish index of 8,184 entries.
- Similar to Proverb Court: treats a proverb as an object with variants, sources and a geography, which is the same discipline Proverb Court needs in order to fix one wording per saying.
- Different from Proverb Court: classification and provenance only. No weather content, no data, no verdicts, and an interface built for researchers.

### Archive of Proverbs and Popular Legends, Hellenic Folklore Research Centre (Academy of Athens), via SearchCulture.gr

- URL: https://www.searchculture.gr/aggregator/portal/collections/AcademyParimies?language=en
- What it actually does: a digitised folklore archive of over 128,000 proverbs and more than 6,800 traditions from all regions of Greece and Asia Minor, most of them geolocated so they can be found on a map, with a year range of 1806 to 2014, organised by the Politis classification as developed by Loukatos.
- Similar to Proverb Court: regional proverbs attached to places, with a classification system and a public interface. The geolocation is the closest existing parallel to Proverb Court's place dimension.
- Different from Proverb Court: a catalogue. The place is where a proverb was collected, not where its claim was tested.

### African Proverbs, Sayings and Stories (AfriProv, Tangaza University)

- URL: https://afriprov.tangaza.ac.ke/welcome/
- What it actually does: a 28-year project (1998 to 2026) holding proverbs from 49 African nations, with 149 African languages represented across 323 "African Proverbs of the Month" through June 2026, plus endangered-proverb collections of 100 proverbs each in lesser-known languages, published as ebooks.
- Similar to Proverb Court: takes endangered oral material seriously as a corpus worth preserving and presenting, and has sustained it for decades.
- Different from Proverb Court: preservation and reflection, with a religious and educational framing. No testing, no data, no verdicts.

### Portal of Croatian Proverbs (University of Osijek)

- URL: https://poslovice.ffos.hr/en/about
- What it actually does: a searchable database of 1,050 Croatian proverbs from printed sources (Cubelic 1975, Kekez 1990), searchable by keyword, synonym, source and by the Matti Kuusi classification. It includes accessibility features: adjustable font size, a dyslexia-friendly font, colour and contrast adjustment, heading highlighting and a reading guide. The 2025 plan is to add contemporary proverbs and a thesaurus.
- Similar to Proverb Court: a small, recent, publicly funded digital product with a clear scope and a real classification behind it, plus attention to who can actually read it.
- Different from Proverb Court: a reference database with no claim, no measurement and no verdict.

### Phrase Finder

- URL: https://www.phrases.org.uk/meanings/proverbs.html
- What it actually does: a list of 720 English proverbs with links to the meaning and origin of many of them.
- Similar to Proverb Court: the British half of the corpus, and the same question of which wording is the real one.
- Different from Proverb Court: an editorial reference site. It explains what a proverb means, not whether it holds.

### Europeana

- URL: https://www.europeana.eu/en/search?query=proverbs
- What it actually does: aggregates digitised cultural heritage from European libraries, museums and archives. A keyword search for proverbs returns 5,594 items whose title or text matches "proverbs" at the time of checking, many of them the biblical Book of Proverbs (for example from the Bodleian) or Petofi Literary Museum items simply titled "Proverbs". It is not a count of folk-proverb holdings. The results come from institutions including the Bodleian Libraries, the National Library of Poland, the National Library of Scotland, the Petofi Literary Museum and the National Gallery of Denmark.
- Similar to Proverb Court: a starting point for sourcing a cited variant of a proverb from a holding institution.
- Different from Proverb Court: an aggregator of scanned and catalogued material. It is a source, not a product with a point of view.

## Comparison summary

| Product | Space | Tests a claim against data | Method fixed before the data | Interactive input | Per-verdict evidence | Place comparison | Verdict vocabulary |
|---|---|---|---|---|---|---|---|
| Proverb Court | folklore | yes | yes, disclosed per claim | saying, place, definition (exploratory), bet, Lab, challenge, classroom | yes | yes | supported / not supported / inconclusive / not testable (partially supported exists in the engine, unused) |
| until next session | folklore, claim testing | yes | yes, sealed and committed | no | yes, per test page | no | killed / survived / inconclusive |
| Forty days of rain | folklore | yes | stated on page | date picker | numbers shown | no | none |
| Lore Lab | folklore | yes | user-set, with disclosure | saying, thresholds, field taps | partial | no | Promising |
| Yandex weatherlore | folklore | yes | stated methodology | no | no | yes, 16 cities | reliability % |
| NOAA groundhogs | folklore | yes | fixed rule | no | table only | no | accuracy % |
| Climate Pulse | climate | no | n/a | year, view | data download | global | none |
| Climate Reanalyzer | climate | no | n/a | place, date range | data download | yes | none |
| Climate Central | climate | attribution only | n/a | place, birth year | data download | yes | none |
| Show Your Stripes | climate | no | n/a | region, chart type | provenance line | yes | none |
| celsius.earth | climate | attribution only | n/a | region, window | chart export | yes | none |
| Spurious Correlations | claim testing | no | no | browse | no | no | none |
| Seeing Theory | claim testing | no | n/a | simulations | no | no | none |
| ForecastAdvisor | claim testing | yes | fixed metric | city | scores shown | yes | accuracy % |
| Metaculus | claim testing | resolution only | no | forecast | resolution record | no | resolved |
| World Weather Attribution | claim testing | yes | published method | no | per-study report | per event | contributed / not |
| Gapminder | claim testing | yes | fixed questions | answers | no | no | right / wrong |
| Matti Kuusi database | heritage | no | n/a | search | references | cultural codes | none |
| Academy of Athens archive | heritage | no | n/a | search, map | catalogue record | collection place | none |
| AfriProv | heritage | no | n/a | browse | no | no | none |
| Croatian Proverbs Portal | heritage | no | n/a | search | sources | no | none |
| Phrase Finder | heritage | no | n/a | browse | origins | no | none |
| Europeana | heritage | no | n/a | search | catalogue record | no | none |

## What the evidence supports, and what it does not

**No space is empty.** Weather sayings are already being tested against weather data by at least three products, and two institutions publish folklore-prediction accuracy figures. Climate-data storytelling is a crowded, well-funded field. Claim-versus-data tools exist in quantity. Heritage proverb databases exist in quantity.

**The combination is what was not found.** No product was found that does all of the following at once: a curated set of sayings from more than one culture (seven here, so a small corpus), per-proverb definitions with disclosed freeze status, a user-adjustable definition that recomputes the statistics (as an exploratory result only), place-by-place comparison of the same saying, a verdict taxonomy that includes "inconclusive" and "not testable", a per-verdict evidence view, and a bet placed before the verdict. Each element exists somewhere. The assembled product was not found in this pass.

**Two things to avoid claiming.** First, that the idea of testing weather proverbs against data is new: it is not, and until next session's findings index plus Yandex's 2016 research make that easy for anyone to check. Preprints now test calendar-anchored proverbs on about 75 years of data too, for example Hebrew proverbs against Israeli rain (https://arxiv.org/html/2605.10960v1) and a Japanese equinox proverb at eight stations (https://eartharxiv.org/repository/object/12275/download/21982/), so no first or only claim is made about testing proverbs on decades of data. Second, that "inconclusive" or "not testable" verdicts are novel: until next session publishes inconclusive verdicts (47 of 172 at the time of checking) and Lore Lab publishes an explicit just-chance outcome.

**Where the honest differentiation sits.** Three things in the corpus above are not covered by any competitor found. The Coptic-calendar months are not tested anywhere in these products, and the calendar-conversion problem is handled by Yandex only for the Julian-to-Gregorian shift. Egyptian material does not appear in any of the heritage databases listed; the Arabic-language results in this pass were journal articles and app-store listings rather than a citable digital proverb corpus. And the four-way verdict that separates "not supported" from "inconclusive" from "not testable" is not used by any product here, though until next session's three-way split is close.

## Gaps and unverified items

- The Proverb Court description above was checked against the live app, the repository and its tests on 1 December 2026 (the app is a single-page app and returns no readable text to a plain fetch, so the check was done in a browser). The competitor entries were not all re-fetched in that check; two were spot-checked (until next session still shows 172 tests, 59 killed, 64 survived, 47 inconclusive, 2 descriptive; Forty days of rain matches its entry).
- Remaining weaknesses to state plainly: only seven sayings (plus two French sayings on Paris), each tested at just one to three of the 13 places with data; reanalysis data on a roughly 25 km grid, not station records; C1 and C2 were pinned after exploratory looks; no usage, user or teacher evidence exists yet; the classroom mode is static (no live board).
- Lore Lab's live demo at lore-lab.onrender.com returned HTTP 503 on 1 December 2026. The repository was readable and is the source for that entry.
- The Old Farmer's Almanac weather-lore page (https://www.almanac.com/weather-lore) returned a not-found error. Pages found by search, not read in full, are https://www.almanac.com/topics/weather/weather-references/weather-lore, https://www.almanac.com/weather-lore-and-proverb-calendar, https://www.almanac.com/facts-behind-weather-folklore and https://www.almanac.com/weather-sayings-and-their-meanings. They look like editorial pages about weather sayings. The best-known folklore-weather brand is not written up until one is opened. It is worth a second look, since it sells forecasts built on folklore rather than testing them, which would make a useful contrast.
- Academic work testing proverbs statistically exists and was not systematically reviewed. One verified example: "Temperature Forecast Accuracies of Polish Proverbs", Weather, Climate, and Society, 2020, https://journals.ametsoc.org/view/journals/wcas/12/3/wcasD190086.xml. It is a paper, not a product, and is listed here only so that no novelty claim is made about the method.
- This pass covered products that are findable in English, Russian and Arabic. Products in other languages, and products that are not indexed by search, may exist.
