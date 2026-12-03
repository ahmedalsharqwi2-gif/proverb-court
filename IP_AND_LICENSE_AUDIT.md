# IP and license audit: Proverb Court (Kiroween 2026)

Review date: 2026-12-03 (Cairo). Branch: ip-audit-2026-12-03 (main is untouched). First pass, evidence-based, not legal advice.
Classes: **confirmed**, **needs documentation**, **needs permission**, **incompatible**. Nothing unconfirmed counts as compatible.

## 1. Kiroween 2026 rules (https://kiroween.devpost.com/rules, read 2026-12-03; this is the 2026 rule set: Submission Period Oct 30 to Dec 4 2026, 2:00 pm PT)
| Quoted rule | Check | Class |
|---|---|---|
| "Projects must be newly created by the Entrant after the start of the Hackathon Submission Period. Participants may use standard development resources, including frameworks, libraries, starter templates, but must disclose any other pre-existing code or work incorporated into the Project." | First commit 2026-12-01 13:07 Cairo, inside the period. Standard libraries disclosed below. No pre-existing code was found in the history | confirmed (as far as git shows) |
| "Submissions must be the original work of the Entrant, be solely owned by the Entrant, and not violate the IP rights of any other person or entity." and (s.8) "(b) be solely owned by you ... with no other person or entity having any right or interest in it" | Commits are by "Instinct Agent" (130), "Kiro Agent" (24, the Kiro GitHub bot), and Ahmed (9, three identities). Several text and calendar reviews were "applied from Sanad" (commit titles). Who Sanad is and what rights exist is not recorded. AI tool terms for output are not recorded | needs documentation |
| "An Entrant may contract with a third party for technical assistance ... provided the Submission components are solely the Entrant's work product ... and the Entrant owns all rights to them." | Applies if Sanad or Muse are separate persons. Owner must confirm | needs documentation |
| "Third Party Integrations: If a Project integrates any third-party SDK, APIs and/or data, Entrant must be authorized to use them in accordance with any terms and conditions or licensing requirements of the tool." | Data came from the Open-Meteo free API (see s.4). Free API terms are non-commercial only | needs permission |
| Repo: "must be public and open source by including an open source license file ... must contain the /.kiro directory" | LICENSE (MIT, "Copyright (c) 2026 Ahmed Alsharqwi") and /.kiro (agents, hooks, specs, steering) exist | confirmed |
| Video: "must not include third party trademarks, or copyrighted music or other material unless the Entrant has permission" | The demo video is not in the repo. Not inspected | needs documentation |
| Kiro: "Insufficient use of Kiro will result in disqualification at the Judges' sole discretion." | KIRO_USAGE_LOG.md and KIRO_CONTRIBUTION.md record 14 Kiro CLI sessions (2026-11-30 23:10 to 2026-12-01 00:21) and 24 commits by Kiro Agent. I cannot verify the sessions independently | needs documentation |
| Multiple Submissions: "each Submission must be unique and substantially different from each of the Entrant's other Submissions" | Written for entries in the same contest. Daily Verdict is entered in a different contest | no conflict found; ask organizers if concerned |
Reuse of research across contests: no rule found in either set that forbids it. Not confirmed by organizers (inquiry to Reddit sent 2026-12-03, includes this question). The Kiroween organizers have not been asked.

## 2. Code ownership and AI tools
- Authors: counts on main are Instinct Agent 130, Kiro Agent 24 and Ahmed 9 (three identities). The repo also has several dev/* branches (list and counts in the report to the owner). No outside human identity was found on main. Across ALL 13 remote branches (dev/cards, dev/final-upgrade, dev/global-expansion, dev/spec-final, kiro/kiroween-audit, -france-mobile, -impact, -kiro-depth, -review-fixes, -submission, -ux, main, and this review branch) there are 172 commits by only three author names: Instinct Agent 131, Kiro Agent 32, Ahmed 9 (three identities). No outside human author appears in git. This does not prove nobody else contributed outside git.
- AI tools: Kiro (AWS) and the Instinct assistant. The Kiro and model-provider terms on ownership of generated output are not recorded in the repo. **needs documentation**. Do not claim exclusive ownership of AI-generated output unless legally certain.
- Sanad: text and calendar reviews applied (e.g. "Apply Sanad calendar review (9 keys)"). **needs documentation**.
- MIT file alone is not proof of exclusive ownership. **needs documentation**.
- Copied code: not scanned. Vendored: app/vendor/qrcode.js (see s.3). **needs documentation** for the rest.

## 3. Libraries and fonts shipped
- No package.json and no node_modules. The app is plain JS.
- app/vendor/qrcode.js: "Copyright (c) 2009 Kazuhiko Arase ... Licensed under the MIT license" (header). Header keeps the notice. The word "QR Code" is a registered trademark of DENSO WAVE (noted in the header). **confirmed**.
- Fonts (app/fonts/LICENSES.md plus OFL-*.txt in the repo): Fraunces, El Messiri, IBM Plex Sans, IBM Plex Sans Arabic, all SIL Open Font License 1.1, files unmodified from Google Fonts, WOFF copies converted losslessly, served from the site. **confirmed** (license files present). I did not re-verify each OFL copyright line against the source.

## 4. Data and research
- Weather data: Open-Meteo Historical Weather API with model ERA5. Frozen result files are in data/ (about 16 MB). Retrieval dates (Nov 30 to Dec 1 2026) are inferred from git history, not confirmed timestamps. Open-Meteo API-terms status: UNDECIDED until Open-Meteo's reply (inquiry sent 2026-12-03, no reply yet).
- Open-Meteo terms (https://open-meteo.com/en/terms, read 2026-12-03): "You may only use the free API services for non-commercial purposes." Commercial examples include "Commercial products or promotional activities" and sites with subscriptions or ads. Non-commercial examples include "Private or non-profit websites or apps that do not have subscriptions or advertising". The terms do not mention contests or prizes. The project has no ads or subscriptions but is a contest entry with cash prizes. **needs permission** (ambiguous; only Open-Meteo can answer). DATA_PROVENANCE.md records CC BY 4.0 and attribution but does not mention the non-commercial clause. It should.
- Data license: Open-Meteo says API data is CC BY 4.0 (https://open-meteo.com/en/license). Upstream ERA5 on the Copernicus catalogue now lists "CC-BY-4.0" and DOI 10.24381/cds.adbb2d47 (https://cds.climate.copernicus.eu/api/catalogue/v1/collections/reanalysis-era5-single-levels, read 2026-12-03). The Copernicus attribution wording must be added next to Open-Meteo's. **needs documentation**.
- Separation: the MIT license covers the code. The data carry their own licenses. README and DATA_PROVENANCE.md should say so. **needs documentation**.
- Modification: the repo reprocesses data into verdicts (statistics). DATA_PROVENANCE.md describes the processing. Add an explicit "contains modified Copernicus Climate Change Service information" line. **needs documentation**.
- Proverbs: sourced to press pages and to Richard Inwards, Weather Lore (1898), https://archive.org/details/weatherlorecolle00inwa (author 1840-1937, London: E. Stock). Public-domain status is my reasoning from dates, not a legal confirmation. **needs documentation**. No press text was found republished beyond short proverb wording; not exhaustively checked.
- Coptic calendar algorithm: JDN-based in engine/calendar.js, verified by anchors in tests per KIRO_CONTRIBUTION.md. Month windows sourced for Daily Verdict only.

## 5. Images and other assets
- Images in app: only app/seal.svg and the fonts. 24 screenshots in shots/ and 60 files in e2e/out are test outputs. Origin of seal.svg is not recorded. **needs documentation**.
- Audio and video: none in the repo. The demo video and YouTube channel assets are not inspected. **needs documentation**.

## 6. Conflicts with contest terms
1. Open-Meteo free API non-commercial clause vs a prize contest: unresolved.
2. "Solely owned" vs AI and Sanad contributions with no recorded terms.

## 7. Corrective actions (each needs the owner's decision; none applied to main)
1. Ask Open-Meteo (info@open-meteo.com) in writing whether use for a contest entry is allowed, or rely on the ERA5 CC-BY dataset directly. Do not buy a plan without the owner.
2. Add the non-commercial clause and the Copernicus attribution wording to DATA_PROVENANCE.md and the footer.
3. Owner states who or what Sanad is and confirms rights.
4. Record AI tool terms (Kiro, Instinct model providers).
5. Add a README "AI use and credits" section.

## 8. Proposed ownership declaration (draft; replace only after items 3 and 4)
"Proverb Court was built by Ahmed Alsharqwi with AI assistance (Kiro and an AI assistant). The code is released under the MIT License. Third-party components (qrcode.js, MIT; four SIL OFL fonts) keep their own licenses. Weather data comes from the Open-Meteo API (CC BY 4.0) using ERA5 reanalysis from the Copernicus Climate Change Service (CC-BY 4.0). Data licenses are separate from the code license."
