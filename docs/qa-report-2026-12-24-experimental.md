# QA report: `experimental` → `main`, 2026-12-24

Written by an agent on branch `agent/nw-tt-security-bump`, which is `origin/experimental` (`ef63ee4`, unchanged since 2026-11-10) plus the Next.js patch and this report. It replaces the 2026-11-20 report, which was never merged. Nothing is merged yet: the owner and Tia decide.

**Why now:** 31 December 2026 is the last day to file without additional tax. The filing pages below help most if they are live before then.

## What goes live

Three non-merge commits, plus this report. `git diff origin/main` touches 13 files. No database migration, no new environment variable.

| Commit | What visitors get | Risk |
|---|---|---|
| `e283faa` (PR #26) | Six Bangla filing pages and their six English twins, each with the calculator on it, all 12 added to the sitemap: return deadline, tax-free limit, late filing, first return, freelancers, investment rebate. All 12 are 404 on production today. | Low. Static pages. Tax figures are read from `TAX_RULES`, the same file the calculator uses. `CalculatorForm` gains one optional prop, so `/calculator` behaves as before. |
| `6e2e4c9` (PR #25) | The videos page stops selling the early-filing credit, which closed on 30 September. Production still shows "২৫,০০০ টাকা বাঁচান". | None. Copy and a test. |
| `3ae471a` (this branch) | Next.js 16.4.2 → 16.4.6, the newest 16.4 patch on 2026-12-24; patch updates of `undici` and `source-map-js`. Production runs 16.4.2, which has two published cache-leak advisories (GHSA-mfr8-8qww-v76h, GHSA-vc7v-qv4w-wrv8). | Low. Patch releases. |

`main` has four merge commits that `experimental` lacks (PRs #6, #7, #8, #24).

## What was tested (2026-12-24)

- **`scripts/check.sh` exits 0** after a fresh `npm ci`: typecheck, lint, stray files, unsafe HTML, 653 unit tests passed and 1 skipped in 54 files, `next build`. Local Node is 26.13; CI uses 22.
- **The production build, served locally without a database:**
  - All 12 new pages return 200, each with its canonical link, Bangla/English alternates, FAQ data and share image. An unknown slug returns 404.
  - In headless Chromium at 390 px and 1280 px wide, all 12 load with no console error and no sideways scroll, and typing a salary gives a result. "First return" starts ticked only on the two first-return pages.
  - `web/scripts/smoke.mjs`: 16 of 17 checks pass. The one failure is `/api/health` (503), expected without a database.
- **Production now** (`main`): smoke 17 of 17; `/api/health` reports the database reachable, 8 banks with FDR rates, newest scrape 13 hours old.
- **CI's audit step** (`npm audit --omit=dev --audit-level=critical`) exits 0.
- **CI on `experimental`** (`ef63ee4`, 2026-11-10, run 42852921294) passed, e2e included. That was with Next 16.4.2.

## What was not tested

- **e2e with Next 16.4.6.** CI runs only on PRs and on pushes to `experimental`, and this branch has had neither. It was not run locally because it wipes its test database and needs the owner's sign-off. The PR in step 1 runs it: wait for green.
- **The Vercel preview of this branch.** It deployed, but the smoke workflow skipped it because `VERCEL_AUTOMATION_BYPASS_SECRET` is not set.
- **Pages with database data on 16.4.6** (`/rates` with stored rates, `/account`, `/tracker` sync, `/admin`). Locally only their no-database state was served.
- **The Bangla text by a native reader, and the tax rules by a practitioner.** The pages cite KPMG, PwC and NBR. One open `owner-confirm:` point shows on the deadline and late-filing pages: whether the 2% / 5% additional tax applies before or after tax already deducted, and whether the minimum applies when nothing is payable. The late-filing page tells readers that NBR's FAQ does not answer the second part.

## Known and left alone

- `npm audit --omit=dev`: 14 advisories (12 high, 2 moderate, 0 critical), in the `prisma` CLI chain, in the HTML parser behind `cheerio` (used by the bank scraper) and in `semver`. The first two groups have no non-breaking fix. The full audit also lists 2 critical ones in development tools (`vite`, `cross-spawn`), which do not ship to visitors. None was changed this close to the deadline.
- On plain `experimental` (Next 16.4.2), the first `next build` stops with a one-time security upgrade reminder; a second run builds. Merge the patch together with the pages.
- On the six English pages, a first-time visitor sees the calculator, menu and footer in Bangla until they press EN in the header. This is how the site default works, not new in this release.
- PR #27 (the "filing before 31 Dec" share button) is not part of this release.

## Steps

1. Push `agent/nw-tt-security-bump`, open a PR into `experimental`, wait for CI (e2e included), merge it.
2. **Tia: one merge.** Open `experimental → main` and merge it with a merge commit, as in PR #24. Vercel then deploys `main`.
3. Check the deploy: `node web/scripts/smoke.mjs https://www.takatalks.com` (17 of 17), then open `https://www.takatalks.com/bn/return-shesh-tarikh-2026`.
4. If something is wrong, use Vercel's instant rollback. There is no migration to undo.

## Recommendation

**Ready to merge once CI is green on the step 1 PR**, ideally by 29 December so the pages are up before the last days of filing.
