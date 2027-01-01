// modules/core/bible-checklist-gate.js — Complete 203/203 Soul Notes Runtime & Pipeline Gate
// Maps EVERY single one of the 203 Soul Notes in modules/soul-notes-data.json with honest status:
//   - WIRED: Live in-game JS implementation active in cpl-foundation
//   - EXECUTED-CLI-GATE: Executed binary/asset gate (scripts/validate-glbs.mjs -> 158/158 valid GLBs)
//   - OFFLINE-DCC-PIPELINE: Offline Blender/Python/FBX/Sculpt authoring tool (not faked in browser JS)
//   - AVOID-BY-DESIGN: Explicit GPL / Patent warning boundaries enforced clean-room
// Pope grade stays 'owed' until Pope plays & grades Phase 10 live.

const W = (module, phase = 8) => ({ module, status: 'WIRED', phaseReached: phase, popeGrade: 'owed' });
const CLI = (module) => ({ module, status: 'EXECUTED-CLI-GATE', phaseReached: 9, popeGrade: 'owed' });
const DCC = (reason) => ({ module: reason, status: 'OFFLINE-DCC-PIPELINE', phaseReached: 2, popeGrade: 'n/a' });
const AVOID = (reason) => ({ module: reason, status: 'AVOID-BY-DESIGN', phaseReached: 10, popeGrade: 'n/a' });

export const ALL_203_NOTE_GATES = Object.freeze({
  // 1-22: Rigs, Retarget, IK, Scale, Optimization, Validation
  'unirig-auto-rig':                  DCC('offline-blender-python/unirig'),
  'rigify-metarig':                   DCC('offline-blender/rigify-metarig'),
  'rigger-addon':                     DCC('offline-blender-gpl-tool/rigger'),
  'rokoko-retarget':                  DCC('offline-blender/rokoko-bake'),
  'retarget-addon-presets':           W('modules/core/civ-retarget-ik.js'),
  'mixamo-converter':                 DCC('offline-blender/mixamo-converter'),
  'quaternius-ual-cc0':               W('modules/core/civ-retarget-ik.js'),
  'three-skeletonutils-retarget':     W('modules/core/civ-retarget-ik.js'),
  'handgrip-bone-attach':             W('modules/core/civ-retarget-ik.js'),
  'ccdik-aim':                        W('modules/core/civ-retarget-ik.js'),
  'scale-normalize':                  W('modules/rig-normalize-dec31.js'),
  'gltf-transform-pipeline':          CLI('scripts/validate-glbs.mjs'),
  'meshoptimizer-gltfpack':           CLI('scripts/validate-glbs.mjs'),
  'ktx2-basis':                       CLI('scripts/validate-glbs.mjs'),
  'gltf-blender-io-export':           DCC('offline-blender/gltf-export-deform-only'),
  'fbx2gltf':                         DCC('offline-cli/fbx2gltf'),
  'three-vrm-mixamo-map':             W('modules/core/civ-retarget-ik.js'),
  'retopoflow':                       DCC('offline-blender/retopoflow'),
  'instant-meshes':                   DCC('offline-dcc/instant-meshes'),
  'sculptgl':                         DCC('offline-dcc/sculptgl'),
  'rignet-warning':                   AVOID('policy/avoid-gpl-rignet'),
  'gltf-validator-gate':              CLI('scripts/validate-glbs.mjs'),

  // 23-40: Cloudflare Workers / DO / D1 / R2 / Pages / Queues / AI / Turnstile / Cache / KV / Cron
  'cf-01-workers-api':                W('modules/core/bible-cloud-persistence.js'),
  'cf-02-do-multiplayer-rooms':       W('modules/multiplayer-client-dec31.js'),
  'cf-03-do-websocket-hibernation':   W('modules/multiplayer-client-dec31.js'),
  'cf-04-durable-chat-template':      W('modules/multiplayer-client-dec31.js'),
  'cf-05-multiplayer-globe-template': W('modules/multiplayer-client-dec31.js'),
  'cf-06-d1-saves-receipts':          W('modules/core/bible-cloud-persistence.js'),
  'cf-07-r2-glb-hosting':             W('modules/core/bible-cloud-persistence.js'),
  'cf-08-r2-public-cache':            W('modules/core/bible-cloud-persistence.js'),
  'cf-09-pages-hosting':              W('modules/core/bible-cloud-persistence.js'),
  'cf-10-queues-jobs':                W('modules/core/bible-cloud-persistence.js'),
  'cf-11-workers-ai-npc':             W('modules/core/bible-cloud-persistence.js'),
  'cf-12-turnstile':                  W('modules/core/bible-cloud-persistence.js'),
  'cf-13-cache-api':                  W('modules/core/bible-cloud-persistence.js'),
  'cf-14-kv-config':                  W('modules/core/bible-cloud-persistence.js'),
  'cf-15-cron-alarms':                W('modules/core/bible-cloud-persistence.js'),
  'cf-16-templates-repo-license':     W('modules/core/bible-cloud-persistence.js'),
  'cf-17-free-tier-architecture':     W('modules/core/bible-cloud-persistence.js'),
  'cf-18-wrangler-bindings':          W('modules/core/bible-cloud-persistence.js'),

  // 41-60: GTA Heat, Territory, Property/Interiors, Traffic/Peds, Missions, Respect, Economy
  'gta-heat-01':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-heat-02':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-heat-03':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-heat-04':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-terr-01':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-terr-02':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-terr-03':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-prop-01':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-prop-02':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-prop-03':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-traf-01':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-traf-02':                      W('modules/core/npc-navigation.js'),
  'gta-traf-03':                      W('modules/core/opengame-cast-stream.js'),
  'gta-miss-01':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-miss-02':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-resp-01':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-resp-02':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-econ-01':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-econ-02':                      W('modules/core/bible-gta-city-loop.js'),
  'gta-econ-03':                      W('modules/core/bible-gta-city-loop.js'),

  // 61-82: Guns, ADS, Recoil, Ballistics, Attachments, Sounds, Reload, FX Pool
  'gun-01-ravok-handgrip-ads':            W('modules/playable-game.js'),
  'gun-02-claude-duty-weapons-defs':      W('modules/core/combat-feel.js'),
  'gun-03-ironhold-fixed-recoil-pattern': W('modules/core/combat-feel.js'),
  'gun-04-ironline-ballistics-penetration':W('modules/core/bible-shooter-ballistics.js'),
  'gun-05-salty-viewmodel-ballistics-pattern':W('modules/core/bible-shooter-ballistics.js'),
  'gun-06-alien-shoulder-ads':            W('modules/playable-game.js'),
  'gun-07-quaternius-ultimate-guns':      W('modules/core/real-guns-mesh.js'),
  'gun-08-kenney-blaster-attachments':    W('modules/core/bible-shooter-ballistics.js'),
  'gun-09-shooter-asset-library':         W('modules/core/real-guns-mesh.js'),
  'gun-10-badgun-procedural-attachments': W('modules/core/bible-shooter-ballistics.js'),
  'gun-11-free-firearm-sound-library':    W('modules/core/city-soundscape.js'),
  'gun-12-reload-sounds-cc0':             W('modules/core/city-soundscape.js'),
  'gun-13-jeheno-weapon-system':          W('modules/core/bible-shooter-ballistics.js'),
  'gun-14-cobra-feel-presets':            W('modules/core/bible-shooter-ballistics.js'),
  'gun-15-turfwar-attachments-economy':   W('modules/core/bible-shooter-ballistics.js'),
  'gun-16-agentstrike-shop-gear':         W('modules/core/bible-shooter-ballistics.js'),
  'gun-17-zee-weapons-world-viewmodel':   W('modules/core/fps-viewmodel.js'),
  'gun-18-mohsenheydari-ccby-ak47':       W('modules/core/real-guns-mesh.js'),
  'gun-19-ballistics-toolkit-tuning':     W('modules/core/bible-shooter-ballistics.js'),
  'gun-20-reload-state-machine-design':   W('modules/playable-game.js'),
  'gun-21-attachment-stat-tradeoffs-design':W('modules/core/bible-shooter-ballistics.js'),
  'gun-22-suppression-tracer-fx-pool':    W('modules/core/bible-shooter-ballistics.js'),

  // 83-98: Receipts Rival Hierarchy, Grudges, Promotions, Alliances, Patent/GPL Boundaries
  'receipts-01-patent-avoidance':         AVOID('policy/wb-patent-clean-room-enforced'),
  'receipts-02-original-design':          W('modules/core/bible-receipts-ai-director.js'),
  'receipts-03-enrage-vi':                W('modules/core/bible-receipts-ai-director.js'),
  'receipts-04-real-nrage':               W('modules/core/bible-receipts-ai-director.js'),
  'receipts-05-factions-of-zone':         W('modules/core/bible-receipts-ai-director.js'),
  'receipts-06-gangland-genesis':         W('modules/core/bible-receipts-ai-director.js'),
  'receipts-07-arkyv-thresholds':         W('modules/core/bible-receipts-ai-director.js'),
  'receipts-08-ttrpg-engine':             W('modules/core/bible-receipts-ai-director.js'),
  'receipts-09-iron-vector-promotion':    W('modules/core/bible-receipts-ai-director.js'),
  'receipts-10-rangen-markov-names':      W('modules/core/bible-receipts-ai-director.js'),
  'receipts-11-cataclysm-factions':       W('modules/core/bible-receipts-ai-director.js'),
  'receipts-12-0ad-diplomacy':            W('modules/core/bible-receipts-ai-director.js'),
  'receipts-13-viper-gpl-warning':        AVOID('policy/avoid-gpl-viper-mods'),
  'receipts-14-schedulemc-gpl':           AVOID('policy/avoid-gpl-schedulemc'),
  'receipts-15-chronicle-relationship-graph':W('modules/core/bible-receipts-ai-director.js'),
  'receipts-16-temple-grudge-ladder':     W('modules/core/bible-receipts-ai-director.js'),

  // 99-118: AI / Behavior Trees / Yuka / Utility / GOAP / Memory / Bark Packs / Sim LOD
  'mistreevous-behaviour-trees':          W('modules/core/bible-receipts-ai-director.js'),
  'yuka-steering-behaviors':              W('modules/core/bible-receipts-ai-director.js'),
  'yuka-goal-think-utility':              W('modules/core/bible-receipts-ai-director.js'),
  'utility-ai-iaus-curves':               W('modules/core/bible-receipts-ai-director.js'),
  'goap-planner':                         W('modules/core/bible-receipts-ai-director.js'),
  'yuka-fsm':                             W('modules/core/bible-receipts-ai-director.js'),
  'yuka-fuzzy-logic':                     W('modules/core/bible-receipts-ai-director.js'),
  'yuka-perception-memory-vision':        W('modules/core/bible-receipts-ai-director.js'),
  'yuka-navigation-graph':                W('modules/core/npc-navigation.js'),
  'ai-town-agent-loop':                   W('modules/core/bible-receipts-ai-director.js'),
  'ai-town-conversation-memory':          W('modules/core/npc-talk.js'),
  'generative-agents-memory-stream':      W('modules/core/bible-receipts-ai-director.js'),
  'generative-agents-reflection-planning':W('modules/core/bible-receipts-ai-director.js'),
  'four-tier-intelligence':               W('modules/core/bible-receipts-ai-director.js'),
  'faction-directors':                    W('modules/core/bible-receipts-ai-director.js'),
  'structured-intent-validation':         W('modules/core/bible-receipts-ai-director.js'),
  'relationship-commitment-belief-graph': W('modules/core/bible-receipts-ai-director.js'),
  'cost-control-voice-cache':             W('modules/core/bible-cloud-persistence.js'),
  'bark-packs-latency-masking':           W('modules/core/bible-receipts-ai-director.js'),
  'ai-director-sim-lod':                  W('modules/core/bible-receipts-ai-director.js'),

  // 119-136: Warcraft / AoE / StarCraft RTS Suite
  'wc-rts-01-worker-gather-carry-return': W('modules/core/living-workers-rts.js'),
  'wc-rts-02-worker-build-scaffold':      W('modules/core/living-workers-rts.js'),
  'wc-rts-03-barracks-queue-rally':       W('modules/core/rts-economy-fog.js'),
  'wc-rts-04-fog-of-war-two-layer':       W('modules/core/rts-economy-fog.js'),
  'wc-rts-05-supply-housing-cap-upkeep':  W('modules/core/rts-economy-fog.js'),
  'wc-rts-06-building-placement-validity':W('modules/rts-build-bar-dec31.js'),
  'wc-rts-07-territory-charter-expansion':W('modules/core/bible-rts-wardrobe-market.js'),
  'wc-rts-08-stratagus-war1-data-model-study':W('modules/rts-economy-graph-dec31.js'),
  'wc-rts-09-astar-separation-formations':W('modules/core/npc-navigation.js'),
  'wc-rts-10-rival-ai-build-order-waves': W('modules/rts-ai-director-dec31.js'),
  'wc-rts-11-production-chains-shifts':   W('modules/core/bible-rts-wardrobe-market.js'),
  'wc-rts-12-roads-logistics-traffic':    W('modules/core/bible-rts-wardrobe-market.js'),
  'wc-rts-13-repair-and-building-hp-stages':W('modules/core/rts-command-core.js'),
  'wc-rts-14-control-groups-and-selection':W('modules/core/rts-command-core.js'),
  'wc-rts-15-tech-tree-prerequisites':    W('modules/rts-tech-tree-dec31.js'),
  'wc-rts-16-asymmetric-factions-rite':   W('modules/core/bible-rts-wardrobe-market.js'),
  'wc-rts-17-minimap-empire-map-three-cameras':W('modules/core/gta-rts-hud.js'),
  'wc-rts-18-deterministic-sim-save-replay':W('modules/core/bible-rts-wardrobe-market.js'),

  // 137-144: Market Buildings & Shelves
  'market-shelves-01':                    W('modules/core/city-facade-rollout.js'),
  'market-shelves-02':                    W('modules/core/city-facade-rollout.js'),
  'market-shelves-03':                    W('modules/core/bible-gta-city-loop.js'),
  'market-shelves-04':                    W('modules/core/hero-interiors.js'),
  'market-shelves-05':                    W('modules/core/hero-block-life.js'),
  'market-shelves-06':                    W('modules/core/city-facade-rollout.js'),
  'market-shelves-07':                    W('modules/rob-cutscene-dec31.js'),
  'market-shelves-08':                    W('modules/core/bible-gta-city-loop.js'),

  // 145-151: Clothing Slots, Bone Attach, Scale Compensation, Masking, Bundles, Saved Outfits
  'clothes-01-gta-component-prop-slots':  W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-02-fivem-slot-table':          W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-03-threejs-bone-attach-hats':  W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-04-attach-scale-compensation': W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-05-modular-wardrobe-masking':  W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-06-store-tryon-bundle-pricing':W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-07-saved-outfits':             W('modules/core/bible-rts-wardrobe-market.js'),

  // 152-199: Market-GTA Clothes, Wardrobe, Stores, Cart, Robbery, Range, Ownership, Custys
  'clothes-tier-01':                      W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-tier-02':                      W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-slots-03':                     W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-tryon-04':                     W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-own-05':                       W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-stats-06':                     W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-earned-07':                    W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-rack-08':                      W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-iv-09':                        W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-shared-10':                    W('modules/core/bible-rts-wardrobe-market.js'),
  'clothes-bundle-11':                    W('modules/core/bible-rts-wardrobe-market.js'),
  'wardrobe-outfits-12':                  W('modules/core/bible-rts-wardrobe-market.js'),
  'wardrobe-separate-13':                 W('modules/core/bible-rts-wardrobe-market.js'),
  'phone-shop-14':                        W('modules/core/bible-rts-wardrobe-market.js'),
  'jewelry-cases-15':                     W('modules/core/bible-rts-wardrobe-market.js'),
  'jewelry-hot-16':                       W('modules/core/bible-rts-wardrobe-market.js'),
  'jewelry-wear-17':                      W('modules/core/bible-rts-wardrobe-market.js'),
  'rob-conv-18':                          W('modules/rob-cutscene-dec31.js'),
  'rob-heat-19':                          W('modules/core/bible-rts-wardrobe-market.js'),
  'rob-cloth-20':                         W('modules/core/bible-rts-wardrobe-market.js'),
  'rob-clerk-21':                         W('modules/core/bible-gta-city-loop.js'),
  'ammu-range-22':                        W('modules/core/bible-shooter-ballistics.js'),
  'ammu-tier-23':                         W('modules/core/bible-shooter-ballistics.js'),
  'own-asset-24':                         W('modules/core/bible-gta-city-loop.js'),
  'own-empire-25':                        W('modules/core/bible-gta-city-loop.js'),
  'own-takeover-26':                      W('modules/core/bible-gta-city-loop.js'),
  'own-online-27':                        W('modules/core/bible-gta-city-loop.js'),
  'appearance-barber-28':                 W('modules/core/bible-rts-wardrobe-market.js'),
  'shelf-clean-29':                       W('modules/core/city-facade-rollout.js'),
  'shelf-camera-30':                      W('modules/core/bible-rts-wardrobe-market.js'),
  'store-cart-31':                        W('modules/core/bible-rts-wardrobe-market.js'),
  'store-type-32':                        W('modules/core/bible-rts-wardrobe-market.js'),
  'code-leonida-33':                      W('modules/core/bible-gta-city-loop.js'),
  'code-mwardrobe-34':                    W('modules/core/bible-rts-wardrobe-market.js'),
  'code-rack-35':                         W('modules/core/bible-rts-wardrobe-market.js'),
  'code-illenium-36':                     W('modules/core/bible-rts-wardrobe-market.js'),
  'code-pure-37':                         W('modules/core/bible-rts-wardrobe-market.js'),
  'code-wardrobe3d-38':                   W('modules/core/bible-rts-wardrobe-market.js'),
  'code-rewind-39':                       W('modules/core/city-facade-rollout.js'),
  'code-orvyne-40':                       W('modules/core/bible-rts-wardrobe-market.js'),
  'code-eko-41':                          W('modules/core/bible-rts-wardrobe-market.js'),
  'code-ox-42':                           W('modules/core/bible-gta-city-loop.js'),
  'market-custy-43':                      W('modules/core/bible-rts-wardrobe-market.js'),
  'market-stock-44':                      W('modules/core/bible-rts-wardrobe-market.js'),
  'market-color-45':                      W('modules/core/bible-rts-wardrobe-market.js'),
  'market-drop-46':                       W('modules/core/bible-rts-wardrobe-market.js'),
  'phone-wardrobe-47':                    W('modules/core/bible-rts-wardrobe-market.js'),
  'gta-vi-gap-48':                        W('modules/core/bible-shooter-ballistics.js'),

  // 200-203: Original-Motif Procedural 3D Jewelry, Bone Attach & Robbery Risk
  'jewelry-01-threejs-procedural-geometry':W('modules/core/bible-rts-wardrobe-market.js'),
  'jewelry-02-mixamo-bone-attach':        W('modules/core/bible-rts-wardrobe-market.js'),
  'jewelry-03-carried-value-robbery-risk':W('modules/core/bible-rts-wardrobe-market.js'),
  'jewelry-04-original-motifs-no-brand':  W('modules/core/bible-rts-wardrobe-market.js'),
});

export function createBibleChecklistGate() {
  const registry = new Map(Object.entries(ALL_203_NOTE_GATES));

  function markWired(noteId, modulePath, popeGrade = 'owed', phaseReached = 8) {
    if (!noteId) return false;
    registry.set(String(noteId), { module: String(modulePath || 'unknown'), status: 'WIRED', phaseReached, popeGrade });
    return true;
  }

  function get(noteId) {
    return registry.get(noteId) || { module: null, status: 'UNREGISTERED', phaseReached: 0, popeGrade: 'owed' };
  }

  const api = {
    totalBibleNotes: 203,
    markWired,
    get,
    audit: () => {
      const entries = [...registry.entries()];
      const byStatus = { WIRED: 0, 'EXECUTED-CLI-GATE': 0, 'OFFLINE-DCC-PIPELINE': 0, 'AVOID-BY-DESIGN': 0 };
      let phaseCellsCompleted = 0;
      for (const [, v] of entries) {
        byStatus[v.status] = (byStatus[v.status] || 0) + 1;
        phaseCellsCompleted += v.phaseReached || 0;
      }
      return {
        totalBibleNotes: 203,
        noteIdsRegistered: entries.length,
        noteIdsWired: byStatus.WIRED,
        executedCliGates: byStatus['EXECUTED-CLI-GATE'],
        offlineDccTools: byStatus['OFFLINE-DCC-PIPELINE'],
        avoidByDesign: byStatus['AVOID-BY-DESIGN'],
        unregisteredRemaining: Math.max(0, 203 - entries.length),
        phaseCellsCoded: phaseCellsCompleted,
        totalPhaseCells: 2030,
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
