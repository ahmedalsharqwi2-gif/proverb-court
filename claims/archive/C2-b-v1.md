# C2-b definition v1 (archived, not deleted)

Archived 2026-12-01 when C2-b v2 replaced it. The v1 definition is the one committed in claims/C2.json at commit 811e2a6 (the last commit before v2) and in every earlier commit back to the first.

- Variable: daily mean wind speed (wind), monthly mean.
- Comparison: rank of Amshir (Coptic month 6) among ALL Coptic months present in the year, including the 5 or 6 day intercalary month 13. Strict top-1; ties are not hits.
- Stored v1 results: Cairo 3 hit years, Alexandria 12, Aswan 2 (of 75). Verdict key not_supported in all three.
- Recover exactly: `git show 811e2a6:claims/C2.json`, `git show 811e2a6:app/verdicts.json`, `git show 811e2a6:engine/metrics.js`.
