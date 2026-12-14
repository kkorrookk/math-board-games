import { s } from '../ui.js';
import { makeGraphGame } from './graphkit.js';

// 0=위, 1=왼쪽, 2=아래, 3=오른쪽, 4=가운데. 아래(2)와 오른쪽(3) 사이는 끊겨 있음(우물)
const C = 150, R = 110;
const points = [[C, C - R], [C - R, C], [C, C + R], [C + R, C], [C, C]];
const edges = [[0, 4], [1, 4], [2, 4], [3, 4], [0, 1], [1, 2], [0, 3]];
const adj = points.map(() => []);
for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
const graph = { points, edges: [[0, 4], [1, 4], [2, 4], [3, 4]], W: 300, H: 300 };
const LOCKED = [2, 3]; // 처음에 움직일 수 없는 말의 자리
function legal(st, p) {
  const out = [];
  st.cells.forEach((v, i) => {
    if (v !== p) return;
    if (st.moved[p] === 0 && LOCKED.includes(i)) return;
    for (const j of adj[i]) if (st.cells[j] === null) out.push({ from: i, to: j });
  });
  return out;
}
export default makeGraphGame({
  graph, legal, r: 22, autoSelect: true,
  meta: {
    id: 'wellgonu', name: '우물고누', en: 'Umul Gonu', category: '섬멸 게임', players: { min: 2, max: 2 },
    goal: '상대 말 2개가 움직이지 못하게 가두자!',
    rules: [
      '각자 말 2개를 놓고 시작합니다. 교대로 말 하나를 선을 따라 이웃한 빈 곳으로 옮깁니다.',
      '오른쪽 아래는 우물이라 선이 끊겨 있어 지나갈 수 없습니다.',
      '처음 시작할 때, 우물 옆의 두 말(아래쪽과 오른쪽 말)은 움직일 수 없습니다.',
      '상대가 움직일 수 없도록 한쪽에 가두면 승리합니다.',
    ],
    controls: '내 말을 누른 뒤 초록 점을 누르세요.',
  },
  setup: () => ({ cells: [1, 0, 0, 1, null], moved: [0, 0], turn: 0, result: null, last: null, n: 0 }),
  apply(n, m, p) {
    n.cells[m.from] = null; n.cells[m.to] = p; n.moved[p]++; n.n++;
    n.turn = 1 - p;
    if (!legal(n, n.turn).length) n.result = { winners: [p], reason: '상대를 가뒀어요!' };
    else if (n.n >= 100) n.result = { winners: [], draw: true, reason: '100수가 지나 무승부' };
  },
  background: () => [s('path', { d: `M${C + R} ${C} A${R} ${R} 0 1 0 ${C} ${C + R}`, fill: 'none', stroke: '#0ea5b7', 'stroke-width': 5 }),
    s('text', { x: C + R * 0.62, y: C + R * 0.7, 'font-size': 26, 'text-anchor': 'middle' }, '💧')],
  color: (v) => (v === 0 ? '#1e293b' : '#f8fafc'),
  seatLabel: (s) => (s === 0 ? '검은 말' : '흰 말'),
  demo: [
    { cap: '선을 따라 이웃한 빈 곳으로 한 칸', p: 0, mv: { from: 1, to: 4 } },
    { p: 1, mv: { from: 0, to: 1 } },
    { cap: '우물(물방울) 쪽은 선이 끊겨 있어요', p: 0, mv: { from: 4, to: 0 } },
    { p: 1, mv: { from: 3, to: 4 } },
    { cap: '상대를 꼼짝 못하게 가두면 승리!', p: 0, mv: { from: 0, to: 3 } },
  ],
});
