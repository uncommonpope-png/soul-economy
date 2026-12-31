// modules/core/npc-talk.js — Conversational NPC voice + text engine
// (inspired by github.com/christos-antono/NPCTalk).
//   - Player speaks via Web SpeechRecognition OR types via text fallback
//   - NPCs answer in character with live memory (money/heat/kills/rumors)
//   - Per-character spoken voice pitch/rate via speechSynthesis, plus drop-in
//     voiceBackend(persona, userText, history) hook for cloned-voice NPCTalk
//   - Never repeats the exact same reply twice in a row per NPC
// Zero external dependencies, zero API keys, zero Pages bloat.

export const NPC_PERSONAS = {
  rosa: {
    name: 'Rosa', role: 'Gun Counter Clerk', pitch: 1.05, rate: 1.02,
    greeting: 'Brass tin sits at 222. What you need today?',
    topics: {
      gun: ['Picked out something heavy? Check your wallet before I slide it over.', 'Fresh oil on the steel — better grip than those street copy guns.'],
      heat: ['Porch lights over at Citadel tell me the cops been asking about you.', 'Keep Heat low on Market Row if you want quiet morning sweeps.'],
      money: ['Stack cash cleanly — wholesale plushies move faster than drama.', 'Every shell I sweep pays rent for someone on this block.'],
      war: ['Receipts been jumpy since the receipt nails started coming down.', 'War Row never cools off long. Bring two hands and spare mags.'],
      default: ['Pink lantern stays lit as long as folks respect the block.', 'Hear something new? Tell me before the market chalk changes.'],
    },
  },
  pollen: {
    name: 'Pollen', role: 'Pink Cloud Café Keeper', pitch: 1.18, rate: 0.96,
    greeting: 'Steam’s warm and the blossoms are falling. Catch your breath.',
    topics: {
      heal: ['Sit a minute under the lamp — shade and coffee do wonders.', 'No rushing out hurt. You got a whole city watching.'],
      heat: ['Nobody starts trouble inside the Pink Cloud. Even captains lower their pieces.', 'Rumors travel fast when smoke hangs over Market Row.'],
      default: ['First cup’s on the house when the 222 lanterns burn bright.', 'Heard Mira and Dev arguing over which tree casts better shade.'],
    },
  },
  vex: {
    name: 'Vex', role: 'Crew Broker', pitch: 0.88, rate: 1.04,
    greeting: 'Looking for weight on your side or just checking who owns what?',
    topics: {
      recruit: ['Good crew costs money, bad crew costs the whole block.', 'Hire someone who knows how to hold a corner without panicking.'],
      war: ['Receipts vs Teal Kings is all about who blinks first at dusk.', 'Flip a block and the whole neighborhood remembers your name.'],
      default: ['Keep your ears open. Every rumor starts half-true and grows teeth.', 'Fame buys respect — Heat buys blue lights.'],
    },
  },
  sable: {
    name: 'Sable', role: 'Mission Fixer', pitch: 0.94, rate: 1.08,
    greeting: 'Got runs open across Pink Cloud, Market Row, and the Void edge.',
    topics: {
      mission: ['Move plushie supply before dusk and cash clears instant.', 'Check the beacon — biggest payout is always on contested turf.'],
      void: ['Ember holds the Ash Tree, Frost the Frozen Fountain, Storm the Kite Pole.', 'Boat’s waiting down at South Harbor if you want the quiet route.'],
      default: ['Word is you’re climbing fast. Stay sharp around corners.', 'Bring back proof, not excuses.'],
    },
  },
};

function detectTopic(text) {
  const s = String(text || '').toLowerCase();
  if (/gun|rifle|pistol|shotgun|ammo|weapon|brass|buy/.test(s)) return 'gun';
  if (/heat|cop|police|wanted|shoot|kill|fight/.test(s)) return 'heat';
  if (/money|cash|deal|price|plush|market|buy|sell/.test(s)) return 'money';
  if (/war|receipt|teal|turf|block|flip|capture/.test(s)) return 'war';
  if (/heal|coffee|cafe|rest|hurt|tired/.test(s)) return 'heal';
  if (/crew|recruit|ally|team|help|hire/.test(s)) return 'recruit';
  if (/mission|job|run|work|task/.test(s)) return 'mission';
  if (/void|ember|frost|storm|boat|harbor|planet/.test(s)) return 'void';
  return 'default';
}

export function createNPCTalk(ctx = {}) {
  const voiceBackend = ctx.voiceBackend || null; // optional external NPCTalk cloned-voice hook
  const getWorldState = ctx.getWorldState || (() => ({ money: 0, heat: 0, kills: 0 }));
  const memory = new Map(); // npcId -> { history: [], lastReply: '' }

  function getMem(id) {
    if (!memory.has(id)) memory.set(id, { history: [], lastReply: '' });
    return memory.get(id);
  }

  function speakText(persona, text) {
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return false;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.pitch = persona.pitch || 1;
      u.rate = persona.rate || 1;
      window.speechSynthesis.speak(u);
      return true;
    } catch (e) {
      return false;
    }
  }

  async function ask(npcId, userText) {
    const persona = NPC_PERSONAS[npcId] || NPC_PERSONAS.rosa;
    const mem = getMem(npcId);
    const clean = String(userText || '').trim();
    const ws = getWorldState() || {};
    mem.history.push({ role: 'player', text: clean, at: Date.now() });
    if (mem.history.length > 12) mem.history.shift();

    let reply = '';
    if (voiceBackend) {
      try { reply = await voiceBackend(persona, clean, mem.history, ws); } catch (e) { reply = ''; }
    }
    if (!reply) {
      const topic = detectTopic(clean);
      const pool = persona.topics[topic] || persona.topics.default || ['Still here, keeping watch.'];
      reply = pool[Math.floor(Math.random() * pool.length)];
      if (pool.length > 1 && reply === mem.lastBase) {
        reply = pool[(pool.indexOf(reply) + 1) % pool.length];
      }
      mem.lastBase = reply;
      // Inject live world-state memory awareness
      if ((ws.heat || 0) >= 3) reply += ' Watch yourself — Heat is high right now.';
      else if ((ws.kills || 0) >= 5 && topic === 'default') reply += ' People been whispering about your streak.';
    }

    mem.lastReply = reply;
    mem.history.push({ role: 'npc', text: reply, at: Date.now() });
    const spoken = speakText(persona, reply);
    return { npc: persona.name, reply, spoken, historyLength: mem.history.length };
  }

  function startMic(npcId, onResult, onError) {
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) {
      if (onError) onError('mic-unavailable');
      return { ok: false, fallback: 'text' };
    }
    try {
      const rec = new SR();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = async ev => {
        const heard = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
        const res = await ask(npcId, heard);
        if (onResult) onResult({ heard, ...res });
      };
      rec.onerror = err => { if (onError) onError(err && err.error ? err.error : 'mic-error'); };
      rec.start();
      return { ok: true, rec };
    } catch (e) {
      if (onError) onError('mic-failed');
      return { ok: false, fallback: 'text' };
    }
  }

  return { personas: NPC_PERSONAS, ask, startMic, getHistory: id => getMem(id).history };
}
