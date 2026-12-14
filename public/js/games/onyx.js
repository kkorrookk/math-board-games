import { s, COLORS } from '../ui.js';
import { makeGraphGame } from './graphkit.js';

const N = 12, G = 25, P = 14;
const id = (r, c) => r * N + c;
const points = [], edges = [], squares = [];
for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) points.push([P + c * G, P + r * G]);
for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { if (c < N - 1) edges.push([id(r, c), id(r, c + 1)]); if (r < N - 1) edges.push([id(r, c), id(r + 1, c)]); }
// 가운데 점이 있는 정사각형(체크무늬로 하나 건너 하나)
for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) if ((r + c) % 2 === 0) {
  const ctr = points.length;
  points.push([P + (c + 0.5) * G, P + (r + 0.5) * G]);
  const cs = [id(r, c), id(r, c + 1), id(r + 1, c + 1), id(r + 1, c)]; // 시계 방향
  cs.forEach((k) => edges.push([ctr, k]));
  squares.push({ ctr, cs });
}
const SQ_OF = points.map(() => []);
squares.forEach((q, k) => q.cs.forEach((x) => SQ_OF[x].push(k)));
const CENTER_SQ = new Map(squares.map((q, k) => [q.ctr, k]));
const adj = points.map(() => []);
for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
const graph = { points, edges, W: 2 * P + (N - 1) * G, H: 2 * P + (N - 1) * G };

function legal(st) {
  const out = [];
  st.cells.forEach((v, i) => {
    if (v !== null) return;
    if (CENTER_SQ.has(i) && squares[CENTER_SQ.get(i)].cs.some((x) => st.cells[x] !== null)) return;
    out.push({ to: i });
  });
  return out;
}
function connects(cells, p) {
  // 자리0(검정): 왼쪽↔오른쪽, 자리1(흰색): 위↔아래
  const start = [], seen = new Set();
  for (let k = 0; k < N; k++) { const i = p === 0 ? id(k, 0) : id(0, k); if (cells[i] === p) { start.push(i); seen.add(i); } }
  while (start.length) {
    const u = start.pop();
    if (u < N * N && (p === 0 ? u % N === N - 1 : Math.floor(u / N) === N - 1)) return [...seen];
    for (const v of adj[u]) if (cells[v] === p && !seen.has(v)) { seen.add(v); start.push(v); }
  }
  return null;
}
export default makeGraphGame({
  graph, legal: (st) => legal(st), r: 9.5,
  meta: {
    id: 'onyx', name: '오닉스', en: 'Onyx', category: '연결 게임', players: { min: 2, max: 2 },
    goal: '검정은 왼쪽↔오른쪽, 흰색은 위↔아래를 이어라!',
    rules: [
      '검은 말(빨강 자리)이 먼저 시작하고, 교대로 빈 교점 하나에 내 말을 놓습니다.',
      '정사각형의 가운데 점에는, 그 정사각형의 네 꼭짓점이 모두 비어 있을 때만 놓을 수 있습니다.',
      '가운데 점이 비어 있는 정사각형에서, 한 대각선의 두 꼭짓점에 상대 말이 있고 다른 대각선의 한 꼭짓점에 내 말이 있을 때 남은 꼭짓점에 놓으면 상대 말 두 개를 잡습니다.',
      '검은 말은 왼쪽 변과 오른쪽 변을, 흰 말은 위쪽 변과 아래쪽 변을 이어진 말의 줄로 연결하면 승리합니다.',
      '(앱 초안에서는 빈 판에서 시작합니다)',
    ],
    controls: '놓을 빈 점을 누르세요. 작은 점은 정사각형의 가운데 점입니다.',
  },
  setup: () => ({ cells: points.map(() => null), turn: 0, result: null, last: null, caps: [0, 0] }),
  apply(n, m, p) {
    n.cells[m.to] = p;
    let got = 0;
    for (const k of SQ_OF[m.to]) {
      const { ctr, cs } = squares[k];
      if (n.cells[ctr] !== null) continue;
      const j = cs.indexOf(m.to), opp = cs[(j + 2) % 4], a = cs[(j + 1) % 4], b = cs[(j + 3) % 4];
      if (n.cells[opp] === p && n.cells[a] === 1 - p && n.cells[b] === 1 - p) { n.cells[a] = null; n.cells[b] = null; got += 2; }
    }
    n.caps[p] += got;
    const line = connects(n.cells, p);
    if (line) { n.result = { winners: [p], line }; return; }
    n.turn = 1 - p;
    if (!legal(n).length) n.result = { winners: [], draw: true };
  },
  background: () => [
    s('line', { x1: 3, y1: P, x2: 3, y2: P + (N - 1) * G, stroke: '#1e293b', 'stroke-width': 5 }),
    s('line', { x1: graph.W - 3, y1: P, x2: graph.W - 3, y2: P + (N - 1) * G, stroke: '#1e293b', 'stroke-width': 5 }),
    s('line', { x1: P, y1: 3, x2: P + (N - 1) * G, y2: 3, stroke: '#cbd5e1', 'stroke-width': 5 }),
    s('line', { x1: P, y1: graph.H - 3, x2: P + (N - 1) * G, y2: graph.H - 3, stroke: '#cbd5e1', 'stroke-width': 5 }),
  ],
  color: (v) => (v === 0 ? '#1e293b' : '#f8fafc'),
  seatLabel: (s) => (s === 0 ? '검정 ↔' : '흰색 ↕'),
  status: (st) => `잡은 말 — 검정 ${st.caps[0]} · 흰색 ${st.caps[1]}`,
  demo: [
    { cap: '빈 점에 번갈아 말을 놓아요', p: 0, mv: { to: id(5, 5) } },
    { p: 1, mv: { to: id(5, 6) } },
    { p: 0, mv: { to: id(9, 9) } },
    { p: 1, mv: { to: id(6, 5) } },
    { cap: '상대 두 말을 대각선으로 끼우면 잡아요!', p: 0, mv: { to: id(6, 6) } },
  ],
});
