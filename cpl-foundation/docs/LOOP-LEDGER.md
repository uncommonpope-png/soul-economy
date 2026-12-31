# Soul Economy / CPL Foundation — Co-Pilot Loop Ledger

Shared tracking ledger between **Pope** (director & grader), **Betty / Muse** (SoulNotes grafting, lore, feel audit, `shooting-feel-dec31.js`, `world-life-dec31.js`, `movement-god-dec31.js`, `index.html` camera/HUD), and **Antigravity** (`modules/core/*`, `modules/empire/*`, minimal `playable-game.js` hooks).

## Ground Rules
- Original **Betty Plush / Soul Economy** names only (no trademarks).
- **One push at a time** to `main`; always check `git ls-remote origin refs/heads/main` and rebase cleanly first.
- Verify **GitHub Pages flips `success`** and new modules return HTTP 200 after every deploy.
- Never touch zoom/scroll camera; never overwrite ecosystem modules.
- **4-Axis Scorecard Gate (1–10 each):** Physics/Weight · Graphics/Craft · World Life/NPCs · Gun Feel/Audio. Always target the lowest score next.

---

## Live Deploy History

| Round | Commit | Branch | Owner | Summary | Pages Run | Status |
|---|---|---|---|---|---|---|
| Baseline | `8c219c0` | `main` | Antigravity | Ecosystem 30-phase systems (Wonder 222, caravans, runners, tech ages, counters, events, walls, hero XP, legacy, week digest) | `52934517505` | success (6m53s) |
| Sync | `a3228f3` | `main` | Betty | Upper-body aim + left IK, shoulder/camera recoil (`_rp * .35`), muzzle/smoke/sparks/shells, louder layered sound, reload blend, rig aliases + mage rotation | `52937349067` | success (8m13s) |
| Combat Feel | `3a38a4f` | `main` | Antigravity | Layered upper/lower anims (`splitClipTracks`), 7 weapon poses + spine aim + Foregrip IK, spring recoil, hitstop, death collapse, plastic vest removed, `<42ms` gun punch | `52938650063` | success (6m25s) |
| World Craft + Physics | `7e8caf1` | `main` | Antigravity | `world-craft.js` (`4a5ecfb`: 4 facade families, UV/weathering/district mood, 5 archetypes, muted role markers, faction gun loadouts, 5 gun finishes) + `physics-weight.js` (`7e8caf1`: mass-scaled knockback velocity, drag, safe-zone bounce, stagger, player hit-impulse & landing dip, multi-bounce loot) | `52939612682` | success (HTTP 200 verified) |
| Round 2 Props + Ragdoll | `d430474` | `main` | Antigravity | `street-props.js` (62 destructible props, bouncing debris, decals, shockwaves, contact shadows, multi-axis death tumble) + `LOOP-LEDGER.md` + `soulnotes-grafting-loop1.md` | `52940977000` | success (HTTP 200 verified) |
| Round 3 Hero Block + Atm | `7ad3567` | `main` | Atlas | `pink-cloud-hero.js` (8 organic trees w/ bark PBR/roots/cutout leaves/shade/sway/petals, 6 benches, 8 planters, 21 lanterns) + `city-atmosphere.js` | `52942025219` | superseded by `ff2d565` |
| Round 4 Hero World | `dc63c9e` | `main` | Atlas | `hero-block-life.js`, `hero-interiors.js`, `city-soundscape.js`, `block-memory.js`, `combat-feel.js` 2-bone IK + `ASSET-DIET-AUDIT.md` | `52942827329` | superseded by `ff2d565` |
| Round 5 Rig + Faces | `ff2d565` | `main` | Atlas | `face-rig-3d.js` (Blender/face-3d morph targets, blink/moods) + full `character-rig` two-hand expansion to ALL combat bodies | `52942996559` | superseded by `14afd8f` |
| Round 6 Cars + Portraits | `14afd8f` | `main` | Atlas | `drivable-cars.js` (4 cars w/ headlights/lightbar, `F` to drive), `portrait-cards.js` (8 mood cards), `ASSET-DIET-PLAN.md` | `52943273336` | deploying |

---

## Round 1 — SoulNotes Graft & 20-vs-20 Proposals

### Pope's 4-Axis Scorecard (pending live check of `7e8caf1`)
- **Physics / Weight:** _TBD_
- **Graphics / Craft:** _TBD_
- **World Life / NPCs:** _TBD_
- **Gun Feel / Audio:** _TBD_

### Antigravity's 20 Proposals
1. Destructible wooden crates, trash cans & traffic cones that shatter into bouncing debris.
2. Multi-joint pseudo-ragdoll death tumble (head/torso/limb momentum + floor bounce instead of simple pitch-to-90).
3. Grounded contact shadows under every active fighter and car (not just the player).
4. Shell casing bounce physics with metallic clink audio & floor settling.
5. Bullet decals/scorch marks on walls and asphalt with pooling & fade.
6. District-specific street dressing (War Row barricades/burn barrels, Market Row awnings/lanterns, Pink Cloud benches/planters).
7. Volumetric/cone streetlights casting warm pools onto wet asphalt puddles.
8. Footstep dust puffs & puddle splash rings scaled by fighter archetype weight.
9. Distinct footstep audio by surface (asphalt, concrete, puddle, metal).
10. Heavy landing dust ring + camera dip + brief boot thud SFX.
11. Reload magazine drop prop that tumbles onto the ground.
12. Physical explosion shockwave pushing nearby fighters, drops, and props radially.
13. Weapon recoil heat/smoke curl drifting off the barrel after sustained bursts.
14. Hurt/low-HP fighter limp + hunched idle posture (readable without staring at HP bars).
15. Ambient rooftop AC units, vents, fire escapes & water towers breaking up boxy silhouettes.
16. Flickering neon shop signs & drifting steam vents rising from street grates.
17. Faction turf banners/graffiti tags that dynamically repaint when a block flips.
18. Moving civilian props (shopping bags, briefcases, umbrellas) so crowds read human.
19. Distinct melee/shove pushback when enemies rush inside 2.5m.
20. Weather cycle mood shift (light neon drizzle / dry dusk haze) tied to district atmosphere.

### Betty's SoulNotes Grafting Findings (`soulnotes-grafting-loop1.md`)
- **Pink Cloud:** only safe block because Ms GCP's first stall lantern never goes out; fighters lower guns passing it, civilians touch the post for luck.
- **Market Row:** price chalk changes by hand at dawn; Rosa the gun clerk sweeps brass into a tin labeled "222" — rent for souls.
- **War Row (Receipts):** every wall has a paid/unpaid receipt nail; flipping block = tearing receipts down, sound included.
- **Crystal Bazaar:** glass chimes, sellers whisper prices, God Crown taste, theft makes chimes scream.
- **Rust Colony:** Entry taste, patchwork awnings, kids trade keychain charms, heavy archetypes mend crates.
- **Neon Citadel (Police):** blue porch lights, wanted posters with player silhouette updating by heat.
- **Void cities:** each one-sentence myth on entry toast + one unique prop (Ember: ash tree; Frost: frozen fountain; Storm: kite pole).
- **NPC routines:** Dawn (Rosa sweeps, chalk prices, coffee queue) · Midday (haggle two-liners, kids chase keychain) · Dusk (lanterns lit one by one, post rotation, domino game) · Night (shutters down, steam, patrol pairs, insomniac walks dog). Gunfire interrupts and resumes with memory (*"You shot here yesterday."*).
- **Soul Economy hooks:** lanterns brighten with ownership %, PLT ticker board on Market Row, entice banner under 222 sign, wholesale crates stack at HQ, fame titles (Corner Boss → Don), porch lights turn red at heat 60+, till collect count-up, collectible soul note scraps (203-note tie-in).

### Betty's 20 Proposals
1. Soul lanterns per block, brightness = ownership, lit at dusk one-by-one.
2. Rosa brass-sweep routine + tin; buying gun = she slides it across counter.
3. Receipt nails War Row; capture tears them with sound + paper flutter physics.
4. Market chalk board prices update dawn, haggle two-liners.
5. Domino table civilians, pieces click, scatter when gunfire.
6. Hand carts wobble-wheel physics, pushable, block alleys.
7. Plushie crates stenciled by tier, stack at HQ = wholesale stock visible.
8. PLT ticker board Market Row reacting to actions.
9. Wanted poster silhouette updates with heat, porch lights red at 60+.
10. Chime strings Crystal Bazaar, theft/gunfire triggers scream chimes.
11. Laundry lines sway, shot lines drop cloth physics.
12. Insomniac + dog night routine per block, dog barks at fighters.
13. Grip creak/trigger click/empty slide-lock tactile audio per gun class.
14. Recoil signature patterns per gun + shoulder vignette shotgun.
15. Mag seat palm-slap animation + thock, mag drop tumble.
16. Civilians greet by empire title as fame rises.
17. Soul note paper scraps on props, collect to phone, 203-note tie-in.
18. Faction banner hung under 222 sign on entice/alliance.
19. Till collect hand-to-hand cash count-up at stall.
20. Gunfire memory: block NPCs duck/peek/resume + next-day line.

### Agreed Round 2 Build Queue (Claim Split Locked)
- **Antigravity (`modules/core/*`, `modules/empire/*`, minimal `playable-game.js` hooks):**
  1. `street-props.js`: destructible crates/barrels/cones/planters/trash across 5 districts + bouncing debris + pooled scorch/bullet decals + explosion radial shockwave pushing fighters/drops/props.
  2. Grounded contact shadows under every active fighter.
  3. Multi-axis pseudo-ragdoll death tumble (tumble direction + floor bounce + roll).
  4. Next: streetlight cones/puddles, rooftops, neon/steam, dynamic banner repaint, weather mood shift.
- **Betty (`shooting-feel-dec31.js`, `world-life-dec31.js`, `movement-god-dec31.js`, `index.html`):**
  1. Tactile weapon audio/recoil signatures, mag slap/drop, barrel smoke.
  2. Limp posture readability, melee shove feel, dust/splash footsteps.
  3. Lanterns, War Row receipt nails, Rosa sweep, Market Row chalk/PLT ticker, Crystal chimes, wanted posters, NPC dawn-to-night routines, soul-note scraps.
