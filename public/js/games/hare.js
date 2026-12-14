import { makeGraphGame } from './graphkit.js';

// 점 번호: 0=위 끝, 1~15 = 5줄×3칸 (r*3+c+1), 16=아래 끝
const G = 62, X0 = 50, Y0 = 34;
const rowOf = (i) => (i === 0 ? -1 : i === 16 ? 5 : Math.floor((i - 1) / 3));
const id = (r, c) => r * 3 + c + 1;
const points = [[X0 + G, Y0]];
for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) points.push([X0 + c * G, Y0 + (r + 1) * G * 0.9]);
points.push([X0 + G, Y0 + 6 * G * 0.9]);
const edges = [];
for (let c = 0; c < 3; c++) { edges.push([0, id(0, c)]); edges.push([16, id(4, c)]); }
for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
  if (c < 2) edges.push([id(r, c), id(r, c + 1)]);
  if (r < 4) edges.push([id(r, c), id(r + 1, c)]);
  if ((r + c) % 2 === 0 && r < 4) { if (c < 2) edges.push([id(r, c), id(r + 1, c + 1)]); if (c > 0) edges.push([id(r, c), id(r + 1, c - 1)]); }
}
const adj = points.map(() => []);
for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
const graph = { points, edges, W: X0 * 2 + 2 * G, H: Y0 * 2 + 6 * G * 0.9 };

// 자리0 = 사냥개 3마리(아래로 전진), 자리1 = 토끼
function legal(st, p) {
  const out = [];
  st.cells.forEach((v, i) => {
    if (v !== p) return;
    for (const j of adj[i]) if (st.cells[j] === null && (p === 1 || rowOf(j) >= rowOf(i))) out.push({ from: i, to: j });
  });
  return out;
}
export default makeGraphGame({
  graph, legal, r: 17,
  meta: {
    id: 'hare', name: '토끼 게임', en: 'Hare Games', category: '막기 게임', players: { min: 2, max: 2 },
    goal: '사냥개는 토끼를 가두고, 토끼는 빠져나가자!',
    rules: [
      '사냥개 3마리와 토끼 1마리로 시작합니다. 앱에서는 사냥개가 먼저 움직입니다.',
      '사냥개는 앞(아래쪽), 대각선 앞, 옆으로 선을 따라 한 칸만 움직일 수 있고 뒤로는 못 갑니다.',
      '토끼는 연결된 선을 따라 어느 방향이든 한 칸 움직입니다.',
      '토끼 차례에 토끼가 움직일 수 없으면 사냥개가 승리합니다.',
      '토끼가 세 마리 사냥개를 모두 지나치거나 반대편 끝(맨 위)에 도착하면 토끼가 승리합니다.',
      '사냥개가 10번 연속으로 전진하지 않아도 토끼가 승리합니다.',
    ],
    controls: '내 말을 누른 뒤 초록 점을 누르세요.',
  },
  setup: () => ({ cells: points.map((_, i) => (i === 0 || i === id(0, 0) || i === id(0, 2) ? 0 : i === 16 ? 1 : null)), turn: 0, result: null, last: null, stall: 0 }),
  apply(n, m, p) {
    n.cells[m.from] = null; n.cells[m.to] = p;
    if (p === 0) {
      n.stall = rowOf(m.to) > rowOf(m.from) ? 0 : n.stall + 1;
      if (!legal(n, 1).length) { n.result = { winners: [0], reason: '토끼를 가뒀어요!' }; return; }
      if (n.stall >= 10) { n.result = { winners: [1], reason: '사냥개가 10번 연속 전진하지 않았어요' }; return; }
    } else {
      const hr = rowOf(m.to), hounds = n.cells.map((v, i) => (v === 0 ? rowOf(i) : null)).filter((x) => x !== null);
      if (m.to === 0 || hounds.every((r) => r > hr)) { n.result = { winners: [1], reason: '토끼가 빠져나갔어요!' }; return; }
      if (!legal(n, 0).length) { n.result = { winners: [1], reason: '사냥개가 움직일 수 없어요' }; return; }
    }
    n.turn = 1 - p;
  },
  glyph: (v) => ({ t: v === 0 ? '🐕' : '🐇', bg: v === 0 ? '#bfdbfe' : '#fecaca' }),
  seatLabel: (s) => (s === 0 ? '사냥개' : '토끼'),
  status: (st) => `사냥개 연속 비전진 ${st.stall}/10`,
  demo: [
    { cap: '사냥개는 앞·옆으로만 움직여요', p: 0, mv: { from: id(0, 0), to: id(1, 0) } },
    { cap: '토끼는 어느 방향이든 한 칸', p: 1, mv: { from: 16, to: id(4, 1) } },
    { p: 0, mv: { from: id(0, 2), to: id(1, 2) } },
    { p: 1, mv: { from: id(4, 1), to: id(3, 1) } },
    { cap: '토끼를 가두면 사냥개 승리, 빠져나가면 토끼 승리!', p: 0, mv: { from: 0, to: id(0, 1) } },
  ],
});
