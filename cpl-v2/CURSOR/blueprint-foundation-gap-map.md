# Blueprint ↔ Foundation Gap Map — rigs, guns, creator, mechanics
Pope order Dec 30 2026 ~2:37 PM CST. Audit only: no code changed, no pushes, all teams stopped.
Starting truth (Pope): "none of that stuff is in our game. None of the guns we made, none of the characters are holding the guns. The creative character stuff is not in the game. The shooting, the explosion, the muzzle flashes."
**Verdict: Pope is right about the foundation world he walks in.** Almost everything was wired as a phone app, a lazy file, or a separate blueprint scene behind teleport — not as bodies/guns in the CPL city. Evidence below, file:line.

Paths relative to `~/workspace/campaign/pink-cloud-game/` unless noted.
Foundation = `cpl-foundation/index.html` (267,790 B) + `cpl-foundation/modules/playable-game.js` (30,426 B, live).
Blueprint = `prototype/` (25 modules, 20,332 lines) assembled in `prototype/index.html` (996,312 B), copied whole into `cpl-foundation/modules/blueprint-all.js` (1,040,962 B).

---

## 1. RIGS — where the better rigs actually are

### Found: 84 CC0 rigs, cloned, catalogued, rendered — sitting in a folder
- `rigs-way-more/` (364 MB, 126 GLBs on disk incl. weapons/props): 5 cloned repos in `rigs-way-more/repos/` —
  KayKit Adventures (5), KayKit Skeletons (4), free-rigged-game-characters (2), gobkit-free-assets (18), low-poly-characters-rigged-animated (55) = **84 typed rigs**, all CC0-1.0 (`rigs-way-more/catalog.json`, `typed-catalog.json`, `REPORT.md`).
- Quality is real: KayKit rigs 41 joints, 76 clips (Adventures) / 95 clips (Skeletons) incl. `1H_Ranged_Aiming/Shoot/Reload`, `2H_Ranged_*`, melee, dodge, hit, death, walk/run/jump, spellcast; embedded weapons + `handslot.r/l` sockets (typed-catalog Barbarian entry). Low-poly 55: 19 joints, 10 clips (walk/run/jump/wave/point…). Gobkit 18 similar.
- Other cloned repos (`clones/` 25 repos: yuka, meshwalk, ai-town, gtaclone, Mafia set…) are AI/steering/navmesh study, **not rigs** — no character bodies were ever pulled from them into either game.

### In foundation: 4 of 84 stand in the world; 80 are a phone list
- **Playable/world bodies: 4.** `cpl-foundation/modules/archers-magicians.js:14-28` loads Mage, Rogue_Hooded (archer), Skeleton Mage, Skeleton Archer from `cpl-foundation/assets/heroes/*.glb` at faction void cities, cycling verified clips (aim/shoot/reload/spellcast/idle, lines 57-70). Staff/crossbow attach still owed (lines 21,25). These are in void cities, not the CPL city Pope spawns/walks in, and not player-pickable.
- **Phone-only: 84.** `cpl-foundation/modules/rigs-roster-phone.js` — header says it plainly: "GLB bodies stay lazy on demand, never bulk-pushed." Tapping a rig only sets a message: "body loads on demand at its faction city" — **no loader exists behind that tap** (no GLTFLoader in the file). It is a roster/catalog app fed by `rigs-roster-data.json` (84 entries). Only 11 GLBs total ship in `cpl-foundation/assets/` (4 heroes, 4 rifles, 3 archer pieces).
- **Missing entirely from foundation world: 80 rigs** (all 55 low-poly civilians, 18 gobkit, Barbarian/Knight/Rogue, Skeleton Minion/Warrior, 2 free-rigged). Root cause: bulk-push fear (61 MB of rig GLBs) → "lazy" label → lazy loader never built. Manifest counted it "wired"; in-world it is a list.

### Main eight bodies: rigged, but 3 clips and no animation states
- Player + all 150 fighters/civilians use clones of the main eight GLBs loaded from GitHub raw (`cpl-foundation/index.html:2894-2902`, names `1-split-pigtails-doll`…`8-graffiti-girl`).
- Each GLB (local copies `~/workspace/campaign/pink-cloud-people-2026-12-29/harness/assets/people/*.glb`, parsed): 1 skin, 21-69 joints, **exactly 3 animations: Idle, Walk, Wave.** No run, aim, shoot, hit, death, reload clips exist on these bodies.
- Foundation plays **all clips at once**: `g.animations.forEach(a=>mixer.clipAction(a).play())` (index.html:2900) — idle+walk+wave blended forever. Fighter clones play only clip[0] (`playable-game.js:132`). No state machine anywhere: same loop idle/walk/run/jump/fire (playtest-study run 1).
- Player body follows at 20 Hz (`playable-game.js:94-105` setInterval 50 ms), facing from movement only — body never turns to aim.
- Blueprint comparison: blueprint `character2.js` (743 lines) does bone-finding, two-bone IK arm pose for aim/fire, recoil kick, walk-speed-matched clip rate, gun parented to right-hand bone. **None of that is in the foundation city** — it only exists inside blueprint-all's separate scene (below).

## 2. GUNS — every gun we made, and where it (doesn't) appear

### Inventory made
- **11 hero guns** (`guns/`, 65 GLBs incl. finishes/external): Glock, Beretta, .357 Revolver, Gold 1911, Tec-9, Vector, MP5, Shotgun, SCAR, FAL, LMG (`cpl-foundation/modules/gun-store-exact.js:74-135`), 6 finishes (factory/pink/teal/camo/chrome/gold, lines 175-181) = 66 variants, 5 attachments, HandGrip socket metadata validated 11/11 (gun-store-phone.js:54-55).
- **Wave-2** (`guns-wave2/`, 16 GLBs): rifles AK-47/M4/HK416/SVD (Pope approved "pretty good, put it in the foundation"), SMGs Uzi/P90/MP7/Thompson, heavy Barrett .50/AA-12/RPG-7/Minigun, 4 pistols (Pope rejected "dirt trash", correctly excluded).

### In foundation world: 4 rifles on a rack; everything else phone text
- **World-visible: 4.** `cpl-foundation/modules/rifles.js` loads the 4 rifle GLBs from `assets/rifles/` onto a rack at (9.5,0,10) (line 73), tap/1-4 equips: in-hand clone follows camera aim at chest height (lines 30, 84, 340+), muzzle flash light + recoil sync to FIRE (lines 222-237). This is the ONLY made-gun content physically in the foundation — and it floats in front of the camera, **not held in the character's hands** (no bone attach; body may face another way).
- **Phone-only, no GLB ever loaded: 11 hero + 8 wave-2 SMG/heavy = 19 guns.** `gun-store-phone.js:55` "gun GLBs load on demand (lazy, not bulk-pushed)"; `guns-wave2-phone.js:39` same. Equip = text "In hand: X" (gun-store-phone.js:59, guns-wave2-phone.js:43). No GLTFLoader in either file; the GLB paths in gun-store-exact.js (`guns/glock/glock.glb` etc.) don't even exist relative to the foundation folder. HandGrip = metadata numbers, never used to attach anything in foundation.
- **Characters holding guns: NO.** Foundation fighters get a black box: `BoxGeometry(.09,.14,.62)` at fixed offset (.34,1.28,.42) added to the group, not the hand bone (`playable-game.js:145-147`). Player character holds nothing — no gun mesh on the player body at all. Blueprint character2 held-gun + IK exists only in blueprint scene.
- Root cause: same as rigs — "lazy, not bulk-pushed" with no lazy loader; phone app counted as "wired into foundation" in surgeon manifest (87 wired) while world stayed empty.

### Shooting / muzzle flash / explosion: blueprint vs foundation
| Piece | Blueprint (prototype) | Foundation city |
|---|---|---|
| Held gun model per weapon | character2.js procedural variants parented to hand bone, grip in palm | none (player), box (fighters), floating rifle clone (4 rifles only) |
| Muzzle flash | gunfx.js:135-155 crossed additive planes + core + point light; character2 own flash at real barrel tip | index.html inline: PointLight only (muzzle.intensity=90, 70 ms); rifles.js flash light at muzzle node; playable-game: **none** |
| Tracer | gunfx, from muzzlePos, per-weapon color | playable-game.js:379-383 line, 90 ms; index inline line; mechanics-street own — **3 systems, 1 FIRE button** (playtest run 1 bug 2) |
| Smoke / brass / sparks / impact | gunfx.js:188-332 pooled smoke sprites, brass, spawnParticles, material-based impact colors | **missing** (no smoke/brass/spark/particle code in playable-game.js or mechanics-street.js) |
| Recoil | gunfx recoilPitch + character2 arm/gun kick | rifles.js camera sync only; playable-game none |
| Explosion | graphics/world/minions references; feel.js kill feedback | sound only: `sfx('explosion')` on kill/ship launch (playable-game.js:334,452); **no visual explosion, no blast, no debris** |
| Damage authority | one fireGun stack (bounded wrap) | three: index inline raycast+ammo, mechanics-street raycast, playable-game auto-aim no-ammo-check |
| Kill confirm | feel.js banner/sound/loot | playable-game banner +$35 + plushie burst call — present (harness-proven, Pope-ungraded) |

## 3. CHARACTER CREATOR — recipe app, cannot create a playable character
- Made: 1,894 exploded pieces, 8 characters × 7 slots (`character-creator/pieces-catalog.json`; pieces on disk 664 MB, 55 per-slot GLBs in `character-creator/pieces/`), pure-logic creator `character-creator/creator.js` (619 lines: recipe, completeness, price, share code, randomize).
- Foundation: `soul-studio-phone.js` (113 lines) + `soul-studio-data.json` (1,894 piece names) + 2 contact-sheet JPGs in `assets/creator/`. Player can tap pieces, build a recipe, see price/share code, message says "Wearing X" (line 81) — **nothing is worn**: no GLB load, no assembler, no body swap, no canonical skeleton. "COMPLETE ✓ playable" (line ~39) is a completeness label, not a playable body.
- Root cause: pieces never shipped (664 MB), runtime assembler + canonical skeleton/pre-skinning never built (known gap since explode day). Phone recipe ≠ creator in game. Pope correct: creative character stuff is not in the game.

## 4. COMPARATIVE MAP — blueprint vs foundation
Key: **PLAYABLE** = in foundation city, Pope can use it · **PHONE/LAZY** = app/list/lazy file only · **PARTIAL** = in world but broken/thin · **MISSING** = not in foundation city at all.
Note: the whole blueprint (25 modules) IS copied into `blueprint-all.js` but runs as a **separate scene behind phone Teleport → New City (313,0,179)**, lazy-installed, own player/HUD (blueprint-all.js:1-25; index.html:3240-3258 "NO blueprint preload"). That is a portal to the old game, not the blueprint put into the foundation — Pope's exact complaint. Counts below judge the foundation city itself.

### PLAYABLE in foundation city (12)
Spawn outside city + walk-in streaming (cap 18) · character pick (main 8) · movement/camera/god-fly · factions sprinkled + void factions/ships/raids · auto-aim shooting + kill confirm + plushie loot · safe Pink block · Market Row stores (walk-in) · cars/traffic (East Blvd) · 4 rifles rack+equip · archer/magician heroes at void cities (4 rigs) · phone (teleport/debug constants/soundboard/radio) · sky/planets/library/Pink enterable.

### PHONE-ONLY / LAZY (never in world) (14 systems)
84-rig roster (80 bodies missing) · 11 hero guns + finishes/attachments · 8 wave-2 SMG/heavy guns · Soul Studio creator (1,894 pieces) · GLB board 325 (list) · clothes wardrobe (no worn swap) · jewelry Ice Box (rings unworn) · story missions 24 (phone text, M01 only playable-in-phone) · Soul Notes 203 (list) · CPL map 110 (list) · avatar pick (rejected/paused) · mechanisms/Eye brains as phone audit apps · everything-building manifest · market ledger UI.
Plus ledger brains wired as state only, no bodies/UI: turf, crew, alliance, rival, stickup, property, city-clock, wardrobe, ammo (partially honored), perception/cover/bark (decisions, no body consumers, no audio).

### PARTIAL / BROKEN in world (10)
Animation (3 clips, all-at-once, no states) · held guns (box/floating, no hands) · muzzle flash (light only) · enemy perception (attack on sight ≤38 through walls, police hostile, market not chill) · civilians (sort last, ~0 visible in Market Row) · collision (8 pillars + god blocks; walk through houses/cars/NPCs) · frame crash at spawn (civilian hpBar null, playable-game.js:490 — freezes everything after first civilian; playtest run 1 bug 1) · 3 shooting systems/1 button, ammo bypassed · body 20 Hz rubber-band, camera dist 14 pill-feel · streaming GPU leak (no dispose).

### MISSING ENTIRELY from foundation city (blueprint has it) (16)
Held-gun + IK aim pose (character2) · gunfx flash/smoke/brass/sparks/impact · visual explosion · builder/Warcraft buildings+workers (builder.js) · minions recruit/train/follow/orders in world (minions.js; foundation = crew ledger state) · economy loop custys/barracks/soldiers (economy.js; foundation = market row + ledger) · territory corner capture in world (territory.js; foundation = turf ledger) · interiors buy/customize/furniture (interiors.js; foundation = property ledger) · interactions peace/dialogue choices (interactions.js) · roster/loadout/ally pick (roster.js) · home revive/heal/gun-rack loop (home.js) · safestart street flow (safestart.js) · creator-mode in-world editor on foundation (creator-mode.js; foundation god-mode is thinner) · HUD minimap/health/ammo/weapon (hud2.js; foundation health hidden in phone debug) · feel.js run/talking/screaming/auto-aim polish (partially re-done in playable-game) · orientation/alliance choices · player driving cars/ships himself · better rigs as population (80/84) · made guns in hands (19/23) · character creator assembler.

Literal count: 12 playable · 14 phone/lazy systems · 10 partial/broken · 16 missing. Surgeon manifest "87 wired" counted phone apps + sky layers (38 of 81 wired names in index.html are sky-v*) as wired — that is why wiring outran the game Pope can see.

## 5. WHY — root causes, plain
1. **"Lazy, not bulk-pushed" with no loader.** Rigs (61 MB), hero guns, creator pieces (664 MB) were labeled lazy to protect Pages/repo size, then the on-demand loader/assembler was never built. Phone list shipped instead and got counted done.
2. **Phone app = "in the foundation."** Surgeon ticks wired one piece per tick; a phone roster/store/studio satisfied the tick. World bodies were always "next."
3. **Blueprint ported as portal, not transplanted.** Exact-code law + coordinate mismatch → whole blueprint in separate scene at New City. Its best feel systems (character2/gunfx) never got re-pointed at foundation bodies.
4. **Main-eight GLBs only have Idle/Walk/Wave.** Even perfect wiring can't aim/shoot/die with clips that don't exist; KayKit clips exist but on other bodies (retargeting never done).
5. **Playable layer built last, thin.** playable-game.js (595 lines) re-implemented shooting/factions simply (box guns, line tracers) instead of grafting gunfx/character2, and added a third shooting system.
6. **Crash + perception** make what IS in read as dead/hostile (hpBar crash at spawn; attack-on-sight).

## 6. Sub-phases to put it in (documentation only, smallest first, Pope approves each)
- **Phase 0 — unfreeze (hours):** fix hpBar crash (delete/guard playable-game.js:490), one shooting authority (playable-game owns damage, ammo honored, retire other two to visual-only), body per-frame + camera dist ~6. Pope grades feel.
- **Phase 1 — guns in hands (the made guns):** ship hero-gun GLBs (11, small) + wave-2 SMG/heavy (8) into `assets/guns/`; attach equipped gun to player right-hand bone using HandGrip metadata; fighters get real gun GLB clones instead of box; gunfx flash/smoke/brass/sparks grafted onto playable-game muzzle. Pope grades: "my guns, in hands, flash right."
- **Phase 2 — rigs as population:** ship a curated rig set first (KayKit 9 + gobkit 18 + ~12 low-poly civilians ≈ manageable MB, decimated if needed); civilians = low-poly rigs (visible shoppers), faction elites = KayKit with aim/shoot clips; split streaming cap fighters/civilians. Rest of 84 stay roster until graded.
- **Phase 3 — animation states:** state machine idle/walk/run/aim/fire/hit/death; retarget KayKit aim/shoot/reload onto main eight (same-ish humanoid) or accept KayKit bodies for combat roles; main eight keep identity for player/allies.
- **Phase 4 — creator real:** canonical skeleton + assembler for Soul Studio recipe → playable body swap in world; ship per-slot piece GLBs decimated (55 files), lazy-load only chosen pieces.
- **Phase 5 — blueprint systems into city, one by one:** interactions/dialogue peace → minions recruit/follow → economy custys/barracks → territory corners → builder → interiors → roster ally-pick → HUD minimap/health. Each Pope-graded in-world before next; blueprint portal stays until city version beats it.
- **Phase 6 — explosion/feel polish:** visual explosion (flash+particles+shockwave ring), impact sparks by material, recoil/camera kick, voices less robotic via soundboard picks.

Nothing above was built or changed in this audit. Pope grade/release required before any phase.
