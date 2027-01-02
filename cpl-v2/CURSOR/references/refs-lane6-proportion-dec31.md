# Reference Lane 6 — Proportion / Materials (Pope Pink Cloud, Dec 31, 2026)

## COUNTS (top, literal)
- Search queries run this lane: **7**
- Sources opened/read in full text: **3** (Zach buildings/scenes, wet-asphalt PBR page, Shibuya wet-neon photo page)
- Image references kept below: **8**
- Video references kept below: **5**
- Scale-contract rows: **22**
- PBR material families specified: **10**
- Hero-block proof shots required: **6**
- Bible edited: **NO** (this is a hidden_files reference lane only)

---

## 1. Pope's words (as handed to this lane + Dec 31 grade in memory)
> Nothing proportioned. Plastic / fake. Keep references.
> NPCs / buildings / streets / billboards / houses / markets all different sizes, nothing proportioned correctly, everything thrown in — study proportioning references/repos. Plastic/fake look must go.

## 2. Betty revision / optimized version
**One ruler for the whole city, one material truth for every surface.** Lock a single
`SCALE_CONTRACT` in meters (1 unit = 1 m in three.js/glTF) anchored to a 1.8 m human,
size *every* door, story, lane, stall, billboard, and car from that ruler with a
deliberate, consistent game exaggeration (never per-asset eyeballing), then kill the
plastic look with real PBR sets (albedo sRGB + OpenGL normal + roughness + AO),
correct metalness (0 or 1, never in-between paint), an environment map, ACES tone
mapping, bevels, and contact AO — proven on ONE hero block with a 1.8 m mannequin in
frame before anything is scattered city-wide.

## 3. Betty expansion (why it reads wrong now, deeper)
1. **No anchor = every asset is its own universe.** A door authored at 3 m, a stall
   authored at 1.2 m counter height, a car at 3 m long, a billboard at house size:
   the eye doesn't measure meters, it measures *ratios to the human*. Break the ratio
   anywhere and the whole block reads "thrown in," even if each model is pretty alone.
2. **Texture scale is proportion too.** Brick stretched over a 20 m wall (one brick =
   1 m) reads toy/plastic faster than wrong geometry. Texel density (px per meter)
   must be constant across the kit; a PBR set has a real-world tile size (asphalt
   2×2 m, brick 1.5–2 m, concrete 2–3 m) and repeat = surface size ÷ tile size.
3. **Plastic is a material diagnosis, not a color.** Flat saturated albedo + uniform
   roughness ~0.5 + no normal relief + no AO in crevices + no environment reflection
   + razor-sharp un-beveled edges = injection-molded toy, at any polygon count.
   Real surfaces vary roughness across the surface (wet patches 0.06–0.3, dry
   aggregate 0.7–0.95), darken in contact/crevices (AO), and catch a specular edge
   on a 1–2 cm bevel.
4. **Wet neon is the Pink Cloud cheat code — if roughness does the work.** Neon
   signs are emissive planes; the *street* sells them. Wet asphalt roughness
   0.1–0.3 in puddle areas with normal-mapped aggregate breaks the reflection into
   streaks (Shibuya/Asakusa refs below). Mirror-smooth = ice rink; uniform rough =
   dry plastic. The variation map is the effect.
5. **Game exaggeration must be systematic.** Third-person cameras need doors
   1.2–1.5 m wide × 2.4 m tall, corridors ≥2 m, ceilings 3–4 m (Zach ref). That's
   fine — Fortnite's whole grid is a 5.12×5.12×3.84 m cell scaled to its character.
   What kills us is mixing real-scale, exaggerated, and random-scale in one street.
6. **Proof before scatter.** One hero block, mannequin + measuring pole in frame,
   six named screenshots, bounding-box validator asserting contract numbers.
   Only a block Pope grades right gets instanced to the other blocks/factions
   (recolor/re-dress per faction, never re-scale).

---

## 4. Searched references — IMAGES first (8 kept)

1. **Wet neon street, ground level (pink/yellow/blue storefronts in puddles)** —
   palette #E41E6B / #F6B600 / #01A5C2 is almost Pink Cloud already.
   Page: https://www.nitter.com/images/362-neon-reflections-on-a-rainy-city-street-at-ground-level
   Direct image: https://www.nitter.com/uploads/1083.webp (CC BY-NC 4.0 — reference only, do not ship)
2. **Shibuya 109 crosswalk after rain** — taxis, pedestrians, billboards, layered
   red/white/amber pools on wet asphalt; human-vs-billboard-vs-car ratio in one frame.
   https://www.pakutaso.com/en/20240552145-109.html (free commercial use, no attribution)
3. **Asakusa Chuo-dori rain-slicked reflections** — blue/red neon doubling in wet
   asphalt, central vanishing point; the hero-block street composition to copy.
   https://www.pakutaso.com/en/20200630168post-27995.html
4. **Noge alley, Yokohama, wet stone-paved lane** — narrow lane proportion, manhole
   covers as scale cues, warm lamp pools on wet block paving.
   https://www.pakutaso.com/en/20220125012post-37656.html
5. **Market stall dimensioned diagram** — 6.00×4.00 m footprint, table 1.00 m,
   post 2.50 m, ridge +1.20 m, human figure inside for scale (blueprint-style ref).
   https://www.facebook.com/permalink.php?story_fbid=pfbid0jrvt4GhymHhXqzqd67MU7M6KiJCgSSNfHVRhmfW998ZprMgupuqz7cuuqWTNv7oMl&id=61552682682002
6. **Wet street asphalt PBR preview (CC0, 2.0×2.0 m tile, albedo/normal/roughness/
   height/AO/metallic)** — the exact map set + three.js wiring for our roads.
   https://pbr-textures.codelove.in/material/wet-night-asphalt-polished-satin/
7. **Cyber-Tokyo 2K PBR catalog (50 CC0 materials, 150 maps)** — wet asphalt
   roughness 0.16–0.58, neon puddle bitumen 0.06–0.52; OpenGL normals ready for three.js.
   https://openupm.com/packages/com.aiboom.assets.cybertokyo-pbr/
8. **Geometry Nodes crash-course thumbnail / modular-kit visual** (from Zach page):
   https://i.ytimg.com/vi/rCTeWgeWrTQ/hqdefault.jpg — page: https://www.zachsimms.com/3d/blender/buildings-scenes/

## 5. Searched references — VIDEO (5 kept)
1. **UE5 player scale / environment dimensions / proportions** (World of Level Design):
   https://www.youtube.com/embed/Is_68PZ-M5M — page: https://www.worldofleveldesign.com/categories/ue5/guide-to-scale-dimensions-proportions.php
2. **UE4 guide to scale dimensions** (mannequin-first blockout):
   https://www.youtube.com/embed/oPcHUqA0DR8 — page: https://www.worldofleveldesign.com/categories/ue4/ue4-guide-to-scale-dimensions.php
3. **BSP blockout, concept → motel room** (judge every prop against the mannequin):
   https://www.youtube.com/embed/8yShBi3yJaY — page: https://www.worldofleveldesign.com/categories/ue4/bsp-blockout-02-interior-motel.php
4. **Fortnite/UEFN art production (Epic)** — assets scaled to the player character:
   https://www.youtube.com/watch?v=k9fAXZ4U4XA — thread: https://forums.unrealengine.com/t/ask-epic-art-production-january-25-2024-10-am-et/1626687/39
5. **"How tall should a door be?" dev-diary reel** — 1.75 m mannequin in a 1.85 m door;
   door height as worldbuilding. https://www.instagram.com/reel/DfkgJAMAH2o/

## 6. Searched references — scale sheets / PBR docs (text)
- Game level scale cheat sheet: https://myrust.tech/blog/game-level-scale-cheat-sheet/
- Blender buildings/scenes, real-world scale table + modular kit: https://www.zachsimms.com/3d/blender/buildings-scenes/
- Human metrics reference sheet (codex-skills environment-art): https://github.com/chasexu168340-rgb/codex-skills/blob/HEAD/environment-art/references/patterns.md
- Asset scale by engine (glTF/three.js 1 unit = 1 m): https://forgeagame.com/guides/what-scale-should-game-assets-be
- Urban/cityscape scale & proportion: https://aerosimulations.com/article/best-practices-for-achieving-accurate-urban-and-cityscape-scenery/
- Billboard sizes (bulletin 14×48 ft = 4.27×14.63 m; junior 6×12 ft): https://www.oohguide.com/blog/billboard-sizes
- Fortnite 512×512×384 UU grid = 5.12×5.12×3.84 m cell: https://gamelevel.net/guides/fortnite-turbo-building-grid/
- PBR in three.js (sRGB albedo only, OpenGL normals, AO indirect-only): https://kawaicheung.dev/guides/pbr-textures-in-threejs/
- Three.js PBR cheat sheet (wet road roughness 0.1–0.3, ACES, env map): https://www.iwantcoding.com/threejs/pbr
- Env maps / PMREM RoomEnvironment / map channels: https://tutorialscenter.com/threejs/environment-maps-and-pbr-textures
- CC0 libraries compared (Poly Haven / ambientCG, NormalGL for three.js, tile sizes): https://docs.mint.gg/guides/poly-haven-ambientcg-and-cc0-pbr-material-presets-wood-concrete-metal-grass-guide
- Free CC0 texture sources: https://www.lilachbullock.com/where-to-get-free-textures/

---

## 7. SCALE_CONTRACT (the mapping — lock these numbers, 1 unit = 1 m)

Anchor: **human 1.80 m, eye 1.62 m, capsule Ø0.60 m.** Every row = ratio to anchor.
Game exaggeration is baked in ONCE here; no asset re-decides it.

| # | Element | Contract size (m) | Ratio / note |
|---|---|---|---|
| 1 | Human / NPC | 1.80 H, eye 1.62 | anchor; mannequin in every proof shot |
| 2 | Door (enterable) | 1.20 W × 2.40 H | game-wide door (real 0.9×2.1); head clears 1.8 by 0.6 |
| 3 | Double door / storefront entry | 2.40 W × 2.40 H | = 2 door modules |
| 4 | Window | sill 0.90, head 2.40, bay 1.50 W | head lines up with door head |
| 5 | Story / floor-to-floor | 3.20 residential, 4.00 ground-floor shop | 2-story house = 6.4 + parapet |
| 6 | Wall module | 4.00 W × story H × 0.24 thick | 1 m grid; pivots on grid corners |
| 7 | Corridor / alley clear | ≥2.00 W | two NPCs pass |
| 8 | Stair | riser 0.18, tread 0.28, width 1.20 | ~18 risers per 3.2 m story |
| 9 | Road lane | 3.50 W | two-lane street = 7.00 |
| 10 | Sidewalk | 2.50 W, curb 0.15 H | stall + pedestrian fit |
| 11 | Street section (hero block) | 2.5 + 7.0 + 2.5 = 12.00 facade-to-facade | buildings 3–4 stories = street reads urban, not canyon/toy |
| 12 | Car (sedan) | 4.50 L × 1.80 W × 1.45 H, wheel Ø0.66 | roof at human chest/shoulder — key ratio check |
| 13 | SUV / van | 4.90 × 1.95 × 1.80 | roof = human height exactly |
| 14 | Market stall | 3.00 W × 2.00 D, counter 0.95 H, canopy front 2.40 / back 2.70 | vendor head clears canopy; counter at hip |
| 15 | Market table / crate | table 0.75 H; crate 0.40 cube | stack 2 crates = counter height |
| 16 | Billboard (street) | junior poster 3.66 W × 1.83 H, bottom edge 3.00 | readable, doesn't dwarf 3-story facade |
| 17 | Billboard (hero/rooftop) | poster 6.91 × 3.18, or bulletin 14.63 × 4.27 ONLY on ≥5-story / highway | bulletin on a house = Pope's complaint, banned |
| 18 | Shop sign band | 0.80 H, bottom at 2.60 | above door head, below story line |
| 19 | Neon blade sign | 0.60 W × 1.80 H, bottom 2.60 | = human height, vertical |
| 20 | Street lamp | pole 4.50 H, arm over lane 1.50 | head above truck, below 2nd-story windows |
| 21 | Bench / trash can / hydrant | bench seat 0.45; can Ø0.45×0.75; hydrant 0.70 | small props = scale cues, never random |
| 22 | Tree (street) | trunk Ø0.30, canopy center 4.50, canopy Ø3.50 | canopy clears lamp/sign band |

**Hard rules:** object scale applied (=1) before export; bounding box checked in
meters on import (GLB inspector / validator); any asset >±5% off contract is
rescaled at source or rejected — never compensated by moving neighbors.
Fortnite check: our 4 m wall module ≈ their 5.12 m cell logic, our 3.2/4.0 story ≈
their 3.84 wall — same family, our numbers stay ours.

## 8. PBR / anti-plastic contract (10 families)
Renderer: `outputColorSpace = SRGB`, `ACESFilmicToneMapping`, exposure ~1.0,
`scene.environment` from PMREM (RoomEnvironment or night HDRI) — no env = black
metals + flat plastic. Albedo/emissive = sRGB; normal/roughness/AO/metalness =
linear. Normals = OpenGL (+Y); ambientCG files must be `*_NormalGL`. AO needs
indirect light to show; roughnessMap reads green, aoMap reads red.

| Family | Metalness | Roughness | Tile (1 UV) | Kill-plastic note |
|---|---|---|---|---|
| Wet asphalt | 0 | map 0.10–0.58 (puddles 0.06–0.16) | 2×2 m | roughness *variation* = neon streaks |
| Concrete sidewalk | 0 | 0.70–0.92 dry, 0.15–0.30 wet patches | 2–3 m | expansion joints every 1.5 m in geometry/normal |
| Brick facade | 0 | 0.75–0.95 | 1.5–2 m (brick 0.203×0.057) | mortar recessed = correct normal direction |
| Painted plaster | 0 | 0.60–0.85 | 2 m | albedo luminance 90–165, never pure white/black |
| Wood (stall/crate) | 0 | 0.55–0.85 raw | 1.5–2.5 m | plank width 0.10–0.20 in texture |
| Painted metal (car body) | 0 (paint) + clearcoat | 0.15–0.35 | n/a | MeshPhysicalMaterial clearcoat; bare metal trim = 1 |
| Bare/rusty metal | 1 / 0.3–0.6 rust blend | 0.05–0.20 clean, 0.80–1.0 rust | 1–2 m | metalness binary except rust edge |
| Glass storefront | 0 | 0.05–0.15, transmission/opacity | n/a | interior emissive behind = depth, not black plane |
| Neon sign | 0 | 0.30 | n/a | emissiveMap sRGB + bloom threshold; sign is light source visually |
| Fabric awning | 0 | 0.85–1.0 | 1.5 m | sheen if Physical; sag geometry, not flat plane |

Plus, everywhere: 1–2 cm bevels (segments 2–3, weighted normals), contact AO /
dirt gradient at wall bases and under stalls/cars, decal grime batched on an
atlas, constant texel density (~512 px/m hero, ~256 px/m background).

## 9. Hero-block proof (build ONE block, Pope grades, then scatter)
Block = 12 m street section (row 11), 40 m long: 2× shopfront buildings (4.0 m
ground + 2× 3.2 m stories), 1× 2-story house, 3 market stalls, 2 cars (sedan+SUV),
1 junior billboard, 2 neon blade signs, lamps, bench/can/hydrant, 2 trees,
6 NPCs at tasks. Mannequin 1.80 m + measuring pole left IN for proof shots.

Six required screenshots (eye 1.62 m unless noted):
1. Street vanishing point (Asakusa composition) — wet neon streaks visible.
2. Door shot — mannequin in 1.2×2.4 door, sign band above, window head aligned.
3. Stall shot — vendor behind 0.95 counter, canopy clearance, crates stacked.
4. Car shot — sedan roof vs mannequin shoulder; lane width vs car width.
5. Billboard shot — junior poster vs 3-story facade vs human (no dwarfing).
6. Top-down / 45° — 12 m section, module grid, no overlaps/gaps.

Validator (script, before screenshot): assert every placed asset's bounding box
within ±5% of SCALE_CONTRACT row; assert texture repeat = size ÷ tile; assert
metalness ∈ {0,1} except rust; list violations, zero allowed for proof.
Pass = Pope grade on the six shots. Then instance per faction with palette/
signage/dressing swaps only — scale and materials never re-rolled per city.

## 10. Mapping back to Pope's complaint
- "All different sizes" → §7 one ruler + validator; billboard/house/stall/car
  ratios fixed by rows 12–17.
- "Plastic fake" → §8 PBR sets, env+ACES, bevels, AO, roughness variation;
  wet-neon street (refs 1–4, 6–7) is the visual target.
- "Keep references" → §4–6 kept with URLs + license notes; CC0 sources
  (Poly Haven/ambientCG) are the shippable material pipeline, photos are
  reference-only unless marked free.
- Fortnite/Apex bar → systematic exaggeration + grid module (§3.5, §7 note),
  night-city density from Shibuya/Asakusa, not toy proportions.
