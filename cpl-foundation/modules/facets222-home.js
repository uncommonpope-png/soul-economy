// facets222-home.js — Pope Dec 30 2026 surgeon switch: blueprint piece
// THE 222 FACETS gang into the CPL foundation main game. Gang logic is
// the EXACT rival-gang-acid-tax/gang.js, copied byte-for-byte to
// modules/gang-222.js (sha cf5ebb9e) and side-effect imported here; it
// exposes globalThis.Facets222. Roster/colors/outfits below come ONLY
// from that exact module — nothing invented in this file.
//
// Their home is Soul Arena (faction-void-cities.js facets222 entry:
// own void city, own color). This stamps the six facets around that
// ring: one banner + name/role sign per facet in her own colorway,
// hair color as the tell. Bodies are NOT faked here — facet GLBs load
// lazy from Everything Building when Pope picks them; until then the
// banners mark each facet's spot on her own turf.
import './gang-222.js';
import { FACTION_VOID_CITIES } from './faction-void-cities.js';

export function installFacets222Home(THREE, scene, opts = {}) {
  const api = globalThis.Facets222;
  if (!api || !Array.isArray(api.ROSTER)) throw new Error('Facets222 exact gang module did not load');
  const home = FACTION_VOID_CITIES.find(f => f.id === 'facets222');
  const cx = opts.x ?? home.x, cy = opts.y ?? home.y, cz = opts.z ?? home.z;
  const group = new THREE.Group();
  group.name = 'facets222-home-soul-arena';
  group.position.set(cx, cy, cz);
  const signs = [];
  api.ROSTER.forEach((m, i) => {
    const a = (i / api.ROSTER.length) * Math.PI * 2;
    const spot = new THREE.Group();
    spot.name = 'facet-' + m.id;
    spot.position.set(Math.cos(a) * 11, 0, Math.sin(a) * 11);
    spot.rotation.y = -a + Math.PI / 2;
    const primary = new THREE.Color(m.colors.primary);
    const accent = new THREE.Color(m.colors.accent);
    // facet ground disc in her primary colorway color
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 32),
      new THREE.MeshBasicMaterial({ color: primary, transparent: true, opacity: 0.4, side: THREE.DoubleSide }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 1.25; spot.add(disc);
    // banner pole + flag: primary flag, accent stripe (her outfit colors)
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 9, 10),
      new THREE.MeshStandardMaterial({ color: 0x141014, roughness: 0.6 }));
    pole.position.y = 5.5; spot.add(pole);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.0, 0.1),
      new THREE.MeshStandardMaterial({ color: primary, emissive: primary, emissiveIntensity: 0.5, roughness: 0.7 }));
    flag.position.set(1.8, 8.6, 0); spot.add(flag);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.45, 0.12),
      new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.6, roughness: 0.7 }));
    stripe.position.set(1.8, 7.85, 0); spot.add(stripe);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 16, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(m.hair.color) }));
    orb.position.y = 10.3; spot.add(orb);
    // name sign: facet name, role, hair tell — exact roster text
    try {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(5,5,16,0.85)'; g.fillRect(0, 0, 1024, 256);
      g.strokeStyle = m.colors.accent; g.lineWidth = 10; g.strokeRect(8, 8, 1008, 240);
      g.textAlign = 'center';
      g.fillStyle = m.colors.primary; g.font = '900 84px system-ui,sans-serif';
      g.fillText(m.name.toUpperCase(), 512, 100);
      g.fillStyle = '#ffffff'; g.font = '800 54px system-ui,sans-serif';
      g.fillText(m.role + ' · THE 222 FACETS', 512, 176);
      g.fillStyle = m.hair.color; g.fillRect(312, 200, 400, 26);
      const tex = new THREE.CanvasTexture(c);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      spr.scale.set(13, 3.25, 1); spr.position.y = 12.6; spot.add(spr); signs.push(spr);
    } catch (e) { /* sign is decoration; banner still marks her spot */ }
    group.add(spot);
  });
  scene.add(group);
  return {
    group, signs, gang: api.GANG,
    roster: api.ROSTER.map(m => ({ id: m.id, name: m.name, role: m.role, colors: m.colors, outfit: m.outfit })),
    home: { voidCity: home.voidCity, x: cx, y: cy, z: cz },
  };
}
