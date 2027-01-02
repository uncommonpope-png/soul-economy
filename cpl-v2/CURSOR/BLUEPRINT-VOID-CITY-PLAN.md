# Lane G — Blueprint code → VOID CITY (not CPL city) — Dec 30, 2026

Pope correction applied: blueprint code does **not** go into CPL city. CPL city
stays CPL. Blueprint lives on a void-city foundation pad.
`cpl-foundation/index.html` was **not edited** by this lane (surgeon/lanes active).

## Deliverables
- `modules/blueprint-all.js` — 1,040,962 B, generated bundle, `node --check` OK.
  Exports `installBlueprintVoidCity(THREE, GLTFLoader, hostRenderer, opts)`.
- `modules/build-blueprint-all.py` — regenerates the bundle from
  `prototype/core.html` + modules; every transform asserted, fails loud on drift.
  Re-run after any prototype module change, then `node --check blueprint-all.js`.

## Inventory: blueprint vs CPL foundation (checked Dec 30 ~01:47 CST)
- Blueprint: `prototype/core.html` (24,852 B) + **26** files in
  `prototype/modules/`, of which **25** are in `assemble.py` order:
  world, economy, bots, factions, territory, gunfx, audio, camera2, character2,
  home, safestart, builder, minions, roster, interiors, world2, graphics,
  interactions, orientation, controls, hud2, creator-mode, clearview, feel, perf.
  `perf2.js` (1,044 B) is on disk but **not** in assemble order → excluded as dead.
  All 25 are clean `initX(G)` functions on the shared `G` contract (no imports).
- **Already in CPL `index.html`: none of the 25.** Zero `initWorld…initPerf`,
  zero `pce-` ids, zero `__game`. What CPL has instead: exact CPL city/library/
  void pads (24) + void-cosmos, exact Pink Cloud street, god-mode/fly/shoot
  inline, and a **mechanics stub inline in CPL city** (`const G={money:222,…}`,
  mechHud, 24 collectible-plushie spheres around z 18…−30, territory label).
  That stub duplicates blueprint mechanics and sits in CPL city — integrator
  should remove/replace it when wiring this bundle (also its `const G` is why
  blueprint code can never be pasted at CPL top level).
- `cpl-foundation/modules/` lane files (god-mode, mechanics-street, cpl-library,
  pink-enterable, billboards-void-ships) are **not imported** by index.html yet;
  index inlines its own copies. Same pattern available here, but see size note.

## Placement: which void pad
Void pads are hex plates r90 (180 across) at exact CPL coords (`voidCities`,
`window.__voidCities`). Blueprint world bounds are x[−124,124] z[−196,60]
(world2.js) = 248×256 — **does not fit any plate**, and every module uses
absolute local coords (colliders, minimap, home gate z=31, spawn z=45).
Offsetting into CPL's scene would require rewriting all of it — not exact code.

**Design: own scene, shared renderer.** Blueprint keeps its exact scene/camera/
player/`G`/fog/lights at local coords; only the host WebGLRenderer is shared.
While active, CPL tick calls `bp.tick()` (renders blueprint scene) and skips
CPL movement/render. Entry is a portal on the pad; the pad is the address,
the blueprint world is what's through the door.

**Recommended pad: "New City" (313, 0, 179)** — y=0, near CPL city, name fits a
whole game city arriving. Alternates: "Arena Core" (−360,0,−21, war theme) or
"Soul Home" (−218,0,−288). Pope/integrator picks; bundle takes `opts.voidCity`.

## Conflicts resolved in the bundle (exact list)
1. **THREE/scene/camera/renderer/player duplicates** — blueprint creates its own
   scene (bg 0x87c5e8, fog 37–88), camera (FOV62, far300), player group, sun.
   CPL's (bg 0x010008, FogExp2, FOV45, far12000, capsule player) untouched.
   Renderer: shared host renderer; blueprint's `new WebGLRenderer`, setSize,
   setPixelRatio, canvas append removed. It does set
   `hostRenderer.shadowMap.enabled=true` (CPL never enabled it; blueprint
   shadows need it — set at install, before first blueprint render).
2. **Top-level name collisions if pasted into CPL module scope** — `scene`,
   `camera`, `renderer`, `sun`, `clock`, `G` (CPL stub), `player` all already
   declared in index.html. Bundle wraps everything in
   `installBlueprintVoidCity(...)` function scope; nothing leaks.
3. **DOM id collisions** — CPL has `#hud`; blueprint core ids renamed `bp-*`
   (22 ids: bp-hud, bp-cross, bp-minimap, bp-select, …) in HTML, CSS (scoped
   under `#bp-root`), and every `$('…')`/`getElementById`/`querySelector('#…')`
   in core+modules. Module-created `pce-*` ids unchanged (none in CPL).
4. **Input fighting** — blueprint registers key/pointer/touch/wheel listeners on
   window/document/bare `addEventListener` (builder, creator-mode capture-phase,
   controls, hud2, interactions, interiors, minions, roster, perf, feel…) plus
   `setInterval`s (clearview, interactions, creator heartbeat). All are wrapped
   by gated shadows inside the bundle and **no-op while inactive**, so CPL
   god-mode/WASD never drives the blueprint player and vice versa.
   Tradeoff: creator-mode heartbeat/flush also pauses while inactive.
5. **Loops** — blueprint `animate()` rAF removed → `bp.tick()` driven by CPL
   tick; resize handler only fixes blueprint camera aspect (host owns size);
   `?autostart` removed (character select shows on first activation);
   `window.__game` → `window.__blueprintGame`.
6. **Size** — 1.04 MB. Do **not** inline into index.html. Lazy dynamic
   `import('./modules/blueprint-all.js')` on first portal entry so CPL load
   pays nothing until Pope enters the void city.

## Integrator wiring (index.html, ~15 lines, not done by Lane G)
```js
let bp = null;
async function enterBlueprint() {
  if (!bp) {
    const [{ installBlueprintVoidCity }, { GLTFLoader }] = await Promise.all([
      import('./modules/blueprint-all.js'),
      import('three/addons/loaders/GLTFLoader.js')]);
    bp = installBlueprintVoidCity(THREE, GLTFLoader, renderer,
      { voidCity: { name: 'New City', x: 313, y: 0, z: 179 } });
  }
  bp.setActive(true);
}
function exitBlueprint() { if (bp) bp.setActive(false); }
// in tick(), first line:  if (bp && bp.active) { bp.tick(); return; }
// portal: beacon/label on New City pad + ENTER button when CPL player
// within ~12 of (313,0,179); exit button (or home-gate) calls exitBlueprint()
// and leaves CPL player standing on the pad.
```
Also: delete the inline mechanics stub (`const G={money:222…}` … territory
interval) from CPL city, or it keeps duplicating money/supply in the wrong city.

## Verified / not verified
- Verified: generator transforms all asserted; `node --check blueprint-all.js`
  passes (catches duplicate declarations in bundle scope); 25/25 modules present
  in assemble order with sha manifest in bundle header; no `/*__MODULES__*/` or
  second `WebGLRenderer` left; all 22 core DOM ids renamed, none unrenamed.
- Not verified: runtime in browser (no live-browser in this lane) — first entry
  must be Pope-graded: select screen → spawn home block → shoot/economy/phone →
  exit back to pad → CPL city unchanged. GLB characters load from raw GitHub
  (same URL as prototype). Snapshot note: prototype modules were being edited
  by other lanes during this build (creator-mode 07:41 UTC); regenerate before
  wiring if modules changed after 07:47 UTC.
