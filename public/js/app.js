import { h, COLORS, COLOR_NAMES } from './ui.js';
import { GAMES, CATEGORIES, COMING } from './games/index.js';
import { HostRoom } from './room.js';
import { detectMode, makeClient } from './net.js';
import { APP_VERSION } from './version.js';
import { CAT_ICONS } from './icons.js';

// ---------- 기본 정보 ----------
const store = {
  get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};
let pid = store.get('mg-pid');
if (!pid) { pid = 'p' + Math.random().toString(36).slice(2, 10); store.set('mg-pid', pid); }
let myName = store.get('mg-name', '');

const app = {
  mode: 'peer',
  screen: 'home', // home | game | connecting | room | error
  gameId: null,
  room: null,      // 마지막으로 받은 방 스냅숏
  host: null,      // 내가 방장이면 HostRoom
  client: null,    // 내가 손님이면 네트워크 클라이언트
  hotseat: false,  // 한 기기로 함께 하기
  joinCode: null,
  error: '',
  ui: {},          // 보드 화면의 임시 선택 상태
  stateRef: null,
  demo: null,
  lan: [],
};
const root = document.getElementById('app');

// ---------- 공통 ----------
function toast(msg) {
  const t = h('div', { class: 'toast' }, msg);
  document.body.append(t);
  setTimeout(() => t.classList.add('out'), 1800);
  setTimeout(() => t.remove(), 2300);
}
function send(m) {
  if (app.host) app.host.localSend(m);
  else if (app.client) app.client.send(m);
}
const isHost = () => !!app.host;
const me = () => app.room && app.room.players.find((p) => p.pid === pid);
const mySeat = () => (app.room ? app.room.seats.indexOf(pid) : -1);
const seatNames = (room) => room.seats.map((s) => room.players.find((p) => p.pid === s)?.name || '?');

let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    if (!on && wakeLock) { wakeLock.release(); wakeLock = null; }
  } catch {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && app.screen === 'room') keepAwake(true); });

function helpModal(gameId) {
  const g = GAMES[gameId];
  const close = () => m.remove();
  const m = h('div', { class: 'modal', onclick: (e) => e.target === m && close() }, h('div', { class: 'sheet' }, [
    h('button', { class: 'x', onclick: close, 'aria-label': '닫기' }, '✕'),
    h('h2', {}, [g.name, h('small', {}, ' ' + g.en)]),
    h('p', { class: 'goal' }, '🎯 ' + g.goal),
    h('h3', {}, '규칙'),
    h('ol', {}, g.rules.map((r) => h('li', {}, r))),
    h('h3', {}, '조작 방법'),
    h('p', {}, g.controls),
    h('p', { class: 'muted' }, `인원: ${g.players.min === g.players.max ? g.players.min : `${g.players.min}~${g.players.max}`}명 · 분류: ${g.category}`),
  ]));
  document.body.append(m);
}
const helpBtn = (gameId) => h('button', { class: 'help', onclick: () => helpModal(gameId), 'aria-label': '규칙 도움말' }, '?');

// ---------- 화면: 홈 ----------
const playersText = (g) => `${g.players.min === g.players.max ? g.players.min : `${g.players.min}~${g.players.max}`}명`;
const CAT_DESC = {
  '한 줄 만들기 게임': '내 말을 한 줄로 세워라', '연결 게임': '양쪽 끝을 길로 이어라', '주사위 게임': '운과 확률의 승부',
  '섬멸 게임': '뛰어넘어 잡아라', '막기 게임': '상대를 꼼짝 못하게', '님 게임과 그 변형 게임': '마지막 한 수의 수학',
  '당파 게임': '나만의 방향으로 차지하기', '기타 수학 게임': '전략 보드게임 모음', '예능 속 수학 게임': '방송에 나온 게임 (예정)',
};

const CAT_ACCENT = {
  '한 줄 만들기 게임': '#f43f5e', '연결 게임': '#3b82f6', '주사위 게임': '#eab308', '섬멸 게임': '#64748b', '막기 게임': '#22c55e',
  '님 게임과 그 변형 게임': '#f97316', '당파 게임': '#8b5cf6', '기타 수학 게임': '#d97706', '예능 속 수학 게임': '#6366f1',
};

function renderHome() {
  const cats = CATEGORIES.map((cat) => {
    const n = Object.values(GAMES).filter((g) => g.category === cat).length;
    return h('button', { class: 'catcard' + (n ? '' : ' empty'), style: { '--accent': CAT_ACCENT[cat] || '#6366f1' }, onclick: () => { app.cat = cat; app.screen = 'category'; render(); window.scrollTo(0, 0); } }, [
      CAT_ICONS[cat] ? CAT_ICONS[cat]() : null,
      h('span', { class: 'cattext' }, [
        h('b', {}, cat.replace(' 게임과 그 변형 게임', ' 게임')),
        h('span', { class: 'pp' }, n ? `게임 ${n}개` : '곧 만나요'),
      ]),
    ]);
  });
  const sym = [['+', 6, 18, 34, -15], ['×', 18, 68, 26, 10], ['÷', 30, 12, 22, 0], ['π', 72, 14, 30, 8], ['=', 84, 62, 28, -10], ['√', 92, 10, 26, 12], ['%', 62, 74, 20, -8], ['−', 40, 80, 24, 0]];
  root.replaceChildren(h('div', { class: 'home' }, [
    h('header', { class: 'hero' }, [
      h('div', { class: 'heromath', 'aria-hidden': 'true' }, sym.map(([c, x, y, z, r]) => h('i', { style: { left: x + '%', top: y + '%', fontSize: z + 'px', transform: `rotate(${r}deg)` } }, c))),
      h('div', { class: 'herologo' }, '🎲'),
      h('h1', {}, '다함께 수학게임'),
    ]),
    h('div', { class: 'catgrid' }, cats),
    h('div', { class: 'joinlink' }, h('button', { class: 'btn ghost', onclick: () => { app.joinCode = null; app.screen = 'joinname'; render(); } }, '🔑 방 코드로 참여하기')),
    h('footer', { class: 'muted' }, `v${APP_VERSION} · 게임 ${Object.keys(GAMES).length}개`),
  ]));
}

function thumb(g) {
  const el = h('div', { class: 'thumb' });
  if (g.icon) { el.textContent = g.icon; return el; }
  try {
    const n = Math.max(2, g.players.min);
    g.view(el, g.setup(n, { roll: () => 6 }), { me: -1, interactive: false, names: Array(n).fill(''), ui: {}, send() {}, rerender() {}, toast() {}, thumb: true });
  } catch (e) { console.warn('thumb', g.id, e); }
  return el;
}

function renderCategory() {
  const cat = app.cat;
  const games = Object.values(GAMES).filter((g) => g.category === cat);
  const soon = COMING.filter(([, c]) => c === cat);
  root.replaceChildren(h('div', { class: 'page' }, [
    h('div', { class: 'topbar' }, [h('button', { class: 'back', onclick: () => { app.screen = 'home'; render(); } }, '‹ 분류'), h('span', { class: 'title' }, cat), h('span', { style: { width: '70px' } })]),
    h('div', { class: 'cathead' }, [CAT_ICONS[cat] ? CAT_ICONS[cat]() : null, h('div', {}, [h('h1', {}, cat), h('p', { class: 'muted' }, CAT_DESC[cat] || '')])]),
    h('div', { class: 'gamelist' }, [
      ...games.map((g) => h('button', { class: 'gamecard', onclick: () => { app.gameId = g.id; app.screen = 'game'; render(); window.scrollTo(0, 0); } }, [
        thumb(g),
        h('div', { class: 'gtext' }, [h('b', {}, g.name), h('span', { class: 'en' }, g.en), h('span', { class: 'goalline' }, g.goal), h('span', { class: 'pp' }, '👥 ' + playersText(g))]),
      ])),
      ...soon.map(([name]) => h('div', { class: 'gamecard soon' }, [h('div', { class: 'thumb' }, '⏳'), h('div', { class: 'gtext' }, [h('b', {}, name), h('span', { class: 'pp' }, '준비 중')])])),
      cat === '예능 속 수학 게임' ? h('div', { class: 'gamecard soon' }, [h('div', { class: 'thumb' }, '📺'), h('div', { class: 'gtext' }, [h('b', {}, '업데이트 예정'), h('span', { class: 'pp' }, '방송에 나온 수학 게임들이 이곳에 추가돼요')])]) : null,
    ]),
  ]));
}

// ---------- 화면: 게임 소개 / 방 만들기 ----------
function renderGame() {
  const g = GAMES[app.gameId];
  root.replaceChildren(h('div', { class: 'page' }, [
    h('div', { class: 'topbar' }, [h('button', { class: 'back', onclick: () => { app.screen = app.cat ? 'category' : 'home'; render(); } }, '‹ 뒤로'), h('span', { class: 'title' }, g.name), helpBtn(g.id)]),
    h('div', { class: 'gamehead' }, [h('h1', {}, g.name), h('p', { class: 'en' }, g.en + ' · ' + g.category), h('p', { class: 'goal' }, '🎯 ' + g.goal)]),
    demoBox(g.id),
    h('div', { class: 'stack' }, [
      h('button', { class: 'btn big', onclick: () => startHost(false) }, '📱 방 만들기 (이 폰으로 함께 플레이)'),
      h('button', { class: 'btn big secondary', onclick: () => startHost(true) }, '🖥️ 화면용 방 만들기 (컴퓨터·TV, 플레이 안 함)'),
      h('button', { class: 'btn big ghost', onclick: () => startHotseat() }, '🤝 한 기기로 번갈아 하기 (연습)'),
    ]),
  ]));
}

// ---------- 규칙 애니메이션 ----------
function demoBox(gameId) {
  if (app.demo && app.demo.gameId === gameId) return app.demo.el;
  stopDemo();
  const g = GAMES[gameId];
  const n = Math.max(2, g.players.min);
  const names = Array.from({ length: n }, (_, i) => (i === 0 ? '나' : n === 2 ? '친구' : `친구${i}`));
  const cap = h('div', { class: 'democap' });
  const board = h('div', { class: 'demoboard' });
  const el = h('div', { class: 'demo' }, [h('div', { class: 'demolabel' }, '▶ 규칙 미리보기'), cap, board]);
  const d = { gameId, el, step: 0, timer: null };
  let q = [], st, ui = {};
  const roll = () => (q.length ? q.shift() : 1 + Math.floor(Math.random() * 5) + 1);
  const draw = (caption) => {
    board.replaceChildren();
    const turnName = st.result ? '' : names[st.turn];
    if (caption) { cap.textContent = caption; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in'); }
    const body = h('div', { class: 'boardwrap' });
    g.view(body, st, { me: -1, interactive: false, names, ui, send() {}, rerender() {}, toast() {} });
    board.append(h('div', { class: 'demoturn' }, st.result ? resultText(st.result, names) : `${turnName} 차례`), body);
  };
  const reset = () => { st = g.setup(n, { roll }); ui = {}; d.step = 0; draw(`목표: ${g.goal}`); };
  const tick = () => {
    if (d.step >= g.demo.length) { reset(); d.timer = setTimeout(tick, 2200); return; }
    const s = g.demo[d.step++];
    q = (s.dice || []).slice();
    try { st = g.move(st, s.mv, s.p, { roll }); } catch (e) { console.warn('demo', e); }
    draw(s.cap);
    d.timer = setTimeout(tick, d.step >= g.demo.length ? 3200 : s.cap ? 2100 : 1300);
  };
  reset();
  d.timer = setTimeout(tick, 2000);
  app.demo = d;
  return el;
}
function stopDemo() { if (app.demo) { clearTimeout(app.demo.timer); app.demo = null; } }

function resultText(result, names) {
  if (result.draw || !result.winners.length) return '🤝 무승부!' + (result.reason ? ` (${result.reason})` : '');
  return '🏆 ' + result.winners.map((w) => names[w]).join(', ') + ' 승리!' + (result.reason ? ` — ${result.reason}` : '');
}

// ---------- 방 만들기 / 참여 ----------
async function startHost(watchOnly) {
  if (!myName) myName = watchOnly ? '화면' : '방장';
  app.screen = 'connecting'; render();
  const room = new HostRoom({ mode: app.mode, gameId: app.gameId, hostPid: pid, hostName: myName, watchOnly });
  try { await room.open(); }
  catch (e) { app.error = '방을 만들지 못했어요: ' + (e.message || e.type || e); app.screen = 'error'; render(); return; }
  app.host = room; app.hotseat = false;
  room.subscribeLocal(onRoomMessage);
  app.screen = 'room';
  history.replaceState(null, '', location.pathname + location.search);
  keepAwake(true);
  render();
}

function startHotseat() {
  const g = GAMES[app.gameId];
  const n = Math.max(2, g.players.min);
  const room = new HostRoom({ mode: 'local', gameId: app.gameId, hostPid: pid, hostName: '플레이어 1', watchOnly: false });
  room.code = '연습';
  room.reply = (cid, data) => room.localListeners.forEach((f) => f(data, true));
  for (let i = 1; i < n; i++) room.addPlayer(pid + '-' + i, `플레이어 ${i + 1}`, 'local' + i);
  app.host = room; app.hotseat = true;
  room.subscribeLocal(onRoomMessage);
  app.screen = 'room';
  render();
}

async function startJoin(code, confirmed) {
  if (!myName && !confirmed) { app.joinCode = code; app.screen = 'joinname'; render(); return; }
  app.joinCode = code;
  app.screen = 'connecting'; render();
  const client = makeClient(app.mode);
  client.onMessage = onRoomMessage;
  client.onClose = () => { if (app.client === client) { app.screen = 'error'; app.error = '방과 연결이 끊어졌어요.'; app.canRejoin = true; render(); } };
  try { await client.connect(code); }
  catch (e) { app.error = e.message || '연결하지 못했어요'; app.canRejoin = true; app.screen = 'error'; render(); return; }
  app.client = client;
  client.send({ t: 'hello', pid, name: myName });
  app.screen = 'room';
  keepAwake(true);
  render();
}

function leaveRoom() {
  if (isHost() && !app.hotseat && !confirm('방을 닫으면 모두의 게임이 끝나요. 닫을까요?')) return;
  if (app.host) app.host.close();
  if (app.client) { const c = app.client; app.client = null; c.close(); }
  app.host = null; app.room = null; app.hotseat = false;
  stopDemo(); keepAwake(false);
  app.screen = 'home';
  history.replaceState(null, '', location.pathname + location.search);
  render();
}

let prevTurnMine = false;
function onRoomMessage(m) {
  if (m.t === 'err') { toast(m.msg); return; }
  if (m.t !== 'room') return;
  const old = app.room;
  app.room = m;
  if (!old || old.state !== m.state) {
    // 상태가 바뀌면 보드의 임시 선택을 초기화 (단, 주사위 애니메이션 기억은 유지)
    app.ui = { rollId: app.ui.rollId };
  }
  const st = m.state;
  const mine = !!(st && !st.result && m.phase === 'play' && st.turn === mySeat() && !app.hotseat);
  if (mine && !prevTurnMine && navigator.vibrate) navigator.vibrate(80);
  prevTurnMine = mine;
  if (app.screen === 'room') render();
}

// ---------- 화면: 방 ----------
function joinUrl(code) {
  let base = location.origin + location.pathname;
  if (app.mode === 'ws' && /^(localhost|127\.)/.test(location.hostname) && app.lan[0]) base = app.lan[0];
  return `${base}${location.search}#join=${code}`;
}

function qrSvg(text) {
  const qr = window.qrcode(0, 'M');
  qr.addData(text); qr.make();
  const div = h('div', { class: 'qr' });
  div.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  return div;
}

function playerChips(room, withScores) {
  const g = GAMES[room.gameId];
  const scores = withScores && room.state && g.scores ? g.scores(room.state) : null;
  const names = seatNames(room);
  return h('div', { class: 'chips' }, room.seats.map((spid, i) => {
    const p = room.players.find((x) => x.pid === spid) || {};
    const turn = room.state && !room.state.result && room.state.turn === i && room.phase === 'play';
    const label = g.seatLabel ? g.seatLabel(i) : COLOR_NAMES[i];
    return h('div', { class: 'chip' + (turn ? ' turn' : '') + (spid === pid ? ' me' : '') + (p.connected === false ? ' off' : ''), style: { '--c': COLORS[i] } }, [
      h('span', { class: 'dot' }),
      h('span', { class: 'nm' }, names[i] + (spid === pid && !app.hotseat ? ' (나)' : '')),
      h('span', { class: 'lb' }, label),
      scores ? h('b', { class: 'sc' }, String(scores[i])) : null,
      room.phase === 'intro' ? h('span', { class: 'rd' }, p.ready ? '✅' : '⏳') : null,
      p.connected === false ? h('span', { class: 'rd' }, '📴') : null,
    ]);
  }));
}

function renderRoom() {
  const room = app.room;
  if (!room) { root.replaceChildren(h('div', { class: 'center' }, '방 정보를 받는 중…')); return; }
  const g = GAMES[room.gameId];
  const top = h('div', { class: 'topbar' }, [
    h('button', { class: 'back', onclick: leaveRoom }, app.hotseat ? '‹ 나가기' : isHost() ? '✕ 방 닫기' : '‹ 나가기'),
    h('span', { class: 'title' }, g.name + (app.hotseat ? '' : ` · ${room.code}`)),
    helpBtn(g.id),
  ]);
  let body;
  if (room.phase === 'lobby') body = renderLobby(room, g);
  else if (room.phase === 'intro') body = renderIntro(room, g);
  else body = renderPlay(room, g);
  if (room.phase !== 'intro') stopDemo();
  root.replaceChildren(h('div', { class: 'page room' }, [top, body]));
}

function renderLobby(room, g) {
  const seated = room.seats.length;
  const enough = seated >= g.players.min;
  const url = joinUrl(room.code);
  const meP = me();
  const watchers = room.players.filter((p) => !room.seats.includes(p.pid));
  if (app.hotseat) {
    return h('div', { class: 'lobby' }, [
      h('p', {}, '한 기기에서 번갈아 가며 플레이합니다.'),
      playerChips(room),
      h('button', { class: 'btn big', onclick: () => send({ t: 'start' }) }, '▶ 플레이'),
    ]);
  }
  return h('div', { class: 'lobby' }, [
    h('div', { class: 'invite' }, [
      qrSvg(url),
      h('div', { class: 'invitetext' }, [
        h('div', { class: 'muted' }, '방 코드'),
        h('div', { class: 'bigcode' }, room.code),
        h('div', { class: 'link' }, url),
        h('div', { class: 'row' }, [
          h('button', { class: 'btn small', onclick: () => { navigator.clipboard?.writeText(url).then(() => toast('링크를 복사했어요'), () => toast(url)); } }, '🔗 링크 복사'),
          navigator.share ? h('button', { class: 'btn small secondary', onclick: () => navigator.share({ title: '다함께 수학게임', text: `${g.name} 같이 해요! 방 코드 ${room.code}`, url }).catch(() => {}) }, '📤 공유') : null,
        ]),
      ]),
    ]),
    h('h3', {}, `참가자 ${seated}/${g.players.max} (최소 ${g.players.min}명)`),
    playerChips(room),
    watchers.length ? h('p', { class: 'muted' }, '관전: ' + watchers.map((p) => p.name).join(', ')) : null,
    meP && !(isHost() && meP.watch && !room.seats.includes(pid)) ? h('button', { class: 'btn small ghost', onclick: () => send({ t: 'seat', watch: room.seats.includes(pid) }) }, room.seats.includes(pid) ? '관전으로 바꾸기' : '플레이어로 참여하기') : null,
    isHost()
      ? h('div', { class: 'stack' }, [
          h('label', { class: 'muted' }, ['게임 바꾸기 ', h('select', { onchange: (e) => send({ t: 'setgame', gameId: e.target.value }) }, Object.values(GAMES).map((x) => h('option', { value: x.id, selected: x.id === room.gameId }, `${x.name} (${x.players.min === x.players.max ? x.players.min : `${x.players.min}~${x.players.max}`}명)`)))]),
          h('button', { class: 'btn big', disabled: !enough, onclick: () => send({ t: 'start' }) }, enough ? '▶ 플레이' : `${g.players.min - seated}명 더 필요해요`),
        ])
      : h('p', { class: 'waiting' }, enough ? '방장이 시작하기를 기다리는 중…' : `친구를 기다리는 중… (${g.players.min - seated}명 더 필요)`),
  ]);
}

function renderIntro(room, g) {
  const seat = mySeat();
  const meP = me();
  const readyCount = room.seats.filter((s) => room.players.find((p) => p.pid === s)?.ready).length;
  let action;
  if (app.hotseat) action = h('button', { class: 'btn big', onclick: () => { room.seats.forEach((s, i) => app.host.handle(i === 0 ? 'local' : 'local' + i, { t: 'ready', v: true })); } }, '✅ 시작');
  else if (seat >= 0) action = h('button', { class: 'btn big' + (meP?.ready ? ' secondary' : ''), onclick: () => send({ t: 'ready', v: !meP?.ready }) }, meP?.ready ? '준비 취소' : '✅ 준비 완료');
  else action = h('p', { class: 'waiting' }, '관전 중 · 플레이어들이 준비하면 시작해요');
  return h('div', { class: 'intro' }, [
    h('h2', {}, g.name), h('p', { class: 'goal' }, '🎯 ' + g.goal),
    demoBox(g.id),
    h('p', { class: 'muted' }, `준비 ${readyCount}/${room.seats.length} · 모두 준비하면 시작합니다`),
    playerChips(room),
    action,
  ]);
}

function renderPlay(room, g) {
  const st = room.state;
  const names = seatNames(room);
  let seat = mySeat();
  if (app.hotseat) seat = st.turn;
  const interactive = room.phase === 'play' && !st.result && st.turn === seat && seat >= 0;
  const ctx = {
    me: app.hotseat ? (g.id === 'mancala' ? st.turn : seat) : seat,
    interactive, names, ui: app.ui,
    send: (mv) => {
      if (!interactive) { toast(st.result ? '게임이 끝났어요' : seat < 0 ? '관전 중이에요' : `${names[st.turn]} 차례예요`); return; }
      if (app.hotseat) app.host.handle(st.turn === 0 ? 'local' : 'local' + st.turn, { t: 'move', mv });
      else send({ t: 'move', mv });
    },
    rerender: () => render(),
    toast,
  };
  const boardEl = h('div', { class: 'boardwrap' });
  g.view(boardEl, st, ctx);
  let statusMain;
  if (st.result) statusMain = resultText(st.result, names);
  else if (app.hotseat) statusMain = `${names[st.turn]} 차례`;
  else if (interactive) statusMain = '👉 내 차례예요!';
  else statusMain = `${names[st.turn]} 차례`;
  const extra = g.status ? g.status(st, ctx) : '';
  const endBar = st.result
    ? h('div', { class: 'endbar' }, isHost()
        ? [h('button', { class: 'btn', onclick: () => send({ t: 'rematch' }) }, '🔁 다시 하기'), h('button', { class: 'btn secondary', onclick: () => send({ t: 'tolobby' }) }, '🎮 다른 게임')]
        : [h('p', { class: 'waiting' }, '방장이 다음 판을 고르는 중…')])
    : null;
  return h('div', { class: 'play' }, [
    playerChips(room, true),
    h('div', { class: 'status' + (interactive ? ' mine' : '') + (st.result ? ' done' : ''), style: { '--c': COLORS[st.turn] } }, [h('b', {}, statusMain), extra ? h('span', {}, extra) : null]),
    boardEl,
    endBar,
    st.result && !app.hotseat ? confetti(st.result.winners.includes(seat)) : null,
  ]);
}

function confetti(win) {
  if (!win) return null;
  return h('div', { class: 'confetti' }, Array.from({ length: 24 }, (_, i) => h('i', { style: { left: (i * 4.2) % 100 + '%', background: COLORS[i % COLORS.length], animationDelay: (i % 8) * 0.12 + 's' } })));
}

// ---------- 오류 / 연결 중 ----------
function renderConnecting() {
  root.replaceChildren(h('div', { class: 'center' }, [h('div', { class: 'spinner' }), h('p', {}, '연결하는 중…')]));
}
function renderJoinName() {
  const needCode = !app.joinCode;
  const codeInput = needCode ? h('input', { class: 'code', placeholder: '방 코드', maxlength: 6, autocapitalize: 'characters', autocomplete: 'off' }) : null;
  const input = h('input', { class: 'name', placeholder: '내 이름 (예: 민수)', maxlength: 12, value: myName });
  const go = () => {
    if (needCode) {
      const c = codeInput.value.trim().toUpperCase();
      if (!c) { codeInput.focus(); toast('방 코드를 입력해 주세요'); return; }
      app.joinCode = c;
    }
    myName = input.value.trim() || '손님' + Math.floor(Math.random() * 90 + 10); store.set('mg-name', myName); startJoin(app.joinCode, true);
  };
  [codeInput, input].forEach((el) => el && el.addEventListener('keydown', (e) => e.key === 'Enter' && go()));
  const back = () => { app.joinCode = null; app.screen = 'home'; history.replaceState(null, '', location.pathname + location.search); render(); };
  root.replaceChildren(h('div', { class: 'page' }, [
    h('div', { class: 'topbar' }, [h('button', { class: 'back', onclick: back }, '‹ 처음으로'), h('span', { class: 'title' }, ''), h('span', { style: { width: '70px' } })]),
    h('div', { class: 'joinform' }, [
      h('div', { class: 'herologo' }, '🎲'),
      h('h1', {}, needCode ? '방에 참여하기' : `방 ${app.joinCode}에 참여`),
      h('p', { class: 'muted' }, needCode ? '방장 화면에 보이는 코드와 내 이름을 적어 주세요.' : '게임에서 친구들에게 보일 이름을 적어 주세요.'),
      codeInput,
      input,
      h('button', { class: 'btn big', onclick: go }, '참여하기'),
    ]),
  ]));
  setTimeout(() => (codeInput || input).focus(), 50);
}
function renderError() {
  root.replaceChildren(h('div', { class: 'center' }, [
    h('p', { class: 'errmsg' }, '😥 ' + app.error),
    app.canRejoin && app.joinCode ? h('button', { class: 'btn', onclick: () => { app.client = null; startJoin(app.joinCode); } }, '다시 연결') : null,
    h('button', { class: 'btn secondary', onclick: () => { app.client = null; app.host = null; app.canRejoin = false; app.screen = 'home'; history.replaceState(null, '', location.pathname + location.search); render(); } }, '처음으로'),
  ]));
}

function render() {
  if (app.screen === 'home') { stopDemo(); renderHome(); }
  else if (app.screen === 'category') { stopDemo(); renderCategory(); }
  else if (app.screen === 'game') renderGame();
  else if (app.screen === 'connecting') renderConnecting();
  else if (app.screen === 'joinname') renderJoinName();
  else if (app.screen === 'room') renderRoom();
  else renderError();
}

window.addEventListener('beforeunload', (e) => { if (app.host && !app.hotseat) { e.preventDefault(); e.returnValue = ''; } });

// ---------- 시작 ----------
(async function boot() {
  app.mode = await detectMode();
  if (app.mode === 'ws') { try { app.lan = (await (await fetch('./api/info')).json()).lan || []; } catch {} }
  const m = location.hash.match(/join=([A-Z0-9]+)/i);
  if (m) startJoin(m[1].toUpperCase());
  else render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
