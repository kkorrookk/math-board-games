import { s } from '../ui.js';
import { makeGraphGame } from './graphkit.js';

const L = 7, C = 52;
const graph = { points: Array.from({ length: L }, (_, i) => [C / 2 + i * C, C / 2 + 4]), edges: [], W: L * C, H: C + 8 };
// 자리0 = 두꺼비(오른쪽으로), 자리1 = 개구리(왼쪽으로)
function legal(st, p) {
  const out = [], d = p === 0 ? 1 : -1;
  st.cells.forEach((v, i) => {
    if (v !== p) return;
    const a = i + d, b = i + 2 * d;
    if (a >= 0 && a < L && st.cells[a] === null) out.push({ from: i, to: a });
    else if (a >= 0 && a < L && st.cells[a] === 1 - p && b >= 0 && b < L && st.cells[b] === null) out.push({ from: i, to: b });
  });
  return out;
}
export default makeGraphGame({
  graph, legal, r: 20,
  meta: {
    id: 'toadsfrogs', name: '두꺼비와 개구리', en: 'Toads and Frogs', category: '당파 게임', players: { min: 2, max: 2 },
    goal: '마지막으로 움직이는 사람이 승리!',
    rules: [
      '왼쪽 끝에 두꺼비, 오른쪽 끝에 개구리를 놓고 시작합니다. 한 사람은 두꺼비, 다른 사람은 개구리를 움직입니다.',
      '두꺼비는 오른쪽 빈칸으로 한 칸 가거나, 바로 오른쪽의 개구리 하나를 뛰어넘어 그 다음 빈칸으로 갑니다. (두꺼비끼리는 못 넘어요)',
      '개구리는 왼쪽 빈칸으로 한 칸 가거나, 바로 왼쪽의 두꺼비 하나를 뛰어넘어 갑니다. (개구리끼리는 못 넘어요)',
      '자기 차례에 움직일 수 없으면 패배합니다. 즉, 마지막으로 움직이는 사람이 승리합니다.',
    ],
    controls: '움직일 말을 누른 뒤 초록 점을 누르세요. (갈 곳이 하나면 말을 누르고 바로 초록 점)',
  },
  setup: () => ({ cells: [0, 0, null, null, null, 1, 1], turn: 0, result: null, last: null }),
  apply(n, m, p) {
    n.cells[m.from] = null; n.cells[m.to] = p;
    n.turn = 1 - p;
    if (!legal(n, n.turn).length) n.result = { winners: [p], reason: '상대가 더 움직일 수 없어요' };
  },
  background: () => Array.from({ length: L }, (_, i) => s('rect', { x: i * C + 2, y: 6, width: C - 4, height: C - 4, rx: 8, fill: '#fff', stroke: '#cbd5e1', 'stroke-width': 2 })),
  glyph: (v) => ({ t: v === 0 ? '🐸' : '🐸', bg: v === 0 ? '#a16207' : '#22c55e' }),
  seatLabel: (s) => (s === 0 ? '두꺼비(갈색)' : '개구리(초록)'),
  demo: [
    { cap: '두꺼비는 오른쪽으로 한 칸', p: 0, mv: { from: 1, to: 2 } },
    { cap: '개구리는 왼쪽으로 한 칸', p: 1, mv: { from: 5, to: 4 } },
    { p: 0, mv: { from: 2, to: 3 } },
    { cap: '바로 옆 상대를 뛰어넘을 수 있어요', p: 1, mv: { from: 4, to: 2 } },
    { p: 0, mv: { from: 3, to: 4 } },
  ],
});
