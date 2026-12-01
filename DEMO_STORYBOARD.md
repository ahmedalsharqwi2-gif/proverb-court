# Proverb Court: demo storyboard (SUPERSEDED)

> Superseded 2026-12-01: the video plan and shot list are owned by the
> publishing track outside this repo. This file is kept for history only and
> predates the Atlas screen, the France page and the 13-city expansion. Do
> not film from it.

Original (stale) content follows.

# Proverb Court: demo storyboard (final cut plan)

Target runtime: about 2:55, hard limit under 3:00.
Language: English voiceover is the main track (English-speaking judging panel).
Every Arabic proverb stays in Arabic on screen, always with an English
translation and a transliteration. Upload an English caption track.

Source: Sanad's draft script (30 Nov), corrected against the shipped app
(`claims/*.json`) and the README disclosure. Changes from the draft:

- Touba's English line matches the app: "hunch over", not "curl up like a crone".
- Baba's Arabic matches the app: «بابة خش واقفل الدرابة» (بابة, not بابه).
- Baramhat's English line matches the app: "go to the field and bring it back".
- Amshir's screen shows its two definition tabs: "Gale days" and "Mean wind".
- Added shots: place comparison, the explorer (Exhibits A/B/C), share cards,
  and the St Swithin's INCONCLUSIVE verdict.
- Closing disclosure matches the corrected README/METHODOLOGY record:
  verdicts are recomputed from frozen, published rules, and where earlier
  exploration informed a definition (C1, C2), the methodology says so. Do
  NOT say "every definition was frozen before any metric ran" (not true for
  C1/C2) or "run once before we fixed thresholds" (stale).
- No mention of Kiro property-based tests anywhere.
- Real Kiro footage only if it exists; otherwise the "Built with Kiro" end
  card carries it.

## On-screen proverb wording (verbatim from the app)

- C1 Touba: «طوبة تخلي الشابة كركوبة» / Tooba tikhalli el-shabba korkooba /
  "Touba makes the young woman hunch over (from cold)"
- C2 Amshir: «أمشير أبو الزعابيب الكتير ياخد العجوزة ويطير» /
  Amsheer abu el-za'abeeb el-kteer yakhod el-'agooza wi-yeteer /
  "Amshir, father of many gales, picks up the old woman and flies away"
- C6 Baramhat: «برمهات روح الغيط وهات» / Baramhat rooh el-ghet wi-haat /
  "Baramhat: go to the field and bring it back"
- C3 Baba (home grid only, not opened in this cut): «بابة خش واقفل الدرابة» /
  Babah khosh wi-ofol el-daraba / "In Babah, go inside and close up against the cold."

## Numbers used (verbatim from the shipped engine, 75 Coptic years)

- Touba, coldest month by monthly mean tmin: Cairo 53/75 = 70.7% [59.6–79.8].
  Chance baseline 1 in 12 = 8.3%. Verdict: SUPPORTED.
- Amshir, Gale days tab (gusts ≥ 50 km/h): Cairo 13/75 = 17.3% [10.4–27.4].
  Verdict: NOT SUPPORTED under this definition.
- Amshir, Mean wind tab: Cairo 3/75 = 4.0% [1.4–11.1]. Verdict: NOT SUPPORTED.
- St Swithin's (Winchester): INCONCLUSIVE — shown as the honesty case.
- Baramhat: NOT TESTABLE with weather data — no number shown.

## Shots

### 1. Hook (0:00–0:10)
Visual: black screen; the Touba proverb types in, Arabic first, then
transliteration, then the English line.
VO: "Every Egyptian winter, someone says: Touba makes a young woman hunch
over with cold. Is it true? We took 75 years of weather and asked."

### 2. What it is (0:10–0:22)
Visual: app home. The catalog scrolls: Touba, Amshir, Baba, Baramhat, each in
Arabic with transliteration and English. Place picker: Cairo, Alexandria,
Aswan, Winchester, London.
VO: "This is Proverb Court. Pick a saying, a place, and a definition of what
it means. The app tests it on the weather record and stamps a verdict."

### 3. Definition before result (0:22–0:32)
Visual: select Touba, then Cairo. Only the plain-language definition shows;
the result area is covered.
VO: "Before any result, the app says exactly what the saying is taken to
mean. Here: Touba is the coldest month of the year."

### 4. Predict before reveal (0:32–0:44)
Visual: the belief bet. Tap "True" or "False"; the pick seals on screen; the
result stays covered.
VO: "Now place your bet. True or false? Your pick is sealed before the
verdict stamp comes down."
Note: film the app's real button labels.

### 5. Verdict 1: Touba, SUPPORTED (0:44–1:10)
Visual: the stamp lands: SUPPORTED. 53 of 75 years, 70.7%, chance baseline
8.3%, 95% interval [59.6–79.8], reanalysis caveat. The sealed bet shows
beside the result.
VO: "Touba was the coldest month in 53 of 75 years, about 71 percent. Chance
alone would give 8.3. So the saying holds up — under this definition."

### 6. Verdict 2: Amshir, two tabs (1:10–1:35)
Visual: Amshir with Arabic, transliteration and translation. Bet, then stamp:
NOT SUPPORTED under the "Gale days" definition — 13 of 75 years, 17.3%
[10.4–27.4], next to the 8.3% chance line. Tap the "Mean wind" tab: 3 of 75,
4.0%, also not supported.
VO: "Amshir, father of many gales. The gustiest month? Amshir tops the gale
count in only 13 of 75 years — 17 percent. Under this definition, the proverb
overpromises. And under the mean-wind definition, it's weaker still."
Note: say "under this definition" out loud. Never say the proverb is wrong.

### 7. Change the definition (1:35–1:50)
Visual: move one adjustable parameter; the numbers recompute at once; the URL
changes; copy the link.
VO: "The definition is yours. Change it and the verdict moves in front of
you. No server call, and the link keeps your choice."

### 8. Compare places, explore the record (1:50–2:08)
Visual: the comparison view — Cairo, Alexandria and Aswan side by side, with
the year strip (Exhibit A). Then the explorer: Exhibits A, B, C.
VO: "Compare places side by side, or open the explorer and walk the 75 years
yourself, year by year."

### 9. Share it (2:08–2:18)
Visual: the share cards — pick a card style, copy the link; the card shows
the claim, the verdict and n = 75 years.
VO: "Every verdict shares as a card, with the definition and the sample size
on it."

### 10. When the answer is "can't test" (2:18–2:32)
Visual: open Baramhat. The card explains why it cannot be tested and shows no
number. Arabic, transliteration and translation on screen.
VO: "Some sayings can't be tested. Baramhat — go to the field and bring it
back — is about farming, not weather. So the app says not testable, and shows
no number."

### 11. Inconclusive is an answer too + honest close (2:32–2:55)
Visual: St Swithin's for Winchester, stamped INCONCLUSIVE with its year
ticks. Then the methodology page: reanalysis data (Open-Meteo / ERA5), the
disclosure line. End card: title, URL, "Built with Kiro".
VO: "And sometimes the honest answer is: we can't tell. England's St Swithin
comes out inconclusive, and the app says so. Every verdict is recomputed
from frozen, published rules, and where earlier exploration informed a
definition, the methodology says so. The data is reanalysis, not station
records. Built with Kiro. Proverb Court."

## Reference stills (pinned build 5e188fa, captured 1 Dec)

- `cloud-browser-20261201-011722.png` — C1 gate with the bet placed (shot 4)
- `cloud-browser-20261201-011753.png` — SUPPORTED stamp, tiles, banner, eras
  (shot 5)
- `cloud-browser-20261201-011740.png` — C2 gate, "Gale days" / "Mean wind"
  tabs (shot 6)
- `cloud-browser-20261201-011758.png` — comparison, three places + Exhibit A
  strip (shot 8)
- `cloud-browser-20261201-011802.png` — explorer, Exhibits A/B/C (shot 8)
- `cloud-browser-20261201-011826.png` — share cards, n = 75 (shot 9)
- `cloud-browser-20261201-011835.png` — Baramhat NOT TESTABLE (shot 10)
- `cloud-browser-20261201-011830.png` — G1 INCONCLUSIVE verdict (shot 11)

## Rules

- Length: under 3:00. This cut ends at about 2:55.
- Hosting: public on YouTube. Footage must show the project running.
- Language: English voiceover main track; all Arabic on screen carries an
  English translation and a transliteration. Upload an English caption track.
- Music and logos: no copyrighted music or third-party trademarks without
  permission.
- Do not describe any Kiro property-based tests in the demo or anywhere else.
- Show real Kiro footage only if it exists; otherwise the end card's
  "Built with Kiro" line carries it.

## Open checks before filming

- [ ] Film the live app only (GitHub Pages build), never a mock.
- [ ] Read every number off the screen; do not retype from this document.
- [ ] Confirm the real bet button labels and film exactly what the app does.
- [ ] Transliterations follow the app's strings above.
