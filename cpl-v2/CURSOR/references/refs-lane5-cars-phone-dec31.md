# Lane 5 References — Cars / Phone / UI — Pink Cloud (Dec 31, 2026)

**Counts (top):** 40 image references searched (8 queries × 5 kept each, listed below) + 20 web/video references (7 GTA interior, 7 phone lock/home, 6 HUD/minimap/wanted). No Bible edit made — this is the reference lane file only, for Atlas/Betty to fold in.

## 1. Pope's words (as graded Dec 31)
- Driving/shooting from car is pretty good, but he wants **real cars, better cars, and inside-car view**.
- **Phone lock screen not real / does not work.** Cell phone UI still pretty bad; somebody must be on the cell phone.
- **UI looked exactly the same / nothing changed; UI sucks.** Load/interaction need study.
- Gun store must be in cell phone to buy guns/ammo; factions/bosses call/text to trade; Soul Collection app shows plushie counts.
- Screen-clear law stands: move pad + FIRE only on screen, everything else inside the in-game phone. Zoom/scroll-out perfect — do not change.

## 2. Betty revision / optimized version
> Make the car a place, not a vehicle skin: entering a real-proportioned car gives a true interior camera — dash, wheel in both hands, mirrors that show the street, working speedo — toggleable with the chase cam Pope already likes. Make the phone a real phone: it wakes to a lock screen (time/date, stacked notifications from Rosa/Mira/Dev/factions, flashlight/camera, swipe-up to unlock), then a home screen (status bar, wallpaper, app grid, dock, badges) where Gun Store, Soul Collection, Contacts, Messages, Calls, Map, Bank actually open. Strip the HUD to GTA-clean: minimap bottom-left with health/armor under it, cash + wanted stars + weapon/ammo top-right, nothing else persistent — every other pop-up lives in the phone.

## 3. Betty expansion (deep)
**Cars/interior:** 3 camera states only — chase (existing, graded pretty good, keep), hood, interior. Interior = seated eye height ~1.15m, FOV 62–68, dash occupies bottom 22–28% of frame, wheel bottom-center-left, A-pillars frame edges, rearview + side mirrors render real (low-res render targets, 256px, update every 2nd frame), hands on wheel 9-and-3 turning with steer input, speedo/tach needles driven by actual velocity/RPM, indicator stalks, radio screen showing station, passenger looks at player when camera turns (GTA V behavior). Car classes share 4 interior shells (sedan, SUV/truck, sports, lowrider/old) re-skinned per faction color — real proportion: wheelbase/length/height from real GLB, never stretched. Drive-by shooting from interior: lean-out window state, gun arm out, crosshair center. Damage: cracked windshield decal stages, smoke from hood visible over dash.

**Phone:** Physical object first — raised in hand bottom-right (GTA iFruit style), screen is a live DOM/canvas texture, tilt/glare. States: OFF (black glass, reflection) → LOCK (wallpaper Pink Cloud, big clock, date, carrier "222", signal/wifi/battery status bar, notification stack — Count/Stack/List like iOS, flashlight + camera circles, home bar, swipe-up / click unlock, Face-ID padlock icon animates open) → HOME (same wallpaper blurred, 4×5 app grid + 4-app dock, page dots, badges: Messages 3, Soul Collection count, Gun Store ammo deal) → APP (full-screen app, status bar stays, home bar swipe returns). Notifications arrive as lock-screen cards AND banner peek while playing (top of phone, not screen center): faction trade offers, Rosa gun-store restock, mission hits. Incoming call = full lock-screen call UI (avatar, name, decline/accept circles), ringtone + vibration buzz. Battery drains slowly, charges in car — small reason to use interior. Time on phone = in-game clock, synced to sky.

**HUD/UI clean:** One typeface, one accent (pink #ff5da2 on near-black glass panels, 70% opacity, 12px radius, thin 1px border). Persistent = minimap (bottom-left, circular or rounded-rect, north-up or heading-up toggle, blips: mission gold, faction colors, cops blue/red flashing, safe Pink house), health/armor bars fused under minimap, top-right stack only when relevant (cash counts up/down animated, wanted stars 0–5 blink while searched / grey while cooling — Cyberpunk GTA-mod behavior, weapon icon + ammo). Context prompt = single pill bottom-center ("E — Enter car", "F — Talk to Rosa"), fades in 120ms. Objective = one line top-left under nothing else, auto-hides after 6s, recall in phone. No child cards, no debug, no toasts stacking center-screen — toasts go to phone notifications. Damage = red vignette edge only. WASTED/BUSTED full-screen cards. Settings for HUD scale/opacity/minimap shape in phone Settings app.

## 4. Searched references — images (40)

### A. GTA V first-person car interior (5)
1. https://cs3.gtaall.com/screenshots/4dc09/2016-01/original/dcbf4c330a2ddce5f237a97e2761e43cf854828c/316577-GTA5-2016-01-15-12-17-22-33.jpg — hands on wheel, speedo ~30mph, rearview mirror live. Page: https://www.gtaall.com/gta-5/cars/73010-mercedes-benz-s600-v11.html
2. https://cs4.gtaall.com/screenshots/4dc09/2016-01/original/1ea306be4d6c59f5faab786383fa0d09fcde5e30/316225-GTA5-2016-01-12-18-15-24-44.jpg — cluster + center console screen, quattro dash. Page: https://www.gtaall.com/gta-5/cars/72936-audi-a8-v12.html
3. https://cs1.gtaall.com/screenshots/4dc09/2018-09/original/1632c954f71df25a41e5a678cc531098b2a671d3/692203-GTA5-2018-09-26-12-16-25-07.jpg — interior driving. Page: https://www.gtaall.com/gta-5/scripts/107110-vehicle-maintenance-12.html
4. https://i.playground.ru/i/pix/2267449/image.jpg — GTA V interior. Page: https://pix.playground.ru/gta_5/2267449/
5. https://cs2.gtaall.com/screenshots/4dc09/2016-03/original/271395a3a0975813f8ef5c4ac266a507e0720a96/324193-GTA5-2016-03-09-12-53-25-18.jpg — Ford Taurus interior. Page: https://www.gtaall.com/gta-5/cars/73976-ford-taurus.html

### B. Real car interior driver POV (5)
6. https://cdn.prod.website-files.com/6a992d996b6b9fca535698a3/6a994f049c7aac71c2ec17f1_driver-pov.jpg
7. https://www.automobilista.it/_next/image/?url=https%3A%2F%2Fbackoffice.automobilista.it%2Fwp-content%2Fuploads%2F2026%2F05%2Fcosa-significano-i-km-indicati-sul-verbale-di-revisione-auto.png&w=2048&q=90
8. https://carstudiowebpage.s3.us-east-1.amazonaws.com/blog-images/02d4ad41-4da0-4901-9bab-38fa91995c1d/1759306545115-91.webp
9. https://constructionmanagement.co.uk/wp-content/uploads/2020/04/driverless1-800x400-1.jpg
10. https://web-actu.fr/wp-content/uploads/2025/07/Preparer-votre-voiture-pour-des-vacances-reussies-conseils-pratiques-2-1024x585.png

### C. iPhone lock screen (5)
11. https://www.iphonelife.com/sites/iphonelife.com/files/styles/2023_iphone14pro_642_2x/public/img_6225.png — flashlight/camera circles. Page: https://www.iphonelife.com/blog/31961/tip-day-how-quickly-turn-your-iphones-flashlight-lock-screen
12. https://www.iphonelife.com/sites/iphonelife.com/files/styles/2023_iphone14pro_642_2x/public/img_2620.png
13. https://wmstatic.global.ssl.fastly.net/ml/7190521-f-d445f094-f246-4e98-948d-c6cc68b140ac.png?width=422&height=916 — time/date over wallpaper
14. https://i.pinimg.com/736x/51/dd/a9/51dda9392d530474cd82bd2f3586b4a8.jpg
15. https://wmstatic.global.ssl.fastly.net/ml/120626-f-498f8503-4d23-41ef-8951-7ae7c12406a5.png?width=530&height=1148 — 10:00 Fri 5 Dec lock

### D. iPhone home screen (5)
16. https://www.iclarified.com/images/tutorials/84981/412982/412982-640.jpg — widgets. Page: https://www.iclarified.com/84981/how-to-add-widgets-on-iphone-video
17. https://eu-images.contentstack.com/v3/assets/bltb5d92757ac1ee045/bltda379810e53322a5/672370cf02b878516b77daf4/e5486dcf4a91009eb02814bd2abc9c42.png — grid+widgets+dock
18. https://mcshark.at/--html/21573396/iphoneair-upgrader_html-landingpage_20260601/img/large/Long_Smart_1.png
19. https://cdn.sp-selfservice.com/ml/250626-f-c31713ec-b855-4b29-a347-2ad65f7c917e.png?width=1400&height=1400
20. (signed simulator URL returned, expires — do not ship; use 16–19) saltbucket iPhone 16 Pro home screen

### E. Android lock/notifications (5)
21. https://www.mobileindustryreview.com/content/images/wordpress/media/Android-Lollipop-Lock-Screen.png
22. https://i.pinimg.com/736x/4c/64/1e/4c641e7015e8d0f4bddd507b859a9812.jpg — notification stack side-by-side
23. https://git.hackerdude.tech/WristCom/android_frameworks_base/raw/commit/1946978c5341fe06db287a4535769ea12e6b6745/docs/html/preview/images/notifications/LockScreen.png
24. https://assets.newatlas.com/dims4/default/8b316c0/2147483647/strip/false/crop/1536x2048+0+0/resize/1080x1440!/quality/90/?url=https%3A%2F%2Fnewatlas-brightspot.s3.ap-southeast-2.amazonaws.com%2Farchive%2Flollipop-review-15.png
25. https://www.vpnanswers.com/wp-content/uploads/2015/03/lollipop-lock-screen.jpg

### F. GTA HUD / minimap / wanted (5)
26. https://scripts.zloma.dev/_next/image?url=%2Fimages%2Fblog%2Ffivem-hud-guide-2026.webp&w=1080&q=75 — FiveM night HUD, first-person driving
27. https://cdn140.picsart.com/301829024174211.png — circular minimap + weapon + money
28. https://mir-s3-cdn-cf.behance.net/project_modules/1400/51fc34168725863.643fb43bb26ec.png — FiveM HUD UI design. Page: https://www.behance.net/gallery/168725863/GTA-V-FiveM-HUD-UI-Design
29. https://c0.klipartz.com/pngpicture/57/58/gratis-png-grand-theft-auto-vs-grand-theft-auto-san-andreas-grand-theft-auto-iv-el-gran-robo-perdido-y-condenado-vice-city-grand-theft-auto-thumbnail.png
30. https://leonardo.osnova.io/07e2046b-31da-b3ed-dc95-66b4c9b37513/-/scale_crop/592x/-/format/webp/

### G. Cyberpunk 2077 HUD (5)
31. https://i.pinimg.com/originals/4d/fc/bb/4dfcbbbb3e6772aeadc60f78ad7ea43f.png
32. https://mir-s3-cdn-cf.behance.net/project_modules/1400/5f6e59114908415.60445e37e6818.png
33. https://cdn-images-1.medium.com/max/1600/1*XNRag4SskWHtuCd0kJv2pg.png — HUD UX analysis. Page: https://prototypr.io/post/a-ux-analysis-of-cyberpunk-2077s-hud
34. https://cdn-images-1.medium.com/max/1600/1*9e3_3Ey1OwrSAyHbnchmgg.png
35. https://cdn-images-1.medium.com/max/800/1*DsPvLcca08CpNhGcX7WnOg.png — minimap close

### H. GTA in-game phone (5)
36. https://static1.srcdn.com/wordpress/wp-content/uploads/2022/03/gta-phone-2.jpg — iFruit in hand first-person
37. https://static0.makeuseofimages.com/wordpress/wp-content/uploads/wm/2026/06/dlaa-gta-5.jpg?q=49&fit=contain&w=2100&h=1400&dpr=2 — green case, hand holding
38. https://nfapi.noobfeed.com/storage/media/75052/gta-6-phone-apps-4.jpg — GTA 6 phone apps. Page: https://www.noobfeed.com/articles/gta-6-in-game-apps-explained
39. https://i.postimg.cc/7YJ8Kxbb/182adfbb37272-e6ff224cd88c8b250107432ce9436ba7c5471a99-672-message-425158683981191-1660776109301.jpg — iFruit Contacts grid, tattooed arm, fingertip tap
40. https://cs4.gtaall.eu/screenshots/d4861/2020-12/original/ec58cae1bdeccabf5c40d144469efb774a047ca6/854535-2.jpg

## 5. Searched references — video / web (20)
**Car interior:** GTA Wiki First-Person View (cockpit, dynamic gauges, passenger looks back) https://gta.fandom.com/wiki/First-Person_View · Redmond Pie 7-min first-person footage https://www.redmondpie.com/heres-seven-minutes-of-insane-gta-5-first-person-view-footage-video/amp/ · RedlineArchive Albany Alpha POV drive https://www.redlinearchive.com/clip/f7c6ade0-93f8-412a-bc01-cfb926f8c17a · Instagram GTA BMW interior reel https://www.instagram.com/reel/DTNPSpME5Dr/ · sim-rig GTA interior https://www.instagram.com/reel/DJOnT-szptd/ · FB first-person highway HUD (minimap lower-left, cash upper-right, location text) https://www.facebook.com/groups/615151805280906/permalink/27875092015526850/ · FB red-interior first-person https://www.facebook.com/groups/780187687390410/permalink/1505977341478104/
**Phone:** Apple Support settings/lock https://support.apple.com/en-az/guide/iphone/iph079e1fe9d/ios · clean lock/home guide https://howtos.video/how-to/customize-your-iphone-lock-screen-and-home-screen-for-a-clean-minimal-look · iOS lock/home customize https://howtos.video/how-to/customize-your-iphone-lock-screen-and-home-screen-ios-27 · notification Count/Stack/List reel https://www.facebook.com/reel/1394130810450630/ · notification display/privacy reel https://www.facebook.com/reel/1637885411282020/ · iOS 16 lock/widgets/home/notifications video https://www.youtube.com/watch?v=E_4mj94xDYE&list=PLYkXA3CW1ktSIPgIRGJR_BhTGJ6KJ6tag&index=63 · iOS 18 setup summary https://briefread.com/en/summary/ill-never-use-my-iphone-the
**HUD/wanted:** Cyberpunk GTA-style wanted HUD mod (borderless minimap bottom-left, GPS panel, 5 stars top-right blink searching/grey cooling, weapon/ammo under stars, vehicle panel 5s) https://www.nexusmods.com/cyberpunk2077/mods/35473 · TweakTown coverage https://www.tweaktown.com/news/114218/cyberpunk-2077-mods-add-gta-style-fuel-system-and-wanted-level-hud-to-night-city/index.html · HotHardware coverage https://hothardware.com/news/cyberpunk-2077-modders-gta-6 · browser GTA HUD spec (circular minimap, health/armor, cash, weapon, stars top-right) https://github.com/mangolinsilveirarenan-create/PlayGround/issues/1 · Harbor Heat DOM HUD (objective, stars search pulse, minimap, speedo, prompts, toasts) https://github.com/jshsinaga/harbor-heat · Solmar Heat HUD https://github.com/Risa19/makefun-gta6

## 6. Mapping to Pink Cloud — proof spec (build/check list)
| Reference element | Pink Cloud build | Proof Pope can grade |
|---|---|---|
| GTA interior imgs 1–5, wiki dynamic gauges | Interior cam state (C key cycles chase/hood/interior), 4 dash shells, live needles, mirrors | Screenshot from driver seat, speedo moves at speed, mirror shows street behind |
| Real POV imgs 6–10 | Dash 22–28% frame, A-pillars, wheel 9-and-3 hands turn with steer | Hands rotate ±120° with A/D, no leg/wheel clip |
| Drive-by (Pope: shooting from car pretty good — keep) | Interior lean-out + chase drive-by both work, same ammo pool | Fire from interior, casings, ammo drops |
| iPhone lock imgs 11–15, Count/Stack/List videos | Lock state: clock/date/carrier 222/status, stacked faction/Rosa notifications, flashlight/camera, swipe-up unlock, padlock anim | Open phone → lock first, tap notification → app, swipe unlocks |
| Home imgs 16–20 | 4×5 grid + dock, badges, page dots, blurred wallpaper pair | Gun Store/Soul Collection/Contacts/Messages/Map/Bank all open from grid |
| GTA phone imgs 36–40 | Phone in hand bottom-right, fingertip tap anim, status time/day | Phone raised in-world, not a flat overlay card |
| Incoming call (faction trade, Pope Dec 31) | Full lock-screen call UI, accept/decline, Cloudflare NPC voice/text | Rosa calls, accept → talk/trade; decline → voicemail text |
| GTA HUD imgs 26–30 + FB highway clip | Minimap bottom-left, cash/stars/weapon top-right, location text bottom-right fading | Clean frame screenshot: only minimap + top-right stack persistent |
| Cyberpunk mod HUD (Nexus) | Stars blink searching / grey cooling, GPS turn panel last 100m, vehicle name panel 5s on enter | Commit crime → stars; hide → blink → grey → clear |
| Harbor Heat DOM HUD | Single context pill, objective auto-hide, WASTED/BUSTED, HUD scale setting in phone | No center toasts; prompts one at a time |
| Screen-clear + zoom law | Move pad + FIRE only (touch), zoom untouched, all pop-ups in phone | Pope zooms — identical feel; no child cards |

**Reject list:** flat phone rectangle with app names as text rows; lock screen that's just a clock label; interior = chase cam moved inside a hollow shell; minimap as static picture; wanted as text counter; any HUD element center-screen persistent.
