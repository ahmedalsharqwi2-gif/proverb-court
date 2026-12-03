# Final readiness checklist (DRAFT, checked 2026-12-03)

PASS means I verified it in this session, with the command or source shown. UNVERIFIED means I could not check it here, and the "needed" column says what the owner must do. Nothing has been submitted.

Deadline per the [Devpost page](https://kiroween.devpost.com/rules): December 4, 2026, 2:00 pm Pacific Time. Today is December 3.

| # | Rule item | Status | Evidence or what is needed |
|---|---|---|---|
| 1 | Public GitHub repository | PASS | `gh api repos/ahmedalsharqwi2-gif/proverb-court` returned `private: false`, `visibility: public` |
| 2 | Open-source license (MIT) visible | PASS | GitHub reports license `MIT`; `LICENSE` is in the repo root and starts "MIT License" |
| 3 | Root `.kiro` present and not ignored | PASS | `git ls-files .kiro` lists 9 files (specs, steering, hook, agent); `git check-ignore .kiro` prints nothing. Note: this was checked on branch `kiro/kiroween-submission`. Confirm the files are also on the branch the judges will see (see row 4). |
| 4 | Default branch contains the submitted work | UNVERIFIED | The default branch is `main`. All Kiro-depth work lives on unmerged `kiro/*` branches. Needed: the owner merges the PR chain into `main` (this PR goes into `kiro/kiroween-impact`, not `main`) or submits a branch link. I did not touch `main`. |
| 5 | Working app URL | UNVERIFIED | GitHub reports Pages `status: built` for https://ahmedalsharqwi2-gif.github.io/proverb-court/ . This sandbox gets HTTP 403 for that URL, so I did not load it. Locally served from this branch, `/`, `/app/`, `/app/main.js`, `/data/cairo.json` and `/app/verdicts.json` all returned 200. Needed: open the live URL in a clean browser after the merge to `main` and check that it serves the final build. |
| 6 | Tests green | PASS | `node --test tests/*.test.js` on this branch: 268 tests, 29 suites, 268 pass, 0 fail |
| 7 | Demo video under 3 minutes, public on YouTube | UNVERIFIED | No video link exists in the repo (`DEMO_STORYBOARD.md` is a script only). Needed: upload, set visibility to Public, check duration is under 3:00 on the YouTube page, paste the link into Devpost. |
| 8 | No unlicensed music in the video | UNVERIFIED (NOT YET VERIFIED) | I cannot see the video. Needed: list every music or sound file used and its license, or use no music. |
| 9 | No third-party trademarks or logos in the video or screenshots | UNVERIFIED (NOT YET VERIFIED) | I cannot see the video. Needed: watch it for logos (including Kiro, Open-Meteo and Google/YouTube UI) and for any brand names shown. In the repo, fonts are OFL-licensed (`app/fonts/LICENSES.md`) and the QR library is MIT (`app/vendor/qrcode.js`); I did not audit images beyond that. |
| 10 | Materials in English | PASS | `submission/DEVPOST.md`, `KIRO_WRITEUP.md`, `SOCIAL_POST.md` are English. The app is bilingual, English and Egyptian Arabic. |
| 11 | Category selected: Frankenstein | UNVERIFIED | Stated in `submission/DEVPOST.md`. Needed: select it on the Devpost form. |
| 12 | Project started within the submission period (Oct 30 to Dec 4, 2026) | UNVERIFIED | The repo logs start at 2026-11-30 23:10 Cairo, which is inside the period. The exploratory analysis is also dated 2026-11-30, so it is inside the period too, not before it. Needed: owner confirms nothing predates October 30. If something does, say so in the Devpost text. |
| 13 | Kiro usage write-up | PASS (draft) | `submission/KIRO_WRITEUP.md`. Needed: the owner adds the credit figure; the log has none. |
| 14 | Blog bonus: public dev.to post says it is part of Kiroween 2026 | UNVERIFIED | The URL is in `COMPETITIVE_ANALYSIS.md`. This sandbox gets HTTP 403 from dev.to. Needed: open the post, confirm it is public and contains a Kiroween 2026 line. Its URL title says "75 years"; the project says 76 calendar years and 75 complete Coptic years. Consider editing the title. |
| 15 | Social Blitz bonus | NOT MET | Not posted. Drafts in `submission/SOCIAL_POST.md`. Needed: post, then keep the link. |
| 16 | Startup, Student, Ghost, Crew bonuses | NOT CLAIMED | Nothing in the repo supports a claim. |
| 17 | Numbers consistent across materials | PASS | 268 tests from a real run; 76 calendar years (27,759 days, 1950-01-01 to 2025-12-31); 75 complete Coptic years; 9 sayings = 7 proverbs + 2 French; 13 places in 9 countries (`data/locations.json`). `tests/numbers_consistency.test.js` is part of the green suite. |
| 18 | `main`, `data/` and `claims/` untouched | PASS | See the diff check below. |

## Diff check run in this session

```
git diff --stat origin/kiro/kiroween-impact -- data claims app engine tests   # prints nothing
git diff --name-only origin/kiro/kiroween-impact                              # submission/*.md and KIRO_USAGE_LOG.md only
```
