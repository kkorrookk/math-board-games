import { s } from '../ui.js';
import { makeGraphGame } from './graphkit.js';

const CX = 150, CY = 150, RAD = 115, CENTER = 8;
const points = Array.from({ length: 8 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 4; return [CX + RAD * Math.cos(a), CY + RAD * Math.sin(a)]; });
points.push([CX, CY]);
const edges = [];
for (let k = 0; k < 8; k++) { edges.push([k, CENTER]); edges.push([k, (k + 1) % 8]); }
const graph = { points, edges, W: 300, H: 300 };

function legal(st, p) {
  const out = [];
  st.cells.forEach((v, i) => {
    if (v !== p) return;
    if (i === CENTER) { for (let k = 0; k < 8; k++) if (st.cells[k] === null) out.push({ from: i, to: k }); return; }
    for (const j of [(i + 1) % 8, (i + 7) % 8]) if (st.cells[j] === null) out.push({ from: i, to: j });
    if (st.cells[CENTER] === null && [(i + 1) % 8, (i + 7) % 8].some((j) => st.cells[j] === 1 - p)) out.push({ from: i, to: CENTER });
  });
  return out;
}
export default makeGraphGame({
  graph, legal, r: 20,
  meta: {
    id: 'mutorere', name: '무 토레레', en: 'Mu Torere', category: '막기 게임', players: { min: 2, max: 2 },
    goal: '상대가 한 칸도 움직이지 못하게 만들자!',
    rules: [
      '가운데 점은 푸타히, 둘레의 8개 끝점은 케와이입니다. 푸타히를 비우고 각자 말 4개로 시작합니다.',
      '검은 말(빨강 자리)이 먼저 움직이고, 이후 교대로 말 한 개를 이웃한 빈 점으로 옮깁니다.',
      '케와이에 있는 말을 푸타히로 옮기려면, 그 말이 적어도 하나의 상대 말과 이웃해 있어야 합니다.',
      '상대가 자기 차례에 움직일 수 없게 만들면 승리합니다.',
    ],
    controls: '내 말을 누른 뒤 초록 점을 누르세요.',
  },
  setup: () => ({ cells: [0, 0, 0, 0, 1, 1, 1, 1, null], turn: 0, result: null, last: null, moves: 0 }),
  apply(n, m, p) {
    n.cells[m.from] = null; n.cells[m.to] = p; n.moves++;
    n.turn = 1 - p;
    if (!legal(n, n.turn).length) n.result = { winners: [p], reason: '상대가 움직일 수 없어요' };
    else if (n.moves >= 120) n.result = { winners: [], draw: true, reason: '120수가 지나 무승부' };
  },
  background: () => [s('circle', { cx: CX, cy: CY, r: RAD, fill: '#fff7ed', stroke: '#94a3b8', 'stroke-width': 2.4 })],
  color: (v) => (v === 0 ? '#1e293b' : '#f8fafc'),
  seatLabel: (s) => (s === 0 ? '검은 말' : '흰 말'),
  demo: [
    { cap: '이웃한 빈 점으로 한 칸씩 움직여요', p: 0, mv: { from: 3, to: 8 } },
    { p: 1, mv: { from: 4, to: 3 } },
    { cap: '가운데 말은 빈 끝점 어디로든 갈 수 있어요', p: 0, mv: { from: 8, to: 4 } },
    { cap: '가운데로 가려면 상대 말과 이웃해야 해요', p: 1, mv: { from: 3, to: 8 } },
  ],
});
