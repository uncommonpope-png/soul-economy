# Lane 3 — Rigs / Workers / Cutscene / Rob NPC — References for Pink Cloud
Date: Dec 31, 2026 | For: Pope / Atlas Bible (reference lane only — NO Bible edit by this lane)

## COUNTS (top, as ordered)
- Searches run this lane: **8** (Warcraft peasant/peon, GTA stickup, Three.js retarget/IK, Empire of Sin sit-down, StarCraft SCV, Warcraft video/work loop, Mixamo surrender/carry/hammer, cutscene shot-reverse)
- Reference entries below: **24** (12 image/visual refs to pull + 12 video/system refs, each with source URL verbatim from search)
- Systems mapped to Pink Cloud: **4** — (1) Rig wiring/retarget/IK, (2) Peasant/peon workers collecting+building, (3) Cutscenes/structural points, (4) Rob/attack NPC
- Animation clip sets specified: **5** (worker, soldier/gun, civilian/rob victim, boss/cutscene, market/clerk)
- Worker states specified: **9** | Rob states: **7** | Cutscene shot types: **7**
- Proof checks specified: **16** (screenshot + state-log, no claim without them)

> Image rule: URLs below are source pages returned by search (verbatim). Atlas/Betty must download/screenshot the actual image/video frame into the Bible/Everything Building — a link alone is not the reference (Pope law). Do not hotlink expiring CDN images into the game.

---

## 1. POPE'S WORDS (this lane)
- Rigs not wired / not actually wired into characters; characters not rigged holding real guns; use real GLB characters/assets, more rigs actually wired, rigged scenes per character, characters visibly moving/doing tasks.
- Peasants/peons collecting resources and building; RTS building (barracks etc.) not visible enough; workers/building must affect game/faction/ecosystem and cost factions building money.
- Need many more cutscenes / structural points and missions; mission styling, storyline, real factions.
- Attack/rob NPCs missing/wanted.
- Keep references — screenshots and downloaded gameplay/shooting/reload/muzzle videos inside Bible; modern AAA/FPS + city refs, not old Warcraft pictures alone. (Warcraft here is for the *worker loop logic*, not the look.)

## 2. BETTY REVISION / OPTIMIZED VERSION
Every named character and every faction worker is a real skinned GLB on ONE canonical humanoid rig (Mixamo bone names), driven by ONE shared clip library retargeted per-body, with two-hand IK locking the support hand to the gun's foregrip and foot/head look-at layered on top — so Rosa, a market worker, a peon hauling plushie-crates, and a boss in a sit-down all move like people doing a job, not shapes sliding. Workers run a visible Warcraft loop (go → harvest/collect → carry with the resource IN their hands/on shoulder → deposit at faction building → return), and building is visible: scaffold/ghost → workers hammer at it → structure rises in stages → finished barracks/market spawns units/income, costing the faction money each stage. Cutscenes are in-engine structural points (first meet boss, faction sit-down, first rob, mission start/end, territory taken) using shot/reverse-shot cameras, letterbox, subtitles in the phone-free HUD, skippable, input locked then handed back. Robbing is a GTA stickup state machine: aim at NPC → hands up/cower → progress ring → wallet/plushie drop → flee/fight/call-cops roll → wanted/faction heat. If a clip is missing, the character must NOT T-pose or freeze — fall back to idle/walk and log it.

## 3. BETTY EXPANSION (deep)

### 3A. Rig wiring — why "rigs not wired" happens and the fix
Failure modes Pope is seeing: (a) GLB loaded but AnimationMixer never updated / clip names don't match, (b) clip made for a different skeleton (bone names differ: `mixamorig:Hips` vs `Hips` vs `J_Bip_C_Hips`), (c) gun parented to scene/root instead of hand bone, so it floats/rotates wrong, (d) one-hand grip on a two-hand weapon, (e) root motion fighting code movement = ice-skating.
Fix stack:
1. **Canonicalize bone names at load** — map Mixamo/VRM/Unreal/Blender `.L/.R` names to one canonical set; refuse/log non-humanoid rigs instead of half-animating them.
2. **Retarget once at load, not per frame** — rest-pose (T vs A) correction + hip-height scale; cache retargeted clip per (clip × body type). Coverage gate: if <50% bones matched, don't play it, log + fallback.
3. **Animation state machine per character** — base loop (idle/walk/run/carry-walk) + upper-body overlay layer (aim, talk gesture, hands-up) + one-shot (pick up, hammer hit, hit-react, death). Crossfade 0.2–0.35s, never hard-cut except cutscene cuts.
4. **Two-hand IK** — right hand = gun parent (grip socket on hand bone); left hand IK target = foregrip empty on gun model; elbow pole pointing down/out. Same IK for carry-crate (both hands under crate), hammer (dominant hand), tray/bag for market workers. Foot IK / ground clamp so feet plant on curbs/scaffold.
5. **Look-at** — head/chest turn toward talk target, rob victim, boss in sit-down; eyes/blink if face rig exists (Atlas face-3d lane), else head only.
6. **Prop sockets** — `socket_R_hand`, `socket_L_hand`, `socket_back`, `socket_shoulder` empties on every character; gun/crate/bag/lumber/plushie attaches to socket, never to root. Carry state swaps socket + clip together (Warcraft carry-gold vs carry-lumber lesson: resource visible in hands = state readable from across the street).
7. **LOD/perf** — full mixer+IK only within ~40m / on screen; far NPCs = clip only, no IK; very far = baked/simple walk. Cap active mixers; share skeletons/clips, clone bodies.

### 3B. Workers — peasants/peons collecting + building (Warcraft/StarCraft loop, Pink Cloud skin)
Loop (each step visible): `IDLE at faction building → WALK to resource node → HARVEST (chop/mine/pick, 3–5 swings, node shrinks/sparkles) → CARRY (resource prop in hands, carry-walk clip, slower) → DEPOSIT at drop-off (prop disappears, +resource toast/faction bank tick, building flashes) → RETURN`.
- Resource nodes in Pink Cloud: plushie-crate piles at market, cash bundles at racket, scrap/lumber at construction yard, soul-essence at faction shrine. Each faction: own color outfit + own currency/plushie type dropping/hauling (ties to Pope faction-currency law).
- Building: player/faction orders barracks/market/safehouse → ghost footprint + scaffold → 1–3 workers path to it, hammer/kneel-repair clips at corners → structure scales/fades in 4 stages (foundation→frame→walls→roof/sign) → complete: door opens, units/income start, workers return to harvest. Cost deducted per stage from faction money; if faction broke, construction pauses + worker idles/shrugs (readable economy).
- Multiple workers on one building = faster (Warcraft human powerbuild), shown by progress ring over scaffold + hammer rate.
- Workers are attackable/rob-able; killing/robbing a worker hurts that faction's income — that's the ecosystem effect Pope asked for. Militia call: faction workers near HQ grab weapons and defend (Peasant→Militia), then return to work.
- Voice/bark: short job barks on order/complete ("Work work" equivalent in faction slang), never looping same line — rotate pool, cooldown per worker.

### 3C. Cutscenes / structural points
Trigger points (structural, not random): game start (arrive Pink block), first boss meet, each faction sit-down (Empire of Sin), first gun buy (Rosa), first rob, mission accept/complete/fail, territory capture, worker building complete (short 3s), rival call intro.
Grammar: Establishing wide (both + street) → OTS speaker A → OTS speaker B (180° rule, eyeline match) → reaction close-up → two-shot resolution → dolly/pull-back to gameplay camera. Letterbox bars, subtitle name+line, skip prompt, input locked, camera/FOV restored exactly on end/skip, actors end at same marks whether watched or skipped.
Authoring: timeline as data (time, camera shot, actor clip, dialogue, audio cue) — one CutsceneDirector, scenes are JSON, not hard-coded timers. Boss sit-down variant: desk between, camera switches per dialogue choice, choices = trade / threaten / declare war with real faction-relation effects.
Keep short: 20–60s story, 5–10s structural. Never block shooting flow twice in a row.

### 3D. Rob / attack NPC (GTA stickup)
States: `WANDER → NOTICED (aimed at <14m, line-of-sight) → HANDS_UP (surrender clip, faces player, bark) → COMPLY (progress ring 2–3s, wallet/bag prop appears, drops loot) → FLEE (run, scream) ` OR `FIGHT (draw/shove, esp. faction members)` OR `CALL_COPS (phone to ear, wanted tick)`.
- Store/clerk variant: hands up → fill bag at till (synchronized clerk+till+bag clip) → bag on counter → cower/floor if shots fired. Hands stay up ~3.5s after aim leaves (GTA mod timing ref below).
- Loot: cash + faction currency/plushie if faction NPC (carrying it = war signal, per Pope), ammo sometimes. Wallet drops as pickup, not instant bank credit — player must grab it.
- Consequences: wanted stars/heat, faction relation drop, witnesses flee/call, robbed NPC remembers player briefly (won't re-rob same NPC for cooldown).
- Non-gun rob: melee threat / shove also triggers hands-up at lower success; attacking without rob = hit-react, flee/fight, heat.

## 4. REFERENCES — IMAGE / VISUAL (pull actual frames into Bible)
1. Warcraft III Peon — worker harvesting/building inside, burrow defense: https://wowpedia.fandom.com/wiki/Peon_(Warcraft_III)
2. Warcraft III Peasant — builds from outside, powerbuild, militia: https://wowpedia.fandom.com/wiki/Peasant_(Warcraft_III)
3. Gold/lumber carry animation transfer (carry prop = readable state; left/right arm): https://www.hiveworkshop.com/threads/how-to-add-gold-lumber-animations-to-any-mdx.336402/
4. Seeing like a Peon — chop tree → bundle to castle → +10 resources (loop diagram/photos): https://niche-canada.org/2025/12/03/seeing-like-a-peon-warcraft-and-perspective-in-forest-history/
5. Empire of Sin cinematic sit-down (behind desk vs facing it, camera switching): https://gamegeeksnews.com/empire-of-sin-enjoying-the-many-layers-of-an-american-gangster-cake-%e2%80%a2-eurogamer-net/
6. Empire of Sin sit-downs = voiced cutscene + dialogue tree, trade/war: https://rpgamer.com/review/empire-of-sin-review/
7. Mixamo-ready NPC pack — surrender/cower/carry-crate/mine/hammer clip list (138 clips): https://hadukis.itch.io/medieval-npc-animation-pack
8. Animated character clip set — pick-up/carry/hammer/chop timings, Mixamo bones, GLB: https://lowpolycrate.com/assets/animated-old-man-01?ref=next-pic-characters
9. Retarget any humanoid GLB, canonical bones, coverage gate: https://github.com/nirholas/three-ws-retarget
10. IK component — second hand on rifle grip, hand on door handle, foot on step: https://docs.reluspatial.com/api/components/
11. Cinematography shot vocabulary — establishing/two-shot/OTS/close-up, 180° rule: https://github.com/komogortev/three-dreams/blob/HEAD/docs/CINEMATOGRAPHY.md
12. Shot/reverse-shot flow — establishing 35mm → mirrored OTS 50mm, cut on line-done: https://www.dharmayuddha.com/docs/camera/reference/cinematic-shotflow

## 5. REFERENCES — VIDEO / SYSTEM (download gameplay clips into Bible, don't just link)
1. GTA V stickup — clerk hands up, fill bag, cower; anim dict `mp_am_hold_up`, hands-up 3.5s, floor 15s, 14m range: https://olds.ro/resources/code/10987-store-register-robbery-qbcore-scene-lua/
2. GTA rob NPC mod — aim → surrender hands-up → progress bar → loot → flee (video preview on page): https://forgemods.de/content/Gta5Script/6084/sg_rob_npc
3. GTA mugging mod — hands up, rob/sit/walk-closer control, wallet drop, cooperate/run/fight/call-cops roll: https://forgemods.de/content/Gta5Script/6413/smokeddrinks_mugging
4. GTA V store robbery gameplay — over-shoulder aim, clerk surrender, register empties: https://www.facebook.com/groups/1406521496426632/permalink/2412396509172454/
5. StarCraft SCV loop — mine minerals → return → counters rise, build barracks/depot (video): https://www.facebook.com/reel/1631694568191755/
6. StarCraft SCV constructing + harvesting, unit barks synced to action (video): https://www.facebook.com/reel/2609679179449969/
7. Warcraft III economy presentation — harvest state machines, carry mutually exclusive, deposit clears carry: https://saschb2b.github.io/open-work-work/games/warcraft-3/economy-and-unit-presentation/
8. Three.js SkeletonUtils retarget/retargetClip — Mixamo→VRM bone map, rest-pose inverse: https://discourse.threejs.org/t/fixing-skeletonutils-retarget-and-retargetclip-functions/65149/7
9. Retargeting reality check — IK rig + record, Blender/Mixamo cleanup, not loader magic: https://discourse.threejs.org/t/retargeting-animation-to-mixamo-rig/6172
10. Three.js cutscene director plan — timeline cameras/actors/dialogue/audio, crossfade wiring: https://github.com/grounded-play/hunker-bunker/blob/HEAD/docs/3d-cinematic-and-cutscene-system-plan.md
11. Skippable cutscene director — shots as data, input lock/hand-back, identical end pose watched vs skipped: https://gamecrew.ai/techniques/three/skippable-cutscene-director-shots
12. Empire of Sin review — sit-down atmosphere, boss character, stiff-anim warning (what NOT to ship): https://saveorquit.com/2020/12/07/review-empire-of-sin/

## 6. MAPPING TO PINK CLOUD (exact)
| Reference | Pink Cloud build |
|---|---|
| Peasant build-from-outside + powerbuild | Workers hammer scaffold corners; add worker = faster; kill worker = construction stalls |
| Peon build-from-inside / burrow | Faction HQ workers retreat inside safehouse to defend windows |
| Carry gold vs carry lumber clips | Carry cash-bundle vs plushie-crate vs scrap — prop+clip swap, readable at distance |
| SCV mine→return→counter | Harvest node → deposit at market/HQ → faction bank + player Soul Collection tick |
| GTA `mp_am_hold_up` hands/cower/bag | Civilian + clerk rob clips; bag-fill at Rosa/market till; cower on gunfire |
| Rob mod progress + flee/fight/call | Rob ring UI in phone-free HUD; outcome roll by NPC type/faction |
| Empire sit-down desk camera | Boss sit-down cutscene; dialogue choices change trade/war state |
| Mixamo canonical + retarget gate | One clip library for Rosa/Mira/Dev/Saya/Papa + workers + civilians; log missing clips |
| Two-hand IK (rifle grip) | Support hand locked to foregrip every gun, every character, incl. player third-person |
| Shot/reverse + 180° rule | All dialogue cutscenes; no camera crossing axis, eyelines match |
| Cutscene-as-data + skip settle | JSON timelines; skip = same end marks/pose, camera restored, input returned |

Clip library minimum (5 sets): **Worker:** idle, walk, carry-walk (crate/bundle/shoulder), pick-up, put-down, hammer, chop, kneel-repair, push-cart. **Gun:** idle-aim, walk-aim, shoot, reload, hit-react, death. **Civilian/rob:** wander, talk, hands-up, cower, kneel-surrender, flee-run, phone-call. **Boss/cutscene:** sit-idle, sit-talk, stand-talk gestures, point, arms-folded, laugh, angry. **Market/clerk:** stock-shelf high/low, hand-over bag, take payment, sweep, scan item.

## 7. PROOF (no proof = not done, Pope grade owed)
1. Screenshot: 3 different GLB bodies, same walk+carry clip, no T-pose, feet planted.
2. Screenshot/video: rifle two-hand grip close-up, support hand ON foregrip while walking+aiming.
3. Video 30s: worker full loop harvest→carry (prop visible)→deposit→bank tick→return.
4. Video: scaffold→4 stages→finished barracks, workers hammering, cost deducted per stage (HUD/log).
5. Screenshot: 2 workers on one building, progress faster than 1 (timed log).
6. Video: rob civilian aim→hands-up→ring→wallet drop→flee; second NPC fights, third calls cops.
7. Video: clerk rob bag-fill→cower on shot; hands-up hold after aim leaves.
8. Video: boss sit-down cutscene, OTS both ways, choice made, relation change shown; skip test ends same pose/camera.
9. Log: clip coverage per character (matched/total bones), missing-clip fallbacks, zero frozen NPCs in 5-min soak.
10. Perf: FPS + active mixer count with 30 workers/NPCs on screen; far NPCs IK-off.
Plus 6 state-log checks: worker deposit amount = faction bank delta; building stage cost = faction money delta; rob loot = wallet pickup amount; wanted/heat after rob; cutscene input locked→returned; militia workers return to harvest after defense.

## 8. DO NOT
- No T-pose/frozen fallback shipped silently; no gun parented to root; no one-hand rifle grip.
- No worker teleporting resources (must walk carry loop); no instant building pop-in without scaffold/workers/cost.
- No unskippable cutscene; no cutscene that leaves camera/input broken; no dialogue without shot grammar.
- No rob that is just a button giving money — hands-up, time, risk, witnesses, consequences required.
- No old-Warcraft look for Pink Cloud — Warcraft = loop logic only; look = modern city/AAA refs (other lanes).
