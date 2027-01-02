// Pink Cloud V2 — Soul Blade Melee Duels, Lock-On, Dodge, Parry & Reactive Trash-Talk
// Act VI (Phases 51-60) — clean zero-legacy module.

const COMBO = [
  { name: 'SOUL CUT', dmg: 30, reach: 2.8, col: 0xff2e9a },
  { name: 'PINK ARC', dmg: 38, reach: 3.1, col: 0x19e6ff },
  { name: '222 FINISHER', dmg: 55, reach: 3.4, col: 0xffd23f },
];

const BARKS = {
  hit: ['Too slow.', 'Stay back.', 'Feel that?', 'That was clean.'],
  kill: ['222. Next.', 'Folded.', 'Block stays mine.', 'Tell the crew.'],
  dodge: ['Missed me.', 'Ghost step.', 'Too easy.'],
  parry: ['PARRY! Open!', 'Not today.', 'Read like a receipt.'],
  combo: ['SOUL CUT!', 'PINK ARC!', '222 FINISHER!'],
};
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function createMelee(THREE, scene, audio, toast) {
  let lockedTarget = null;
  let comboIdx = 0;
  let comboReset = 0;
  let dodgeTimer = 0;
  let parryTimer = 0;
  let hitstop = 0;
  let slashTimer = 0;
  let duelActive = false;
  let duelRival = null;
  let duelStake = 50;

  // Glowing slash arc ribbon
  const slashGeo = new THREE.RingGeometry(0.95, 1.45, 24, 1, -Math.PI * 0.4, Math.PI * 0.8);
  const slashMat = new THREE.MeshBasicMaterial({ color: 0xff2e9a, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const slashMesh = new THREE.Mesh(slashGeo, slashMat);
  scene.add(slashMesh);

  // Lock-on ring
  const lockRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 24),
    new THREE.MeshBasicMaterial({ color: 0x2bff66, side: THREE.DoubleSide, transparent: true, opacity: 0 })
  );
  lockRing.rotation.x = -Math.PI / 2;
  scene.add(lockRing);

  return {
    get locked() { return lockedTarget; },
    get hitstop() { return hitstop; },
    get invuln() { return dodgeTimer > 0; },
    get parrying() { return parryTimer > 0; },
    get duelActive() { return duelActive; },
    get duelRival() { return duelRival; },
    startDuel(state, addReceipt, onUpdateHud, rival) {
      if (duelActive) { toast('Duel already live!'); return false; }
      if (state.cash < duelStake) { toast(`Need $${duelStake} to stake a duel`); return false; }
      addReceipt(state, -duelStake, 'duel-stake');
      duelActive = true;
      duelRival = rival || null;
      lockedTarget = rival || null;
      if (onUpdateHud) onUpdateHud();
      toast(`DUEL LIVE! ($${duelStake} stake → $${duelStake * 2} pot) Q/J/Z/X`);
      return true;
    },
    finishDuel(won, state, addReceipt, onUpdateHud) {
      if (!duelActive) return;
      duelActive = false;
      duelRival = null;
      lockedTarget = null;
      if (won) {
        addReceipt(state, duelStake * 2, 'duel-win');
        toast(`DUEL WON! +$${duelStake * 2}`);
      } else {
        toast(`Duel lost — $${duelStake} stake stays with the house.`);
      }
      if (onUpdateHud) onUpdateHud();
    },
    toggleLock(playerPos, enemies) {
      if (lockedTarget) { lockedTarget = null; lockRing.material.opacity = 0; toast('Lock cleared'); return null; }
      let best = null, bd = 18;
      for (const e of enemies) {
        if (e.dead) continue;
        const d = e.holder.position.distanceTo(playerPos);
        if (d < bd) { bd = d; best = e; }
      }
      lockedTarget = best;
      if (best) { toast('TARGET LOCKED (J slash · Z dodge · X parry)'); }
      return best;
    },
    slash(playerPos, playerYaw, enemies, onKill) {
      const move = COMBO[comboIdx];
      comboIdx = (comboIdx + 1) % COMBO.length;
      comboReset = 1.1;
      slashMat.color.setHex(move.col);
      slashMat.opacity = 0.92;
      slashTimer = 0.16;
      const fwd = new THREE.Vector3(-Math.sin(playerYaw), 0, -Math.cos(playerYaw));
      slashMesh.position.copy(playerPos).add(new THREE.Vector3(0, 1.15, 0)).addScaledVector(fwd, 0.9);
      slashMesh.rotation.set(Math.PI / 2 + (comboIdx % 2 ? 0.35 : -0.35), 0, -playerYaw + Math.PI / 2);
      audio.playShot('pistol');
      let landed = false;
      for (const e of enemies) {
        if (e.dead) continue;
        const d = e.holder.position.distanceTo(playerPos);
        if (d <= move.reach) {
          landed = true;
          e.hp -= move.dmg;
          hitstop = move.dmg >= 50 ? 0.065 : 0.035;
          if (e.hp <= 0) {
            e.dead = 5.5; e.holder.rotation.x = -Math.PI / 2; e.holder.position.y = 0.14;
            audio.playHit(true);
            toast(`${move.name} — ${pick(BARKS.kill)}`);
            if (onKill) onKill(e);
          } else {
            e.hitT = 0.25;
            audio.playHit(false);
            toast(`${move.name} — ${pick(BARKS.hit)}`);
          }
        }
      }
      if (!landed) toast(move.name);
      return landed;
    },
    dodge(playerPos, playerYaw) {
      if (dodgeTimer > 0) return false;
      dodgeTimer = 0.35;
      const right = new THREE.Vector3(Math.cos(playerYaw), 0, -Math.sin(playerYaw));
      playerPos.addScaledVector(right, 2.2);
      toast(`SOUL STEP — ${pick(BARKS.dodge)}`);
      return true;
    },
    parry() {
      if (parryTimer > 0) return false;
      parryTimer = 0.38;
      toast('PARRY STANCE');
      return true;
    },
    update(dt) {
      if (hitstop > 0) hitstop -= dt;
      if (comboReset > 0) { comboReset -= dt; if (comboReset <= 0) comboIdx = 0; }
      if (dodgeTimer > 0) dodgeTimer -= dt;
      if (parryTimer > 0) parryTimer -= dt;
      if (slashTimer > 0) {
        slashTimer -= dt;
        slashMat.opacity = Math.max(0, (slashTimer / 0.16) * 0.92);
        slashMesh.scale.setScalar(1 + (0.16 - slashTimer) * 1.4);
      }
      if (lockedTarget && !lockedTarget.dead) {
        lockRing.position.set(lockedTarget.holder.position.x, 0.04, lockedTarget.holder.position.z);
        lockRing.material.opacity = 0.88;
      } else {
        lockedTarget = null;
        lockRing.material.opacity = 0;
      }
    },
  };
}
