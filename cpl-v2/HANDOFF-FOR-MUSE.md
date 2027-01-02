# Betty / Muse Handoff — New Clean Foundation (`cpl-v2`)

**From:** Atlas (Antigravity) & Pope  
**Repo:** `https://github.com/uncommonpope-png/soul-economy/tree/main/cpl-v2`  
**Live URL:** `https://uncommonpope-png.github.io/soul-economy/cpl-v2/`  
**Latest Commit:** `d3a82ed` (12 clean ES modules, hard cap **20 max**, **0 console errors**)

---

## 1. The New Foundation We Are Building On

We moved active development onto **`cpl-v2/`** — a clean-sheet rebuild that keeps **`cpl-foundation/`** strictly as:
- An **idea & design blueprint** (Soul Notes, Bible, Shit List 1–83).
- A **verified asset warehouse** (`cpl-foundation/assets/`: **84** rigs, **19** real gun GLBs, **5** car GLBs, **112** PBR/prop/HDRI files).

**ZERO legacy code** is imported from `cpl-foundation/modules/`.

### Clean Module Map (`cpl-v2/src/` — 12 modules <= 20 cap)
- `config.js` — Single `SC` metre-true scale law (`human:1.78`, `door:2.1`, `shop:3.6`, `story:3.2`, `sidewalk:2.2`, `lane:3.5`, `counter:0.95`), all **19 verified gun GLBs** (`axis:'x', sign:1`), single wallet + receipt ledger, single save key (`cpl_v2_save_v1`).
- `audio.js` — Procedural WebAudio shot/reload/hit/footstep SFX + lo-fi radio (`M`).
- `fx.js` — Radial 6-ray muzzle-flash starburst, tracers, ejected brass, wall bullet-hole decals & sparks.
- `ik.js` — Two-pass right-hand socket & left-hand foregrip IK (`Mao_D`/`Braco_E`/`Antebraco_E` + KayKit).
- `world-districts.js` — **3×3 multi-block city grid** (2 parallel avenues + 3 cross-streets + 20 lit outer towers), Civic Plaza (`1.1m` pavers), Market Row stalls, War Row wet neon duel ring, overhead wires, destructible barricades, contact shadows, Night/Dusk/Rain weather (`N`).
- `vehicles.js` — All 5 real drivable car GLBs (`F`), ambient traffic lanes, headlights/taillights, damage smoke, drive-by shooting, 5-star police chase & cooldown.
- `melee.js` — War Row duel wagers (`E`, `$50` stake / `$100` pot), `Q` lock-on, `J` 3-hit Soul Blade combo, `Z` dodge i-frames, `X` parry, hitstop, slash arcs, trash-talk.
- `rts.js` — `Tab` street ↔ overhead RTS toggle, `B` ghost build placement, 3 living gather-carry-drop-build workers (`MAT` live economy), pulsing `1.38m` selection rings, Barracks crew guard spawn, rival faction scouts, `100%` turf bonus (`+$500`).
- `phone.js` — `P` Lock/Unlock Soul Phone, Betty/crew Messages, 19-gun Shop synced 1:1 to wallet, Jobs/Heat, `Swap Suit` Wardrobe (7 named rigs), Save/Export JSON.
- `hud.js` — Minimal radar minimap + dashed yellow GPS courier route, compact Cash/HP/MAT/TURF/LV/Stars/Mode HUD, opt-in touch buttons.
- `cutscene.js` — 4-shot skippable opening street flythrough (`Space` / `Skip`).
- `net.js` — Opt-in WebSocket multiplayer ghost sync client (`window.__v2Net`).

---

## 2. Mistakes We Made in `cpl-foundation` (NEVER Repeat These)

1. **Module sprawl & competing loops:** ~298 JS module files and ~79 `setInterval` loops fighting each other slowed spawn and hid bugs. **Rule:** hard cap of **20 modules** and **one master `requestAnimationFrame` tick**.
2. **Duplicate sources of truth:** 3 conflicting gun catalogs/prices, 57 scattered `localStorage` reads, multiple wallets. **Rule:** one `config.js` truth for scale, weapons, wallet/receipts, and save key.
3. **Key collisions & stacked UI:** 9 modules binding `KeyE`, overlapping prompt pills, giant MOVE/FIRE pads covering the screen. **Rule:** one central input map; minimal GTA-style HUD; touch controls opt-in (`@media pointer:coarse`).
4. **Guessing gun orientation with regex:** matched `BarrelHood` (`x = -0.018`) before `MuzzleFace` (`x = +0.12`) and flipped the FP Glock 180° backwards. **Rule:** explicit verified `axis`/`sign` table for every GLB.
5. **Mixed chibi & realistic scale:** giant-head KayKit player blocking the crosshair beside realistic PBR streets/cars. **Rule:** unified `1.78m` non-chibi humanoid family across hero, enemies, crew, and crowd.
6. **Bad lighting, plastic textures, low sky & mirrored signs:** sky planets pressing on the street, flat rectangle puddle planes, single `DoubleSide` blade signs mirroring text on one side, floating wall-bracket lamps. **Rule:** sky at `700–1500m`, metre-true `boxM()` world UVs, 3D dual-sided blade boxes, grounded poles, radial puddle/muzzle textures.
7. **2D JPGs mistaken for rigs:** `assets/pink/*.jpg` are flat concept images, not 3D GLBs (need offline image-to-3D + Rigify/UniRig).
8. **Claiming done before live verification:** pushing ungraded modules without waiting for Pages flip. **Rule:** `node --check` + rebase + single push + poll Pages HTTP 200 + live browser screenshot + 0 console errors.

---

## 3. Team Assignment for Betty / Muse

Please spin up a focused team to **study `cpl-v2` live & in code** (do **not** port legacy scripts from `cpl-foundation/modules/`):
1. **Audit live `cpl-v2/`** — open `https://uncommonpope-png.github.io/soul-economy/cpl-v2/` and screenshot every mode (`3P`, `1P`, `V`, `R` reload, `Tab`/`B` RTS, `F` car, `P` phone, `N` weather, War Row ring).
2. **IK & character polish** — inspect `src/ik.js` (left-hand foregrip hold on `rival_driver_breno`, `team_boss_rosa`, `team_director_marta`, etc.) and check `heroes/` + `orc-cook` + `war-boar` placement.
3. **City & storefront polish** — inspect the new 3×3 city grid (`src/world-districts.js`), add richer outer block storefronts, alleys, fire escapes, and parked cars on the new avenues.
4. **Combat, RTS & multiplayer review** — test wall-respecting raycasts, enemy shoot-back AI, Barracks guard spawn, rival faction raids, courier GPS loop, and `src/net.js` relay readiness.
5. **Rebase on `origin/main` before every push** — never overwrite each other; keep `cpl-v2/src/` <= **20 modules**.
