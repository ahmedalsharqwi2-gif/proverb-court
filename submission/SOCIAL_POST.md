# Social posts: DRAFT, NOT POSTED

Nothing here has been posted. The Social Blitz bonus is not met until the owner posts and links it. Check the live link and the facts before posting.

## X version (DRAFT, not posted)

Raw length 271 characters (under 280 even before X shortens the link).

```
#KiroweenHackathon26 Property tests in Proverb Court (built with Kiro) now pin an engine bug: a year with a missing ranked month counted as a hit. Fixed, no published verdict changed. 9 weather sayings vs 76 years. https://ahmedalsharqwi2-gif.github.io/proverb-court/app/
```

## LinkedIn version (DRAFT, not posted)

```
#KiroweenHackathon26

One thing changed how I built Proverb Court: property-based tests.

Proverb Court puts nine weather sayings (seven proverbs, Egyptian and British, plus two French ones) on trial against 76 calendar years of ERA5 reanalysis, 1950 to 2025. Each saying has a frozen definition, and the app shows the sample size, the chance baseline and a 95% interval with every verdict.

Example tests check fixed cases that I thought of. Property tests check rules that must hold for any input, so they cover cases I did not think of. An audit probe of missing data found one. In the ranking engine, a year in which one of the ranked months had missing data could still count as a hit: the missing month was ignored, so the target month won by default. When I blanked the winning rival month in non-hit Cairo years, 3 of 72 turned into hits. Property tests that say "a missing value is never a hit" now pin it: they fail on the old engine and pass on the fixed one.

The frozen data has no missing values, so no published verdict changed. The bug was latent. That is the point: the tests protect the next dataset, not only this one.

The project was built with Kiro, and the log is honest about where the monthly quota ran out and where I finished by hand. The audit, the tests and the fix are in docs/AUDIT_V2.md in the repo.

Try it: https://ahmedalsharqwi2-gif.github.io/proverb-court/app/
Code (MIT): https://github.com/ahmedalsharqwi2-gif/proverb-court
```

## Facts behind the posts

| Statement | Source |
|---|---|
| Engine bug: a year with an incomplete ranked month counted as a hit (found by a missing-data probe; property tests now pin it) | `docs/AUDIT_V2.md`, F4 and section 5 (3 of 72 Cairo C2-b non-hit years) |
| Property tests fail on the old engine, pass on the fixed one | `docs/AUDIT_V2.md` section 5 (18 pass, 2 fail with the fix stashed) |
| No published verdict changed | `docs/AUDIT_V2.md` F4: the frozen data has no missing values |
| 9 sayings, 76 calendar years | `README.md`, `data/MANIFEST.json`, `submission/DEVPOST.md` |
| "built with Kiro" | `KIRO_USAGE_LOG.md`; the audit branch has no usage-log entry, so the posts do not say Kiro wrote the tests |
