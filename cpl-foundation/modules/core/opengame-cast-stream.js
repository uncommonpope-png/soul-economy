// modules/core/opengame-cast-stream.js — Lazy-streamed OpenGame rigged NPC cast.
// Zero bytes committed to GitHub Pages! Streams remote GLBs on demand when the
// player walks within STREAM_RADIUS (48m). Respects OpenGame license (streamed
// at runtime, never redistributed inside repo or asset packs).
// Populates Pink Cloud, Market Row, Café, South Harbor & all 3 Void Cities.

export const OPENGAME_CAST = [
  {
    id: 'istra-echo-of-tideland', name: 'Tideland Echo', district: 'South Harbor',
    role: 'Night Trader', x: -12, z: 98, routine: 'watches incoming skiffs',
    line: 'South Harbor stays quiet until the neon skiffs roll in.',
    model: 'https://characters.opengame.io/p/istra-echo-of-tideland.eb854e583fe85e5e.glb?via=mcp',
    picture: 'https://characters.opengame.io/i/istra-echo-of-tideland/t-front.a105da73633a1723.1024.webp',
  },
  {
    id: 'istra-pollen-of-glasshouse', name: 'Pollen', district: 'Pink Cloud Café',
    role: 'Café Keeper', x: -14, z: -2, routine: 'tends espresso bar & planters',
    line: 'Warm mug on the house if the 222 lantern is glowing.',
    model: 'https://characters.opengame.io/p/istra-pollen-of-glasshouse.77742d798aac94f8.glb?via=mcp',
    picture: 'https://characters.opengame.io/i/istra-pollen-of-glasshouse/t-front.ae25db59aba42d2b.1024.webp',
  },
  {
    id: 'istra-echo-of-observatory', name: 'Observatory Echo', district: 'Market Row',
    role: 'Market Broker', x: 14, z: 32, routine: 'tracks dawn chalk prices',
    line: 'Plushie demand spiked after the War Row dust-up.',
    model: 'https://characters.opengame.io/p/istra-echo-of-observatory.c4e9a1bffc469563.glb?via=mcp',
    picture: 'https://characters.opengame.io/i/istra-echo-of-observatory/t-front.fdb7db43acd04837.1024.webp',
  },
  {
    id: 'clockwork-wood-sailor-henrik', name: 'Henrik Pinepeg', district: 'South Harbor',
    role: 'Harbor Skipper', x: 22, z: 104, routine: 'checks mooring lines',
    line: 'Press G near any skiff — watch the bow wake cut the harbor.',
    model: 'https://characters.opengame.io/p/clockwork-wood-sailor-henrik.cee965d349f64abf.glb?via=mcp',
    picture: 'https://characters.opengame.io/i/clockwork-wood-sailor-henrik/t-front.d33a5d1f041f746d.1024.webp',
  },
  {
    id: 'bram-mertens', name: 'Bram Mertens', district: 'War Row',
    role: 'Street Mechanic', x: 32, z: -22, routine: 'tunes parked rides',
    line: 'Receipt Special handles wet turns better once you respect the slip.',
    model: 'https://characters.opengame.io/p/bram-mertens.d20307437120b2cd.glb?via=mcp',
    picture: 'https://characters.opengame.io/i/bram-mertens/t-front.b7db9b60d577ddae.1024.webp',
  },
  {
    id: 'caua-teixeira', name: 'Caua Teixeira', district: 'West Plaza',
    role: 'Street Runner', x: -34, z: -12, routine: 'runs couriers across blocks',
    line: 'Word moves faster than bullets on West Plaza.',
    model: 'https://characters.opengame.io/p/caua-teixeira.721818e68ed41f37.glb?via=mcp',
    picture: 'https://characters.opengame.io/i/caua-teixeira/t-front.fe1278e2a72e1580.1024.webp',
  },
  {
    id: 'rohan-singh', name: 'Rohan Singh', district: 'Market Row',
    role: 'Night Block DJ', x: -6, z: 46, routine: 'spins dusk sets',
    line: 'When the lantern brightens, the whole block drops bass.',
    model: 'https://characters.opengame.io/p/rohan-singh.c03172f7d1535345.glb?via=mcp',
    picture: 'https://characters.opengame.io/i/rohan-singh/t-front.84140b805661486c.1024.webp',
  },
  {
    id: 'jackal-guardian-anpu', name: 'Dunewarden', district: 'Ember Void',
    role: 'Ash Tree Sentinel', x: -116, z: -96, routine: 'guards the Ash Tree',
    line: 'Ember remembers the first spark ever traded for a soul.',
    model: 'https://characters.opengame.io/p/jackal-guardian-anpu.775e9b12666a0f64.glb?via=mcp',
    picture: 'https://characters.opengame.io/i/jackal-guardian-anpu/t-front.94c64f62fb65c899.1024.webp',
  },
  {
    id: 'magneto-monk-dawa', name: 'Dawa Tsering', district: 'Frost Void',
    role: 'Fountain Keeper', x: 116, z: -96, routine: 'keeps the Frozen Fountain',
    line: 'Silence preserves what heat burns away.',
    model: 'https://characters.opengame.io/p/magneto-monk-dawa.db669941ba7c1616.glb?via=mcp',
    picture: 'https://characters.opengame.io/i/magneto-monk-dawa/t-front.8159e9176d08f7e5.1024.webp',
  },
  {
    id: 'vashka-soryx', name: 'Vashka Soryx', district: 'Storm Void',
    role: 'Kite Pole Envoy', x: 4, z: -180, routine: 'reads wind off the Kite Pole',
    line: 'Every turf flip below sends lightning up this pole.',
    model: 'https://characters.opengame.io/p/vashka-soryx.89c0c444b558d2d1.glb?via=mcp',
    picture: 'https://characters.opengame.io/i/vashka-soryx/t-front.9fd9ab0ecd807c38.1024.webp',
  },
];

export const STREAM_RADIUS = 48;

export function createOpenGameCastStreamer(ctx) {
  const { THREE, scene, player, loadGLB } = ctx;
  const root = new THREE.Group();
  root.name = 'opengame-cast-stream-root';
  scene.add(root);

  const slots = OPENGAME_CAST.map(spec => {
    const g = new THREE.Group();
    g.position.set(spec.x, 0, spec.z);
    // Lightweight placeholder marker until remote GLB streams in
    const marker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.30, 1.55, 8),
      new THREE.MeshStandardMaterial({ color: 0x62f2d8, transparent: true, opacity: 0.42, roughness: 0.7 })
    );
    marker.position.y = 0.78;
    g.add(marker);
    root.add(g);
    return { ...spec, group: g, marker, loading: false, loaded: false, failed: false, body: null };
  });

  async function tryStream(slot) {
    if (slot.loading || slot.loaded || slot.failed || typeof loadGLB !== 'function') return;
    slot.loading = true;
    try {
      const gltf = await loadGLB(slot.model);
      const body = gltf && gltf.scene ? gltf.scene : gltf;
      if (body) {
        slot.group.remove(slot.marker);
        slot.group.add(body);
        slot.body = body;
        slot.loaded = true;
      } else {
        slot.failed = true;
      }
    } catch (e) {
      slot.failed = true;
    } finally {
      slot.loading = false;
    }
  }

  let checkAccum = 0;
  function step(dt) {
    if (!player || !player.position) return;
    checkAccum += dt;
    if (checkAccum < 0.75) return;
    checkAccum = 0;
    const px = player.position.x, pz = player.position.z;
    for (const s of slots) {
      if (s.loaded || s.loading || s.failed) continue;
      if (Math.hypot(px - s.x, pz - s.z) <= STREAM_RADIUS) {
        tryStream(s);
      }
    }
  }

  function stats() {
    return {
      total: slots.length,
      loaded: slots.filter(s => s.loaded).length,
      loading: slots.filter(s => s.loading).length,
      failed: slots.filter(s => s.failed).length,
      pagesBytesAdded: 0,
    };
  }

  return { slots, step, stats, cast: OPENGAME_CAST };
}
