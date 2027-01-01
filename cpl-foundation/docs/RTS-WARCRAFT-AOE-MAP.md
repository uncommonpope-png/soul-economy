# Deep RTS Systems Map — Warcraft I & II + Age of Empires → Soul Economy / CPL Foundation

> Original **Betty Plush / Soul Economy** names only. Pure mechanics mapping — zero trademarks.
> Prepared by **Atlas** for **Pope & Betty** (Dec 31, 2026).

---

## 1. The 3-Resource Economy (WC2: Gold/Lumber/Oil · AoE: Food/Wood/Gold/Stone)
| Classic RTS Resource | Soul Economy Resource | How You Gather It | What It Buys |
|---|---|---|---|
| **Gold** | **Cash (`$`)** | Kills, turf passive tax, Market Row plushie sales, Armored Convoy, Timed Jobs, Harbor Trade Skiffs | Recruiting crew, gun upgrades, bribes, Wonder stages, tribute diplomacy |
| **Lumber / Food** | **Plushie Supply (`SUP`)** | Wholesale crates, drop bursts, Pink Cloud HQ stalls, Runner delivery runs | Training units, raising Crew Houses, sustaining upkeep & market combos |
| **Oil / Stone** | **Scrap / Steel (`SCR`)** *(NEW)* | Salvaging **collapsed structures** (`structural-physics.js`), disabled cars, War Row raids, Harbor Dockyard | Heavy cover walls, Watchtowers, Armored Cars, RPG/Siege rigs, Tech Age upgrades |

**Core Loop Formula:**
- Passive block tax ticks every `10s`: `Cash += ownedBlocks * 18 * ageMultiplier`
- Wholesale Market Synergy: `saleValue = basePrice * (1 + ownedMarketBlocks * 0.22)`
- **Worker/Runner Carry Trip (WC/AoE classic):** Runner walks to source → harvests `2.5s` (plays chop/sweep/load anim) → carries visible crate back to nearest Drop-off (`HQ` / `Market Stall` / `Dockyard`) → deposits `+10` to ledger with floating green `+10` text!

---

## 2. Building Roster (WC1/2 & AoE Grid-Snapped 3D Structures)
Every building is **placeable in 3D** via **`[B]` Build Menu** (ghost preview snaps to `2m` grid, turns red if blocked/overlapping, green if valid), has **HP**, **under-construction scaffold stage**, **repairable by `Milo`/`Jules`**, and **cascading collapse** via `structural-physics.js`:

| Classic Equivalent | Soul Economy Structure | Cost (`$` / `SUP` / `SCR`) | Pop Cap | Role / Function |
|---|---|---|---|---|
| Farm / House | **Crew House** | `80 / 20 / 10` | **+4** | Raises max crew population cap; lights warm window when built |
| Barracks | **Corner Shop** | `160 / 40 / 30` | `0` | Timed training queue for **Runners, Scouts, Enforcers, Bruisers** |
| Lumber Mill / Mining Camp | **Stash Depot** | `120 / 0 / 20` | `0` | Nearest drop-off point for Supply & Scrap; unlocks Tier-1 upgrades |
| Blacksmith / Armory | **Armory Bench** | `200 / 20 / 60` | `0` | Researches **+Damage / +Armor / +Reload Speed** upgrades (3 tiers each) |
| Guard / Cannon Tower | **Watchtower** | `150 / 0 / 50` | `0` | Auto-engages hostile units within `28m`; garrisonable by player/allies |
| Stone Wall / Gate | **Concrete Barricade / Gate** | `40 / 0 / 25` | `0` | Physical low/high cover blocking enemy LOS & vehicles (`structural-physics.js`) |
| Dock / Shipyard | **Harbor Pier** | `220 / 50 / 80` | `0` | Spawns **Trade Skiff** (passive harbor gold) & **Patrol Boat** (naval escort) |
| Town Hall → Keep → Castle | **Pink Cloud HQ (Tier 1→3)** | `350 / 100 / 120` | **+6** | Unlocks **Tech Ages** + calls **Town Bell** (civilians sprint inside safe zone!) |
| Wonder | **Soul Throne 222** *(exists)* | 5-Stage Progressive | `+10` | Starts countdown victory timer when Stage 5 completes |

---

## 3. Tech Ages (AoE: Dark → Feudal → Castle → Imperial)
| Age | Name | Cost to Advance | Unlocks |
|---|---|---|---|
| **Age I** | **Street Age** | Start | Runners, Scouts, Crew House, Corner Shop, Barricade, Pistols/SMGs |
| **Age II** | **Turf Age** | `$400 · 80 SUP · 40 SCR` | Enforcers, Armory Bench, Watchtower, Stash Depot, Rifles/Shotguns |
| **Age III** | **Syndicate Age** | `$900 · 180 SUP · 140 SCR` | Bruisers, Harbor Pier, Armored Cars, Tier-2 Armory, Void Embassies |
| **Age IV** | **Empire 222 Age** | `$1,600 · 300 SUP · 260 SCR` | Captains, Siege/RPG Teams, Gunboats, Tier-3 Armory, **Soul Throne 222 Finale** |

---

## 4. Unit Counter Triangle & Production Queue
Classic hard/soft counters (`1.5×` bonus damage vs countered class):
- **Runner / Worker** (`$40`, `5s` train) — gathers Supply/Scrap, builds & repairs structures, low combat HP
- **Scout** (`$75`, `7s`, `pistol/smg`) — fast flanker, **large Fog-of-War reveal radius**, counters **Support/Siege**
- **Enforcer** (`$120`, `10s`, `rifle/shotgun`) — disciplined mid-range line unit, counters **Scouts**
- **Bruiser** (`$180`, `13s`, `shotgun/lmg`) — heavy front-line shield, high HP/mass, counters **Enforcers & Melee**
- **Siege / RPG Specialist** (`$260`, `16s`, `rpg`) — **3× structural damage** vs Watchtowers/Barricades/Bases, fragile up close
- **Captain / Hero** (`$400`, `20s`, `scar/gold-1911`) — aura buff (**+15% squad damage & morale** within `14m`), XP leveling, relic slots

**Timed Production Queue:** clicking train adds unit to building's `queue[]` (max 5); progress bar fills live; spawns at rally point with audio horn + `"Ready for the block!"` bark!

---

## 5. Tactical Command, Formations & Fog of War
- **Selection:** Drag box-select on screen **or** click/shift-click **radar minimap** (`gta-rts-hud.js`).
- **Stances (AoE classic):** `AGGRESSIVE` (chases & attacks) · `DEFENSIVE` (holds radius, chases briefly) · `STAND GROUND` (never leaves cover!)
- **Formations:** `WEDGE` (breach/rush) · `LINE` (firing wall) · `GUARD RING` (protects player/HQ/Convoy)
- **Commands:** `F1` Follow · `F2` Hold · `F3` Attack-Move / Rally Ping · `F4` Build Cover · `[B]` Build Menu · **`[T]` First-Person mode** (command your army, then drop *straight into the boots of your boss* with a Grand Power PCC!)
- **3-State Fog of War on Radar (`20×20` coarse grid):**
  - `0 = UNEXPLORED` (dark charcoal — never visited)
  - `1 = EXPLORED` (dim slate — remembers roads/buildings, hides live enemy movement)
  - `2 = VISIBLE` (bright live sightline around player, allies, owned Turf Blocks, and Watchtowers!)
- **Town Bell (AoE):** ring at Pink Cloud HQ to pull all civilians inside the safe zone during raids!

---

## 6. Classic RTS AI Opponent Director (Beyond Simple Chase)
Each AI faction (`Receipts`, `Teal Kings`, `Citadel Police`) runs a **real macro loop** every `6s`:
1. **Economy:** accumulates `$` + `SUP` + `SCR` from its owned blocks.
2. **Build Order:** builds/repairs Watchtowers & Barricades on threatened borders.
3. **Army Composition:** counters player's dominant unit class (e.g., player spams Bruisers → faction trains Siege/Rifles!).
4. **Waves & Scouting:** sends 1–2 `Scout` probes before launching a real coordinated attack wave (`point` + `flanker` + `anchor` via `tactical-ai.js`).
5. **Diplomacy / Tribute / Surrender:** weak factions offer tribute or truce (`empire-social.js`); broken alliances trigger revenge raids!

---

## 7. Audio Command Feedback (Warcraft Signature Soul!)
- **Select / Click unit:** crisp short cue + `"Listening." / "Corner's quiet."`
- **`F1` Follow:** `"On your six!" / "Rolling with you."`
- **`F2` Hold:** `"Locking it down." / "Holding the block."`
- **`F3` Attack-Move:** `"Moving out!" / "Light 'em up!"`
- **`F4` / `[B]` Build:** hammer clink + `"Dropping cover."`
- **Unit Trained:** low brass/synth horn + `"Fresh crew on the street."`
- **Under Attack:** urgent short ping on radar + directional arrow on minimap!
- **Age Up:** warm chord fanfare + floating banner + instant unlocks!

---

## 8. Immediate Build Order (Next Clean Module: `modules/core/rts-command-core.js`)
1. **3rd resource (`SCR` / Scrap)** + salvage hooks from `structural-physics.js` & disabled cars
2. **`[B]` Build Menu** with 4 real 3D placeable structures (**Crew House**, **Corner Shop**, **Watchtower**, **Barricade**) + Pop Cap (`X / Max`)
3. **Timed Production Queue** (`Runner`, `Scout`, `Enforcer`, `Bruiser`, `Siege`) spawning real fighters at Rally Point
4. **3-State Fog of War (`20×20` grid)** painted directly onto `gta-rts-hud.js`'s live vector radar!
5. **Stances (`AGGRESSIVE / DEFENSIVE / STAND`), Formations (`WEDGE / LINE / GUARD`), Town Bell & RTS Command Acknowledge Barks!**
