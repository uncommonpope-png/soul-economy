// modules/core/live-hud-overlay.js — Clean minimal HUD overlay surfacing:
//   - Wanted Stars (0..5★ from window.__crimeKit, pulses at 4-5★)
//   - Collectible Soul Notes count (X/8 from window.__soulNotesWorld)
//   - Active World Event / Timed Job pill (distance, countdown, payout)
//   - Proximity [E] Talk prompt near Vex / Sable / Nori dialogue contacts
//   - Tiny quick-trigger pills: Cutscene, Suitcase Replay, Trigger Event
// Non-blocking (pointer-events:none on containers), throttled DOM updates (5 Hz).
// Leaves #mousepad, #fireBtn, phone & zoom camera completely untouched.

export function createLiveHudOverlay(ctx = {}) {
  const { player } = ctx;
  if (typeof document === 'undefined') {
    return { step: () => {}, destroy: () => {} };
  }

  // Top-right compact status chip (Wanted + Notes + Replay buttons)
  const chip = document.createElement('div');
  chip.id = 'atlas-live-hud';
  chip.style.cssText = 'position:fixed;top:12px;right:12px;z-index:9940;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;font:600 12px system-ui,sans-serif;color:#fff;';

  const topRow = document.createElement('div');
  topRow.style.cssText = 'display:flex;align-items:center;gap:8px;background:rgba(12,8,22,.72);border:1px solid rgba(255,214,102,.32);border-radius:999px;padding:5px 11px;backdrop-filter:blur(6px);';

  const starsEl = document.createElement('span');
  starsEl.style.cssText = 'letter-spacing:1px;font-size:13px;';
  starsEl.textContent = '☆☆☆☆☆';

  const sep = document.createElement('span');
  sep.style.cssText = 'opacity:.35;';
  sep.textContent = '|';

  const notesEl = document.createElement('span');
  notesEl.style.cssText = 'color:#ffd666;';
  notesEl.textContent = '📝 0/8';

  topRow.appendChild(starsEl);
  topRow.appendChild(sep);
  topRow.appendChild(notesEl);

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:5px;pointer-events:auto;';
  const mkBtn = (label, title, onClick) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.title = title;
    b.style.cssText = 'background:rgba(16,10,28,.78);color:#ffe8a8;border:1px solid rgba(255,105,180,.42);border-radius:999px;padding:4px 8px;font:600 11px system-ui,sans-serif;cursor:pointer;';
    b.onclick = onClick;
    return b;
  };
  btnRow.appendChild(mkBtn('🎬', 'Play Pink Cloud Arrival Cutscene', () => {
    if (window.__cutsceneDirector) window.__cutsceneDirector.play('pink-arrival');
  }));
  btnRow.appendChild(mkBtn('🧳', 'Replay Matrix Suitcase Loader', () => {
    if (window.__suitcaseLoader) window.__suitcaseLoader.replay();
  }));
  btnRow.appendChild(mkBtn('⚡', 'Start Next World Event', () => {
    if (window.__worldEvents) window.__worldEvents.triggerEvent();
  }));

  chip.appendChild(topRow);
  chip.appendChild(btnRow);
  document.body.appendChild(chip);

  // Top-center compact event pill (hidden when idle)
  const evPill = document.createElement('div');
  evPill.id = 'atlas-event-pill';
  evPill.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:9940;display:none;background:rgba(16,10,28,.86);border:1px solid rgba(69,245,220,.55);border-radius:999px;padding:6px 14px;color:#fff;font:600 12px system-ui,sans-serif;pointer-events:none;box-shadow:0 4px 16px rgba(0,0,0,.45);white-space:nowrap;';
  document.body.appendChild(evPill);

  // Proximity [E] Talk pill (hidden when far from dialogue contacts)
  const talkPill = document.createElement('button');
  talkPill.id = 'atlas-talk-pill';
  talkPill.style.cssText = 'position:fixed;left:50%;bottom:124px;transform:translateX(-50%);z-index:9945;display:none;background:rgba(20,12,34,.92);color:#ffd666;border:1px solid rgba(255,214,102,.65);border-radius:999px;padding:7px 14px;font:700 12px system-ui,sans-serif;cursor:pointer;';
  let nearContact = null;
  talkPill.onclick = () => {
    if (nearContact && window.__cityRollout && window.__cityRollout.openDialogue) {
      window.__cityRollout.openDialogue(nearContact);
    }
  };
  document.body.appendChild(talkPill);

  if (typeof addEventListener !== 'undefined') {
    addEventListener('keydown', e => {
      if (e.code === 'KeyE' && nearContact && window.__cityRollout && window.__cityRollout.openDialogue) {
        window.__cityRollout.openDialogue(nearContact);
      }
    });
  }

  let accum = 0;
  function step(dt) {
    accum += dt;
    if (accum < 0.2) return; // throttled 5 Hz DOM updates
    accum = 0;

    // 1. Wanted Stars
    const stars = (window.__crimeKit && window.__crimeKit.state && window.__crimeKit.state.stars) || 0;
    let sText = '';
    for (let i = 0; i < 5; i++) sText += i < stars ? '★' : '☆';
    starsEl.textContent = sText;
    starsEl.style.color = stars >= 4 ? '#ff3355' : stars >= 2 ? '#ffaa33' : stars >= 1 ? '#ffd666' : 'rgba(255,255,255,.45)';

    // 2. Soul Notes Counter
    const sn = window.__soulNotesWorld && window.__soulNotesWorld.stats ? window.__soulNotesWorld.stats() : null;
    if (sn) notesEl.textContent = `📝 ${sn.notesCollected}/${sn.notesTotal}`;

    // 3. Active World Event or Timed Job pill
    const ev = window.__worldEvents && window.__worldEvents.activeEvent;
    const job = window.__crimeKit && window.__crimeKit.state && window.__crimeKit.state.activeJob;
    if (ev && player && player.position) {
      const dist = Math.round(Math.hypot(player.position.x - ev.x, player.position.z - ev.z));
      evPill.textContent = `⚡ ${ev.name} · ${dist}m · ${Math.ceil(ev.timeLeft)}s · +$${ev.reward}`;
      evPill.style.display = 'block';
    } else if (job && player && player.position) {
      const dist = Math.round(Math.hypot(player.position.x - job.target.x, player.position.z - job.target.z));
      evPill.textContent = `🎯 ${job.name} · ${dist}m · ${Math.ceil(job.timeLeft)}s · +$${job.reward}`;
      evPill.style.display = 'block';
    } else {
      evPill.style.display = 'none';
    }

    // 4. Nearest Talking Contact
    const contacts = (window.__cityRollout && window.__cityRollout.contacts) || [];
    let best = null, bd = 5.5;
    if (player && player.position) {
      for (const c of contacts) {
        const d = Math.hypot(player.position.x - c.x, player.position.z - c.z);
        if (d < bd) { bd = d; best = c; }
      }
    }
    nearContact = best;
    if (best) {
      talkPill.textContent = `[E] Talk to ${best.name}`;
      talkPill.style.display = 'block';
    } else {
      talkPill.style.display = 'none';
    }
  }

  function destroy() {
    chip.remove();
    evPill.remove();
    talkPill.remove();
  }

  return { step, destroy };
}
