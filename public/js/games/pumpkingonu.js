import { s } from '../ui.js';
import { makeGraphGame } from './graphkit.js';

// 위 집(검은 말: 0,1,2) - 원(3=위,4=오른,5=아래,6=왼,7=가운데) - 아래 집(흰 말: 8,9,10)
const C = 150, R = 80, TOP = 22, BOT = 278;
const points = [[C - 70, TOP], [C, TOP], [C + 70, TOP], [C, C - R], [C + R, C], [C, C + R], [C - R, C], [C, C], [C - 70, BOT], [C, BOT], [C + 70, BOT]];
const edges = [[0, 1], [1, 2], [1, 3], [3, 7], [4, 7], [5, 7], [6, 7], [3, 4], [4, 5], [5, 6], [6, 3], [5, 9], [8, 9], [9, 10]];
const adj = points.map(() => []);
for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
const HOME = [[0, 1, 2], [8, 9, 10]];
const DEPTH = { 0: 2, 2: 2, 1: 1, 8: 2, 10: 2, 9: 1 }; // 집 안에서 출구까지 거리
const inHome = (i) => i in DEPTH;
const graph = { points, edges: edges.filter(([a, b]) => !([3, 4, 5, 6].includes(a) && [3, 4, 5, 6].includes(b))), W: 300, H: 300 };
function legal(st, p) {
  const out = [];
  st.cells.forEach((v, i) => {
    if (v !== p) return;
    for (const j of adj[i]) {
      if (st.cells[j] !== null) continue;
      if (inHome(i)) { if (!(HOME[p].includes(i) && (!inHome(j) || DEPTH[j] < DEPTH[i]))) continue; } // 집에서는 바깥쪽으로만
      else if (inHome(j)) continue; // 한 번 나가면 어느 집에도 못 들어감
      out.push({ from: i, to: j });
    }
  });
  return out;
}
export default makeGraphGame({
  graph, legal, r: 18,
  meta: {
    id: 'pumpkingonu', name: '호박고누', en: 'Hobak Gonu', category: '섬멸 게임', players: { min: 2, max: 2 },
    goal: '상대 말이 움직이지 못하게 가두자!',
    rules: [
      '각자 말 3개를 자기 집(위: 검은 말, 아래: 흰 말)에 놓고 시작합니다.',
      '교대로 말 하나를 선을 따라 이웃한 빈 곳으로 옮깁니다.',
      '내 말은 내 집에서 바깥으로 나가는 방향으로만 움직이고, 한 번 집을 나가면 내 집이나 상대 집으로 들어갈 수 없습니다.',
      '상대가 움직일 수 없도록 가두면 승리합니다.',
    ],
    controls: '내 말을 누른 뒤 초록 점을 누르세요.',
  },
  setup: () => ({ cells: [0, 0, 0, null, null, null, null, null, 1, 1, 1], turn: 0, result: null, last: null, n: 0 }),
  apply(n, m, p) {
    n.cells[m.from] = null; n.cells[m.to] = p; n.n++;
    n.turn = 1 - p;
    if (!legal(n, n.turn).length) n.result = { winners: [p], reason: '상대를 가뒀어요!' };
    else if (n.n >= 120) n.result = { winners: [], draw: true, reason: '120수가 지나 무승부' };
  },
  background: () => [
    s('circle', { cx: C, cy: C, r: R, fill: 'none', stroke: '#94a3b8', 'stroke-width': 2.4 }),
    s('rect', { x: C - 92, y: TOP - 16, width: 184, height: 32, rx: 16, fill: '#1e293b18' }),
    s('rect', { x: C - 92, y: BOT - 16, width: 184, height: 32, rx: 16, fill: '#94a3b830' }),
  ],
  color: (v) => (v === 0 ? '#1e293b' : '#f8fafc'),
  seatLabel: (s) => (s === 0 ? '검은 말' : '흰 말'),
  demo: [
    { cap: '집에서 바깥쪽으로만 나올 수 있어요', p: 0, mv: { from: 1, to: 3 } },
    { p: 1, mv: { from: 9, to: 5 } },
    { p: 0, mv: { from: 3, to: 7 } },
    { cap: '한 번 나오면 어느 집에도 못 들어가요', p: 1, mv: { from: 5, to: 4 } },
    { p: 0, mv: { from: 0, to: 1 } },
  ],
});
