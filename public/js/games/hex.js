import { svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

const N = 9;
const NB = [[0, 1], [0, -1], [1, 0], [-1, 0], [-1, 1], [1, -1]];
function connected(cells, p) {
  // p=0(빨강): 위↔아래, p=1(파랑): 왼쪽↔오른쪽
  const start = [], seen = new Set(), prev = new Map();
  for (let k = 0; k < N; k++) { const i = p === 0 ? k : k * N; if (cells[i] === p) { start.push(i); seen.add(i); prev.set(i, -1); } }
  while (start.length) {
    const i = start.shift(), r = Math.floor(i / N), c = i % N;
    if ((p === 0 && r === N - 1) || (p === 1 && c === N - 1)) {
      const path = []; for (let x = i; x !== -1; x = prev.get(x)) path.push(x); return path;
    }
    for (const [dr, dc] of NB) {
      const rr = r + dr, cc = c + dc, j = rr * N + cc;
      if (rr < 0 || cc < 0 || rr >= N || cc >= N || seen.has(j) || cells[j] !== p) continue;
      seen.add(j); prev.set(j, i); start.push(j);
    }
  }
  return null;
}

export default {
  id: 'hex', name: '헥스', en: 'Hex', category: '연결 게임',
  players: { min: 2, max: 2 },
  goal: '내 색의 마주 보는 두 변을 내 칸으로 이어라!',
  rules: [
    '빨강은 위·아래 변을, 파랑은 왼쪽·오른쪽 변을 연결합니다.',
    '교대로 빈칸 하나에 자신의 말을 놓아 차지합니다.',
    '자신이 차지한 칸으로 자신의 두 변을 먼저 연결하면 승리합니다.',
    '꼭짓점에 있는 4개의 칸은 두 변 모두에 속합니다. (헥스에는 무승부가 없어요!)',
  ],
  controls: '빈 육각형 칸을 누르세요.',
  setup: () => ({ cells: Array(N * N).fill(null), turn: 0, result: null, last: null }),
  move(st, mv, p) {
    checkTurn(st, p);
    const i = mv && mv.i;
    if (!(i >= 0 && i < N * N) || st.cells[i] !== null) fail('빈칸을 골라 주세요');
    const n = clone(st);
    n.cells[i] = p; n.last = i;
    const path = connected(n.cells, p);
    if (path) n.result = { winners: [p], line: path };
    else n.turn = 1 - p;
    return n;
  },
  view(el, st, ctx) {
    const R = 13, w = Math.sqrt(3) * R, ox = w / 2 + 14, oy = R + 14;
    const pos = (r, c) => [ox + c * w + r * w / 2, oy + r * R * 1.5];
    const hexPts = (x, y) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 180 * (60 * k - 30); return `${(x + R * Math.cos(a)).toFixed(1)},${(y + R * Math.sin(a)).toFixed(1)}`; }).join(' ');
    const W = ox * 2 + (N - 1) * w * 1.5, H = oy * 2 + (N - 1) * R * 1.5;
    const kids = [];
    const [ax, ay] = pos(0, 0), [bx, by] = pos(0, N - 1), [cx, cy] = pos(N - 1, 0), [dx, dy] = pos(N - 1, N - 1);
    const e = 1.25 * R;
    kids.push(s('line', { x1: ax - w / 2, y1: ay - e, x2: bx + w / 2, y2: by - e, stroke: COLORS[0], 'stroke-width': 7, 'stroke-linecap': 'round' }));
    kids.push(s('line', { x1: cx - w / 2, y1: cy + e, x2: dx + w / 2, y2: dy + e, stroke: COLORS[0], 'stroke-width': 7, 'stroke-linecap': 'round' }));
    kids.push(s('line', { x1: ax - w * 0.9, y1: ay - R * 0.3, x2: cx - w * 0.9, y2: cy + R * 0.3, stroke: COLORS[1], 'stroke-width': 7, 'stroke-linecap': 'round' }));
    kids.push(s('line', { x1: bx + w * 0.9, y1: by - R * 0.3, x2: dx + w * 0.9, y2: dy + R * 0.3, stroke: COLORS[1], 'stroke-width': 7, 'stroke-linecap': 'round' }));
    st.cells.forEach((v, i) => {
      const r = Math.floor(i / N), c = i % N, [x, y] = pos(r, c);
      const win = st.result && st.result.line && st.result.line.includes(i);
      kids.push(s('polygon', { points: hexPts(x, y), fill: v === null ? '#f1f5f9' : COLORS[v], stroke: win ? '#111' : '#94a3b8', 'stroke-width': win ? 2.5 : 1.2,
        class: 'hexcell' + (v === null && ctx.interactive ? ' can' : '') + (i === st.last ? ' pop' : ''), onclick: () => v === null && ctx.send({ i }) }));
    });
    el.append(svgRoot(W, H, kids));
  },
  demo: [
    { cap: '빨강은 위↔아래, 파랑은 왼쪽↔오른쪽을 이어요', p: 0, mv: { i: 40 } },
    { p: 1, mv: { i: 39 } },
    { p: 0, mv: { i: 31 } },
    { p: 1, mv: { i: 48 } },
    { p: 0, mv: { i: 22 } },
    { p: 1, mv: { i: 57 } },
    { cap: '징검다리처럼 놓으면 막기 어려워요', p: 0, mv: { i: 50 } },
    { p: 1, mv: { i: 49 } },
    { p: 0, mv: { i: 13 } },
  ],
};
