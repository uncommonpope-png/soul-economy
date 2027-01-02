# Empire Mapping — What CPL Foundation Is Missing
### Pope confirmed Dec 31, 2026 ~1:47 AM CST: the Xbox game is Empire of Sin (Romero Games / Paradox, 1920s Chicago)
### Research mapping for Betty/Pope + paste-ready section for Claude in Antigravity

**Rule:** mechanics only. No copied names, characters, art, text, logos or trademarks in our game. Every system below gets a Betty Plush / Soul Economy name and our own world: Pink Cloud, Market Row, War Row, Cosmic Pyramid Library, main eight, 24 faction void cities, souls/plushies as the precious resource.

**Companion file:** `ecosystem-30-phase-claude-prompt.md` (30 phases). This file is the missing-systems map that feeds it. Betty's team separately fixes phone buttons, one wallet, walk/fly everywhere, guns/shooting/sounds, cars, desktop controls. Ecosystem/diplomacy/business layer = Claude/Gemini lane. Zoom/scroll camera is perfect — untouched.

---

## 1. What that game actually is (researched)

A real-time-with-pause empire-management strategy RPG. You pick 1 of 14 bosses, start with a safehouse + first rackets in one neighborhood, and expand across up to 10 neighborhoods / 100+ buildings against rival factions (3–14). Core loop: **produce → supply → sell → earn → upgrade/recruit → negotiate or fight → take turf → repeat at bigger scale.** Victory in the original is eliminating all rival bosses (notoriety rises as you grow; biggest boost from wiping a faction). Combat, when it triggers, switches to turn-based tactical: 2 action points per character, cover, hit percentages, overwatch, boss special abilities, police arriving if fights drag. Management runs in real time (about a game-day per ~12 seconds) through ledgers.

Sources: https://en.wikipedia.org/wiki/Empire_of_Sin_(video_game) · https://primagames.com/gaming/empire-of-sin-notoriety-diplomacy-bribery-guide · https://www.game-over.com/content/2020/12/empire-of-sin/ · https://geekdad.com/2021/01/take-control-of-1920s-chicago-in-empire-of-sin/ · https://rpgamer.com/review/empire-of-sin-review/

## 2. The map at a glance

| Their system | Betty Plush equivalent | Exists now? | Missing piece |
|---|---|---|---|
| 14 bosses, traits, special ability, bonuses | Main eight as heroes/bosses + faction leaders of 24 void cities; player picks one of main eight | Partial: character pick, main eight bodies | Traits, passive bonuses, signature ability, leveling, personal storyline |
| Safehouse (HQ, heal, hub; lose all = faction falls) | Pink Cloud house / faction HQ house in each void city | Partial: Pink safe-ish block, houses 240–254 | Enterable HQ, heal/recruit/ledger inside, capture-the-HQ win/lose rule |
| Brewery (produces supply, quality tiers swill→whiskey) | Plushie factory / soul-stuff works (manufacturing room) | Missing as system: manufacturing exists as place/theme | Production rate, quality tiers (entry→flagship), stockpile, workers |
| Speakeasy (sells supply, main income) | Market Row stall / plushie shop | Partial: Market Row, shoppers, market ledger in phone | Staffed clerk, stock, price, customers who buy, till you can rob/collect |
| Casino (high profit, variance, winner payout risk) | Soul Casino / 222 games hall | Missing | Gamble income, payout events, security/heat |
| Brothel (income without supply) | VIP lounge / theater (adult, tasteful, 18+ brand) | Partial: pink theater, movies | Ticket/VIP income, staff, reputation effect |
| Hotel (brings citizens/traffic to neighborhood) | Houses/apartments that house souls | Partial: houses, residents | Population → foot traffic → customers for nearby businesses |
| Racket upgrades: security, deflection, ambiance, word of mouth | Same four, renamed: Guards, Cover (anti-raid), Shine, Buzz | Missing | Per-building 1–5 ratings, upgrade cost/time, visible effect |
| Alcohol supply chain + neighborhood taste/quality match | Plushie/soul-stuff supply + district taste (which collection sells where) | Missing: 6+ money pools, no stock | Supply lines, quality tiers, district demand, shortages |
| Districts/neighborhoods, prosperity, character | Pink, Market, War Row, Library + 24 void cities, each with prosperity/mood | Partial: places + faction colors/outfits | Prosperity stat that rises/falls with crime, ownership, traffic |
| Vacant / thug / rival buildings: buy, clear, take over, smash, raze | Empty shops, neutral camps, rival stalls: buy / clear / capture / smash / raze | Missing | Building ownership states + capture verbs |
| Diplomacy menu: trade, tribute, truce, defense pact, business arrangement, standing order, loans, protection, declare war, retribution, assassination request | Faction politics between void cities + player: same verbs, Soul Economy names | Ledgers only: alliance/rival named, not bodies | Diplomacy state machine, offers AI accepts/refuses for reasons |
| Sit-downs (face-to-face branching conversation with rival boss) | Sit-down at a table in Pink/market/void HQ, dialogue choices | Missing: NPC lines repeat, no conversation | Branching dialogue, persuasion/intimidation checks, deals struck in person |
| 55–60 gangsters, 5 professions, talent trees | Recruitable souls: roles (medic, shooter, enforcer, con artist, demo) + main eight heroes | Partial: fighters/civilians/rigs, roster phone | Named recruits, professions, skills, wages, black-book hiring |
| Loyalty, relationships, love/rivalry, personal missions, defection | Crew loyalty/morale, friendships/rivalries, personal quests, desertion to rival | Missing | Relationship graph, loyalty decay, defection events |
| Traits gained from actions (bloodthirsty etc.) | Reputation traits from how Pope plays (merciful, ruthless, generous) | Missing | Trait acquisition + NPC reaction |
| Notoriety (gates better recruits/roles: underboss, advisor, mole) | Soul Fame / 222 notoriety gating recruits, lieutenant roles | Missing | Fame stat, role assignment (lieutenant runs a district) |
| Police/heat, raids shut rackets, bribery | Police heat, raids, deflection/bribes, Pink safe | Partial: police exist, Pink blocks damage to player | Heat meter, raid events, bribe/protection economy |
| Combat: 2 AP, cover, overwatch, hit %, boss abilities, executions, panic | Real-time version: stamina/action points for specials, cover bonus, overwatch stance for crew, signature abilities | Partial: shooting exists (being fixed by Betty team), cover ledger named | Tactical layer on top of real-time shooting; crew orders |
| Missions: boss storyline, gangster missions, side quests, random events | Story M01–M24 (phone only now) + emergent jobs from simulation | Partial: story in phone, M01 playable-ish | Missions in world, generated from shortages/debts/raids |
| Ledger management UI | Phone Systems app (wallet/turf/market/bank) | Partial: Systems app real reads, wallet disconnected | One wallet + per-business ledger Pope can read at a glance |
| Victory: eliminate all rival bosses | Multiple wins: Soul Throne 222, own all districts, alliance empire, fame ending | Missing | Win/lose conditions + endgame |

## 3. System by system — what to build, in our words

### 3.1 Bosses → main eight + faction leaders
Their bosses differ by passive bonuses (cheaper upgrades, raid resistance, production), a signature combat ability, traits and a personal storyline with choices. **Ours:** each of the main eight gets one passive (e.g. market prices, recruit loyalty, gun damage, heat cooling, production quality), one signature ability on a cooldown (action-point spend), and a short personal mission chain. Each void-city faction leader is a named boss with the same structure at smaller scale — someone Pope can sit down with, trade with, entice, betray or eliminate. Player character = chosen main-eight hero; the other seven are recruitable lieutenants/heroes.
**Vocabulary:** hero unit, passive aura, signature ability, cooldown, character build, talent tree.

### 3.2 Rackets → our businesses (the heart Pope named)
Six building types, each a verb in the economy:
- **Factory (their brewery):** produces plushie stock / soul-stuff. Quality tiers = our price tiers: entry pieces → flagship → God Crown Cash-grade. Better quality needs upgrades + skilled workers; districts have taste — flagship sells in rich districts, entry moves volume in poor ones. No supply = shops earn nothing. This is the supply chain.
- **Shop/stall (their speakeasy):** sells stock to foot traffic. Income = traffic × stock × price × buzz. Clerk staffs it; till accumulates; Pope collects or robs.
- **Casino/games hall:** high income, high variance — sometimes a winner takes a chunk; attracts heat and rich customers.
- **Theater/VIP lounge (their brothel, remapped tasteful):** income without stock, builds fame/buzz, staff are performers/hosts; Pope's movies play here.
- **Houses/hotel:** population. More housed souls = more shoppers, workers, recruits in that district. Rent income; eviction/protection events.
- **Safehouse/HQ:** heal, recruit, ledger, stash, sit-down table. Lose your HQ = lose the district; take a rival HQ = take their whole operation. Pink Cloud house is Pope's first HQ and the one truly safe block.

Every business: owner, staff, stock, till, and four upgrade tracks 1–5 — **Guards** (security: defenders when attacked), **Cover** (deflection: raid resistance/bribes), **Shine** (ambiance: quality/price ceiling), **Buzz** (word of mouth: traffic). Synergy: varied businesses near each other and same-type clusters both pay bonuses — that is what makes a **wholesale district** real: factory + warehouse + stalls + houses in one district feeding each other.
**Vocabulary:** production chain, supply/demand, quality tiers, district taste, synergy bonus, upgrade tracks, foot traffic, till, stockpile.

### 3.3 Districts → Pink / Market / War / Library / 24 void cities
Each district: owner(s), prosperity, population, taste, danger. Prosperity rises with open businesses, traffic, safety; falls with killing sprees, raids, closed shops — people stay home, income dies. That single stat makes crime have an economic cost and peace have a payoff. Buildings in a district have states: vacant (buy), neutral-held (clear the camp), rival-owned (capture), yours (upgrade), smashed (temporarily dead), razed (gone). Fog/unlock: void cities reveal as Pope explores/teleports.
**Vocabulary:** district prosperity, ownership states, capture verbs, territory control, fog of war.

### 3.4 Diplomacy → faction politics (Pope: factions joining, deals, selling to each other, enticing)
Full verb set, AI factions using it on each other too, not only on Pope:
- **Trade** (stock/cash/guns, one-time) and **standing order** (recurring wholesale contract — the wholesale district engine)
- **Business arrangement** (mutual boost: your factory feeds their shops, their theater feeds your buzz)
- **Tribute / protection** (weekly payment, either direction)
- **Truce** (non-aggression), **defense pact** (they join your wars), **alliance** (joint raids, shared enemies)
- **Entice/absorb** (Pope's ask): a weaker faction joins your gang when fame + money + shared enemy + gifts outweigh independence — their HQ, businesses and crew become yours, leader becomes lieutenant. This is the peaceful win path the original lacks; we add it.
- **Declare war / demand retribution / end war**, **loans** (borrow cash/stock, interest, default = war), **assassination request**, **coerce** (force a faction to break a deal or end a war)
- **Sit-downs:** the same deals negotiated face-to-face at a table with branching dialogue, persuasion/intimidation checks, and personality — a proud boss refuses tribute but accepts a trade; a scared one pays protection. Missing a promised sit-down costs standing.
AI acceptance reads: relative strength, fame, standing/reputation memory, current wars, economy need (a faction short on stock pays premium). Coalition rule: whoever holds ~40% of the map, everyone else starts aligning against them — including Pope. That keeps late game tense.
**Vocabulary:** diplomacy state machine, standing/reputation, casus belli, tribute, non-aggression pact, defensive pact, vassal/absorb, coalition, negotiation AI.

### 3.5 Gangsters → crew with loyalty (Pope: NPCs talking, real people)
Recruitable named souls from a black-book/roster, gated by fame; five professions (medic, shooter, enforcer, con artist, demolitionist) each with a small talent tree; wages + upkeep; roles: underboss, advisor, mole (spy in a rival faction), lieutenant (runs a district with their bonuses). They form friendships/rivalries/love, gain traits from events, bring personal missions, get unhappy, and **defect to rivals** if ignored — taking knowledge with them. Hundreds of context lines (barks) fitted to job/mood/relationship; conversations between NPCs, not only at Pope.
**Vocabulary:** loyalty/morale, relationship graph, profession/class, talent tree, upkeep, defection, personal quest, bark system.

### 3.6 Police/heat
Crime in view raises heat; heat brings patrols, then raids that shut businesses; Cover upgrades and bribes deflect; protection money buys quiet; laying low / Pink cools heat. Police also fight whoever starts a fight in their sight — Pope can bait rivals into police. Bribe a precinct into friendship late-game.
**Vocabulary:** heat/wanted level, raid event, deflection, bribery, escalation ladder.

### 3.7 Combat layer (adapt, don't copy turn-based)
Original: 2 AP, cover, overwatch, hit %, boss abilities, executions, panic when a leader falls, police timer. **Ours stays real-time** (Pope walks/shoots/click-attacks; Betty team fixes shooting/sounds) and borrows the tactical layer: action points/stamina spent on specials and crew orders, cover that actually reduces incoming damage, crew overwatch stance, panic/morale breaks, signature abilities, downed-not-dead crew who need medic/HQ recovery (pyrrhic victories), fights inside businesses that damage the business. Action points Pope mentioned = this layer, visible in phone/HUD.
**Vocabulary:** action points, cover bonus, overwatch, morale/panic, downed state, crew orders.

### 3.8 Missions, events, notoriety, victory
Boss storyline chains (main eight), crew personal missions, side jobs (take a district, earn X in a week), random events (protesters shut a lounge, undercover agent visits a shop, supplier offers a deal) with choices that move traits/money/standing. Emergent missions generated from live state: shortage → delivery, debt → collection, raid → defense, defection → revenge. **Notoriety/Fame** gates recruits, roles and entice offers. **Victory (ours, multiple):** eliminate/absorb all factions, build the Soul Throne 222, own every district's HQ, or fame ending — Pope chooses how the empire wins.
**Vocabulary:** emergent missions, event system, fame/notoriety, win conditions, endgame.

## 4. Build order (feeds the 30 phases)
1. **One wallet + business ledger in phone** (prerequisite; Betty team wallet fix lands first). Test: a stall's till, phone and bank agree.
2. **Businesses as objects:** owner/staff/stock/till + four upgrade tracks; Market Row stalls + Pink HQ enterable. Test: buy a stall, staff it, collect till.
3. **Factory + supply chain + district taste.** Test: starve a stall, income dies; supply flagship to a rich district, price pays.
4. **District prosperity + building states** (buy/clear/capture/smash). Test: killing spree empties a street; peace refills it.
5. **Crew:** named recruits, professions, wages/loyalty, lieutenant role. Test: ignore a crew member; she defects and shows up with a rival.
6. **Heat/raids/bribes.** Test: rob in view, raid shuts a shop; pay Cover/bribe, raids stop.
7. **Diplomacy verbs + sit-downs + entice/absorb + coalition.** Test: standing-order wholesale deal pays both sides weekly; entice a weak faction into the gang without a shot.
8. **Tactical layer:** action points, cover, overwatch, panic, downed/recovery. Test: crew holds a doorway on overwatch while Pope flanks.
9. **Missions/events/fame/victory.** Test: cause a shortage; a priced delivery job appears; finish a win path.

## 5. Vocabulary Pope can reuse with any AI
Empire-management loop · racket/business object · production chain · supply & demand · quality tiers · district taste · foot traffic · synergy bonus · upgrade tracks (security/deflection/ambiance/word-of-mouth) · district prosperity · ownership states · diplomacy state machine · sit-down negotiation · standing order (wholesale contract) · business arrangement · tribute/protection · truce/defense pact/alliance · absorb/vassalize · coalition · reputation memory · loyalty/morale · relationship graph · profession & talent tree · lieutenant/underboss/advisor/mole · notoriety/fame gating · heat & raids · action points · cover/overwatch · panic/morale break · emergent missions · random events · win conditions.

---

## 6. PASTE-READY FOR CLAUDE IN ANTIGRAVITY (copy from here)

Build the empire layer inside our existing CPL Foundation world (Three.js, GitHub Pages, repo soul-economy, folder cpl-foundation/). The world exists: Cosmic Pyramid Library center, Pink Cloud safe block with houses and the main eight (Mendie, Honey Blossom, Blackbunny, Drippy, Spike Pink Poison, Jester, Listen, Tag), Market Row, War Row, 24 faction void cities with own colors/outfits, 23 made gun GLBs, in-game cell phone with Systems app, and ledgers already named for turf, market, crew, property, alliance, rival, stickup, clock, perception, bark, cover, responders, ammo. What is missing is the empire basis underneath: businesses, supply, districts, diplomacy, loyal crew, heat, and reasons to fight. Mechanics only — original names/art/text, no trademarks.

Model it as an empire-management loop: produce → supply → sell → earn → upgrade/recruit → negotiate or fight → take turf → repeat bigger. Businesses are objects with owner, staff, stock, till, and four upgrade tracks rated 1–5 (Guards/security, Cover/anti-raid deflection, Shine/ambiance, Buzz/word-of-mouth). Six types: plushie factory (produces stock in quality tiers entry→flagship→top grade; districts have taste for tiers), market shop/stall (sells stock to foot traffic; clerk staffs it; till collectable/robbable), soul casino/games hall (high income, payout variance, heat), theater/VIP lounge (income without stock, builds fame), houses (population → shoppers/workers/recruits + rent), safehouse HQ (heal, recruit, ledger, stash, sit-down table; lose HQ = lose district, take rival HQ = take their operation; Pink Cloud is the player's first HQ and only truly safe block). Nearby varied businesses and same-type clusters get synergy bonuses, so a factory+warehouse+stalls+houses district becomes a wholesale district. No supply = shops earn nothing; shortages spike prices, gluts crash them.

Districts (Pink, Market, War Row, Library, each void city) carry owner, prosperity, population, taste and danger. Prosperity rises with open businesses, traffic and safety; killing sprees and raids depress it and people stay home, killing income. Buildings have ownership states — vacant (buy), neutral-held (clear), rival-owned (capture), yours (upgrade), smashed (temporarily dead), razed — with those exact verbs available to player and AI factions.

Diplomacy is a state machine AI factions use on each other, not only the player: trade, standing order (recurring wholesale contract), business arrangement (mutual boost), tribute, protection payments, truce, defense pact, alliance with joint raids, loans with interest/default, declare war, demand retribution, coerce breaking deals, assassination requests — and entice/absorb: a weaker faction joins your gang when fame, money, gifts and a shared enemy outweigh independence, bringing its HQ, businesses and crew, its leader becoming a lieutenant. Deals can be struck in a menu or at a face-to-face sit-down: branching dialogue at a table, persuasion/intimidation checks, boss personality (proud refuses tribute, scared pays protection); missing a promised sit-down costs standing. Acceptance AI reads relative strength, fame, reputation memory, current wars and economic need. Coalition rule: whoever holds about 40% of districts, the rest align against them, player included.

Crew are named recruitable souls gated by fame/notoriety, five professions (medic, shooter, enforcer, con artist, demolitionist) with small talent trees, wages and upkeep, assignable roles (underboss, advisor, mole inside a rival faction, lieutenant running a district with their bonuses). They form friendships, rivalries and love, gain traits from events, bring personal missions, lose loyalty when ignored and defect to rivals. The main eight are heroes: passive bonus, signature ability, personal mission chain; each void-city leader is a named boss Pope can trade with, entice, betray or eliminate. NPCs say hundreds of context-fitted lines and talk to each other, with cooldowns, never repeating in a loop.

Police heat rises with witnessed crime, escalates to raids that shut businesses; Cover upgrades, bribes and protection money deflect; laying low and Pink Cloud cool heat; police fight whoever starts a fight in their sight. Combat stays real-time (walk, click-to-attack, shoot) with a tactical layer: action points/stamina for specials and crew orders, cover reducing incoming damage, crew overwatch stance, morale/panic breaks, downed crew needing medic/HQ recovery, and indoor fights damaging the business. Missions come from boss storylines, crew personal quests, random events with choices, and emergent generation from live state (shortage→delivery, debt→collection, raid→defense, defection→revenge). Fame gates recruits, roles and entice offers. Multiple victory paths: absorb/eliminate all factions, own every district HQ, build the Soul Throne 222, fame ending.

Build in this order, each step playable and testable, additive, never rebuilding the world, zoom/scroll camera untouched, far districts simulated cheaply as ledgers that become bodies when the player arrives: (1) one wallet + per-business ledger readable in the phone Systems app; (2) businesses as objects, Market Row stalls staffed, Pink HQ enterable; (3) factory, supply chain, quality tiers, district taste; (4) district prosperity + building ownership verbs; (5) named crew, professions, loyalty/defection, lieutenants; (6) heat, raids, bribes; (7) diplomacy verbs, sit-downs, entice/absorb, coalition; (8) tactical layer — action points, cover, overwatch, panic, recovery; (9) missions, events, fame, victory. After each step report in plain words what Pope will see when he plays and the exact test that proves it. The end state: factions joining, dealing, selling to each other through wholesale districts, enticing each other into the gang — a city that lives whether Pope watches or not.

---

## 7. PART II — ALL GAMES LIKE EMPIRE OF SIN, MECHANISMS MAPPED TO CPL
### Pope Dec 31, 2026 ~1:58 AM CST: map all those mechanisms to our game, add to the Empire build document, he sends this one document to Antigravity. Combined paste-ready build doc = Section 6 above + paste block at end of Part II below. Mechanics only, no trademarks in game.

# Games Like Empire of Sin — Deep Mapping for CPL Foundation
**Pope order Dec 31, 2026 ~1:56 AM CST. Paste-ready for Claude in Antigravity at the end.**
No trademarks/names from these games go in our game. We graft systems, not brands.
Our world: CPL Foundation, Pink Cloud safe block, Market Row, Cosmic Library, 24 void cities,
main eight heroes, in-game cell phone, Betty Plush products (keychain/plushie/purse/book bag),
souls as people, PLT 222. Pope's verdict: basis of a game, not an actual game; nothing feels
alive except sky; factions don't join/make deals/sell to each other; no wholesale districts;
no way to entice factions to join; NPCs repeat phrases, no real voices/conversation; no
enterable buildings; shooting/interaction weak. Ecosystem lane = Claude/Gemini in Antigravity.
Betty lane = fix list (phone buttons, wallet, walk-up buying, market workers, safe space,
rigged guns/shooting/sounds, cars, flow, NPC lines, fight-for-a-reason, walk/fly everywhere,
click controls). Zoom/scroll camera is perfect — do not change.

---

## THE RANKING FOR POPE (what to steal first)

| Rank | Game | Steal this | Why it fits us |
|---|---|---|---|
| 1 | The Godfather II | Don's View + crime rings + made-men crew with specialties/ranks | Real-time street game like ours, empire layer on top, set-completion bonuses |
| 2 | Mafia III | Racket → district → sit-down assign to lieutenant, loyalty/mutiny | Exactly Pope's factions/deals/entice problem, in third person |
| 3 | GTA Vice City Stories | Empire sites: attack, buy, choose business, 3 tiers, defend, daily pay | Simplest playable empire loop ever made; 30 sites = our 24 void cities + blocks |
| 4 | GTA San Andreas | Colored turf, gang war waves, respect = recruit cap, turf pays daily | Pope already feels this; map color = ownership you can see |
| 5 | Omerta: City of Gangsters | Clean/dirty money, Liked/Feared/Heat, agents assigned to jobs, adjacent expansion | Closest cousin to Empire of Sin; three reputation meters |
| 6 | Saints Row 1/2 | Respect gates missions, activities, strongholds, hood income, homies | Activities = fun side-jobs that feed the empire; style = our fashion |
| 7 | Crusader Kings III | Opinion, hooks/secrets, schemes, factions with ultimatums, alliances | Diplomacy brain: why a faction joins, betrays, or rebels |
| 8 | RimWorld | Needs → mood → thoughts/memory → breaks; AI storyteller director | NPCs alive: hundreds of lines come from thoughts, not scripts |
| 9 | Kenshi | Faction relations −100..+100, thresholds, world states when leaders fall | Living world that doesn't need the player; towns change hands |
| 10 | Mount & Blade (Warband/Bannerlord) | Warband → clan → kingdom, influence, fief votes, policies | Long arc: hustler → boss → ruler; companions become lords |
| 11 | Tropico | Citizens with needs/jobs/factions, approval, teamsters/logistics, edicts | City economy under the crime: housing, food, fun, faith, health |
| 12 | Yakuza: Like a Dragon | Business management: staff stats, property tiers, shareholder battles | Staffing mini-game: right soul in right shop; rank ladder |
| 13 | XCOM 2 (War of the Chosen) | Soldier bonds, fatigue/stress traits, panic, cover/AP combat | Main eight + crew feel like people; combat has action points |
| 14 | Total War | Treaties, trade income, client states, reputation for keeping/breaking deals | Faction-to-faction diplomacy at map scale, coalition vs big holder |
| 15 | Dwarf Fortress | Full simulation, history chronicle, thoughts/stress, quality grades | North star only — too deep to copy; steal chronicle + quality |

---

## 1. OMERTA: CITY OF GANGSTERS — Empire of Sin's older brother
**Core loop:** Buy buildings in a district → convert to rackets (brewery/distillery make beer/liquor,
speakeasy sells, casino, protection) → earn dirty money → launder into clean money → expand to
adjacent district → turn-based fights when muscling in.
**Ecosystem systems:** 20 districts, 3–5 locations each, HQ needed before expanding, expansion only
to adjacent zones. Two currencies: clean vs dirty (dirty needed for illegal builds, clean for
legit). Three meters on screen always: **Liked, Feared, Heat**. Gangsters are agents: assign a
named person to a job (ambush, deliver, run a speakeasy — bartender experience = intel bonus),
they're unavailable until done, can be wounded/jailed/killed. Soup kitchen wins citizens.
Police heat rises per illegal act; bribe, blame someone else, or call a favour.
**CPL missing:** clean/dirty split (our store money vs street money), Liked/Feared/Heat as three
separate reputations, named agents busy on jobs, adjacency rule for expansion, citizen goodwill.
**Graft vocabulary:** dual-currency economy, reputation triad (liked/feared/heat), agent assignment
with opportunity cost, adjacency-gated expansion, laundering sink, favour economy.
**Betty Plush twin:** street cash (dirty) vs store receipts (clean); Pink goodwill = Liked,
War Row fear = Feared, police = Heat; send a soul on a delivery and they're gone 10 minutes.

## 2. MAFIA III — the lieutenant problem, solved in third person
**Core loop:** Damage a racket's operations → kill/recruit racket boss → repeat for district's
second racket → kill district capo → **sit-down**: assign whole district to one of 3 underbosses.
**Ecosystem systems:** 9 districts, 2 rackets each (moonshine, guns, sex, drugs, garbage,
blackmail...). Assignment gives that underboss **earn**, unlocks their service perks (weapons
delivery, vehicle delivery, cash/kickback, reinforcements), and feeds loyalty. Starve an
underboss and they mutiny — you fight your own lieutenant. Kickback % scales with loyalty.
Wiretaps/informants reveal objectives; optional sabotage raises racket value before takeover.
**CPL missing:** sit-down decision moment, lieutenants with specialties/services, loyalty that
can break, racket value you can raise/lower before taking, informant intel layer.
**Graft vocabulary:** underboss allocation, earn/kickback, loyalty/mutiny threshold, service
perks per lieutenant, racket damage phase, sit-down conference.
**Betty Plush twin:** main eight become lieutenants; give a void city to Honey = fashion/armor
perks, to Spike = weapons, to Tag = cars; ignore one too long and their city rebels.

## 3. THE GODFATHER II — Don's View + crime rings (STEAL FIRST)
**Core loop:** Walk the street in third person → extort a business (owner has a weakness:
break stuff / hit him / gun to head; pressure bar, more pressure = more pay) → daily protection
money → hire guards (cost vs payout) → complete a **crime ring** (all businesses of one type)
for a permanent bonus → rivals attack your rackets, defend yourself or send made men.
**Ecosystem systems:** **Don's View** pause-map: every racket, owner, guard count; send crew to
bomb/take over/defend remotely. **Made men**: handpicked, specialties (arsonist, demolitions,
safecracker, engineer, medic, bruiser), ranks soldier→capo→underboss, promotion adds a skill,
up to 3 follow you, wounded = hospital timer. Crime ring bonuses work for rivals too; lose one
business, lose the bonus. Rival made men need a specific kill condition or they return.
**CPL missing:** Don's View (our phone map should BE this), set-completion bonuses, crew
specialties that open shortcuts, guard payroll tradeoff, extortion pressure minigame, remote orders.
**Graft vocabulary:** strategic overlay (Don's View), set-completion / crime-ring bonus,
specialist crew roles, guard upkeep tradeoff, pressure/extortion meter, remote dispatch.
**Betty Plush twin:** own all 5 purse shops = purse ring bonus (armor); own all gun shops =
ammo; phone CPL Map becomes Soul Don View: tap a city, send a soul, assign guards.

## 4. GTA SAN ANDREAS — turf you can see
**Core loop:** Enter enemy turf → kill 3 gang members on foot → gang war: 3 escalating waves →
territory turns your color → your members spawn there, daily money at home base, respect up.
**Ecosystem systems:** 53 territories, color-coded map, shade = defense strength, only adjacent
territory can be attacked, defense timer with flashing map. **Respect** from territory/missions/
kills sets recruit cap 2→7 homies who follow, drive-by, defend. Losing turf/homies loses respect.
**CPL missing:** visible ownership color on ground/map, wave defense, respect-as-capacity,
adjacent-only attacks, home-base daily payout collection.
**Graft vocabulary:** territory control layer, gang-war wave event, respect-gated squad cap,
adjacency attack rule, passive territory income.
**Betty Plush twin:** void city pads glow faction color; win a city, it turns pink/222 and
souls patrol it; respect = how many souls follow Pope.

## 5. GTA VICE CITY STORIES — empire building, simplest form
**Core loop:** Destroy rival vehicle outside site → kill defenders outside → enter, kill inside,
smash business assets → site for sale → buy → choose 1 of 6 businesses + 3 sizes
(Small-time/Medium/High-Roller) → daily income 4 PM → run business jobs to raise respect/title →
rivals attack sites, damage bar, income drops, site can be lost and re-bought.
**Ecosystem systems:** 30 sites, 6 business types unlock in tiers, each business has its own
job type (protection, loan shark repo, escort, drug run, smuggling pickup, robbery), hate meter
per gang → hit squads with gang-specific strength, owning all sites = bulletproof vehicles.
**CPL missing:** enterable business interiors with smashable assets, choose-what-to-build on a
captured site, business-specific jobs, hate/retaliation squads, site damage/income decay.
**Graft vocabulary:** empire site, business tiering, retaliation/hate meter, site integrity,
business job loop, front business.
**Betty Plush twin:** capture a void-city site, build keychain stall / plushie shop / purse
boutique / book-bag warehouse / gun store / soul casino; High-Roller = flagship prices.

## 6. SAINTS ROW 1/2 — respect and activities
**Core loop:** Do activities (drug trafficking, chop shop, insurance fraud, mayhem, racing...) →
earn **respect** → spend respect to unlock story missions/strongholds → take hood → daily cash
from crib safe, friendly patrols, new save points → repeat per rival gang arc.
**Ecosystem systems:** respect as mission currency, style rank (clothes/property) multiplies
respect, gang + cop notoriety separate, homies recruit/revive timer, cribs/shops ownable,
hood under attack stops income until cleared. Three rival gangs, three arcs, any order.
**CPL missing:** activities as fun empire fuel, respect gating story, style multiplier (our
fashion!), dual notoriety, crib safe collection ritual.
**Graft vocabulary:** activity loop, respect currency, style multiplier, dual notoriety
(gang/police), stronghold mission, hood income.
**Betty Plush twin:** activities = plushie delivery runs, soul collecting, fashion shows,
car theft for chop shop; wearing Betty Plush branded fits multiplies respect — Pope's canon.

## 7. YAKUZA: LIKE A DRAGON — business management mini-game
**Core loop:** Buy property → assign leader + 2 staff (product/service/notability stats, category
match bonus) → open for business cycles → sales vs salary/upkeep → upgrade/sell/buy better →
rank milestones trigger **shareholder meeting** debate battle → executive bonus = real money.
**Ecosystem systems:** employee condition/happiness decays, care costs money; loans at escalating
interest (bank 5% → loan shark 100%); recruit staff from street/substories; rank ladder to #1;
personal vs company money separate.
**CPL missing:** staffing stats per shop, condition/morale upkeep, loan shark debt pressure,
rank ladder, debate/sit-down as playable battle.
**Graft vocabulary:** staff stat matching, morale/condition decay, property portfolio churn,
debt ladder, rank progression, negotiation battle.
**Betty Plush twin:** put a high-service soul in Market Row, high-product soul in factory;
faction sit-down = shareholder battle with counter-arguments.

## 8. XCOM 2: WAR OF THE CHOSEN — squad that feels
**Core loop:** Strategic layer (base, research, covert ops) ↔ tactical missions (2 AP, cover,
overwatch, panic) → soldiers level, bond, get tired/traumatized → rotate roster.
**Ecosystem systems:** **Soldier bonds**: compatibility, rescue/survival events spike it, bonded
pair gets teamwork AP, aim bonus, panic cleanse, dual strike; bondmate death = rage/penalty.
Fatigue/stress → negative traits (fear of enemy type, nervous reload), cured by rest/infirmary.
Persistent enemy Chosen remember you, taunt, kidnap, gain strengths/weaknesses.
**CPL missing:** bonds between main eight/crew, fatigue rotation, trauma traits, persistent
rival bosses who remember Pope, AP/cover layer under real-time shooting.
**Graft vocabulary:** bond system, fatigue/stress traits, panic checks, persistent nemesis,
action economy, cover/overwatch.
**Betty Plush twin:** Mendie+Honey bond = dual strike; a soul who watched friends die in a void
city panics there until rested in Pink; rival boss taunts Pope by name on phone.

## 9. CRUSADER KINGS III — diplomacy brain
**Core loop:** Rule through people: opinion of you decides everything → sway/befriend/seduce/
blackmail (hooks from secrets) → alliances by marriage/favour → vassals form **factions**
(independence, claimant, liberty, populist) → discontent rises when faction power > ~80% of
yours → ultimatum → concede or civil war.
**Ecosystem systems:** traits drive AI decisions, stress when acting against traits, schemes with
agents/secrecy/breach risk, dread vs opinion (feared ruler vs loved ruler), hooks = leverage,
claims = legal reason for war.
**CPL missing:** opinion per soul/faction leader, hooks/blackmail, schemes over time, internal
factions/ultimatums, trait-driven decisions, dread-vs-love ruling style.
**Graft vocabulary:** opinion system, hooks/secrets leverage, scheme system, faction ultimatum,
dread, casus belli (reason for war — Pope: fight for a reason!).
**Betty Plush twin:** entice a faction = sway scheme + gift + hook; your own lieutenants form
a liberty faction if you tax their cities too hard.

## 10. RIMWORLD — NPCs alive (the anti-repetition machine)
**Core loop:** Colonists with backgrounds/traits/skills → needs decay (food, rest, recreation,
comfort, beauty, social) → **thoughts** (memories with value + expiry: ate lavish meal +12,
friend died −20 for 30 days) sum to mood → mood below thresholds = mental break risk →
**AI storyteller** director spends threat budget (scales with wealth) on raids/traders/events.
**Ecosystem systems:** work priorities grid (player sets 1–4, pawn chooses), relationships
(opinion → lovers/marriage/cheating/fights), body-part injury model, rooms recognized,
threat scales with wealth so getting rich gets dangerous.
**CPL missing:** needs/thoughts/mood per soul (this is WHY lines repeat — no thoughts to speak
from), storyteller director pacing events, wealth-scaled raids, work priorities.
**Graft vocabulary:** needs hierarchy, thought/memory system, mood thresholds, mental breaks,
AI storyteller/director, threat budget, work priority matrix.
**Betty Plush twin:** soul says "I ate good, I miss my brother, Market Row smells like money"
because thoughts exist; hundreds of lines = thought templates × situations. Director sends
a raid when Pope's plushie stock gets fat.

## 11. KENSHI — world that doesn't wait for you
**Core loop:** Nobody special → survive, trade, recruit squad → build base, pay tax to whoever
owns the land → ally or war with factions → kill/capture faction leaders → **world states**
flip: towns change owner, patrols change, prices change.
**Ecosystem systems:** ~100 factions, relations −100..+100, −30 attack on sight, +50 ally;
helping one faction costs relations with its enemies; pacifiers sell relation repair;
bounties, taxes, slave/trade economies, squads remember you for hours.
**CPL missing:** relation number per faction with thresholds, world states, tax for building on
faction land, pacifier/mediator NPC, consequences that persist.
**Graft vocabulary:** faction relations matrix, hostility/alliance thresholds, world state
flags, territorial tax, relation repair sink.
**Betty Plush twin:** void cities remember; kill a city boss, his city goes neutral, prices
crash, refugees walk to Pink; pay a mediator soul to fix relations.

## 12. MOUNT & BLADE — hustler to ruler arc
**Core loop:** Free agent → mercenary contract → vassal (vote, eligible for fiefs) → ruler of
own kingdom. Battles earn **influence** (political currency, not money) spent on policies,
fief votes, forming armies, overruling votes. Companions lead parties, become clan leaders.
**Ecosystem systems:** clans with tiers/fiefs/policies, armies form from clan parties with
cohesion, settlements have prosperity/loyalty/security, villages bound to towns feed them,
caravans/workshops = passive economy, relation loss when you grant fiefs unevenly.
**CPL missing:** influence as second currency, policy votes, companion→lieutenant→clan arc,
settlement prosperity/loyalty, caravan trade routes between void cities.
**Graft vocabulary:** influence economy, fief grant, clan tier, kingdom policies, army cohesion,
settlement prosperity/loyalty/security.
**Betty Plush twin:** Pope starts nobody in Pink, ends Soul King; main eight get cities by vote;
wholesale caravans (trucks) run Market Row ↔ void cities and get robbed.

## 13. TOTAL WAR — treaty map
**Core loop:** Campaign map factions → trade agreements (income scales with resources/partners),
non-aggression, defensive/military alliance, client state/vassal (tribute + troops), war/peace
with indemnities → reputation: keeping treaties builds trust, breaking remembered long.
**Ecosystem systems:** relation factors shown (shared enemy +, expansion penalty −), allies
deter invasion, protectorates = buffer + half income, coalition forms against over-expander.
**CPL missing:** treaty types with teeth, trade income per partner, client-state option instead
of annex, expansion penalty/coalition (already in Empire map: 40% holder rule).
**Graft vocabulary:** treaty ladder, client state, diplomatic reputation, expansion penalty,
trade network income, containment coalition.
**Betty Plush twin:** don't conquer a void city — make it a client: it keeps its boss, pays
tribute plushies, sends fighters when Pope calls.

## 14. TROPICO — city under the crime
**Core loop:** Citizens simulated one by one: job, home, wealth, education, happiness channels
(food, housing, health, fun, faith, liberty, safety) → factions (capitalist, communist,
militarist, religious, intellectual, environmentalist, nationalist, loyalist) approve/disapprove
→ approval = elections/rebels/coup → teamsters haul goods, docks export, edicts bend rules.
**Ecosystem systems:** pleasing one faction angers another; unhappy quit/emigrate/rebel;
buildings work by radius + service quality + queues; wages vs rent (1/3 income rule);
Swiss bank account = personal stash vs treasury.
**CPL missing:** citizen happiness channels, ideological factions inside Pink, logistics
(teamsters = delivery souls), approval consequence, personal vs empire money.
**Graft vocabulary:** citizen satisfaction channels, faction approval, logistics/hauling layer,
service radius, edicts, approval rating.
**Betty Plush twin:** Pink souls want housing/food/fun; Market Row teamsters carry plushies;
Pope's personal wallet vs Soul Economy treasury (fixes money-split confusion by design).

## 15. DWARF FORTRESS — north star, steal two things only
**Core loop:** Generated world with simulated history → fortress: designate jobs, dwarves choose
by labor/personality/needs → workshops convert materials (quality grades to masterpiece) →
thoughts/stress accumulate → tantrum spirals → wealth attracts migrants, nobles, sieges →
**Legends chronicle** records every historical figure/site/artifact.
**Steal:** (1) **Chronicle** — game writes its own history book of Pope's empire (who took which
city, who betrayed whom) readable in phone; (2) **quality grades** — a masterwork plushie by a
legendary soul-maker worth 10×. Leave the rest; too deep for browser game.
**Graft vocabulary:** history chronicle, item quality grades, stress accumulation, emergent
narrative, simulated history.

---

## SYNTHESIS — THE CPL EMPIRE STACK (all grafts, one machine)
1. **Street layer (Godfather II + VCS + San Andreas):** walk/click, extort/buy sites, enter
   interiors, smash assets, choose business, turf turns pink, waves defend, respect caps crew.
2. **Lieutenant layer (Mafia III + Mount & Blade):** sit-down assign cities to main eight,
   earn/kickback, service perks, loyalty/mutiny, influence votes, policies.
3. **Diplomacy layer (Empire of Sin + CK3 + Total War + Kenshi):** relations −100..+100,
   treaty ladder (trade → standing wholesale order → protection → truce → defense pact →
   client state → absorb/entice), hooks, schemes, ultimatums, coalition vs 40% holder.
4. **People layer (RimWorld + XCOM + Tropico):** needs/thoughts/mood, bonds, fatigue/trauma,
   happiness channels, work priorities — lines and voices come from thoughts.
5. **Economy layer (Omerta + Tropico + Yakuza):** clean/dirty money, Liked/Feared/Heat,
   supply chain factory→warehouse→stall (teamsters), staff stats/morale, loans, rank ladder.
6. **Director layer (RimWorld + Kenshi):** storyteller spends threat budget scaled to wealth;
   world states flip when bosses fall; chronicle writes it all down (Dwarf Fortress).

**Build order:** Don's View phone map → sites/business tiers → sit-down/lieutenants →
relations/treaties/wholesale → needs/thoughts/lines → director/world states → chronicle.

---

## PASTE-READY FOR CLAUDE IN ANTIGRAVITY
```
You are building the ecosystem/empire layer of CPL Foundation (live:
uncommonpope-png.github.io/soul-economy/cpl-foundation/). World: Pink Cloud safe block,
Market Row, Cosmic Library, 24 void cities, main eight heroes, in-game cell phone,
Betty Plush products. Pope's verdict: basis of a game, not an actual game; nothing feels
alive; factions don't join/make deals/sell to each other; no wholesale districts; no way
to entice factions; NPCs repeat phrases; no enterable buildings. Zoom/scroll camera is
perfect, do not change it. No trademarks/names from reference games in our game.

Reference systems to graft (mechanics only): Godfather II Don's View + crime-ring
set bonuses + specialist made-men ranks; Mafia III racket->district->sit-down assign to
lieutenants with earn/kickback/loyalty/mutiny/service perks; GTA Vice City Stories empire
sites (attack outside/inside, smash assets, buy, choose business, 3 tiers, daily income,
retaliation hate meter, site damage); GTA San Andreas colored turf + gang-war waves +
respect-gated recruit cap; Omerta clean/dirty money + Liked/Feared/Heat + agent job
assignment + adjacency expansion; Saints Row respect currency + activities + style
multiplier + dual notoriety; Crusader Kings opinion/hooks/secrets/schemes/faction
ultimatums/dread; RimWorld needs->thoughts/memory->mood->breaks + AI storyteller threat
budget scaling with wealth + work priorities; Kenshi faction relations -100..+100
(-30 hostile, +50 ally) + world states when leaders fall + territorial tax; Mount &
Blade influence currency + fief votes + policies + companion-to-clan arc; Total War
treaty ladder + client states + diplomatic reputation + expansion coalition; Tropico
citizen satisfaction channels + ideological factions + teamster logistics + approval;
Yakuza business staffing stats/morale + loan ladder + rank; XCOM soldier bonds +
fatigue/trauma traits + persistent nemesis; Dwarf Fortress history chronicle + item
quality grades.

Build in this order, each phase playable and visible in world (not just phone numbers):
1) Don's View in phone CPL Map: every site/city, owner color, guards, income; tap to
dispatch souls, assign guards, order attack/defend.
2) Empire sites in void cities + blocks: enterable interiors, capture flow, choose
business (keychain stall/plushie shop/purse boutique/book-bag warehouse/gun store/soul
casino/factory), 3 tiers, daily income, damage/repair, retaliation squads.
3) Crime rings: own all sites of one type = permanent bonus (works for rival factions too).
4) Lieutenants: main eight get cities at sit-downs; earn, kickback %, service perks,
loyalty, mutiny if starved; influence earned in battles spent on votes/policies/armies.
5) Diplomacy: relations matrix, treaty ladder trade/standing wholesale order/protection/
truce/defense pact/client state/entice-absorb, hooks, schemes, ultimatums, coalition
against any faction holding 40%+ of cities. Wholesale district = factory+warehouse+
stalls+houses synergy with teamster delivery souls who can be robbed.
6) People: needs/thoughts/mood per soul, bonds, fatigue/trauma, happiness channels;
NPC lines generated from thoughts/situation (hundreds, no repeat spam), NPCs talk to
each other. Clean/dirty money, Liked/Feared/Heat meters.
7) Director + world states + chronicle: storyteller events scaled to wealth, towns flip
when bosses fall, phone chronicle writes empire history.
Report each phase with what Pope can walk into and see, and a done-test he can play.
```

## Sources (research, Dec 31 2026)
Omerta: pc.gamespy.com/pc/omerta-city-of-gangsters/1220130p1.html ·
gamereactor.eu/omerta-city-of-gangsters-preview · legacyofgames.com Omerta review.
Mafia III: kraken-stg.ignimgs.com/wikis/mafia-3/Underboss_Management · mafia-iii.wiki guides.
Godfather II: giantbomb.com/wiki/Games/The_Godfather_II · giantbomb.com/reviews/the-godfather-ii-review.
GTA VCS/SA: gtamaster.com empire-building + gang-warfare guides · grandtheftwiki.com.
Saints Row: giantbomb.com/wiki/Games/Saints_Row · lootsatchel.com Saints Row.
Yakuza: pcgamer.com/yakuza-like-a-dragon-management-mode-set · xpguides.com business guide.
XCOM: store.steampowered.com War of the Chosen soldier bonds post · kotaku.com Chosen piece.
CK3: GameRant.com crusader-kings-3-how-to-handle-factions-guide · cloudspress.com factions.
RimWorld: rimworldgame.com · gamedeveloper.com procedural storytelling.
Kenshi: kenshi.zone/en/faction-relations · kenshi.zone/en/factions.
Mount & Blade: taleworlds.com/en/Games/Bannerlord/Blog/80 · vaagame.com kingdom guide.
Total War: twcenter.net diplomacy guide · ntgame.com Rome II/Attila diplomacy.
Tropico: primagames.com Tropico 4 people guide · Gamerant.com Tropico 6 approval.
Dwarf Fortress: simgrammar.com/game/dwarf-fortress · mobygames.com Dwarf Fortress.

