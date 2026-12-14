// 네트워크 계층: 두 가지 방식을 같은 인터페이스로 감쌉니다.
//  1) PeerJS(WebRTC) — 서버 없이 정적 호스팅만으로 폰끼리 직접 연결 (기본값)
//  2) WebSocket 중계 — server.js 로 실행했을 때 (같은 와이파이, 컴퓨터 호스팅)
//
// Host 인터페이스:  start(code) / send(cid, data) / broadcast(data) / close()
//                   콜백 onJoin(cid), onLeave(cid), onMessage(cid, data)
// Client 인터페이스: connect(code) / send(data) / close()
//                   콜백 onMessage(data), onClose()

const PEER_PREFIX = 'kmathgame-v1-';

export async function detectMode() {
  const forced = new URLSearchParams(location.search).get('net');
  if (forced === 'peer' || forced === 'ws') return forced;
  try {
    const r = await fetch('./api/info', { cache: 'no-store' });
    if (r.ok) { const j = await r.json(); if (j && j.relay) return 'ws'; }
  } catch (e) { /* 정적 호스팅 */ }
  return 'peer';
}

const noop = () => {};

// ---------------- PeerJS ----------------
class PeerHost {
  constructor() { this.conns = new Map(); this.onJoin = this.onLeave = this.onMessage = noop; }
  start(code) {
    return new Promise((resolve, reject) => {
      let opened = false;
      const peer = new window.Peer(PEER_PREFIX + code, { debug: 1 });
      this.peer = peer;
      peer.on('open', () => { opened = true; resolve(); });
      peer.on('error', (e) => {
        if (!opened) reject(e);
        else console.warn('peer error', e);
      });
      peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => peer.reconnect(), 1000); });
      peer.on('connection', (conn) => {
        const cid = conn.peer;
        conn.on('open', () => { this.conns.set(cid, conn); this.onJoin(cid); });
        conn.on('data', (d) => this.onMessage(cid, typeof d === 'string' ? JSON.parse(d) : d));
        const gone = () => { if (this.conns.get(cid) === conn) { this.conns.delete(cid); this.onLeave(cid); } };
        conn.on('close', gone);
        conn.on('error', gone);
      });
    });
  }
  send(cid, data) { const c = this.conns.get(cid); if (c && c.open) c.send(data); }
  broadcast(data) { for (const c of this.conns.values()) if (c.open) c.send(data); }
  close() { try { this.peer.destroy(); } catch (e) {} }
}

class PeerClient {
  constructor() { this.onMessage = this.onClose = noop; }
  connect(code) {
    return new Promise((resolve, reject) => {
      const peer = new window.Peer({ debug: 1 });
      this.peer = peer;
      let ok = false;
      const timer = setTimeout(() => { if (!ok) reject(new Error('연결 시간이 초과되었습니다')); }, 15000);
      peer.on('error', (e) => {
        if (!ok) { clearTimeout(timer); reject(e.type === 'peer-unavailable' ? new Error('방을 찾을 수 없습니다. 코드를 확인하세요.') : e); }
      });
      peer.on('open', () => {
        const conn = peer.connect(PEER_PREFIX + code, { serialization: 'json', reliable: true });
        this.conn = conn;
        conn.on('open', () => { ok = true; clearTimeout(timer); resolve(); });
        conn.on('data', (d) => this.onMessage(typeof d === 'string' ? JSON.parse(d) : d));
        conn.on('close', () => this.onClose());
        conn.on('error', () => this.onClose());
      });
    });
  }
  send(data) { if (this.conn && this.conn.open) this.conn.send(data); }
  close() { try { this.peer.destroy(); } catch (e) {} }
}

// ---------------- WebSocket 중계 ----------------
function wsUrl(params) {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const base = location.pathname.replace(/[^/]*$/, '');
  return `${proto}//${location.host}${base}ws?${new URLSearchParams(params)}`;
}

class WsHost {
  constructor() { this.onJoin = this.onLeave = this.onMessage = noop; }
  start(code) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl({ role: 'host', room: code }));
      this.ws = ws;
      let ok = false;
      ws.onmessage = (ev) => {
        const m = JSON.parse(ev.data);
        if (m.ev === 'ready') { ok = true; resolve(); }
        else if (m.ev === 'error') { reject(Object.assign(new Error(m.msg), { type: m.msg })); }
        else if (m.ev === 'join') this.onJoin(m.cid);
        else if (m.ev === 'leave') this.onLeave(m.cid);
        else if (m.ev === 'msg') this.onMessage(m.cid, m.data);
      };
      ws.onerror = () => { if (!ok) reject(new Error('서버에 연결할 수 없습니다')); };
      ws.onclose = () => { if (ok) console.warn('host socket closed'); };
    });
  }
  send(cid, data) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify({ to: cid, data })); }
  broadcast(data) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify({ to: null, data })); }
  close() { try { this.ws.close(); } catch (e) {} }
}

class WsClient {
  constructor() { this.onMessage = this.onClose = noop; }
  connect(code) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl({ role: 'peer', room: code }));
      this.ws = ws;
      let ok = false;
      ws.onmessage = (ev) => {
        const m = JSON.parse(ev.data);
        if (m.ev === 'ready') { ok = true; resolve(); }
        else if (m.ev === 'error') reject(new Error(m.msg === 'nohost' ? '방을 찾을 수 없습니다. 코드를 확인하세요.' : m.msg));
        else if (m.ev === 'msg') this.onMessage(m.data);
        else if (m.ev === 'closed') this.onClose();
      };
      ws.onerror = () => { if (!ok) reject(new Error('서버에 연결할 수 없습니다')); };
      ws.onclose = () => { if (ok) this.onClose(); };
    });
  }
  send(data) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify({ data })); }
  close() { try { this.ws.close(); } catch (e) {} }
}

export function makeHost(mode) { return mode === 'ws' ? new WsHost() : new PeerHost(); }
export function makeClient(mode) { return mode === 'ws' ? new WsClient() : new PeerClient(); }
