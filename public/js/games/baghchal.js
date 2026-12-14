import { makeGraphGame, gridGraph, adjacency, jumpTable } from './graphkit.js';

const graph = gridGraph(5, 5, { diag: 'even', size: 300, pad: 28 });
const adj = adjacency(25, graph.edges);
const jumps = jumpTable(graph.points, adj);
const GOATS = 20, WIN_CAPS = 5;
// 자리0 = 염소(먼저), 자리1 = 호랑이
function legal(st, p) {
  const out = [];
  if (p === 0) {
    if (st.placed < GOATS) { st.cells.forEach((v, i) => v === null && out.push({ to: i })); return out; }
    st.cells.forEach((v, i) => { if (v === 0) for (const j of adj[i]) if (st.cells[j] === null) out.push({ from: i, to: j }); });
    return out;
  }
  st.cells.forEach((v, i) => {
    if (v !== 1) return;
    for (const j of adj[i]) if (st.cells[j] === null) out.push({ from: i, to: j });
    for (const [b, c] of jumps[i]) if (st.cells[b] === 0 && st.cells[c] === null) out.push({ from: i, to: c, over: b });
  });
  return out;
}
export default makeGraphGame({
  graph, legal, r: 18,
  meta: {
    id: 'baghchal', name: '바그찰', en: 'Bagh-Chal', category: '기타 수학 게임', players: { min: 2, max: 2 },
    goal: '호랑이는 염소 5마리를 잡고, 염소는 호랑이를 가두자!',
    rules: [
      '호랑이 4마리를 네 모서리에 놓고 시작합니다. 염소는 20마리입니다.',
      '염소가 먼저 시작합니다. 염소는 20마리를 다 놓을 때까지 한 마리씩 원하는 빈 점에 놓기만 합니다.',
      '염소를 다 놓은 뒤에는 선을 따라 이웃한 빈 점으로 움직일 수 있고, 다른 말을 뛰어넘을 수 없습니다.',
      '호랑이는 선을 따라 이웃한 빈 점으로 움직이거나, 이웃한 염소 한 마리를 뛰어넘어 잡을 수 있습니다. 한 번에 한 마리만 잡고, 호랑이를 뛰어넘을 수는 없습니다.',
      '호랑이는 염소 5마리를 잡으면 승리, 염소는 호랑이가 움직일 수 없게 만들면 승리합니다.',
    ],
    controls: '염소: 놓을 빈 점을 누르세요(다 놓은 뒤엔 염소 → 초록 점). 호랑이: 호랑이 → 초록 점.',
  },
  setup: () => ({ cells: Array.from({ length: 25 }, (_, i) => ([0, 4, 20, 24].includes(i) ? 1 : null)), placed: 0, caps: 0, turn: 0, result: null, last: null, n: 0 }),
  apply(n, m, p) {
    if (m.from == null) { n.cells[m.to] = 0; n.placed++; }
    else { n.cells[m.from] = null; n.cells[m.to] = p; }
    if (m.over != null) { n.cells[m.over] = null; n.caps++; }
    n.n++;
    if (n.caps >= WIN_CAPS) { n.result = { winners: [1], reason: '염소 5마리를 잡았어요' }; return; }
    n.turn = 1 - p;
    if (!legal(n, n.turn).length) n.result = n.turn === 1 ? { winners: [0], reason: '호랑이를 가뒀어요!' } : { winners: [1], reason: '염소가 움직일 수 없어요' };
    else if (n.n >= 200) n.result = { winners: [], draw: true, reason: '200수가 지나 무승부' };
  },
  glyph: (v) => ({ t: v === 0 ? '🐐' : '🐯', bg: v === 0 ? '#dcfce7' : '#fed7aa' }),
  seatLabel: (s) => (s === 0 ? '염소' : '호랑이'),
  status: (st) => `놓은 염소 ${st.placed}/${GOATS} · 잡힌 염소 ${st.caps}/${WIN_CAPS}`,
  scores: (st) => [GOATS - st.caps, st.caps],
  demo: [
    { cap: '염소는 먼저 20마리를 하나씩 놓아요', p: 0, mv: { to: 12 } },
    { cap: '호랑이는 선을 따라 한 칸', p: 1, mv: { from: 0, to: 6 } },
    { p: 0, mv: { to: 7 } },
    { cap: '이웃한 염소를 뛰어넘으면 잡아요!', p: 1, mv: { from: 6, to: 8 } },
    { p: 0, mv: { to: 3 } },
  ],
});
