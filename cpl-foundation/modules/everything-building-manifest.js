// everything-building-manifest.js — Pope Dec 30 2026: ALL Everything
// Building stuff into CPL foundation. Every EB category mapped to a CPL
// home (void city / faction / phone app), with honest status:
//   wired      = already in CPL index/blueprint
//   merge      = built module/asset, goes in the one merge push
//   lazy       = catalogued here, GLB loads on demand (do NOT push GBs;
//                repo already ~1.94GB, Pages ~7min, pushes cancel builds)
//   rejected   = Pope graded no, never wire as-is
// Phone app "Everything" lists this manifest; tap = teleport to its home.

export const EVERYTHING_IN_CPL = [
  // --- already wired ---
  { item:'Blueprint 25 modules (factions/economy/minions/territory/gunfx/audio/characters/phone/creator)', eb:'blueprint', home:'New City (313,179) Teal Kings', status:'wired', path:'modules/blueprint-all.js' },
  { item:'Exact Pink Cloud street/houses/theater/Papa', eb:'pink', home:'CPL middle, next to library', status:'wired', path:'modules/pink-enterable.js + pink-exact.js' },
  { item:'CPL library pyramid/books/planets', eb:'cpl-map', home:'CPL middle', status:'wired', path:'inline (cpl-library.js swap owed)' },
  { item:'Billboards product pictures / void cities / ships', eb:'world', home:'CPL + void', status:'wired', path:'modules/billboards-void-ships.js' },
  { item:'God mode fly/dpad/place', eb:'creator', home:'phone + pad', status:'wired', path:'modules/god-mode.js' },
  { item:'Rifles AK/M4/HK416/SVD (Pope: pretty good)', eb:'guns-wave2', home:'foundation rack', status:'wired', path:'modules/rifles.js + assets/rifles/' },
  { item:'Archer bow/arrow/quiver GLBs', eb:'rigs', home:'foundation', status:'wired', path:'modules/archer-bow.js + assets/archer/' },
  { item:'Mechanics street factions/territory/economy/minions (pauses + HUD hides inside blueprint void city)', eb:'mechanisms', home:'Market Row / War Row', status:'wired', path:'modules/mechanics-street.js' },
  { item:'Sky/planets v3+v4 pulse/texture', eb:'sky', home:'CPL sky, positions moved 0', status:'wired', path:'inline sky-planets v3/v4' },
  { item:'Sky v5-v13 WIRED additive on V3+V4: domes/horizon, planet surface, clouds, aurora, meteors, comet, moonlets, night lights, ring detail (positions moved 0, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v5-v13.js + modules/sky/ 9 exact' },
  { item:'Sky v14 polar aurora ovals + v15 planet/cloud-box lightning WIRED additive on V3-V13 (exact byte-copies, positions moved 0, tests pass, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v14-v15.js + modules/sky/ 2 exact' },
  { item:'Sky v16 banded jet-stream drift + great storm oval WIRED additive on V3-V15 (exact byte-copy, positions moved 0, tests pass, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v16.js + modules/sky/sky-planets-v16.js' },
  { item:'Sky v17 polar cyclone clusters (8N ditetragonal + 5S pentagon + central eyes) + Saturn hexagon standing-wave jet WIRED additive on V3-V16 (exact byte-copy, positions moved 0, tests pass, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v17.js + modules/sky/sky-planets-v17.js' },
  { item:'Sky v18 equatorial super-rotation + ammonia cirrus WIRED additive on V3-V17 (Gaussian drift laps bands, 9 arrow plumes, northern clearings; exact byte-copy, positions moved 0, tests pass, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v18.js + modules/sky/sky-planets-v18.js (exact)' },
  { item:'Sky v19 limb haze + detached stratospheric haze banding BUILT additive on V3-V18 (fresnel rim 1.020R + detached 1.045R, terminator reddening, north-stronger polar haze, positions moved 0, tests pass, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v19.js + modules/sky/sky-planets-v19.js' },
  { item:'Sky v20 cloud-box silver lining + crepuscular rays WIRED additive on V3-V19 (dual-lobe Henyey-Greenstein g0.75/-0.2 rim shell 1.035R on cloud lobes cap40, Beer-powder + iridescence fringe, 5 strictly parallel down-sun shafts under 12 largest lobes, exact byte-copy, positions moved 0, tests pass, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v20.js + modules/sky/sky-planets-v20.js' },
  { item:'Sky v21 planet ring shadow on disc + cloud-box self-shadow underside WIRED additive on V3-V20 (analytic ring-plane intersection shell 1.006R on ringed planets cap12, V13 exact tilt/density, Cassini bright lane, penumbra taps; cloud underside 1.028R cap40 chord-thickness transmission 1/(1+0.13tau), blue-grey floor never black, positions moved 0, tests pass, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v21.js + modules/sky/sky-planets-v21.js' },
  { item:'Sky v22 planet ringshine on night side + cloud-box ground shadow WIRED additive on V3-V21 (ringshine shell 1.004R ringed planets cap12, equator minimum, sunlit hemisphere reflected / far hemisphere transmitted 0.22, equinox zero, V13 exact tilt; ground blob cap40 largest lobes, down-sun offset through parent group chain to ground y0.07, blue-enriched never black, penumbra softness by height, positions moved 0, tests pass, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v22.js + modules/sky/sky-planets-v22.js' },
  { item:'Sky v23 Saturnshine on rings + cloud-box shadow on lower deck WIRED additive on V3-V22 (additive ring overlay 1.35R-2.35R ringed planets cap12, sunward-bright planetshine, equinox contrast, density-mirrored Cassini dark, solid-angle inner falloff, F-ring forward scatter, V13 exact tilt; deck blob cap40 paired caster->lower receiver lobe only where down-sun tube lands on receiver top, slate never black, positions moved 0, tests pass, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v23.js + modules/sky/sky-planets-v23.js' },
  { item:'Sky v24 B-ring spokes + cloud-box low-sun shadow elongation WIRED additive on V3-V23 (spoke overlay 1.55R-1.93R outer B only ringed planets cap12, sync-orbit 1.86R peak, equinox season gate, morning-ansa bias, Gaussian wedges corotating with lifecycle fade, dark backscatter/bright forward scatter, V13 exact tilt; elongated penumbra halo cap24 largest lobes, major axis down-sun stretch by sun elevation+oblateness, alpha diluted 1/sqrt(stretch) blue-enriched never black, positions moved 0, tests pass, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v24.js + modules/sky/sky-planets-v24.js' },
  { item:'Sky v25 ring opposition surge + cloud-box golden-hour shadow colour WIRED additive on V3-V24 (Hapke SHOE broad + CBOE narrow spike surge disc 1.35R-2.35R ringed planets cap12, per-fragment phase angle, density-mirrored Cassini/Encke dark, V13 exact tilt; golden wash cap24 largest lobes under V24 halo, Kasten-Young air mass + Rayleigh beam warmth, blue-violet skylight core + amber sunward fringe, positions moved 0, tests pass, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v25.js + modules/sky/sky-planets-v25.js' },
  { item:'Sky v26 ring self-gravity wake azimuthal asymmetry + cloud-box wet-ground shadow sheen WIRED additive on V3-V25 (m=2 quadrupole wake disc 1.35R-2.35R ringed planets cap12, minima 69/249deg, A 25% / B 5-1% / C 0.5%, 21deg canted corduroy, V13 exact tilt; wet sheen cap24 largest lobes over shadow layers, water Fresnel F0 0.0204 Schlick grazing mirror, positions moved 0, tests pass, Pope grade owed)', eb:'sky', home:'CPL sky additive', status:'wired', path:'modules/sky-v26.js + modules/sky/sky-planets-v26.js' },
  { item:'Live marker/presence streaming to Betty', eb:'creator', home:'phone chip', status:'wired', path:'POPE LIVE LINK + pink-cloud-city worker' },
  // --- merge push (built this session / child-card lane) ---
  { item:'Clean screen: mousepad+FIRE only, all else exact blueprint phone + Teleport towns/cities', eb:'phone', home:'screen + phone', status:'wired', path:'modules/clean-screen-phone.js' },
  { item:'Each faction/gang own void city/color/outfit (Pink/Receipts/Teal/Police/222 Facets)', eb:'factions', home:'Soul Home/Arena Core/New City/Neon Citadel/Soul Arena', status:'wired', path:'modules/faction-void-cities.js' },
  { item:'Archers + magicians good GLBs animated (Mage/Archer/Skeleton Mage/Skeleton Archer)', eb:'rigs-typed', home:'faction void cities', status:'wired', path:'modules/archers-magicians.js + assets/heroes/' },
  { item:'Surgeon grafts: void pads, bloom/IBL, orbit, colliders, roads-Pink seam, plots', eb:'surgeon', home:'CPL foundation', status:'wired', path:'index.html (pushed dbb0255f, Pages flip pending)' },
  { item:'Voice barks papa/soldier/character + gun sounds', eb:'soundboard', home:'blueprint audio', status:'wired', path:'cpl-foundation/sounds/ 20 mp3 beside index' },
  // --- lazy catalog (in EB, load on demand, never bulk-push) ---
  { item:'84 typed rigs WIRED roster in phone (5 packs, weapon/socket/verified clips, all CC0; GLB bodies lazy)', eb:'rigs-typed', home:'phone Rigs 84 app + faction cities', status:'wired', path:'modules/rigs-roster-phone.js + modules/rigs-roster-data.json' },
  { item:'GLB board WIRED in phone: 325 GLBs singly labeled from real game-tree scan (EB 2,538 claim not reproduced), search/category/pick + where-it-goes, bodies lazy', eb:'glb-board', home:'phone GLB Board app', status:'wired', path:'modules/glb-board-phone.js + modules/glb-board-data.json' },
  { item:'11 hero guns + gun store SOUL & STEEL exact running in phone (buy/equip/ammo; GLBs lazy)', eb:'guns', home:'phone Gun Store app', status:'wired', path:'modules/gun-store-phone.js + modules/gun-store-exact.js' },
  { item:'Wave-2 heavy AA12/Barrett/Minigun/RPG + SMGs Uzi/P90/MP7/Thompson WIRED in phone (exact catalog buy/equip/ammo, pistols excluded, GLBs lazy)', eb:'guns-wave2', home:'phone Wave-2 Guns app', status:'wired', path:'modules/guns-wave2-phone.js + modules/guns-wave2-data.json' },
  { item:'Clothes redo WIRED in phone Wardrobe: 4 sculpted outfits, 5 refs/piece, 20 points each, wearing renders main-8, Pope grade owed (GLB bodies lazy)', eb:'clothes', home:'phone Wardrobe app + Market Row', status:'wired', path:'modules/clothes-wardrobe-phone.js + modules/clothes-wardrobe-data.json' },
  { item:'Jewelry hero WIRED in phone Ice Box: 8 sculpted pieces, 5 refs each shown, 20 points, 5 wrong/5 fixes, worn main-8, Pope grade owed (GLB lazy)', eb:'jewelry', home:'phone Ice Box app + Market Row jewelry', status:'wired', path:'modules/jewelry-icebox-phone.js + modules/jewelry-icebox-data.json' },
  { item:'Market Row WIRED in-world south of Pink: 5 reference-built stores (5 refs each) walk-in + exact shelves/catalogs/robbery 460 slots in phone Market app, supply cargo rob risk, Pope grade owed', eb:'market', home:'Market Row z=49 + phone Market app', status:'wired', path:'modules/market-row.js + modules/market-stores-redo.js + modules/market/ 6 exact' },
  { item:'Cars exact drive+garage running, fleet 5 on CPL roads clear of Pink, garage buy in phone, traffic exact LIVE on East Boulevard x=56 via CPL-road adapter (10 faction/civilian cars, stop/honk/bark; 35 CC0 GLBs lazy)', eb:'cars', home:'CPL streets + phone Cars app', status:'wired', path:'modules/cars-foundation.js + modules/cars/ 3 exact' },
  { item:'Story 24 missions in phone + Mission 1 playable (exact first-mission.js)', eb:'story', home:'phone Missions app', status:'wired', path:'modules/story-missions-phone.js + modules/story-first-mission.js' },
  { item:'Soul Notes 203 exact in phone (136 core + 67 market; Gemini 6 to merge)', eb:'soul-notes', home:'phone Soul Notes app', status:'wired', path:'modules/soul-notes-phone.js + modules/soul-notes-data.json' },
  { item:'Soundboard 20 real pads (voices/guns/world, siren loop, stop-all)', eb:'soundboard', home:'phone Soundboard app', status:'wired', path:'modules/soundboard-phone.js + sounds/ 20 mp3' },
  { item:'Soul Studio WIRED in phone: exact creator.js recipes on 1,894 exploded pieces, main 8, 7 slots, randomize/share code (piece bodies lazy)', eb:'creator', home:'phone Soul Studio app', status:'wired', path:'modules/soul-studio-phone.js + modules/creator-exact.js + modules/soul-studio-data.json' },
  { item:'Avatar pick 10 WIRED in phone: real pictures 8 of 10 shown (#01/#06 never generated, labeled), tap pick or reject-all, Pope grade owed (Pope: does not like them)', eb:'avatar', home:'phone Avatar 10 app', status:'wired', path:'modules/avatar-picker-phone.js + assets/avatar/ 8 webp' },
  { item:'222 Facets gang 6 facets/colorways, banners at Soul Arena (bodies lazy GLB)', eb:'gang', home:'Soul Arena', status:'wired', path:'modules/facets222-home.js + modules/gang-222.js (exact gang.js)' },
  { item:'Eye brains 24 exact running (loop/kill-chain loot+heat+bark/faction economy, phone Eye app live audit)', eb:'eye', home:'foundation loop + phone Eye app', status:'wired', path:'modules/eye-brains.js + modules/eye/ 24 exact' },
  { item:'Mechanisms 6 exact running (shooting/save/bapple/crosshair in phone; movement+perf loaded, no double-drive)', eb:'mechanisms', home:'phone Mechanisms app', status:'wired', path:'modules/mechanisms-phone.js + modules/mechanisms/ 6 exact' },
  { item:'CPL map WIRED in phone: 110 scanned verdict pieces (manifest 204 claim not reproduced; 40 KEEP/13 KEEP-SWIPED/51 STRIP/6 Pope-call), want/don\'t-want filters + tap records Pope pick, CPL locked untouched', eb:'cpl-map', home:'phone CPL Map app', status:'wired', path:'modules/cpl-map-phone.js + modules/cpl-map-data.json' },
  { item:'Larry June radio WIRED in phone: 8 exact verified tracks (Six Hustles, Carry On + 6), official Spotify embed unaltered, prototype/non-commercial labeled, sync+master license owed for commercial', eb:'radio', home:'phone Radio app', status:'wired', path:'modules/radio-phone.js + modules/radio-tracks.json (exact)' },
  { item:'Gloria Tier B space/study/email (NOT sent, Ms GCP gate)', eb:'gloria', home:'phone only, never game world', status:'lazy', path:'campaign/gloria-tier-b/' },
  // --- rejected, do not wire ---
  { item:'Pistols wave-2 (Pope: dirt trash)', eb:'guns-wave2', home:'none', status:'rejected', path:'guns-wave2 pistols' },
  { item:'Market stores redo (Pope thumbs down)', eb:'market', home:'none until redo sculpt', status:'rejected', path:'market/stores-redo/' },
  { item:'Old clothes horrible / generic people', eb:'clothes', home:'none, replaced by redo', status:'rejected', path:'market/clothes old' },
];

export function everythingByStatus(status){
  return EVERYTHING_IN_CPL.filter(e=>e.status===status);
}
export function installEverythingManifest(THREE, scene, opts={}){
  // Phone-list data only; no scene objects, no bulk GLB loading.
  return { items:EVERYTHING_IN_CPL,
           counts:Object.fromEntries(['wired','merge','lazy','rejected']
             .map(s=>[s,everythingByStatus(s).length])) };
}
