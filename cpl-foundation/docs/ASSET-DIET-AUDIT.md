# Asset Diet Audit — Soul Economy Repo (Read-Only, Dec 31, 2026)

> **No files deleted.** Per Pope & Betty's guardrails, this is a read-only audit list for approval before trimming anything.

## Headline Finding
**`cpl-foundation/` is NOT the GitHub Pages bloat — it is only `136.5 MB` with zero exact duplicates >100 KB.**
**Over 80% of the ~1.99 GB deploy artifact sits outside `cpl-foundation/`:**

| Folder | Size (MB) | Contents | Safe Diet Action |
|---|---|---|---|
| **`god-crown-cash/`** | **1,493.7 MB** | **1,688 `.webp` files** (`1,493.4 MB`) + 661 `.json` (`0.3 MB`) | **#1 target (75% of repo!)** — move out of Pages deploy artifact or batch-recompress `.webp` (avg ~0.88 MB → ~0.12 MB cuts ~1.3 GB alone!) |
| **`downloads/`** | **146.7 MB** | `vessel.zip` (`60.96 MB`), `soul-scribe-v1.4.0.zip` (`33.53 MB`), etc. | Move `.zip` downloads to GitHub Releases or exclude from Pages deploy workflow |
| **`cpl-foundation/`** | **136.5 MB** | `assets/` `124.1 MB` · `proof/` `7.3 MB` · `modules/` `3.6 MB` · `sounds/` `1.2 MB` | **Keep load-bearing.** Only minor trims possible (`proof/` screenshots `7.3 MB`). |
| **`assets/`** | **102.0 MB** | 8 main character GLBs (`5.2–14.9 MB` each) + `papa-agm/pin-rigged.glb` (`7.92 MB`) | Load-bearing for `cpl-foundation` walkers — keep, or optionally Draco/texture-compress later |
| **`living-office-v12/`** | **91.3 MB** | Separate office app | Check whether still actively linked |
| **`betty-plush-mall/`** | **30.2 MB** | Separate app | Keep if active |
| **`patches/` + `patches-space/`** | **47.0 MB** | Includes `.mp4` videos (`7.94 MB`, `3.87 MB`) | Optional video offload |

## Inside `cpl-foundation/assets/` (124.1 MB, 0 duplicates >100 KB)
- `creator/` — `58.7 MB` (biggest: `jester/hair.glb` `4.96 MB`, `listen/hair.glb` `3.68 MB`)
- `rigs/` — `25.3 MB` (biggest: `skeleton_warrior.glb` `4.64 MB`, `skeleton_minion.glb` `4.59 MB`, `knight.glb` `3.49 MB`)
- `guns/` — `18.5 MB`
- `heroes/` — `16.0 MB` (biggest: `skeleton-archer.glb` `4.60 MB`, `skeleton-mage.glb` `4.54 MB`)
- `rifles/` — `3.1 MB` · `avatar/` — `2.0 MB` · `archer/` — `0.4 MB` · `pink/` — `0.2 MB`

## Estimated Impact
Switching GitHub Pages to either **exclude `god-crown-cash/` + `downloads/`** OR **recompress those 1,688 `.webp` files** drops the deploy from **~1.99 GB (~7–8 min build)** down to **~350–450 MB (~1 min build)** — **~6–7× faster loop cadence** without touching a single `cpl-foundation` GLB, `generic-5`, or locked asset!
