import { s } from '../ui.js';
import { makeGraphGame } from './graphkit.js';

const N = 3, C = 90;
const graph = { points: Array.from({ length: 9 }, (_, i) => [C / 2 + (i % N) * C, C / 2 + Math.floor(i / N) * C]), edges: [], W: N * C, H: N * C };
const row = (i) => Math.floor(i / N), col = (i) => i % N;
// 자리0(흰 폰)은 아래(2행)에서 위로, 자리1(검은 폰)은 위(0행)에서 아래로
function legal(st, p) {
  const out = [], dir = p === 0 ? -1 : 1;
  st.cells.forEach((v, i) => {
    if (v !== p) return;
    const r = row(i) + dir, c = col(i);
    if (r < 0 || r >= N) return;
    if (st.cells[r * N + c] === null) out.push({ from: i, to: r * N + c });
    for (const dc of [-1, 1]) { const cc = c + dc; if (cc >= 0 && cc < N && st.cells[r * N + cc] === 1 - p) out.push({ from: i, to: r * N + cc }); }
  });
  return out;
}
export default makeGraphGame({
  graph, legal, r: 30,
  meta: {
    id: 'hexapawn', name: '헥사폰', en: 'Hexapawn', category: '막기 게임', players: { min: 2, max: 2 },
    goal: '내 폰을 끝까지 보내거나 상대를 꼼짝 못하게!',
    rules: [
      '흰 폰(빨강 자리)이 먼저 시작하고, 두 사람이 교대로 폰 하나를 움직입니다.',
      '폰은 체스처럼 앞으로 한 칸 가거나, 대각선 앞에 있는 상대 폰을 잡을 수 있습니다.',
      '바로 앞에 다른 폰이 있으면 앞으로 갈 수 없습니다.',
      '내 폰 하나가 반대편 끝에 도착하거나, 상대가 자기 차례에 움직일 수 없으면 승리합니다.',
    ],
    controls: '내 폰을 누른 뒤 초록 점을 누르세요.',
  },
  setup: () => ({ cells: [1, 1, 1, null, null, null, 0, 0, 0], turn: 0, result: null, last: null }),
  apply(n, m, p) {
    n.cells[m.from] = null; n.cells[m.to] = p;
    if (row(m.to) === (p === 0 ? 0 : N - 1)) { n.result = { winners: [p], reason: '끝에 도착!' }; return; }
    n.turn = 1 - p;
    if (!legal(n, n.turn).length) n.result = { winners: [p], reason: '상대가 움직일 수 없어요' };
  },
  background: () => Array.from({ length: 9 }, (_, i) => s('rect', { x: col(i) * C, y: row(i) * C, width: C, height: C, fill: (row(i) + col(i)) % 2 ? '#5fbf9f' : '#b9e4d3' })),
  glyph: (v) => ({ t: '♟', bg: v === 0 ? '#f8fafc' : '#1e293b' }),
  seatLabel: (s) => (s === 0 ? '흰 폰' : '검은 폰'),
  demo: [
    { cap: '폰은 앞으로 한 칸씩 움직여요', p: 0, mv: { from: 7, to: 4 } },
    { cap: '대각선 앞의 상대 폰은 잡을 수 있어요', p: 1, mv: { from: 0, to: 4 } },
    { p: 0, mv: { from: 8, to: 4 } },
    { p: 1, mv: { from: 2, to: 5 } },
    { p: 0, mv: { from: 6, to: 3 } },
    { cap: '반대편 끝까지 가면 승리!', p: 1, mv: { from: 5, to: 8 } },
  ],
});
