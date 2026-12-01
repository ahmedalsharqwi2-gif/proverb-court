# Performance and privacy report

Measured on the live site (https://ahmedalsharqwi2-gif.github.io/proverb-court/app/index.html) on 2026-12-01 with Chrome via Playwright from one location, no throttling. Script: `e2e/audits/perf.mjs`. Treat numbers as indicative, not a benchmark.

| Page | Requests | Transferred | First contentful paint | Load event |
|---|---|---|---|---|
| Home, EN, desktop | 45 | 532 KB | 384 ms | 488 ms |
| Claim C1, EN, mobile viewport | 46 | 532 KB | 196 ms | 360 ms |
| Challenge, AR, mobile viewport | 34 | 479 KB | 356 ms | 653 ms |

The Science Lab page was not timed (the readiness selector did not match). Lab runs load per-place daily data on demand (`data/*.json`, about 16 MB in total for 13 places), so a first Lab run is heavier than the figures above.

## Size

- Application JavaScript: about 274 KB unminified. No build step, no framework, ES modules.
- Fonts: 10 WOFF files, 773 KB in total, served from the site. A page loads only the faces it uses.

## Network and privacy behaviour (verified live)

- Every request goes to ahmedalsharqwi2-gif.github.io. Since the font change on 2026-12-01 the app makes **no third-party requests** (fonts were previously fetched from Google Fonts).
- Only GET requests. No analytics, no error reporting, no cookies.
- Storage: localStorage only (Challenge progress, one key per case set, and saved Lab experiments). Nothing is sent anywhere.
- The classroom class link keeps its case list in the URL hash, which browsers do not send to servers.
- GitHub Pages may keep ordinary server logs. That is outside the app's control.

## Reliability

Static hosting, free tools only, no backend and no accounts. Failure handling for a missing data file has not been tested. The independent Python validation and the verdict consistency test guard the published numbers.
