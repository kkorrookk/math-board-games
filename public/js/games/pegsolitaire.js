import { makeGraphGame, adjacency, jumpTable } from './graphkit.js';

const N = 7, G = 40, P = 20;
const valid = (r, c) => (r >= 2 && r <= 4) || (c >= 2 && c <= 4);
const ids = [], pos = {};
for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (valid(r, c)) { pos[r * N + c] = ids.length; ids.push([r, c]); }
const points = ids.map(([r, c]) => [P + c * G, P + r * G]);
const edges = [];
ids.forEach(([r, c], i) => { if (pos[r * N + c + 1] != null && c < N - 1) edges.push([i, pos[r * N + c + 1]]); if (pos[(r + 1) * N + c] != null) edges.push([i, pos[(r + 1) * N + c]]); });
const jumps = jumpTable(points, adjacency(points.length, edges));
const CENTER = pos[3 * N + 3];
const graph = { points, edges, W: 2 * P + (N - 1) * G, H: 2 * P + (N - 1) * G };

// 말은 누구의 것도 아님(값 0). 모두가 번갈아 같은 퍼즐을 풉니다.
function legal(st) {
  const out = [];
  st.cells.forEach((v, a) => { if (v === null) return; for (const [b, c] of jumps[a]) if (st.cells[b] !== null && st.cells[c] === null) out.push({ from: a, to: c, over: b }); });
  return out;
}
export default makeGraphGame({
  graph, legal: (st) => legal(st), r: 13,
  meta: {
    id: 'pegsolitaire', name: '페그 솔리테어', en: 'Peg Solitaire', category: '섬멸 게임', players: { min: 1, max: 4 },
    goal: '말을 뛰어넘어 없애서 딱 하나만 남기자! (혼자 또는 함께)',
    rules: [
      '게임판에 말 32개를 놓고, 가운데 한 칸만 비운 채 시작합니다.',
      '말 하나를 골라 가로나 세로로 이웃한 말을 뛰어넘어 빈칸으로 옮기고, 뛰어넘은 말은 없앱니다.',
      '이 과정을 반복해 말을 하나만 남기는 것이 목표입니다. 더 이상 뛰어넘을 수 없으면 끝납니다.',
      '앱에서는 여러 명이 들어오면 한 수씩 번갈아 두며 함께 퍼즐을 풉니다.',
    ],
    controls: '움직일 말을 누른 뒤, 뛰어넘어 도착할 초록 점을 누르세요.',
  },
  setup: (n) => ({ n, cells: points.map((_, i) => (i === CENTER ? null : 0)), turn: 0, result: null, last: null }),
  apply(n, m, p) {
    n.cells[m.from] = null; n.cells[m.over] = null; n.cells[m.to] = 0;
    n.turn = (p + 1) % n.n;
    if (!legal(n).length) {
      const left = n.cells.filter((v) => v !== null).length;
      n.result = left === 1 ? { winners: Array.from({ length: n.n }, (_, i) => i), reason: '딱 하나만 남겼어요! 완벽한 성공' } : { winners: [], draw: true, reason: `말 ${left}개가 남았어요` };
    }
  },
  color: () => '#7c3aed',
  status: (st) => `남은 말 ${st.cells.filter((v) => v !== null).length}개`,
  demo: [
    { cap: '이웃한 말을 뛰어넘어 빈칸으로!', p: 0, mv: { from: pos[1 * N + 3], to: CENTER } },
    { cap: '뛰어넘은 말은 사라져요', p: 1, mv: { from: pos[2 * N + 1], to: pos[2 * N + 3] } },
    { p: 0, mv: { from: pos[2 * N + 4], to: pos[2 * N + 2] } },
  ],
});
