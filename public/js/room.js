// 방장(호스트) 기기에서만 실행되는 '심판'. 게임 상태의 유일한 원본을 들고,
// 모든 수를 규칙 엔진으로 검사한 뒤 결과를 모두에게 방송합니다.
import { GAMES } from './games/index.js';
import { makeHost } from './net.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const randomCode = (n = 5) => Array.from({ length: n }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
const roll = () => 1 + Math.floor(Math.random() * 6);

export class HostRoom {
  constructor({ mode, gameId, hostPid, hostName, watchOnly }) {
    this.mode = mode;
    this.gameId = gameId;
    this.hostPid = hostPid;
    this.players = []; // {pid, name, cid, connected, ready, watch}
    this.seats = [];   // 자리 순서대로 pid
    this.phase = 'lobby';
    this.state = null;
    this.round = 0;
    this.localListeners = new Set();
    this.cidToPid = new Map();
    this.addPlayer(hostPid, hostName, 'local', !!watchOnly);
  }

  async open() {
    for (let i = 0; i < 5; i++) {
      this.code = randomCode();
      this.net = makeHost(this.mode);
      this.net.onJoin = () => {};
      this.net.onLeave = (cid) => this.onLeave(cid);
      this.net.onMessage = (cid, m) => this.handle(cid, m);
      try { await this.net.start(this.code); return this.code; }
      catch (e) { if (e && e.type === 'unavailable-id') continue; throw e; }
    }
    throw new Error('방 코드를 만들지 못했습니다');
  }

  get game() { return GAMES[this.gameId]; }

  addPlayer(pid, name, cid, watch = false) {
    let p = this.players.find((x) => x.pid === pid);
    if (p) { p.cid = cid; p.connected = true; if (name) p.name = name; }
    else {
      p = { pid, name: name || '손님', cid, connected: true, ready: false, watch };
      this.players.push(p);
      // 게임 중이 아니고 자리가 남아 있으면 앉힘
      if (!watch && this.phase === 'lobby' && this.seats.length < this.game.players.max) this.seats.push(pid);
    }
    this.cidToPid.set(cid, pid);
    return p;
  }

  onLeave(cid) {
    const pid = this.cidToPid.get(cid);
    this.cidToPid.delete(cid);
    const p = this.players.find((x) => x.pid === pid);
    if (!p || p.cid !== cid) return;
    p.connected = false;
    if (this.phase === 'lobby') {
      this.players = this.players.filter((x) => x !== p);
      this.seats = this.seats.filter((s) => s !== pid);
      this.fillSeats();
    }
    this.publish();
  }

  fillSeats() {
    const max = this.game.players.max;
    this.seats = this.seats.filter((pid) => this.players.some((p) => p.pid === pid && !p.watch));
    for (const p of this.players) {
      if (this.seats.length >= max) break;
      if (!p.watch && !this.seats.includes(p.pid)) this.seats.push(p.pid);
    }
    this.seats = this.seats.slice(0, max);
  }

  // 방장 자신의 화면도 같은 메시지 흐름을 씁니다.
  localSend(m) { this.handle('local', m); }
  subscribeLocal(fn) { this.localListeners.add(fn); fn(this.snapshot()); return () => this.localListeners.delete(fn); }

  reply(cid, data) { if (cid === 'local') this.localListeners.forEach((f) => f(data, true)); else this.net.send(cid, data); }

  handle(cid, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      const pid = String(m.pid || cid).slice(0, 40);
      this.addPlayer(pid, String(m.name || '').slice(0, 16), cid);
      this.publish();
      return;
    }
    const pid = this.cidToPid.get(cid);
    const player = this.players.find((p) => p.pid === pid);
    if (!player) return;
    const isHost = pid === this.hostPid;
    const err = (msg) => this.reply(cid, { t: 'err', msg });

    switch (m.t) {
      case 'rename':
        player.name = String(m.name || '').slice(0, 16) || player.name; break;
      case 'setgame':
        if (!isHost || this.phase !== 'lobby' || !GAMES[m.gameId]) return;
        this.gameId = m.gameId; this.fillSeats(); break;
      case 'seat': // 앉기/관전 전환 (로비에서만)
        if (this.phase !== 'lobby') return;
        if (m.watch) { player.watch = true; this.seats = this.seats.filter((s) => s !== pid); }
        else { player.watch = false; if (!this.seats.includes(pid)) { if (this.seats.length >= this.game.players.max) return err('자리가 꽉 찼습니다'); this.seats.push(pid); } }
        break;
      case 'start':
        if (!isHost || this.phase !== 'lobby') return;
        if (this.seats.length < this.game.players.min) return err(`최소 ${this.game.players.min}명이 필요합니다`);
        this.toIntro(); break;
      case 'ready':
        if (this.phase !== 'intro' || !this.seats.includes(pid)) return;
        player.ready = m.v !== false;
        if (this.seats.every((s) => this.players.find((p) => p.pid === s)?.ready)) this.beginPlay();
        break;
      case 'move': {
        if (this.phase !== 'play') return;
        const seat = this.seats.indexOf(pid);
        if (seat < 0) return err('관전 중에는 둘 수 없습니다');
        try {
          this.state = this.game.move(this.state, m.mv, seat, { roll });
          if (this.state.result) this.phase = 'end';
        } catch (e) { return err(e.message || '둘 수 없는 수입니다'); }
        break;
      }
      case 'rematch':
        if (!isHost || (this.phase !== 'end' && this.phase !== 'play')) return;
        // 선 플레이어를 한 칸씩 돌려 공평하게
        if (this.seats.length > 1) this.seats.push(this.seats.shift());
        this.toIntro(); break;
      case 'tolobby':
        if (!isHost) return;
        this.phase = 'lobby'; this.state = null;
        this.players = this.players.filter((p) => p.connected);
        this.fillSeats(); break;
      default: return;
    }
    this.publish();
  }

  toIntro() {
    this.phase = 'intro'; this.state = null;
    this.players.forEach((p) => { p.ready = false; });
  }

  beginPlay() {
    this.phase = 'play';
    this.round++;
    this.state = this.game.setup(this.seats.length, { roll });
  }

  snapshot() {
    return {
      t: 'room', code: this.code, mode: this.mode, gameId: this.gameId, hostPid: this.hostPid,
      phase: this.phase, round: this.round, seats: this.seats, state: this.state,
      players: this.players.map(({ pid, name, connected, ready, watch }) => ({ pid, name, connected, ready, watch })),
    };
  }

  publish() {
    const snap = this.snapshot();
    this.net && this.net.broadcast(snap);
    this.localListeners.forEach((f) => f(snap));
  }

  close() { this.net && this.net.close(); }
}
