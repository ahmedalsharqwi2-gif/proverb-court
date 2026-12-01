# No-JS static summary — requirements

## Problem

`app/index.html` rendered nothing without JavaScript: both `<section>`
elements were empty until `main.js` fetched the claims and rendered. A
plain-text fetcher (or an automated judge reading the raw page) saw only the
header. The static `<html lang="ar" dir="rtl">` also contradicted the actual
default language (English).

## Requirements

- R1. With JavaScript disabled, the page shows: a one-paragraph description
  of the app, a table of every frozen verdict (saying, place, verdict,
  headline result), and links to the repo, the methodology, and the data
  source with its license.
- R2. The static content is replaced, not duplicated, once the app boots.
- R3. The static `<html>` element declares `lang="en" dir="ltr"`, matching
  the app's actual default; Arabic sets `lang`/`dir` dynamically.
- R4. No new dependencies, no build step, no network calls added.

## Acceptance

- Opening `app/index.html` with JS disabled shows the summary and table.
- Opening it with JS enabled shows the normal app, briefly preceded by the
  static summary.
- `node --test tests/*.test.js` stays green.
