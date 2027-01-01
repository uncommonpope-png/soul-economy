// phone-player-call-dec31.js — player-to-player calling on the Pink Phone.
// Pope Dec 31: call your co-op player OR your rival. Audio is WebRTC P2P;
// pink-multiplayer Durable Object relays signaling only (call:invite/accept/
// offer/answer/ice/hangup). STUN: stun.cloudflare.com (free/unlimited).
// TURN relay (Cloudflare Realtime, 1,000GB/mo free shared) needs short-lived
// credentials minted server-side — hook: window.__turnCredentials() or
// GET /turn-credentials on the worker (not live until TURN key exists).
// Fallbacks: decline/timeout/unreachable -> voice note ping + text thread;
// proximity voice = same peer mesh, gain by distance (design in SPEC).
// API: window.__playerCall {call(id,name,relation),hangup,state,onIncoming}
// Transport: reuses window.__multiplayer socket if it exposes send/on;
// else opens its own signaling socket to pink-multiplayer district room.
(function () {
  if (typeof window === 'undefined' || window.__playerCall) return;
  var SIG = 'wss://pink-multiplayer.uncommonpope.workers.dev/room/pink-cloud';
  var ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
  var me = null, ws = null, pc = null, localStream = null, remoteAudio = null;
  var state = 'idle'; // idle|ringing-out|ringing-in|connecting|in-call
  var peer = null, callId = null, ringTimer = null, sheet = null;
  var listeners = { incoming: [], state: [] };
  function emit(k, v) { (listeners[k] || []).forEach(function (f) { try { f(v); } catch (e) {} }); }
  function setState(s) { state = s; emit('state', s); renderSheet(); }
  function myId() { try { return localStorage.getItem('cpl-mp-id') || localStorage.getItem('cpl-player-id') || 'soul'; } catch (e) { return 'soul'; } }
  function myName() { try { return localStorage.getItem('cpl-mp-name') || localStorage.getItem('cpl-player-name') || 'Soul'; } catch (e) { return 'Soul'; } }
  var boundMp=false;
  function send(o) { if (window.__multiplayer && window.__multiplayer.send && window.__multiplayer.send(o)) return; if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
  function notify(t) { if (window.__pinkNotify) window.__pinkNotify(t, 'calls', 'Pink Phone'); }

  function connect() {
    // Unified transport: ride the ONE multiplayer socket when it exists.
    if (window.__multiplayer && window.__multiplayer.on) {
      if (!boundMp) { boundMp = true; window.__multiplayer.on(onSignal); if (ws) { try { ws.close(); } catch (e) {} ws = null; } }
      return;
    }
    if (ws && ws.readyState <= 1) return;
    ws = new WebSocket(SIG + '?id=' + encodeURIComponent(myId()) + '&name=' + encodeURIComponent(myName()));
    ws.onmessage = function (ev) { var m; try { m = JSON.parse(ev.data); } catch (e) { return; } onSignal(m); };
    ws.onclose = function () { ws = null; if (state !== 'idle') endCall('dropped'); setTimeout(connect, 8000); };
  }
  function iceServers() {
    if (window.__turnCredentials) return window.__turnCredentials().then(function (turn) { return ICE.concat(turn || []); }).catch(function () { return ICE; });
    return Promise.resolve(ICE);
  }
  function newPeer() {
    return iceServers().then(function (servers) {
      pc = new RTCPeerConnection({ iceServers: servers });
      pc.onicecandidate = function (e) { if (e.candidate) send({ t: 'call:ice', to: peer.id, callId: callId, ice: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); };
      pc.ontrack = function (e) {
        if (!remoteAudio) { remoteAudio = new Audio(); remoteAudio.autoplay = true; }
        remoteAudio.srcObject = e.streams[0]; remoteAudio.play().catch(function () {});
        setState('in-call');
      };
      pc.onconnectionstatechange = function () { if (pc && (pc.connectionState === 'failed' || pc.connectionState === 'disconnected')) endCall('failed'); };
      return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false })
        .then(function (s) { localStream = s; s.getTracks().forEach(function (t) { pc.addTrack(t, s); }); });
    });
  }
  function call(id, name, relation) {
    if (state !== 'idle') return { ok: false, error: 'busy' };
    connect(); peer = { id: id, name: name || 'Soul', relation: relation === 'rival' ? 'rival' : 'crew' };
    callId = myId() + '-' + Date.now(); setState('ringing-out');
    send({ t: 'call:invite', to: id, callId: callId, relation: peer.relation, district: (window.__multiplayer && window.__multiplayer.district) || 'pink-cloud' });
    ringTimer = setTimeout(function () { if (state === 'ringing-out') { notify(peer.name + ' did not answer — send a voice note'); endCall('timeout'); } }, 25000);
    return { ok: true, callId: callId };
  }
  function accept() {
    if (state !== 'ringing-in') return;
    clearTimeout(ringTimer); setState('connecting');
    send({ t: 'call:accept', to: peer.id, callId: callId });
    newPeer().catch(function () { endCall('mic-denied'); });
  }
  function decline() { if (peer) send({ t: 'call:decline', to: peer.id, callId: callId }); endCall('declined'); }
  function hangup() { if (peer) send({ t: 'call:hangup', to: peer.id, callId: callId }); endCall('hangup'); }
  function endCall(why) {
    clearTimeout(ringTimer);
    if (localStream) localStream.getTracks().forEach(function (t) { t.stop(); });
    if (pc) pc.close();
    pc = null; localStream = null; peer = null; callId = null; setState('idle');
    if (why && why !== 'hangup') notify('Call ended: ' + why);
  }
  function onSignal(m) {
    if (!m || !m.t || m.t.indexOf('call:') !== 0) return;
    if (m.t === 'call:invite') {
      if (state !== 'idle') { send({ t: 'call:busy', to: m.from, callId: m.callId }); return; }
      peer = { id: m.from, name: m.name, relation: m.relation || 'crew' }; callId = m.callId;
      setState('ringing-in'); emit('incoming', peer);
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      notify((peer.relation === 'rival' ? '⚔ Rival calling: ' : '📞 ') + peer.name);
      ringTimer = setTimeout(function () { if (state === 'ringing-in') decline(); }, 25000);
    } else if (!peer || m.from !== peer.id) return;
    else if (m.t === 'call:accept') {
      clearTimeout(ringTimer); setState('connecting');
      newPeer().then(function () { return pc.createOffer(); })
        .then(function (o) { return pc.setLocalDescription(o).then(function () { send({ t: 'call:offer', to: peer.id, callId: callId, sdp: pc.localDescription }); }); })
        .catch(function () { endCall('mic-denied'); });
    } else if (m.t === 'call:offer') {
      var wait = pc ? Promise.resolve() : newPeer();
      wait.then(function () { return pc.setRemoteDescription(m.sdp); })
        .then(function () { return pc.createAnswer(); })
        .then(function (a) { return pc.setLocalDescription(a).then(function () { send({ t: 'call:answer', to: peer.id, callId: callId, sdp: pc.localDescription }); }); })
        .catch(function () { endCall('failed'); });
    } else if (m.t === 'call:answer') { if (pc) pc.setRemoteDescription(m.sdp).catch(function () {}); }
    else if (m.t === 'call:ice') { if (pc && m.ice) pc.addIceCandidate(m.ice).catch(function () {}); }
    else if (m.t === 'call:decline' || m.t === 'call:busy' || m.t === 'call:unreachable') { notify(peer.name + (m.t === 'call:busy' ? ' is on another call' : ' did not pick up')); endCall(m.t.slice(5)); }
    else if (m.t === 'call:hangup') endCall('hangup');
    else if (m.t === 'call:note') notify('🎙 Voice note from ' + m.name + ': ' + (m.note || ''));
  }
  // Incoming/outgoing call sheet inside the phone — large bold, rival = red.
  function renderSheet() {
    if (state === 'idle') { if (sheet) { sheet.remove(); sheet = null; } return; }
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.style.cssText = 'position:fixed;inset:auto 12px 90px 12px;z-index:99999;background:#14101c;color:#fff;border:2px solid #ff5fa2;border-radius:20px;padding:18px;font:700 18px system-ui;text-align:center';
      document.body.appendChild(sheet);
    }
    var rival = peer && peer.relation === 'rival';
    sheet.style.borderColor = rival ? '#ff3b3b' : '#ff5fa2';
    var label = state === 'ringing-in' ? (rival ? '⚔ RIVAL CALLING' : '📞 INCOMING CALL')
      : state === 'ringing-out' ? 'Calling…' : state === 'in-call' ? '🔴 IN CALL' : 'Connecting…';
    sheet.innerHTML = '<div style="font-size:15px;opacity:.8">' + label + '</div><div style="font-size:26px;margin:6px 0">' +
      (peer ? peer.name.replace(/[<>&]/g, '') : '') + '</div>' +
      (state === 'ringing-in'
        ? '<button id="pc-accept" style="min-height:56px;min-width:120px;font:800 18px system-ui;background:#2ecc71;border:0;border-radius:14px;margin:4px">Answer</button>' +
          '<button id="pc-decline" style="min-height:56px;min-width:120px;font:800 18px system-ui;background:#e74c3c;color:#fff;border:0;border-radius:14px;margin:4px">Decline</button>'
        : '<button id="pc-hangup" style="min-height:56px;min-width:140px;font:800 18px system-ui;background:#e74c3c;color:#fff;border:0;border-radius:14px">Hang up</button>');
    var a = sheet.querySelector('#pc-accept'), d = sheet.querySelector('#pc-decline'), h = sheet.querySelector('#pc-hangup');
    if (a) a.onclick = accept; if (d) d.onclick = decline; if (h) h.onclick = hangup;
  }
  // Phone app page: crew online from __multiplayer roster, tap to call.
  function renderPage(el) {
    connect();
    var roster = (window.__multiplayer && window.__multiplayer.roster) ? window.__multiplayer.roster() : [];
    el.innerHTML = '<div style="font:800 20px system-ui;padding:12px">📞 Call a Soul</div>' +
      (roster.length ? roster.map(function (p) {
        return '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;font:700 17px system-ui"><span>' +
          String(p.name || 'Soul').replace(/[<>&]/g, '') + '</span><span>' +
          '<button data-call="' + p.id + '" data-name="' + String(p.name || '').replace(/"/g, '') + '" data-rel="crew" style="min-height:52px;font:800 16px system-ui;border-radius:12px;margin:2px">📞 Crew</button>' +
          '<button data-call="' + p.id + '" data-name="' + String(p.name || '').replace(/"/g, '') + '" data-rel="rival" style="min-height:52px;font:800 16px system-ui;border-radius:12px;margin:2px;background:#3a0d12;color:#ff8a8a">⚔ Rival</button></span></div>';
      }).join('') : '<div style="padding:12px;font:600 16px system-ui">No souls online yet — share your Crew Online invite link, then call them here.</div>');
    el.querySelectorAll('[data-call]').forEach(function (b) {
      b.onclick = function () { call(b.getAttribute('data-call'), b.getAttribute('data-name'), b.getAttribute('data-rel')); };
    });
  }
  function register() {
    if (window.__pinkPhone && window.__pinkPhone.registerApp)
      window.__pinkPhone.registerApp({ id: 'player-call', label: 'Call a Soul', render: renderPage });
    else setTimeout(register, 1000);
  }
  register(); connect(); var bindT=setInterval(function(){connect(); if(boundMp)clearInterval(bindT);},800); setTimeout(function(){clearInterval(bindT);},60000);
  window.__playerCall = {
    call: call, accept: accept, decline: decline, hangup: hangup,
    state: function () { return state; },
    onIncoming: function (f) { listeners.incoming.push(f); },
    onState: function (f) { listeners.state.push(f); }
  };
})();
