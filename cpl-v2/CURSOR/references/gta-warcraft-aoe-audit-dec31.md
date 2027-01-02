# GTA × Warcraft I/II × AoE I/II — Deep Scout Audit vs CPL Foundation (Dec 31, 2026)
Original Soul Economy names only in-game. Reference titles used here for audit only.

## Verified live (Betty check)
- Live index 284,361B. modules/core/fps-viewmodel.js 200 10,126B; modules/core/gta-rts-hud.js 200 12,178B. Wired via core/aaa-graphics.js imports createFPSViewmodel/createGTARTSHud, window.__fpsView. NOT in index directly — indirect wiring, Pope grade owed (T toggle FPS, Tab wheel, F1-F4, minimap).
- docs/RTS-WARCRAFT-AOE-MAP.md 404 at foundation path (may live repo root/other path — Atlas confirm path).
- Local clone stale vs Atlas rounds (core/ locally lacks fps/gta files) — audit live + local census 131 module entries.

## What we HAVE (real)
City/void/factions, walk/click/keys, shooting+ammo store/drops, phone shell/contacts/NPC AI text, deals/hits/market/Soul Collection faction currency, RPG XP/PLT perks, Warcraft slice (workers harvest plushies, Town Hall/House/Barracks/Workshop/Tower, recruit queue, 3 ages, rival base clock), multiplayer presence/calling/ledger escrow, minimap+weapon wheel+F1-F4 squad orders (new), FPS viewmodel ADS/recoil/reload (new), heat, cars drivable, enterable interiors partial, cutscene/mission maps (M01 real, rest lite).

## MISSING — Warcraft I/II
1. True unit selection: box-drag select, shift-add, double-click same type, control groups 1-9, selection portrait/HP grid, subgroup tab. (grep selection 7 files, control group 1 — no real system)
2. Command card: Move/Attack-Move/Stop/Hold/Patrol/Guard/Repair/Cast with hotkeys, right-click smart command, queued orders shift-click, rally point per building, idle worker button/dot.
3. Fog of war 3-state (unexplored/explored/visible) + minimap fog, unit vision radius, scouting value. (fog grep = atmosphere fog, not RTS fog)
4. Pathfinding formation movement: group pathing no clumping, collision/separation, choke behavior, bridge/door nav. A* claimed earlier unverified in play.
5. Spells/abilities: mana, cooldowns, AoE targeting reticle, buffs/debuffs, dispel, hero abilities. Archers/magicians exist as units, no cast system.
6. Naval/air layers: transports, destroyers, flying scouts, oil platforms (WC2) — harbor boats visual only.
7. Upkeep/food cap enforcement + supply blocked feedback; gold/lumber/oil 3-resource with drop-off trips (we have plushie+cash+supply, no Scrap yet, workers 1 resource).
8. Building placement ghost valid/invalid, footprint blocking, construction HP, cancel/refund, repair cost/time, building armor types, sell/demolish.
9. Damage/armor types + counters readable (piercing vs heavy etc.), attack ground, splash.
10. AI opponent macro: build order, expansion, attack waves timed, retreat/heal, difficulty levels, skirmish setup, victory conditions (destroy all / wonder / score), defeat screen, post-game stats graph.
11. Campaign structure: briefing, objectives panel, triggers, hero persistence between missions, save/load mid-mission slots.
12. Sound: unit acknowledgment barks per type, under-attack alert + minimap ping, building complete, not-enough-resource error voice.

## MISSING — AoE I/II
1. Villager economy depth: multiple resources (food/wood/gold/stone→ours plushie/scrap/cash/soul), gather rates, drop sites, farms reseeding, fishing, trade carts/markets exchange, relics/monks conversion.
2. Tech tree UI: age advance cost/time, blacksmith/university lines, unique techs per faction, prerequisite grey-out, research queue.
3. Unit counter triangle explicit + upgrades lines (militia→swordsman), armor classes, bonus damage vs type, stance (aggressive/defensive/stand ground/no attack), formations (line/box/flank), patrol, guard, follow, garrison in buildings/towers + arrows, town bell, eject.
4. Walls/gates/towers defense building, mangonel/siege unpack, trebuchet range, rams vs buildings.
5. Population cap houses, conversion, healing, monks, market price fluctuation, tribute/diplomacy screen, team games, regicide/wonder/relic victory, random map gen, recorded games/spectator.
6. Idle villager/military finders, select all military, queue multiple units shift, waypoint flags, flare ping co-op.
7. Economy graph, timeline, achievements, campaign historical framing.
8. Conversion resistance, line of sight upgrades, ballistics (projectile lead/miss), elevation bonus, friendly splash.

## MISSING — GTA
1. Wanted system depth: stars, line-of-sight search, last-known, bribe/pay'n'spray, police AI tactics roadblock/spike/helicopter, arrest vs wasted, hospital/police respawn cost. Heat exists, stars/search unverified.
2. Traffic/pedestrian simulation: cars lanes/stop/turn signals/honk/panic, peds routines flee/call police, density by district/time, carjacking animation, vehicle variety classes.
3. Vehicle physics/damage: deformation, tires, engine smoke/fire, handling per class, boats/planes/heli/bikes, garages/mod shop, radio stations in car, drive-by aiming.
4. Combat feel: lock-on/soft aim, cover snap/vault, blind fire, melee combos/dodge/block, weapon stats range/damage falloff, headshot, ragdoll, blood/decals, enemy AI flank/suppress/grenade, difficulty.
5. Open-world activities: races, taxi/vigilante/paramedic jobs, rampages, collectibles packages, stunt jumps, properties income, safehouse save, wardrobe, barber/tattoo, gym stats, dating/friends activities, random events.
6. Mission design: checkpoint retry, mission passed jingle/cash, cutscene camera, fail states, branching, heists setup.
7. World polish: day/night traffic lights, weather rain wet roads, interiors enterable many, NPC schedules, shops robbery, ATM, phone cheats, camera modes, replay editor, photo mode.
8. Audio: licensed-style radio (ours original), engine sounds per class, city ambience layers, ped chatter contextual, gun sounds per caliber distinct, sirens doppler.
9. Economy: property, stock (have slice), businesses management, heist payout, insurance, impound.
10. Multiplayer GTAO: free roam jobs, races, deathmatch modes, crews (have presence/calling/ledger, no modes).

## UX / Visual / Audio gaps (cross)
- No settings menu depth (sensitivity, invert, FOV, quality, subtitles size), no keybind remap, no gamepad, no tutorial/onboarding flow, no pause menu map/stats/brief.
- No save slots/cloud save, no difficulty select, no accessibility (colorblind, hold/toggle).
- Visual: procedural plasticky props vs GLB, lighting/shadow cohesion, animation blending/IK feet, facial, cloth, decals, particles impact, muzzle smoke, shell casings, tracers, destruction.
- Audio: positional, occlusion, reverb interiors, dynamic music combat layers, UI sounds, bark variety/cooldown.
- Performance: draw calls, GLB size 90MB walkers, LOD, instancing partial, streaming.

## TOP 10 highest impact (build order)
1. **RTS Command Core** — box select, control groups, command card, attack-move/patrol/hold, rally, idle worker, right-click smart. Without this no RTS.
2. **Fog + minimap truth** — 3-state fog, vision, blips, attack ping, click-move camera. Makes scouting/war real.
3. **Worker economy v2** — Scrap 3rd resource, drop-off, placement ghost, repair, supply block feedback, farms/markets.
4. **Counter triangle + stances/formations/garrison/town bell** — readable combat depth.
5. **AI Macro Director + victory/defeat + difficulty** — rival builds/expands/waves/retreats; skirmish loop closes.
6. **Wanted/police GTA loop** — stars, search, roadblock, wasted/busted respawn cost.
7. **Traffic/ped life + vehicle damage/classes** — city feels alive, carjack/drive-by.
8. **Combat feel pass** — cover snap, enemy flank/suppress, ragdoll, hitmarker/damage, per-caliber audio, melee dodge.
9. **Tech tree UI + spells/abilities mana/cooldown/AoE** — ages mean choices.
10. **Mission/activity shell** — briefing/objectives/checkpoint/passed, races/jobs/collectibles, save slots/settings/tutorial.

## Atlas next slice spec: modules/core/rts-command-core.js
Build ONLY this, Pope-gradeable in 2 minutes:
- Box-drag select allies/workers (left drag), click single, shift-add, double-click same kind, Ctrl+1-5 groups, 1-5 recall, double-tap center.
- Command card bottom-right large bold: Move/Attack-Move/Hold/Patrol/Stop/Repair + hotkeys A/H/P/S, right-click smart (ground move, enemy attack, resource harvest, building repair).
- Selection panel: portraits initials, HP bars, count, subgroup.
- Rally point per Barracks/Town Hall (select building, right-click sets flag), idle worker button + '.' cycle.
- Formation move: slots grid offsets, separation steering, no stack.
- Minimap integration: selected dots white, attack ping red flash, click minimap move order.
- Barks: select/ack text+beep distinct worker/soldier, under-attack ping.
- API window.__rtsCommand {select,order,groups,state}, hud-registry, no rAF (engine tick), zoom untouched, clean screen (card only when selected).
- Proof: screenshot/stub test 10 units box select → attack-move → formation arrive; report live flip + exact keys for Pope.
Then Betty: fog/minimap truth + worker economy v2 parallel.
