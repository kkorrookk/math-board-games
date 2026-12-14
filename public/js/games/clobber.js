import { makeGraphGame, gridGraph } from './graphkit.js';

const W = 5, H = 6;
const graph = gridGraph(W, H, { diag: 'none', size: 260, pad: 26 });
const adj = (i) => { const r = Math.floor(i / W), c = i % W, o = []; if (r > 0) o.push(i - W); if (r < H - 1) o.push(i + W); if (c > 0) o.push(i - 1); if (c < W - 1) o.push(i + 1); return o; };
function legal(st, p) {
  const out = [];
  st.cells.forEach((v, i) => { if (v === p) for (const j of adj(i)) if (st.cells[j] === 1 - p) out.push({ from: i, to: j }); });
  return out;
}
export default makeGraphGame({
  graph, legal, r: 20,
  meta: {
    id: 'clobber', name: '클로버', en: 'Clobber', category: '당파 게임', players: { min: 2, max: 2 },
    goal: '마지막으로 상대 말을 잡는 사람이 승리!',
    rules: [
      '흰 말과 검은 말을 체크무늬로 채우고 시작합니다. 흰 말(빨강 자리)부터 시작합니다.',
      '내 말 하나를 골라, 상하좌우로 바로 붙어 있는 상대 말을 잡고 그 자리로 옮깁니다. 이것을 "클로버"라고 합니다.',
      '빈칸으로는 움직일 수 없고, 반드시 상대 말을 잡아야만 움직일 수 있습니다.',
      '자기 차례에 잡을 수 있는 말이 없으면 패배합니다. 즉, 마지막으로 잡는 사람이 승리합니다.',
    ],
    controls: '내 말을 누른 뒤, 붙어 있는 상대 말(초록 점)을 누르세요.',
  },
  setup: () => ({ cells: Array.from({ length: W * H }, (_, i) => ((Math.floor(i / W) + (i % W)) % 2 === 0 ? 0 : 1)), turn: 0, result: null, last: null }),
  apply(n, m, p) {
    n.cells[m.from] = null; n.cells[m.to] = p;
    n.turn = 1 - p;
    if (!legal(n, n.turn).length) n.result = { winners: [p], reason: '상대가 더 잡을 수 없어요' };
  },
  color: (v) => (v === 0 ? '#f8fafc' : '#1e293b'),
  seatLabel: (s) => (s === 0 ? '흰 말' : '검은 말'),
  scores: (st) => [0, 1].map((p) => st.cells.filter((v) => v === p).length),
  demo: [
    { cap: '붙어 있는 상대 말을 잡고 그 자리로!', p: 0, mv: { from: 0, to: 1 } },
    { p: 1, mv: { from: 5, to: 6 } },
    { p: 0, mv: { from: 12, to: 7 } },
    { cap: '빈칸으로는 못 가요. 잡을 수 없으면 패배', p: 1, mv: { from: 6, to: 1 } },
  ],
});
