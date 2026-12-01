# Accessibility report

Target: WCAG 2.2 AA. **This is not a claim of certified compliance.** Evidence is automated checks plus limited manual checks.

## Automated (axe-core via Playwright, Chrome, 2026-12-01)

0 violations on: cases home, claim view, Science Lab, Evidence Explorer, geographic comparison, Coptic calendar, Belief Challenge (intro, case, reveal, summary), Classroom mode (picker, worksheet, answer sheet). EN and AR at 390 and 1280 px. No horizontal overflow from 320 to 1440 px. Scripts: `e2e/audits/`.

## Built in

- Real buttons, labels and native checkboxes. The class case picker is a fieldset with a legend.
- Visible focus outlines on controls (`:focus-visible`).
- Tap targets of at least 44 px for navigation.
- Language and direction switch together (`lang`, RTL layout in Arabic). Numbers are shown in Eastern Arabic digits in Arabic.
- Results never rely on colour alone: verdicts, tiles and the Explorer carry text labels. The Explorer has a year table as an accessible alternative to the chart. The comparison dot map is schematic and every value is also given as text.
- Reduced-motion media query in `style.css`. The app is understandable without animations.
- Print stylesheet for the classroom sheets.

## Manual checks done

Keyboard reach of the main controls in the challenge and classroom flows, by script. Visual inspection of screenshots at 390 and 1280 px in both languages.

## Not done

- Manual screen-reader passes (NVDA, VoiceOver, TalkBack).
- Contrast measurement beyond axe's automated rules.
- A full keyboard-only walk of every screen by a person.
- Zoom to 400% on every screen.
- Safari and Firefox.
