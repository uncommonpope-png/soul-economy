// modules/core/portrait-cards.js — Stylized portrait cards for Don's View & Start Menu.
// Replaces flat text rows with expressive character cards synced to window.__faceRig3D
// moods (neutral / focused / angry / smirk / hurt). Zero external assets.

export const MAIN_EIGHT_PORTRAITS = [
  { id: 'mendie',     name: 'Mendie',             role: 'Boss / Anchor',     bg: '#3e2138', accent: '#ff8ec4', hair: '#2a1628', skin: '#c89270' },
  { id: 'honey',      name: 'Honey Blossom',      role: 'Market Strategist', bg: '#4a2b3c', accent: '#ffd08e', hair: '#6b3e26', skin: '#d4a17e' },
  { id: 'blackbunny', name: 'Blackbunny',         role: 'Recon Scout',       bg: '#1c202e', accent: '#7ce8ff', hair: '#121318', skin: '#b98562' },
  { id: 'drippy',     name: 'Drippy',             role: 'Street Enforcer',   bg: '#1f3636', accent: '#2ee6c8', hair: '#1d4c48', skin: '#a97250' },
  { id: 'spike',      name: 'Spike Pink Poison',  role: 'Heavy Bruiser',     bg: '#421a2d', accent: '#ff4b9a', hair: '#e8529e', skin: '#cf9a7a' },
  { id: 'jester',     name: 'Jester',             role: 'Wildcard',          bg: '#2b1f40', accent: '#c09bff', hair: '#38225a', skin: '#d8aa88' },
  { id: 'listen',     name: 'Listen',             role: 'Signal Runner',     bg: '#1d2d44', accent: '#62b0ff', hair: '#283850', skin: '#be8c6a' },
  { id: 'tag',        name: 'Tag',                role: 'Crew Captain',      bg: '#3c2e1c', accent: '#ffd978', hair: '#221c18', skin: '#c48d68' },
];

export function renderPortraitDataURL(spec, mood = 'neutral', size = 128) {
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  // Backdrop gradient
  const grad = g.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, spec.bg);
  grad.addColorStop(1, '#120c1c');
  g.fillStyle = grad; g.fillRect(0, 0, size, size);
  // Subtle halo ring
  g.strokeStyle = spec.accent; g.lineWidth = 3;
  g.beginPath(); g.arc(size / 2, size * 0.44, size * 0.34, 0, Math.PI * 2); g.stroke();
  // Shoulders
  g.fillStyle = spec.accent;
  g.beginPath(); g.ellipse(size / 2, size * 0.92, size * 0.34, size * 0.24, 0, 0, Math.PI * 2); g.fill();
  // Hair silhouette
  g.fillStyle = spec.hair;
  g.beginPath(); g.arc(size / 2, size * 0.42, size * 0.26, 0, Math.PI * 2); g.fill();
  // Face
  g.fillStyle = spec.skin;
  g.beginPath(); g.ellipse(size / 2, size * 0.45, size * 0.19, size * 0.22, 0, 0, Math.PI * 2); g.fill();
  // Brows by mood
  g.strokeStyle = '#1d1414'; g.lineWidth = 3; g.lineCap = 'round';
  const tilt = mood === 'angry' ? 4 : mood === 'hurt' ? -3 : 0;
  g.beginPath();
  g.moveTo(size * 0.39, size * 0.39 - tilt * 0.4); g.lineTo(size * 0.46, size * 0.39 + tilt * 0.6);
  g.moveTo(size * 0.61, size * 0.39 - tilt * 0.4); g.lineTo(size * 0.54, size * 0.39 + tilt * 0.6);
  g.stroke();
  // Eyes
  g.fillStyle = '#141016';
  g.beginPath(); g.arc(size * 0.43, size * 0.44, 3.2, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(size * 0.57, size * 0.44, 3.2, 0, Math.PI * 2); g.fill();
  // Mouth by mood
  g.beginPath();
  if (mood === 'smirk') g.arc(size * 0.50, size * 0.52, 7, 0.1, Math.PI * 0.85);
  else if (mood === 'angry' || mood === 'hurt') g.arc(size * 0.50, size * 0.57, 7, Math.PI * 1.15, Math.PI * 1.85);
  else { g.moveTo(size * 0.45, size * 0.54); g.lineTo(size * 0.55, size * 0.54); }
  g.stroke();
  return c.toDataURL('image/png');
}

export function getPortraitCards(mood = 'neutral') {
  return MAIN_EIGHT_PORTRAITS.map(p => ({ ...p, mood, img: renderPortraitDataURL(p, mood) }));
}
