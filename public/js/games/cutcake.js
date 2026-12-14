import { svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

const ROWS = 4, COLS = 6;
// 조각 = {r, c, h, w} (원래 케이크 격자 좌표). 자리0 = 가로로 자르기, 자리1 = 세로로 자르기
const canMove = (pieces, p) => pieces.some((q) => (p === 0 ? q.h > 1 : q.w > 1));

export default {
  id: 'cutcake', name: '케이크 자르기', en: 'Cut Cake', category: '당파 게임',
  players: { min: 2, max: 2 },
  goal: '마지막으로 케이크를 자르는 사람이 승리!',
  rules: [
    '사각형 격자 모양의 케이크로 시작합니다.',
    '한 사람은 가로로만, 다른 사람은 세로로만 자를 수 있습니다.',
    '자기 차례에 케이크 조각 하나를 골라 격자선을 따라 끝에서 끝까지 한 번 잘라 두 조각으로 나눕니다.',
    '자기 차례에 자를 수 있는 조각이 없으면 패배합니다. 즉, 마지막으로 자르는 사람이 승리합니다.',
  ],
  controls: '자르고 싶은 점선(내 방향)을 누르세요. 빨강은 가로선, 파랑은 세로선입니다.',
  setup: () => ({ pieces: [{ r: 0, c: 0, h: ROWS, w: COLS }], turn: 0, result: null, last: null }),
  move(st, mv, p) {
    checkTurn(st, p);
    const { i, at } = mv || {};
    const q = st.pieces[i];
    if (!q) fail('조각을 골라 주세요');
    const len = p === 0 ? q.h : q.w;
    if (!(at >= 1 && at < len)) fail(p === 0 ? '가로로만 자를 수 있어요' : '세로로만 자를 수 있어요');
    const n = clone(st);
    const a = { ...q }, b = { ...q };
    if (p === 0) { a.h = at; b.r = q.r + at; b.h = q.h - at; } else { a.w = at; b.c = q.c + at; b.w = q.w - at; }
    n.pieces.splice(i, 1, a, b);
    n.last = { p, r: p === 0 ? q.r + at : q.r, c: p === 0 ? q.c : q.c + at, len: p === 0 ? q.w : q.h };
    n.turn = 1 - p;
    if (!canMove(n.pieces, n.turn)) n.result = { winners: [p], reason: '상대가 더 자를 곳이 없어요' };
    return n;
  },
  view(el, st, ctx) {
    const C = 46, GAP = 6, M = 10;
    const X = (c) => M + c * C, Y = (r) => M + r * C;
    const kids = [];
    // 조각 사이를 살짝 벌려 그리기
    st.pieces.forEach((q) => {
      kids.push(s('rect', { x: X(q.c) + GAP / 2, y: Y(q.r) + GAP / 2, width: q.w * C - GAP, height: q.h * C - GAP, rx: 8, class: 'cake' }));
      for (let k = 1; k < q.h; k++) kids.push(s('line', { x1: X(q.c) + 6, y1: Y(q.r + k), x2: X(q.c + q.w) - 6, y2: Y(q.r + k), stroke: '#fbcfe8', 'stroke-width': 2, 'stroke-dasharray': '4 5' }));
      for (let k = 1; k < q.w; k++) kids.push(s('line', { x1: X(q.c + k), y1: Y(q.r) + 6, x2: X(q.c + k), y2: Y(q.r + q.h) - 6, stroke: '#fbcfe8', 'stroke-width': 2, 'stroke-dasharray': '4 5' }));
      kids.push(s('circle', { cx: X(q.c) + 12, cy: Y(q.r) + 12, r: 4, fill: '#ef4444', 'pointer-events': 'none' }));
    });
    if (st.last) {
      const L = st.last;
      kids.push(s('line', { x1: X(L.c), y1: Y(L.r), x2: L.p === 0 ? X(L.c + L.len) : X(L.c), y2: L.p === 0 ? Y(L.r) : Y(L.r + L.len), stroke: COLORS[L.p], 'stroke-width': 3, class: 'drawline' }));
    }
    const me = ctx.me;
    if (ctx.interactive) st.pieces.forEach((q, i) => {
      if (me === 0) for (let k = 1; k < q.h; k++) {
        kids.push(s('line', { x1: X(q.c) + 4, y1: Y(q.r + k), x2: X(q.c + q.w) - 4, y2: Y(q.r + k), stroke: COLORS[0], 'stroke-width': 3, 'stroke-dasharray': '6 5', opacity: 0.7, 'pointer-events': 'none' }));
        kids.push(s('rect', { x: X(q.c), y: Y(q.r + k) - 10, width: q.w * C, height: 20, class: 'hit can', onclick: () => ctx.send({ i, at: k }) }));
      }
      if (me === 1) for (let k = 1; k < q.w; k++) {
        kids.push(s('line', { x1: X(q.c + k), y1: Y(q.r) + 4, x2: X(q.c + k), y2: Y(q.r + q.h) - 4, stroke: COLORS[1], 'stroke-width': 3, 'stroke-dasharray': '6 5', opacity: 0.7, 'pointer-events': 'none' }));
        kids.push(s('rect', { x: X(q.c + k) - 10, y: Y(q.r), width: 20, height: q.h * C, class: 'hit can', onclick: () => ctx.send({ i, at: k }) }));
      }
    });
    el.append(svgRoot(2 * M + COLS * C, 2 * M + ROWS * C, kids));
  },
  seatLabel: (s) => (s === 0 ? '가로' : '세로'),
  status: (st) => `조각 ${st.pieces.length}개`,
  demo: [
    { cap: '빨강은 가로로 잘라요', p: 0, mv: { i: 0, at: 2 } },
    { cap: '파랑은 세로로 잘라요', p: 1, mv: { i: 0, at: 3 } },
    { p: 0, mv: { i: 2, at: 1 } },
    { p: 1, mv: { i: 1, at: 2 } },
    { cap: '더 자를 수 없으면 패배!', p: 0, mv: { i: 0, at: 1 } },
  ],
};
