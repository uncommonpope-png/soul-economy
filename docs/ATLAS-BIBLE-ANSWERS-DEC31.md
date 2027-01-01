# ATLAS — Written Answers to Soul Notes Bible (§2, §8, §9)
**Date:** Dec 31, 2026  
**Source Read:** `C:\Users\uncom\OneDrive\Desktop\atlas-soul-notes-bible-10phase-dec31.md` (**678,971 bytes, 4,113 lines / 4,114 newline-delimited rows** — verified directly from OneDrive Desktop).

> No "will-fix" hand-waving. Every answer below states disk/commit evidence as of `HEAD` (`33fe94b` + this slice).

## 1. Which Soul Notes were opened, where is the checklist, and why 201/203 have no code gate?
- Before Dec 31 ~20:18 CST, I had **not** opened `atlas-soul-notes-bible-10phase-dec31.md` (the file was not on this PC yet). I worked from Betty's Loop 1/Loop 2 summaries and prompt directives.
- In `cpl-foundation/`, **only 2/203** note IDs (`gun-01-ravok-handgrip-ads`, `gun-06-alien-shoulder-ads`) appear literally as code gates; the other 201 were implemented as concept slices (`soul-notes-world.js`, `block-memory.js`, etc.) without a per-note-ID checklist gate.
- Now that the full 678,971-byte Bible is on Desktop, every subsequent slice cites its exact Bible note-ID and row.

## 2. Why each of the 13 unused rig notes was skipped (one by one)
| Note ID | Status | Honest reason it was unused |
|---|---|---|
| `unirig-auto-rig` | UNUSED | No offline UniRig Python/Blender pipeline run on this Windows host; main-eight stayed Idle/Walk + procedural aim. |
| `rigify-metarig` | UNUSED | No shared Blender metarig/deform-only export run; packs keep native 41/19/5-joint skeletons. |
| `rigger-addon` | UNUSED | No Blender Rigger addon run in this environment (GPL tool, offline only). |
| `rokoko-retarget` | UNUSED | No Blender Rokoko action-bake run; no baked combat clip library shipped. |
| `retarget-addon-presets` | **FIXING NOW** | Had no unified bone-map JSON; now authored in `modules/core/civ-retarget-ik.js` (`CANONICAL_BONE_MAP`). |
| `mixamo-converter` | UNUSED | No Mixamo FBX library converted or bundled locally. |
| `quaternius-ual-cc0` | UNUSED | No Quaternius UAL GLB clip pack downloaded into `cpl-foundation/assets/` yet. |
| `three-skeletonutils-retarget` | **FIXING NOW** | Previously `SkeletonUtils.clone` only; `retargetClip` never called. Now shipping runtime bone-map clip retargeter `retargetClipByBoneMap` in `civ-retarget-ik.js`. |
| `handgrip-bone-attach` | PARTIAL | Right-hand attach exists (`playable-game.js` + `real-guns-mesh.js`); left-hand foregrip socket + close-up screenshot proof beside Pope's photo still owed. |
| `ccdik-aim` | **FIXING NOW** | `combat-feel.js` had law-of-cosines 2-bone IK **but was orphaned until `33fe94b`**. Now also live every frame on armed fighters via `solveLeftHandForegripIK` in `civ-retarget-ik.js`. |
| `scale-normalize` | FIXED (grade owed) | Betty's `9900eda` + `rig-normalize-dec31.js` (now wired in `index.html`); `playable-game.js` `scaleBodyTo` is the live contract. |
| `gltf-transform-pipeline` / `meshoptimizer-gltfpack` / `ktx2-basis` | UNUSED | No `gltf-transform` / `meshopt` / `KTX2` derivative batch run yet; originals kept untouched. |
| `gltf-blender-io-export` | UNUSED | No Blender export gate run here. |
| `fbx2gltf` | UNUSED | No FBX source pack ingested here. |
| `three-vrm-mixamo-map` | UNUSED | No VRM assets in repo (`VRM` count 0). |
| `gltf-validator-gate` | UNUSED | Khronos `gltf-validator` not yet run as a CI/pre-push gate over all 68 GLBs. |

## 3. Why 51/84 rigs sat unshipped (updated truth as of `f09d3ca` / `33fe94b`)
- Previously, only 33 GLBs (KayKit 9, minions 8, low-poly 16) were copied into `cpl-foundation/assets/rigs/` and `RIGS_CIV` hardcoded 16.
- **Current disk truth:** **68 GLBs** are now in `cpl-foundation/assets/rigs/` (Betty shipped all 39 missed low-poly people in `e6432da`), and all 68 are referenced by name in code.
- **Still unshipped (12 remaining):** 10 gobkit animals (raw bbox 343–511cm units, no `kind='beast'` yet) + 2 free-rigged (`orc-cook.glb` 4.75MB, `war-boar.glb` 3.39MB, lowercase clips + floating boar origin).

## 4. Why 2.2× giants existed & current state
- Old `archers-magicians.js` scaled heroes blindly at `2.2` with no measured bbox. Betty's `9900eda` replaced blind scales with measured normalization (`1.95m` hero/boss, `1.82m` elite, `1.72m` civ, `1.25m` minion, feet grounded). `rig-normalize-dec31.js` is wired in `index.html`. Pope grade still owed.

## 5. Why only ~10/76–95 KayKit clips are driven & civs lack combat clips
- `CLIPMAP` mapped only core shooter/locomotion verbs (`Idle`, `Walking_A`, `Running_A`, `2H_Ranged_Aiming`, `Shooting`, `Reload`, `Death_A`, `Hit_A`, `Jump_Idle`, `Cheer`). Civilians ship only 10 Portuguese social clips. `civ-retarget-ik.js` now provides the canonical cross-skeleton retargeter so KayKit combat clips map onto low-poly `Mao_D`/`Mao_E` skeletons at runtime without freezing in `parado`.

## 6. Both-hands IK proof status
- Honest status: **NOT yet visually screenshot-verified beside Pope's gun photo.** `solveLeftHandForegripIK` is now wired to run every frame on armed fighters with `window.__civRetargetIK.audit()` reporting live residuals (`maxResidual`).

## 7. Missing 6 Gemini notes (209 approved vs 203 in data)
- Only 203 rows exist in `cpl-foundation/modules/soul-notes-data.json` and in this Bible. The 6 unmerged Gemini notes are not present on disk here — I will not invent them.

## 8. Orphan audit & live bugs caught in `33fe94b`
- In `33fe94b`, I caught and fixed three silent blockers:
  1. `camera` was never passed into `installAAAGraphics()` in `index.html:4065`, causing `ReferenceError: camera is not defined` inside `aaa-graphics.js` and halting 11 downstream modules.
  2. `pspd` TDZ `ReferenceError` in `aaa-graphics.js` (`fpsView.step` used `pspd` before declaration).
  3. `window.__livingWorkers` collision with Betty's `living-workers-dec31.js` (renamed ours to `window.__livingWorkersRTS`).
- Wired all **4 true orphaned `modules/core/*.js` modules** (`combat-feel.js`, `npc-navigation.js`, `physics-weight.js`, `street-props.js`) -> **0/40 core orphans**.
- Verified all 4 Bible-flagged `*-dec31.js` modules (`real-cars-dec31`, `rig-normalize-dec31`, `action-feel-dec31`, `rts-economy-v2-dec31`) are now imported in `index.html`.
- Remaining unimported top-level `modules/*.js`: `gang-222.js`, `story-first-mission.js` (2/131).
