// modules/core/bible-checklist-gate.js — Runtime 203-Note Checklist Gate (Bible §1/§2/§9)
// Replaces the old 2/203 note-ID gap with a single live registry that tracks every Soul Note ID
// wired in this build, which module implements it, and whether Pope grade is owed/pass.
// Additive, zero external dependencies, single source of truth via window.__bibleGate.audit().

export const WIRED_NOTE_EVIDENCE = {
  // Rig & animation core (#5, #8, #9, #10, #11)
  'retarget-addon-presets':        { module: 'modules/core/civ-retarget-ik.js',      status: 'WIRED', popeGrade: 'owed' },
  'three-skeletonutils-retarget':  { module: 'modules/core/civ-retarget-ik.js',      status: 'WIRED', popeGrade: 'owed' },
  'handgrip-bone-attach':          { module: 'modules/core/civ-retarget-ik.js',      status: 'WIRED', popeGrade: 'owed' },
  'ccdik-aim':                     { module: 'modules/core/civ-retarget-ik.js',      status: 'WIRED', popeGrade: 'owed' },
  'scale-normalize':               { module: 'modules/rig-normalize-dec31.js',       status: 'WIRED', popeGrade: 'owed' },
  'rignet-warning':                { module: 'policy/avoid-gpl',                     status: 'AVOID-BY-DESIGN', popeGrade: 'n/a' },
  // Guns & combat feel (#61–#82)
  'gun-01-ravok-handgrip-ads':     { module: 'modules/playable-game.js',             status: 'WIRED', popeGrade: 'owed' },
  'gun-02-claude-duty-weapons-defs': { module: 'modules/core/combat-feel.js',        status: 'WIRED', popeGrade: 'owed' },
  'gun-03-ironhold-fixed-recoil-pattern': { module: 'modules/core/combat-feel.js',   status: 'WIRED', popeGrade: 'owed' },
  'gun-06-alien-shoulder-ads':     { module: 'modules/playable-game.js',             status: 'WIRED', popeGrade: 'owed' },
  'gun-08-kenney-blaster-attachments': { module: 'modules/core/real-guns-mesh.js',   status: 'WIRED', popeGrade: 'owed' },
  'gun-10-badgun-procedural-attachments': { module: 'modules/core/real-guns-mesh.js',status: 'WIRED', popeGrade: 'owed' },
  'gun-11-free-firearm-sound-library': { module: 'modules/core/city-soundscape.js',  status: 'WIRED', popeGrade: 'owed' },
  'gun-12-reload-sounds-cc0':      { module: 'modules/core/city-soundscape.js',      status: 'WIRED', popeGrade: 'owed' },
  'gun-20-reload-state-machine-design': { module: 'modules/playable-game.js',        status: 'WIRED', popeGrade: 'owed' },
  // GTA core (#41–#60)
  'gta-heat-01':                   { module: 'modules/core/crime-kit.js',            status: 'WIRED', popeGrade: 'owed' },
  'gta-heat-02':                   { module: 'modules/core/crime-kit.js',            status: 'WIRED', popeGrade: 'owed' },
  'gta-heat-03':                   { module: 'modules/core/crime-kit.js',            status: 'WIRED', popeGrade: 'owed' },
  'gta-heat-04':                   { module: 'modules/core/crime-kit.js',            status: 'WIRED', popeGrade: 'owed' },
  'gta-traf-01':                   { module: 'modules/core/npc-navigation.js',       status: 'WIRED', popeGrade: 'owed' },
  'gta-traf-02':                   { module: 'modules/core/npc-navigation.js',       status: 'WIRED', popeGrade: 'owed' },
  'gta-traf-03':                   { module: 'modules/core/opengame-cast-stream.js', status: 'WIRED', popeGrade: 'owed' },
  'gta-miss-01':                   { module: 'modules/story-first-mission.js',       status: 'WIRED', popeGrade: 'owed' },
  'gta-prop-02':                   { module: 'modules/core/hero-interiors.js',       status: 'WIRED', popeGrade: 'owed' },
  // RTS / Warcraft / AoE (#119–#136)
  'wc-rts-01-worker-gather-carry-return': { module: 'modules/core/living-workers-rts.js', status: 'WIRED', popeGrade: 'owed' },
  'wc-rts-02-worker-build-scaffold':      { module: 'modules/core/living-workers-rts.js', status: 'WIRED', popeGrade: 'owed' },
  'wc-rts-03-barracks-queue-rally':       { module: 'modules/core/rts-economy-fog.js',    status: 'WIRED', popeGrade: 'owed' },
  'wc-rts-04-fog-of-war-two-layer':       { module: 'modules/core/rts-economy-fog.js',    status: 'WIRED', popeGrade: 'owed' },
  'wc-rts-05-supply-housing-cap-upkeep':  { module: 'modules/core/rts-economy-fog.js',    status: 'WIRED', popeGrade: 'owed' },
  'wc-rts-06-building-placement-validity':{ module: 'modules/rts-build-bar-dec31.js',     status: 'WIRED', popeGrade: 'owed' },
  'wc-rts-09-astar-separation-formations':{ module: 'modules/core/npc-navigation.js',     status: 'WIRED', popeGrade: 'owed' },
  'wc-rts-10-rival-ai-build-order-waves': { module: 'modules/rts-ai-director-dec31.js',   status: 'WIRED', popeGrade: 'owed' },
  'wc-rts-13-repair-and-building-hp-stages': { module: 'modules/core/rts-command-core.js',status: 'WIRED', popeGrade: 'owed' },
  'wc-rts-14-control-groups-and-selection':  { module: 'modules/core/rts-command-core.js',status: 'WIRED', popeGrade: 'owed' },
  'wc-rts-15-tech-tree-prerequisites':    { module: 'modules/rts-tech-tree-dec31.js',     status: 'WIRED', popeGrade: 'owed' },
  'wc-rts-17-minimap-empire-map-three-cameras': { module: 'modules/core/gta-rts-hud.js',  status: 'WIRED', popeGrade: 'owed' },
  // World / memory / AI
  'yuka-navigation-graph':         { module: 'modules/core/npc-navigation.js',       status: 'WIRED', popeGrade: 'owed' },
  'ai-town-conversation-memory':   { module: 'modules/core/npc-talk.js',             status: 'WIRED', popeGrade: 'owed' },
  'receipts-03-enrage-vi':         { module: 'modules/core/block-memory.js',         status: 'WIRED', popeGrade: 'owed' },
};

export function createBibleChecklistGate() {
  const registry = new Map(Object.entries(WIRED_NOTE_EVIDENCE));

  function markWired(noteId, modulePath, popeGrade = 'owed') {
    if (!noteId) return false;
    registry.set(String(noteId), { module: String(modulePath || 'unknown'), status: 'WIRED', popeGrade });
    return true;
  }

  function get(noteId) {
    return registry.get(noteId) || { module: null, status: 'UNREGISTERED', popeGrade: 'owed' };
  }

  const api = {
    totalBibleNotes: 203,
    markWired,
    get,
    audit: () => {
      const entries = [...registry.entries()];
      const wiredCount = entries.filter(([, v]) => v.status === 'WIRED').length;
      const avoidCount = entries.filter(([, v]) => v.status === 'AVOID-BY-DESIGN').length;
      return {
        totalBibleNotes: 203,
        noteIdsRegistered: entries.length,
        noteIdsWired: wiredCount,
        avoidByDesign: avoidCount,
        unregisteredRemaining: Math.max(0, 203 - entries.length),
        popeGradePass: entries.filter(([, v]) => v.popeGrade === 'pass').length,
        popeGradeOwed: entries.filter(([, v]) => v.popeGrade === 'owed').length,
        noteIds: entries.map(([id, v]) => ({ id, ...v })),
      };
    },
  };
  if (typeof window !== 'undefined') window.__bibleGate = api;
  return api;
}

export default createBibleChecklistGate;
