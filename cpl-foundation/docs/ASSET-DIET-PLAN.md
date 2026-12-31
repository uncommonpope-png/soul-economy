# Asset Diet Plan — Non-Destructive (Customer Originals Untouched)

> **Rule:** NEVER delete customer originals in `god-crown-cash/` without explicit sign-off from **Pope, Betty & Ms GCP**.

## Why GitHub Pages Takes ~6–8 Minutes Right Now
- Total Pages deploy artifact: **`~1.99 GB`**
- **`god-crown-cash/` alone = `1,493.7 MB` (75%)** — 1,688 flat `.webp` files (~0.88 MB avg)
- **`downloads/` = `146.7 MB`** — `vessel.zip` (`61 MB`), `soul-scribe-v1.4.0.zip` (`33.5 MB`)
- **`cpl-foundation/` (the actual game) = only `136.5 MB` (0 exact duplicates >100 KB)**

## Three Safe, Zero-Data-Loss Options (Pick One)
1. **Option A — Exclude from Pages deploy workflow ONLY (Fastest, 0 deletions):**
   - Keep every single file untouched in git history & local repo.
   - Change `.github/workflows` Pages upload to stage `cpl-foundation/`, `assets/`, and active apps (`~350 MB` total → **~1 min Pages deploy!**).
   - Serve `god-crown-cash/` `.webp` originals from a separate CDN / R2 / Release bucket if needed publicly.
2. **Option B — Lossy/Smart `.webp` Web-Preview Copy (Keeps originals archived):**
   - Archive raw `1.49 GB` `.webp` originals in a `originals-archive` branch or external bucket.
   - Replace public web copies at `q=72` / max `1024px` (cuts avg `0.88 MB → ~0.12 MB`, saving **~1.25 GB**).
3. **Option C — Move `downloads/*.zip` (`146.7 MB`) to GitHub Releases:**
   - Instant ~147 MB saved with zero visual/code impact.
