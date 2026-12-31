// modules/core/city-rollout-void.js — Rolls hero-block trees citywide with
// per-district palettes + Faction Void City myth landmarks + interactive
// in-world dialogue/mission/recruit/deal contacts (talking bodies, not rows).
// Zero external downloads; runs on single rAF tick via aaa-graphics.js.

import { seededRng } from './world-craft.js';

export const DISTRICT_TREE_ZONES = [
  { name: 'Market Row',   cx: 0,   cz: 48,  spread: 32, count: 6, canopyColor: 0xe6b85c, trunkColor: 0x453526 },
  { name: 'War Row',      cx: 38,  cz: -32, spread: 24, count: 5, canopyColor: 0x8f4e3a, trunkColor: 0x2c221e },
  { name: 'Police Block', cx: 56,  cz: -28, spread: 18, count: 4, canopyColor: 0x3b6e66, trunkColor: 0x332d28 },
  { name: 'West Plaza',   cx: -38, cz: -14, spread: 22, count: 5, canopyColor: 0x8a92c9, trunkColor: 0x3d3632 },
];

export const VOID_CITIES = [
  { id: 'ember', name: 'Ember Void', x: -120, z: -100, color: 0xff7733, prop: 'ash-tree',        myth: 'The Ash Tree still holds the first spark traded for a soul.' },
  { id: 'frost', name: 'Frost Void', x:  120, z: -100, color: 0x7ce8ff, prop: 'frozen-fountain', myth: 'The Frozen Fountain stopped the night the market went silent.' },
  { id: 'storm', name: 'Storm Void', x:    0, z: -185, color: 0xb88eff, prop: 'kite-pole',       myth: 'The Kite Pole hums whenever a turf block flips below.' },
];

export const DIALOGUE_CONTACTS = [
  {
    id: 'broker', name: 'Vex (Crew Broker)', x: 6.5, z: -18, color: 0xff8ec4,
    greeting: 'Word travels fast. Want muscle that walks into Pink Cloud with you?',
    choices: [
      { label: 'Recruit Ally ($150)', action: 'recruit', cost: 150, reply: 'Done — watch your six out on War Row.' },
      { label: 'Hear Block Gossip',   action: 'gossip',  cost: 0,   reply: 'Receipts been nervy since someone tore down the receipt nails.' },
      { label: 'Leave',               action: 'close',   cost: 0,   reply: 'Lantern stays lit.' },
    ],
  },
  {
    id: 'fixer', name: 'Sable (Mission Fixer)', x: -7.5, z: 24, color: 0xffcf70,
    greeting: 'War Row is hot and Market Row is short plushies. Pick a job.',
    choices: [
      { label: 'Drop Run (+$90)', action: 'mission', reward: 90, reply: 'Cash hit your pocket — keep supply moving.' },
      { label: 'Check Turf Status', action: 'status', reward: 0, reply: 'Capture blocks and the 222 lanterns burn brighter.' },
      { label: 'Leave', action: 'close', reward: 0, reply: 'Stay sharp.' },
    ],
  },
  {
    id: 'trader', name: 'Nori (Wholesale Deal)', x: 11.5, z: 28, color: 0x45f5dc,
    greeting: 'Wholesale crates stacking nicely. Ready to move a quick bundle?',
    choices: [
      { label: 'Flip Bundle (+$75)', action: 'deal', reward: 75, reply: 'Pleasure doing business — Soul Economy keeps spinning.' },
      { label: 'Ask About Void', action: 'void', reward: 0, reply: 'Ember has the ash tree, Frost the fountain, Storm the kite pole.' },
      { label: 'Leave', action: 'close', reward: 0, reply: 'See you at dusk.' },
    ],
  },
];

export function createCityRolloutVoid(ctx) {
  const { THREE, scene, player } = ctx;
  const root = new THREE.Group();
  root.name = 'city-rollout-void-root';
  scene.add(root);

  const swayCrowns = [];
  const voidBeacons = [];
  const seenVoid = new Set();

  // 1. District-specific citywide trees (breaks copy-paste look!)
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 3.2, 7);
  const leafGeo = new THREE.PlaneGeometry(1.85, 1.55);
  const shadeGeo = new THREE.CircleGeometry(2.8, 12);
  const shadeMat = new THREE.MeshBasicMaterial({ color: 0x05030c, transparent: true, opacity: 0.28, depthWrite: false });

  for (const zone of DISTRICT_TREE_ZONES) {
    const trunkMat = new THREE.MeshStandardMaterial({ color: zone.trunkColor, roughness: 0.92, metalness: 0.04 });
    const leafMat = new THREE.MeshStandardMaterial({ color: zone.canopyColor, roughness: 0.80, metalness: 0.04, side: THREE.DoubleSide });
    for (let i = 0; i < zone.count; i++) {
      const r = seededRng(zone.cx * 13 + zone.cz * 7 + i * 31);
      const ang = (i / zone.count) * Math.PI * 2 + (r() - 0.5) * 0.4;
      const dist = 6 + r() * zone.spread;
      const tx = zone.cx + Math.cos(ang) * dist;
      const tz = zone.cz + Math.sin(ang) * dist;

      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.6; trunk.castShadow = true;
      tg.add(trunk);

      const shade = new THREE.Mesh(shadeGeo, shadeMat);
      shade.rotation.x = -Math.PI / 2; shade.position.y = 0.03;
      tg.add(shade);

      const crown = new THREE.Group();
      crown.position.y = 3.2;
      for (let c = 0; c < 6; c++) {
        const card = new THREE.Mesh(leafGeo, leafMat);
        card.position.set((r() - 0.5) * 1.4, (r() - 0.2) * 1.1, (r() - 0.5) * 1.4);
        card.rotation.set((r() - 0.5) * 0.8, (c / 6) * Math.PI, (r() - 0.5) * 0.6);
        crown.add(card);
      }
      tg.add(crown);
      root.add(tg);
      swayCrowns.push({ group: crown, phase: r() * 6.28 });
    }
  }

  // 2. Three Faction Void Cities — unique myth prop + colored sky beacon
  for (const v of VOID_CITIES) {
    const vg = new THREE.Group();
    vg.position.set(v.x, 0, v.z);

    // Subtle colored district beacon column
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 1.4, 48, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: v.color, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide })
    );
    beacon.position.y = 24;
    vg.add(beacon);

    // Unique SoulNotes myth prop
    if (v.prop === 'ash-tree') {
      const ashTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 8.5, 8), new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.96 }));
      ashTrunk.position.y = 4.25; vg.add(ashTrunk);
      const embers = new THREE.Mesh(new THREE.SphereGeometry(2.8, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff7733, transparent: true, opacity: 0.45 }));
      embers.position.y = 9.0; vg.add(embers);
    } else if (v.prop === 'frozen-fountain') {
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5.0, 1.1, 14), new THREE.MeshStandardMaterial({ color: 0x8ad8f0, roughness: 0.2, metalness: 0.6 }));
      basin.position.y = 0.55; vg.add(basin);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6.2, 7), new THREE.MeshStandardMaterial({ color: 0xb8f4ff, roughness: 0.12, metalness: 0.7, transparent: true, opacity: 0.85 }));
      spire.position.y = 3.6; vg.add(spire);
    } else if (v.prop === 'kite-pole') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 15, 6), new THREE.MeshStandardMaterial({ color: 0x2c2840, roughness: 0.65, metalness: 0.55 }));
      pole.position.y = 7.5; vg.add(pole);
      const kite = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 0.12), new THREE.MeshBasicMaterial({ color: 0xb88eff }));
      kite.position.set(1.8, 14.2, 0.5); kite.rotation.z = Math.PI / 4; vg.add(kite);
    }

    root.add(vg);
    voidBeacons.push({ ...v, group: vg, beacon });
  }

  // 3. Interactive talking contacts (in-world bodies + branching dialogue UI!)
  const contacts = [];
  for (const c of DIALOGUE_CONTACTS) {
    const cg = new THREE.Group();
    cg.position.set(c.x, 0, c.z);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.30, 1.18, 10),
      new THREE.MeshStandardMaterial({ color: c.color, roughness: 0.68, metalness: 0.12 })
    );
    body.position.y = 0.88; cg.add(body);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xc89270, roughness: 0.8 })
    );
    head.position.y = 1.66; cg.add(head);
    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: c.color })
    );
    marker.position.y = 2.25; cg.add(marker);
    root.add(cg);
    contacts.push({ ...c, group: cg, marker });
  }

  // Lightweight branching dialogue modal
  let dlgEl = null;
  function openDialogue(contact) {
    if (typeof document === 'undefined' || !contact) return;
    if (dlgEl) dlgEl.remove();
    dlgEl = document.createElement('div');
    dlgEl.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:9990;width:min(380px,92vw);background:rgba(16,10,26,.92);border:1px solid rgba(255,214,102,.55);border-radius:14px;padding:14px 16px;color:#fff;font:14px system-ui,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.55);';
    const title = document.createElement('div');
    title.style.cssText = 'font-weight:700;color:#ffd666;margin-bottom:4px;';
    title.textContent = contact.name;
    const msg = document.createElement('div');
    msg.style.cssText = 'opacity:.92;margin-bottom:10px;line-height:1.35;';
    msg.textContent = contact.greeting;
    const btns = document.createElement('div');
    btns.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';
    for (const ch of contact.choices) {
      const b = document.createElement('button');
      b.textContent = ch.label;
      b.style.cssText = 'background:rgba(255,105,180,.22);color:#fff;border:1px solid rgba(255,105,180,.55);border-radius:8px;padding:6px 10px;font:600 12px system-ui,sans-serif;cursor:pointer;';
      b.onclick = () => {
        if (ch.action === 'close') { dlgEl.remove(); dlgEl = null; return; }
        if (ch.action === 'recruit' && window.__playable && window.__playable.spawnAlly) window.__playable.spawnAlly();
        if (ch.reward && window.__cplWallet && window.__cplWallet.add) window.__cplWallet.add(ch.reward, ch.action);
        msg.textContent = ch.reply;
      };
      btns.appendChild(b);
    }
    dlgEl.appendChild(title); dlgEl.appendChild(msg); dlgEl.appendChild(btns);
    document.body.appendChild(dlgEl);
  }

  let tAccum = 0;
  function step(dt) {
    tAccum += dt;
    for (const cr of swayCrowns) {
      cr.group.rotation.z = Math.sin(tAccum * 1.1 + cr.phase) * 0.032;
    }
    for (const c of contacts) {
      c.marker.rotation.y += dt * 1.8;
      c.marker.position.y = 2.25 + Math.sin(tAccum * 2.2 + c.x) * 0.12;
    }
    // Void entry myth toast
    if (player && player.position) {
      for (const v of voidBeacons) {
        if (seenVoid.has(v.id)) continue;
        if (Math.hypot(player.position.x - v.x, player.position.z - v.z) < 42) {
          seenVoid.add(v.id);
          if (typeof window !== 'undefined' && window.__playable && window.__playable.showToast) {
            window.__playable.showToast(`${v.name}: ${v.myth}`, 4500);
          }
        }
      }
    }
  }

  return {
    districtTreeCount: swayCrowns.length,
    voidCities: voidBeacons,
    contacts,
    openDialogue,
    step,
  };
}
