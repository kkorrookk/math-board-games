import { h, svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

const W = 3, H = 4;
const GLYPH = { L: '🦁', G: '🦒', E: '🐘', C: '🐤', H: '🐔' };
const NAME = { L: '사자', G: '기린', E: '코끼리', C: '병아리', H: '닭' };
const STEPS = {
  L: [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]],
  G: [[-1, 0], [1, 0], [0, -1], [0, 1]],
  E: [[-1, -1], [-1, 1], [1, -1], [1, 1]],
  C: [[-1, 0]],
  H: [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0]],
};
const at = (r, c) => r * W + c;
function targets(st, from) {
  const pc = st.board[from], r = Math.floor(from / W), c = from % W, flip = pc.p === 0 ? 1 : -1, out = [];
  for (const [dr, dc] of STEPS[pc.k]) {
    const rr = r + dr * flip, cc = c + dc;
    if (rr < 0 || rr >= H || cc < 0 || cc >= W) continue;
    const t = st.board[at(rr, cc)];
    if (!t || t.p !== pc.p) out.push(at(rr, cc));
  }
  return out;
}
function attacked(st, sq, byP) { return st.board.some((pc, i) => pc && pc.p === byP && targets(st, i).includes(sq)); }
function legal(st, p) {
  const out = [];
  st.board.forEach((pc, i) => { if (pc && pc.p === p) for (const t of targets(st, i)) out.push({ from: i, to: t }); });
  [...new Set(st.hand[p])].forEach((k) => st.board.forEach((pc, i) => { if (!pc) out.push({ drop: k, to: i }); }));
  return out;
}
const sameMv = (a, b) => a.to === b.to && (a.from ?? null) === (b.from ?? null) && (a.drop ?? null) === (b.drop ?? null);

export default {
  id: 'dobutsu', name: '도부츠쇼기', en: 'Dobutsu Shogi', category: '기타 수학 게임',
  players: { min: 2, max: 2 },
  goal: '상대 사자를 잡거나, 내 사자를 상대 끝줄까지!',
  rules: [
    '3×4 판에서 사자, 기린, 코끼리, 병아리로 합니다. 판 아래쪽이 내 진영입니다.',
    '사자 🦁: 8방향 한 칸. 기린 🦒: 앞뒤좌우 한 칸. 코끼리 🐘: 대각선 한 칸. 병아리 🐤: 앞으로 한 칸.',
    '병아리가 상대 끝줄에 들어가면 닭 🐔이 됩니다. 닭은 대각선 뒤를 뺀 6방향으로 한 칸 움직입니다.',
    '상대 말이 있는 칸으로 가면 그 말을 잡아 내 손에 둡니다. (닭을 잡으면 병아리가 돼요)',
    '자기 차례에 말을 움직이는 대신, 손에 있는 말을 빈칸 아무 곳에나 내려놓을 수 있습니다.',
    '상대 사자를 잡으면 승리! 내 사자가 상대 끝줄에 들어가서 바로 잡히지 않으면 그것도 승리입니다.',
  ],
  controls: '내 말(또는 아래쪽 손에 있는 말)을 누른 뒤 초록 칸을 누르세요.',
  setup: () => {
    const board = Array(12).fill(null);
    board[at(0, 0)] = { p: 1, k: 'G' }; board[at(0, 1)] = { p: 1, k: 'L' }; board[at(0, 2)] = { p: 1, k: 'E' }; board[at(1, 1)] = { p: 1, k: 'C' };
    board[at(3, 0)] = { p: 0, k: 'E' }; board[at(3, 1)] = { p: 0, k: 'L' }; board[at(3, 2)] = { p: 0, k: 'G' }; board[at(2, 1)] = { p: 0, k: 'C' };
    return { board, hand: [[], []], turn: 0, result: null, last: null, n: 0 };
  },
  move(st, mv, p) {
    checkTurn(st, p);
    if (!legal(st, p).some((m) => sameMv(m, mv || {}))) fail('그곳으로는 둘 수 없어요');
    const n = clone(st);
    if (mv.drop) {
      n.hand[p].splice(n.hand[p].indexOf(mv.drop), 1);
      n.board[mv.to] = { p, k: mv.drop };
    } else {
      const pc = n.board[mv.from], cap = n.board[mv.to];
      n.board[mv.from] = null;
      if (cap) {
        if (cap.k === 'L') { n.board[mv.to] = pc; n.last = mv; n.result = { winners: [p], reason: '사자를 잡았어요!' }; return n; }
        n.hand[p].push(cap.k === 'H' ? 'C' : cap.k);
      }
      const far = p === 0 ? 0 : H - 1;
      if (pc.k === 'C' && Math.floor(mv.to / W) === far) pc.k = 'H';
      n.board[mv.to] = pc;
      if (pc.k === 'L' && Math.floor(mv.to / W) === far && !attacked(n, mv.to, 1 - p)) { n.last = mv; n.result = { winners: [p], reason: '사자가 끝줄에 들어갔어요! (트라이)' }; return n; }
    }
    n.last = mv; n.n++;
    n.turn = 1 - p;
    if (n.n >= 200) n.result = { winners: [], draw: true, reason: '200수가 지나 무승부' };
    return n;
  },
  view(el, st, ctx) {
    const C = 82, me = ctx.me === 1 ? 1 : 0, ui = ctx.ui;
    const moves = ctx.interactive ? legal(st, ctx.me) : [];
    const tg = new Set(moves.filter((m) => (ui.sel != null && m.from === ui.sel) || (ui.drop && m.drop === ui.drop)).map((m) => m.to));
    const vr = (r) => (me === 0 ? r : H - 1 - r), vc = (c) => (me === 0 ? c : W - 1 - c);
    const kids = [];
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const i = at(r, c), x = vc(c) * C, y = vr(r) * C, pc = st.board[i];
      const zone = r === 0 ? '#bfe3d9' : r === H - 1 ? '#bfe3d9' : '#d9efb0';
      kids.push(s('rect', { x: x + 2, y: y + 2, width: C - 4, height: C - 4, rx: 10, fill: tg.has(i) ? '#86efac' : ui.sel === i ? '#c7d2fe' : zone, stroke: st.last && st.last.to === i ? '#f59e0b' : '#0001', 'stroke-width': 3,
        onclick: () => {
          if (!ctx.interactive) return;
          if (tg.has(i)) { const m = ui.drop ? { drop: ui.drop, to: i } : { from: ui.sel, to: i }; ui.sel = null; ui.drop = null; ctx.send(m); return; }
          if (pc && pc.p === ctx.me) { ui.sel = ui.sel === i ? null : i; ui.drop = null; ctx.rerender(); }
        } }));
      if (pc) {
        const rot = pc.p === me ? 0 : 180;
        kids.push(s('g', { transform: `rotate(${rot} ${x + C / 2} ${y + C / 2})`, 'pointer-events': 'none', class: st.last && st.last.to === i ? 'pop' : '' }, [
          s('rect', { x: x + 9, y: y + 9, width: C - 18, height: C - 18, rx: 12, fill: '#fffbeb', stroke: COLORS[pc.p], 'stroke-width': 4 }),
          s('text', { x: x + C / 2, y: y + C / 2 + 4, 'text-anchor': 'middle', 'font-size': 34 }, GLYPH[pc.k]),
          s('path', { d: `M${x + C / 2 - 7} ${y + 17} L${x + C / 2} ${y + 11} L${x + C / 2 + 7} ${y + 17}`, fill: COLORS[pc.p] }),
        ]));
      }
    }
    const hand = (p) => h('div', { class: 'hand' }, [h('span', { class: 'muted' }, (p === me ? '내 손: ' : '상대 손: ')), ...st.hand[p].map((k) =>
      h('button', { class: 'handpc' + (ui.drop === k && p === ctx.me ? ' on' : ''), disabled: !(ctx.interactive && p === ctx.me), onclick: () => { ui.drop = ui.drop === k ? null : k; ui.sel = null; ctx.rerender(); } }, GLYPH[k]))]);
    el.append(hand(1 - me), svgRoot(W * C, H * C, kids), hand(me));
  },
  status: () => '',
  seatLabel: (s) => (s === 0 ? '먼저' : '나중'),
  demo: [
    { cap: '병아리는 앞으로 한 칸. 상대 말을 잡으면 내 손으로!', p: 0, mv: { from: 7, to: 4 } },
    { p: 1, mv: { from: 2, to: 4 } },
    { p: 0, mv: { from: 11, to: 8 } },
    { cap: '손에 있는 말은 빈칸에 내려놓을 수 있어요', p: 1, mv: { drop: 'C', to: 5 } },
    { cap: '잡은 말은 내 손으로! 상대 사자를 잡으면 승리', p: 0, mv: { from: 8, to: 5 } },
  ],
};
