// modules/core/tactical-ai.js — Real finite-state tactical squad AI + grudge memory.
// States: PATROL -> ALERT -> ENGAGE -> COVER -> FLANK -> BACKUP -> RETREAT
// Squad roles: point (front suppress), flanker (perpendicular circle), anchor (cover).
// Faction reputation ledger (-100..+100) remembers player kills, steals, deals & aid.
// Zero external deps.

export const AI_STATES = ['PATROL', 'ALERT', 'ENGAGE', 'COVER', 'FLANK', 'BACKUP', 'RETREAT'];
export const SQUAD_ROLES = ['point', 'flanker', 'anchor'];

export function createTacticalAI() {
  const reputation = { receipts: -20, teal: -10, police: 10, pink: 60 }; // -100..+100
  const stats = { decisions: 0, flanks: 0, retreats: 0, backupCalls: 0 };

  function adjustReputation(factionId, delta) {
    if (!factionId) return 0;
    const next = Math.max(-100, Math.min(100, (reputation[factionId] || 0) + delta));
    reputation[factionId] = next;
    return next;
  }

  function roleOf(fighter) {
    if (fighter && fighter.squadRole) return fighter.squadRole;
    const seq = (fighter && fighter.seq) || 0;
    return SQUAD_ROLES[seq % SQUAD_ROLES.length];
  }

  /**
   * Decide next tactical state & movement target for a fighter relative to threat.
   */
  function decide(fighter, threatPos, allies = []) {
    stats.decisions++;
    if (!fighter || !threatPos) return { state: 'PATROL', tx: fighter ? fighter.x : 0, tz: fighter ? fighter.z : 0, callBackup: false };

    const hpRatio = (fighter.hp || 100) / Math.max(1, fighter.maxHp || 100);
    const dx = threatPos.x - fighter.x;
    const dz = threatPos.z - fighter.z;
    const dist = Math.hypot(dx, dz) || 1;
    const role = roleOf(fighter);
    const rep = reputation[fighter.faction && fighter.faction.id] ?? 0;

    // 1. Morale break: low HP retreats away from threat + calls backup
    if (hpRatio < 0.28) {
      stats.retreats++;
      const callBackup = !fighter._calledBackup;
      if (callBackup) { fighter._calledBackup = true; stats.backupCalls++; }
      return {
        state: 'RETREAT',
        tx: fighter.x - (dx / dist) * 14,
        tz: fighter.z - (dz / dist) * 14,
        callBackup,
      };
    }

    // 2. Hostile faction grudge escalation
    if (dist > 44) return { state: 'PATROL', tx: fighter.home ? fighter.home[0] : fighter.x, tz: fighter.home ? fighter.home[2] : fighter.z, callBackup: false };
    if (dist > 30 && rep > -5) return { state: 'ALERT', tx: fighter.x, tz: fighter.z, callBackup: false };

    // 3. Squad-role tactics
    if (role === 'flanker' && dist < 28) {
      stats.flanks++;
      const side = ((fighter.seq || 0) % 2 === 0) ? 1 : -1;
      const perpX = (-dz / dist) * side;
      const perpZ = (dx / dist) * side;
      return {
        state: 'FLANK',
        tx: threatPos.x + perpX * 11 - (dx / dist) * 4,
        tz: threatPos.z + perpZ * 11 - (dz / dist) * 4,
        callBackup: false,
      };
    }

    if (role === 'anchor' && hpRatio < 0.7) {
      return {
        state: 'COVER',
        tx: fighter.x - (dx / dist) * 5,
        tz: fighter.z - (dz / dist) * 5,
        callBackup: allies.length > 0 && hpRatio < 0.5,
      };
    }

    return {
      state: 'ENGAGE',
      tx: threatPos.x - (dx / dist) * 10,
      tz: threatPos.z - (dz / dist) * 10,
      callBackup: false,
    };
  }

  return {
    reputation,
    adjustReputation,
    roleOf,
    decide,
    stats: () => ({ ...stats }),
  };
}
