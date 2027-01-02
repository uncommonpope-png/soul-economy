// Pink Cloud V2 — Clean Opt-In Multiplayer Ghost Sync Client (Phase 95)
// Zero console errors when offline; call window.__v2Net.connect(wsUrl) to join a live relay.
export function createNet(onRemote) {
  let ws = null;
  let connected = false;
  let lastSend = 0;

  return {
    get connected() { return connected; },
    connect(url) {
      if (!url) return false;
      try {
        ws = new WebSocket(url);
        ws.onopen = () => { connected = true; };
        ws.onclose = () => { connected = false; ws = null; };
        ws.onerror = () => { connected = false; };
        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            if (onRemote) onRemote(msg);
          } catch {}
        };
        return true;
      } catch {
        return false;
      }
    },
    sendPos(pos, yaw) {
      if (!connected || !ws || ws.readyState !== 1) return;
      const now = performance.now();
      if (now - lastSend < 80) return;
      lastSend = now;
      try { ws.send(JSON.stringify({ t: 'pos', x: +pos.x.toFixed(2), y: +pos.y.toFixed(2), z: +pos.z.toFixed(2), yaw: +yaw.toFixed(2) })); } catch {}
    },
    sendEvent(type, data = {}) {
      if (!connected || !ws || ws.readyState !== 1) return;
      try { ws.send(JSON.stringify({ t: type, ...data })); } catch {}
    },
  };
}
