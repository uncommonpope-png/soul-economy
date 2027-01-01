// modules/core/live-hud-overlay.js — Clean, sharp high-contrast Action HUD.
// ZERO emoji soup, ZERO cluttered rounded pills!
//   - Wanted Stars (hidden at 0★, crisp gold/crimson corner pips when active)
//   - Directional Red Hit-Arc around center when shot
//   - Punchy Brawl / Kill-Streak callout (JAB / CROSS / HEAVY KO / 3X STREAK)
//   - Hairline Active Event strip (hidden when idle)
//   - Minimal [E] TALK prompt only near dialogue contacts

export function createLiveHudOverlay(ctx = {}) {
  const { player } = ctx;
  if (typeof document === 'undefined') {
    return { step: () => {}, destroy: () => {} };
  }

  // Minimal Wanted Stars (only shown when > 0)
  const starsEl = document.createElement('div');
  starsEl.id = 'atlas-wanted-stars';
  starsEl.style.cssText = 'position:fixed;top:16px;right:18px;z-index:9940;display:none;font:900 18px system-ui,sans-serif;letter-spacing:3px;text-shadow:0 2px 6px rgba(0,0,0,.85);pointer-events:none;';
  document.body.appendChild(starsEl);

  // Sharp hairline active event line (hidden when idle)
  const evPill = document.createElement('div');
  evPill.id = 'atlas-event-pill';
  evPill.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:9940;display:none;background:rgba(8,8,10,.78);border-left:3px solid #f5d061;padding:5px 12px;color:#fff;font:700 11px ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;pointer-events:none;white-space:nowrap;';
  document.body.appendChild(evPill);

  // Directional Red Hit-Arc (shows where bullets came from)
  const hitArc = document.createElement('div');
  hitArc.id = 'atlas-hit-arc';
  hitArc.style.cssText = 'position:fixed;left:50%;top:50%;width:140px;height:140px;margin:-70px 0 0 -70px;border-radius:50%;border:4px solid transparent;border-top-color:#ff2244;z-index:9942;pointer-events:none;opacity:0;transition:opacity .08s linear;';
  document.body.appendChild(hitArc);

  // Punchy Brawl / Streak callout (below crosshair)
  const brawlCall = document.createElement('div');
  brawlCall.id = 'atlas-brawl-callout';
  brawlCall.style.cssText = 'position:fixed;left:50%;top:62%;transform:translateX(-50%);z-index:9943;font:900 20px system-ui,sans-serif;letter-spacing:.12em;color:#f5d061;text-shadow:0 2px 10px #000;pointer-events:none;opacity:0;transition:opacity .15s ease;';
  document.body.appendChild(brawlCall);

  // Minimal [E] TALK prompt
  const talkPill = document.createElement('button');
  talkPill.id = 'atlas-talk-pill';
  talkPill.style.cssText = 'position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:9945;display:none;background:rgba(8,8,10,.88);color:#fff;border:1px solid #f5d061;padding:6px 14px;font:700 11px ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;';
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

  // Register every contextual overlay cleanly with Betty's hud-registry-dec31.js
  function registerAll() {
    if (typeof window !== 'undefined' && window.__hudRegistry && window.__hudRegistry.register) {
      window.__hudRegistry.register('atlas-wanted-stars', starsEl, 'contextual');
      window.__hudRegistry.register('atlas-event-pill', evPill, 'contextual');
      window.__hudRegistry.register('atlas-hit-arc', hitArc, 'contextual');
      window.__hudRegistry.register('atlas-brawl-callout', brawlCall, 'contextual');
      window.__hudRegistry.register('atlas-talk-pill', talkPill, 'contextual');
    }
  }
  registerAll();

  let accum = 0;
  function step(dt) {
    if (accum === 0) registerAll(); // retry once if registry loaded later
    // Smooth high-frequency hit arc & brawl callout
    const brawl = window.__brawlAction && window.__brawlAction.state;
    if (brawl) {
      if (brawl.hitArcAlpha > 0.02) {
        const deg = brawl.lastHitFromAngle !== null ? (brawl.lastHitFromAngle * 180 / Math.PI) : 0;
        hitArc.style.transform = `rotate(${deg}deg)`;
        hitArc.style.opacity = String(brawl.hitArcAlpha.toFixed(2));
      } else {
        hitArc.style.opacity = '0';
      }
      if (brawl.hitLabelT > 0 && brawl.hitLabel) {
        brawlCall.textContent = brawl.hitLabel;
        brawlCall.style.opacity = String(Math.min(1, brawl.hitLabelT * 2.4).toFixed(2));
      } else {
        brawlCall.style.opacity = '0';
      }
    }

    accum += dt;
    if (accum < 0.2) return;
    accum = 0;

    // Wanted Stars (hidden when 0)
    const stars = (window.__crimeKit && window.__crimeKit.state && window.__crimeKit.state.stars) || 0;
    if (stars > 0) {
      starsEl.textContent = '★'.repeat(stars) + '☆'.repeat(5 - stars);
      starsEl.style.color = stars >= 4 ? '#ff2a55' : stars >= 2 ? '#ff9933' : '#f5d061';
      starsEl.style.display = 'block';
    } else {
      starsEl.style.display = 'none';
    }

    // Active Event / Job strip
    const ev = window.__worldEvents && window.__worldEvents.activeEvent;
    const job = window.__crimeKit && window.__crimeKit.state && window.__crimeKit.state.activeJob;
    if (ev && player && player.position) {
      const dist = Math.round(Math.hypot(player.position.x - ev.x, player.position.z - ev.z));
      evPill.textContent = `${ev.name}  //  ${dist}M  //  ${Math.ceil(ev.timeLeft)}S  //  +$${ev.reward}`;
      evPill.style.display = 'block';
    } else if (job && player && player.position) {
      const dist = Math.round(Math.hypot(player.position.x - job.target.x, player.position.z - job.target.z));
      evPill.textContent = `${job.name}  //  ${dist}M  //  ${Math.ceil(job.timeLeft)}S  //  +$${job.reward}`;
      evPill.style.display = 'block';
    } else {
      evPill.style.display = 'none';
    }

    // Nearest Talking Contact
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
      talkPill.textContent = `[E] ${best.name}`;
      talkPill.style.display = 'block';
    } else {
      talkPill.style.display = 'none';
    }
  }

  function destroy() {
    starsEl.remove();
    evPill.remove();
    hitArc.remove();
    brawlCall.remove();
    talkPill.remove();
  }

  return { step, destroy };
}
