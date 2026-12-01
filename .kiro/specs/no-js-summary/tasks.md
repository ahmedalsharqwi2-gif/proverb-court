# No-JS static summary — tasks

- [x] 1. Add `.static-summary` fallback (description, verdicts table, links)
      inside `#screen-home` in `app/index.html`.
- [x] 2. Change static `<html lang="ar" dir="rtl">` to `lang="en" dir="ltr"`.
- [x] 3. Add `.static-summary` styles to `app/style.css`; bump the
      stylesheet cache-bust.
- [x] 4. Verify: JS-disabled view shows the summary; JS-enabled boot
      replaces it; full test suite green (157 tests).

Implementation note: written and shipped by hand on 2026-12-01 while the
Kiro monthly quota was exhausted (see KIRO_USAGE_LOG.md). The spec follows
Kiro's spec format so the feature can be adopted into a Kiro session when
credits return.
