# IP and license audit: Proverb Court (Kiroween 2026)

Review date: 2026-12-03 (Cairo). Documentation-only change set (3 files). Evidence-based, not legal advice.
Classes: **confirmed**, **needs documentation**, **needs permission**, **incompatible**. Nothing unconfirmed counts as compatible.

## 1. Kiroween 2026 rules (https://kiroween.devpost.com/rules, read 2026-12-03; this is the 2026 rule set: Submission Period Oct 30 to Dec 4 2026, 2:00 pm PT)
| Quoted rule | Check | Class |
|---|---|---|
| "Projects must be newly created by the Entrant after the start of the Hackathon Submission Period. Participants may use standard development resources, including frameworks, libraries, starter templates, but must disclose any other pre-existing code or work incorporated into the Project." | First commit 2026-12-01 13:07 Cairo, inside the period. Standard libraries disclosed below. No pre-existing code was found in the history | confirmed (as far as git shows) |
| "Submissions must be the original work of the Entrant, be solely owned by the Entrant, and not violate the IP rights of any other person or entity." and (s.8) "(b) be solely owned by you ... with no other person or entity having any right or interest in it" | Owner position (2026-12-03): Ahmed owns the project, ideas, direction and final decisions; AI tools and agents are execution tools under his direction, not human partners in ownership. Git shows only the commit names Instinct Agent, Kiro Agent and Ahmed (13 branches, 172 commits), and no outside human. Output terms of each AI tool are checked once per tool (s.2). Residual: no AI-output terms are published for some tools, and copyrightability of AI output is not decided by any contract | needs documentation (residual, not a blocker) |
| "An Entrant may contract with a third party for technical assistance ... provided the Submission components are solely the Entrant's work product ... and the Entrant owns all rights to them." | Sanad, Muse and Instinct are AI assistants used as execution tools, not third-party persons, so this clause is not triggered on the owner's account. If an organizer read them as "third parties", the clause still allows technical assistance when the owner owns the work product | confirmed on the owner's position |
| "Third Party Integrations: If a Project integrates any third-party SDK, APIs and/or data, Entrant must be authorized to use them in accordance with any terms and conditions or licensing requirements of the tool." | Data came from the Open-Meteo free API (see s.4). Free API terms are non-commercial only | needs permission |
| Repo: "must be public and open source by including an open source license file ... must contain the /.kiro directory" | LICENSE (MIT, "Copyright (c) 2026 Ahmed Alsharqwi") and /.kiro (agents, hooks, specs, steering) exist | confirmed |
| Video: "must not include third party trademarks, or copyrighted music or other material unless the Entrant has permission" | The demo video is not in the repo. Not inspected | needs documentation |
| Kiro: "Insufficient use of Kiro will result in disqualification at the Judges' sole discretion." | KIRO_USAGE_LOG.md and KIRO_CONTRIBUTION.md record 14 Kiro CLI sessions (2026-11-30 23:10 to 2026-12-01 00:21) and 24 commits by Kiro Agent. I cannot verify the sessions independently | needs documentation |
| Multiple Submissions: "each Submission must be unique and substantially different from each of the Entrant's other Submissions" | Written for entries in the same contest. Daily Verdict is entered in a different contest | no conflict found; ask organizers if concerned |
Reuse of research across contests: no rule found in either set that forbids it. This is the owner's and my reading of the published rules, NOT an official organizer approval. Organizer correspondence status: Reddit inquiry sent 2026-12-03 06:01 Cairo, no reply yet. Kiroween organizers: Devpost Support was asked on 2026-12-03 and replied the same day (AI-assisted tools under the author's direction are fine if it is original work and licences are followed; third-party libraries and datasets must be listed; another hackathon entry does not affect Kiroween eligibility).

## 2. Code ownership and AI tools
- Authors: only the commit names Instinct Agent (131), Kiro Agent (32) and Ahmed (9, three identities) across all 13 remote branches (172 commits). No outside human author. This does not prove that nobody else contributed outside git.
- AI tools: Kiro (AWS) and the Instinct assistant. Per owner policy, each tool's terms are reviewed once and outputs are documented, not replaced. Kiro and the model provider terms are still to be recorded (one check each). No exclusive-ownership or copyright claim is made about AI output. **needs documentation** (one check per tool).
- Sanad (an AI agent used by the owner) applied text and calendar reviews (e.g. "Apply Sanad calendar review (9 keys)"). Treated as an execution tool under the owner's direction. No separate rights question.
- MIT file alone is not proof of exclusive ownership. **needs documentation**.
- Copied code: not scanned. Vendored: app/vendor/qrcode.js (see s.3). **needs documentation** for the rest.

## 3. Libraries and fonts shipped
- No package.json and no node_modules. The app is plain JS.
- app/vendor/qrcode.js: "Copyright (c) 2009 Kazuhiko Arase ... Licensed under the MIT license" (header). Header keeps the notice. The word "QR Code" is a registered trademark of DENSO WAVE (noted in the header). **confirmed**.
- Fonts (app/fonts/LICENSES.md plus OFL-*.txt in the repo): Fraunces, El Messiri, IBM Plex Sans, IBM Plex Sans Arabic, all SIL Open Font License 1.1, files unmodified from Google Fonts, WOFF copies converted losslessly, served from the site. **confirmed** (license files present). I did not re-verify each OFL copyright line against the source.

## 4. Data and research
- Weather data: Open-Meteo Historical Weather API with model ERA5. Frozen result files are in data/ (about 16 MB). Retrieval dates (Nov 30 to Dec 1 2026) are inferred from git history, not confirmed timestamps. Open-Meteo API-terms status: inquiry sent 2026-12-03; on 2026-12-04 Open-Meteo's maintainer replied in https://github.com/open-meteo/open-meteo/discussions/2391 that this is non-commercial use and the free API can be used (the prize was not mentioned explicitly; no commercial permission is claimed).
- Open-Meteo terms (https://open-meteo.com/en/terms, read 2026-12-03): "You may only use the free API services for non-commercial purposes." Commercial examples include "Commercial products or promotional activities" and sites with subscriptions or ads. Non-commercial examples include "Private or non-profit websites or apps that do not have subscriptions or advertising". The terms do not mention contests or prizes. The project has no ads or subscriptions but is a contest entry with cash prizes. **needs permission** (ambiguous; only Open-Meteo can answer). DATA_PROVENANCE.md records CC BY 4.0 and attribution but does not mention the non-commercial clause. It should.
- Data license: Open-Meteo says API data is CC BY 4.0 (https://open-meteo.com/en/license). Upstream ERA5 on the Copernicus catalogue now lists "CC-BY-4.0" and DOI 10.24381/cds.adbb2d47 (https://cds.climate.copernicus.eu/api/catalogue/v1/collections/reanalysis-era5-single-levels, read 2026-12-03). The Copernicus attribution wording must be added next to Open-Meteo's. **needs documentation**.
- Separation: the MIT license covers the original code only. The data and third-party components carry their own licenses. DATA_PROVENANCE.md now says so for the data (done 2026-12-03); the README line is still to add.
- Modification: the repo reprocesses data into verdicts (statistics). DATA_PROVENANCE.md describes the processing. Add an explicit "contains modified Copernicus Climate Change Service information" line. **needs documentation**.
- Proverbs: sourced to press pages and to Richard Inwards, Weather Lore (1898), https://archive.org/details/weatherlorecolle00inwa (author 1840-1937, London: E. Stock). CORRECTION 2026-12-03: earlier files cited the Candlemas line as 'Inwards 1893 via Project Gutenberg #46338'; #46338 is a different book, so the citation now points to the Internet Archive copy (3rd ed., 1898, p. 21), whose text was checked. Public-domain status is my reasoning from dates, not a legal confirmation. **needs documentation**. No press text was found republished beyond short proverb wording; not exhaustively checked.
- Coptic calendar algorithm: JDN-based in engine/calendar.js, verified by anchors in tests per KIRO_CONTRIBUTION.md. Month windows sourced for Daily Verdict only.

## 5. Images and other assets
- Images in app: only app/seal.svg and the fonts. 24 screenshots in shots/ and 60 files in e2e/out are test outputs. The tool that made seal.svg is not recorded (one line to add). **needs documentation** (minor).
- Audio and video: none in the repo. The demo video and YouTube channel assets are not inspected. **needs documentation**.

## 6. Conflicts with contest terms
1. Open-Meteo free API non-commercial clause vs a prize contest: unresolved.
2. "Solely owned" and AI tools: handled by the owner position in s.1 and s.2. Residual: tool terms to record once per tool.

## 7. Corrective actions
Completed: Open-Meteo written inquiry sent 2026-12-03 06:25 Cairo (at that time no reply; a reply came on 2026-12-04, see the Weather data entry above); DATA_PROVENANCE.md updated (API terms separated from data licence, dataset note, modification notice, inferred dates); this audit and THIRD_PARTY_NOTICES.md added.
Remaining: Open-Meteo reply; per-tool AI terms (Kiro, model provider); seal.svg tool; demo-video check; README note on AI use.
Original list:
1. DONE (sent 2026-12-03 06:25): Open-Meteo asked in writing (info@open-meteo.com). Do not buy a plan without the owner.
2. DONE in DATA_PROVENANCE.md (API terms and Copernicus credit). The in-app footer is not changed (no code changes in this merge).
3. (Resolved by owner policy 2026-12-03: AI agents are execution tools, not co-owners.)
4. Record AI tool terms once per tool (Kiro, Instinct model providers). No permission requests where existing terms already grant use.
5. Add a README "AI use and credits" section.

## 8. Proposed ownership declaration (draft; replace only after item 4)
"Proverb Court was built by Ahmed Alsharqwi with AI assistance (Kiro and an AI assistant). The original code is released under the MIT License (third-party components keep their own licenses). Third-party components (qrcode.js, MIT; four SIL OFL fonts) keep their own licenses. Weather data comes from the Open-Meteo API (CC BY 4.0) using ERA5 reanalysis from the Copernicus Climate Change Service (CC-BY 4.0). Data licenses are separate from the code license."
