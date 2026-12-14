import { h, svgRoot, s, die, COLORS, clone, fail, checkTurn } from '../ui.js';

const own = (v, p) => (p === 0 ? v > 0 : v < 0);
const cnt = (v) => Math.abs(v);
const dirOf = (p) => (p === 0 ? -1 : 1);
const homeOf = (p) => (p === 0 ? [0, 5] : [18, 23]);
function allHome(st, p) {
  if (st.bar[p]) return false;
  const [a, b] = homeOf(p);
  return st.pts.every((v, i) => !own(v, p) || (i >= a && i <= b));
}
function singleMoves(st, p) {
  const out = [], dice = [...new Set(st.dice)];
  const blocked = (i) => (p === 0 ? st.pts[i] <= -2 : st.pts[i] >= 2);
  for (const d of dice) {
    if (st.bar[p]) { const t = p === 0 ? 24 - d : d - 1; if (!blocked(t)) out.push({ from: 'bar', to: t, d }); continue; }
    st.pts.forEach((v, i) => {
      if (!own(v, p)) return;
      const t = i + dirOf(p) * d;
      if (t >= 0 && t <= 23) { if (!blocked(t)) out.push({ from: i, to: t, d }); return; }
      if (!allHome(st, p)) return;
      const exact = p === 0 ? t === -1 : t === 24;
      const farther = p === 0 ? st.pts.some((w, j) => own(w, p) && j > i) : st.pts.some((w, j) => own(w, p) && j < i);
      if (exact || !farther) out.push({ from: i, to: 'off', d });
    });
  }
  // 같은 출발·도착이면 작은 주사위 하나만
  const seen = new Map();
  for (const m of out) { const k = m.from + '>' + m.to; if (!seen.has(k) || seen.get(k).d > m.d) seen.set(k, m); }
  return [...seen.values()];
}

export default {
  icon: '🎲', id: 'backgammon', name: '백개먼', en: 'Backgammon', category: '주사위 게임',
  players: { min: 2, max: 2 },
  goal: '말 15개를 모두 내 집으로 모아 먼저 판 밖으로!',
  rules: [
    '각자 말 15개를 갖고, 주사위 2개를 굴려 나온 수만큼 말을 움직입니다. 빨강은 왼쪽 위에서 시계 반대 방향으로 돌아 오른쪽 아래(내 집)로, 파랑은 반대로 움직입니다.',
    '두 주사위는 따로따로 씁니다(말 하나를 두 번 움직여도 돼요). 같은 수(더블)가 나오면 그 수로 4번 움직입니다.',
    '상대 말이 2개 이상 있는 칸에는 갈 수 없습니다. 상대 말이 1개만 있는 칸에 가면 그 말을 잡아 가운데 바(BAR)로 보냅니다.',
    '바에 내 말이 있으면 그 말을 먼저 상대 집 쪽으로 다시 들여보내야 합니다.',
    '내 말 15개가 모두 내 집(마지막 6칸)에 들어오면 주사위 수에 맞춰 판 밖으로 내보낼 수 있습니다.',
    '15개를 먼저 모두 내보내면 승리합니다. (앱 초안: 더블링 큐브와 "주사위를 최대한 써야 하는" 세부 규칙은 생략)',
  ],
  controls: '"주사위 굴리기" 후 움직일 말(또는 바)을 누르고 초록 칸(또는 오른쪽 OFF)을 누르세요. 움직일 수 없으면 자동으로 차례가 넘어갑니다.',
  setup: () => {
    const pts = Array(24).fill(0);
    pts[23] = 2; pts[12] = 5; pts[7] = 3; pts[5] = 5;
    pts[0] = -2; pts[11] = -5; pts[16] = -3; pts[18] = -5;
    return { pts, bar: [0, 0], off: [0, 0], dice: [], rolled: null, rollId: 0, turn: 0, result: null, last: null, msg: '' };
  },
  move(st, mv, p, { roll }) {
    checkTurn(st, p);
    const n = clone(st);
    if (mv && mv.a === 'roll') {
      if (st.dice.length) fail('이미 굴렸어요');
      const a = roll(), b = roll();
      n.rolled = [a, b]; n.rollId++; n.dice = a === b ? [a, a, a, a] : [a, b]; n.msg = '';
    } else {
      const m = singleMoves(st, p).find((x) => x.from === (mv && mv.from) && x.to === mv.to);
      if (!m) fail('그곳으로는 움직일 수 없어요');
      n.dice.splice(n.dice.indexOf(m.d), 1);
      const sign = p === 0 ? 1 : -1;
      if (m.from === 'bar') n.bar[p]--; else n.pts[m.from] -= sign;
      if (m.to === 'off') n.off[p]++;
      else {
        if (n.pts[m.to] === -sign) { n.pts[m.to] = 0; n.bar[1 - p]++; n.msg = '잡았다! 상대 말이 바로 갔어요'; }
        n.pts[m.to] += sign;
      }
      n.last = { from: m.from, to: m.to };
      if (n.off[p] === 15) { n.result = { winners: [p] }; return n; }
    }
    if (n.dice.length && !singleMoves(n, p).length) { n.msg = (n.msg ? n.msg + ' · ' : '') + '더 움직일 수 없어 차례가 넘어가요'; n.dice = []; }
    if (!n.dice.length) n.turn = 1 - p;
    return n;
  },
  view(el, st, ctx) {
    const ui = ctx.ui, me = ctx.me === 1 ? 1 : 0;
    const fresh = ui.rollId !== st.rollId; ui.rollId = st.rollId;
    const moves = ctx.interactive && st.dice.length ? singleMoves(st, ctx.me) : [];
    const froms = new Set(moves.map((m) => m.from));
    const tg = new Set(moves.filter((m) => m.from === ui.sel).map((m) => m.to));
    // 화면 배치: 내 집이 오른쪽 아래
    const disp = (i) => (me === 0 ? i : 23 - i);
    const W = 26, Hh = 120, BX = 12, BAR = 26, X0 = 10, OFFW = 36;
    const colX = (k) => X0 + (k < 6 ? k * W : 6 * W + BAR + (k - 6) * W); // k: 왼쪽부터 0..11
    const kids = [s('rect', { x: 0, y: 0, width: X0 * 2 + 12 * W + BAR + OFFW, height: 2 * Hh + 30, rx: 12, fill: '#7c4a1e' }), s('rect', { x: X0 - 4, y: 6, width: 12 * W + BAR + 8, height: 2 * Hh + 18, rx: 6, fill: '#4d7c5a' })];
    const click = (key) => () => {
      if (!ctx.interactive) return;
      if (ui.sel != null && tg.has(key)) { ctx.send({ from: ui.sel, to: key }); ui.sel = null; return; }
      if (froms.has(key)) { ui.sel = ui.sel === key ? null : key; ctx.rerender(); }
    };
    for (let i = 0; i < 24; i++) {
      const d = disp(i), top = d >= 12, k = top ? d - 12 : 11 - d;
      const x = colX(k), y0 = top ? 9 : 2 * Hh + 21;
      const tip = top ? y0 + Hh - 10 : y0 - Hh + 10;
      kids.push(s('path', { d: `M${x} ${y0} L${x + W / 2} ${tip} L${x + W} ${y0} Z`, fill: tg.has(i) ? '#86efac' : (k % 2 ? '#f5deb3' : '#b91c1c'), opacity: 0.95 }));
      const v = st.pts[i], c = cnt(v), owner = v > 0 ? 0 : 1;
      for (let j = 0; j < Math.min(c, 5); j++) {
        const cy = top ? y0 + 11 + j * 21 : y0 - 11 - j * 21;
        kids.push(s('circle', { cx: x + W / 2, cy, r: 10.5, fill: COLORS[owner], stroke: ui.sel === i ? '#fde047' : '#0006', 'stroke-width': ui.sel === i ? 3 : 1.5, class: st.last && st.last.to === i && j === Math.min(c, 5) - 1 ? 'pop' : '' }));
      }
      if (c > 5) kids.push(s('text', { x: x + W / 2, y: top ? y0 + 11 + 4 * 21 + 4 : y0 - 11 - 4 * 21 + 4, 'text-anchor': 'middle', 'font-size': 11, fill: '#fff', 'font-weight': 800, 'pointer-events': 'none' }, String(c)));
      kids.push(s('rect', { x, y: top ? y0 : y0 - Hh, width: W, height: Hh, class: 'hit' + (froms.has(i) || tg.has(i) ? ' can' : ''), onclick: click(i) }));
    }
    // 바
    const bx = colX(6) - BAR;
    kids.push(s('rect', { x: bx, y: 6, width: BAR, height: 2 * Hh + 18, fill: '#5b3412' }));
    [0, 1].forEach((p) => { for (let j = 0; j < Math.min(st.bar[p], 4); j++) kids.push(s('circle', { cx: bx + BAR / 2, cy: (p === me ? Hh + 40 + j * 20 : Hh - 10 - j * 20), r: 10, fill: COLORS[p], stroke: ui.sel === 'bar' && p === me ? '#fde047' : '#0006', 'stroke-width': 2 })); });
    kids.push(s('rect', { x: bx, y: 6, width: BAR, height: 2 * Hh + 18, class: 'hit' + (froms.has('bar') ? ' can' : ''), onclick: click('bar') }));
    // 판 밖(OFF)
    const ox = X0 + 12 * W + BAR + 6;
    kids.push(s('rect', { x: ox, y: 6, width: OFFW - 10, height: 2 * Hh + 18, rx: 6, fill: tg.has('off') ? '#86efac' : '#3f2a14', class: 'hit' + (tg.has('off') ? ' can' : ''), onclick: click('off') }));
    kids.push(s('text', { x: ox + (OFFW - 10) / 2, y: Hh + 14, 'text-anchor': 'middle', 'font-size': 10, fill: '#fde68a', 'pointer-events': 'none' }, 'OFF'));
    [0, 1].forEach((p) => kids.push(s('text', { x: ox + (OFFW - 10) / 2, y: p === me ? 2 * Hh + 10 : 26, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: COLORS[p], 'pointer-events': 'none' }, String(st.off[p]))));
    el.append(svgRoot(X0 * 2 + 12 * W + BAR + OFFW, 2 * Hh + 30, kids));
    el.append(h('div', { class: 'dicerow' }, (st.rolled || []).map((d, k) => die(d, { size: 46, rolling: fresh, held: false }))));
    if (st.msg) el.append(h('div', { class: 'calog' }, st.msg));
    if (ctx.interactive && !st.dice.length) el.append(h('div', { class: 'actions' }, [h('button', { class: 'btn big', onclick: () => ctx.send({ a: 'roll' }) }, '🎲 주사위 굴리기')]));
  },
  status: (st) => (st.dice.length ? `남은 주사위: ${st.dice.join(', ')}` : '주사위를 굴릴 차례'),
  scores: (st) => st.off,
  demo: [
    { cap: '주사위 2개를 굴려요', p: 0, mv: { a: 'roll' }, dice: [3, 1] },
    { cap: '주사위 수마다 말을 움직여요', p: 0, mv: { from: 7, to: 4 } },
    { cap: '말이 하나만 있는 칸은 위험해요', p: 0, mv: { from: 4, to: 3 } },
    { p: 1, mv: { a: 'roll' }, dice: [3, 5] },
    { cap: '상대 말이 하나뿐인 칸에 가면 잡아서 바(BAR)로!', p: 1, mv: { from: 0, to: 3 } },
  ],
};
