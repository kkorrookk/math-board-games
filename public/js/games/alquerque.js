import { makeGraphGame, gridGraph, adjacency, jumpTable } from './graphkit.js';

const graph = gridGraph(5, 5, { diag: 'even', size: 300, pad: 28 });
const adj = adjacency(25, graph.edges);
const jumps = jumpTable(graph.points, adj);

function captures(st, p, from) {
  const out = [];
  for (const [b, c] of jumps[from]) if (st.cells[b] === 1 - p && st.cells[c] === null) out.push({ from, to: c, over: b });
  return out;
}
function legal(st, p) {
  if (st.chain != null) return captures(st, p, st.chain);
  const caps = [], steps = [];
  st.cells.forEach((v, i) => {
    if (v !== p) return;
    caps.push(...captures(st, p, i));
    for (const j of adj[i]) if (st.cells[j] === null) steps.push({ from: i, to: j });
  });
  return caps.length ? caps : steps; // 잡을 수 있으면 반드시 잡아야 함
}
const count = (st, p) => st.cells.filter((v) => v === p).length;

export default makeGraphGame({
  graph, legal, r: 17, autoSelect: true,
  meta: {
    id: 'alquerque', name: '알케르케', en: 'Alquerque', category: '섬멸 게임', players: { min: 2, max: 2 },
    goal: '상대 말을 뛰어넘어 모두 잡자!',
    rules: [
      '각자 말 12개를 놓고 시작합니다. 교대로 말 하나를 선을 따라 이웃한 빈 점으로 옮깁니다. (상하좌우·대각선 선이 있는 곳)',
      '이웃한 상대 말을 선을 따라 뛰어넘어 바로 뒤 빈 점으로 가면 그 말을 잡습니다.',
      '잡은 뒤에도 같은 말로 더 잡을 수 있으면 계속 잡아야 합니다. (연속 잡기)',
      '잡을 수 있을 때는 반드시 잡아야 합니다. (앱에서는 잡는 수만 둘 수 있게 해서 이 규칙을 지킵니다)',
      '상대 말을 모두 잡거나 상대가 움직일 수 없게 하면 승리합니다. 50수 동안 아무도 못 잡으면 말이 많은 쪽이 승리합니다.',
    ],
    controls: '내 말을 누른 뒤 초록 점을 누르세요. 연속 잡기 중에는 같은 말이 자동으로 선택됩니다.',
  },
  setup: () => ({ cells: Array.from({ length: 25 }, (_, i) => (i < 10 || i === 10 || i === 11 ? 1 : i === 12 ? null : 0)), turn: 0, result: null, last: null, chain: null, quiet: 0 }),
  apply(n, m, p) {
    n.cells[m.from] = null; n.cells[m.to] = p;
    if (m.over != null) {
      n.cells[m.over] = null; n.quiet = 0;
      if (!count(n, 1 - p)) { n.result = { winners: [p], reason: '상대 말을 모두 잡았어요' }; return; }
      if (captures(n, p, m.to).length) { n.chain = m.to; return; } // 연속 잡기: 같은 사람 차례 계속
    } else n.quiet++;
    n.chain = null;
    n.turn = 1 - p;
    if (!legal(n, n.turn).length) { n.result = { winners: [p], reason: '상대가 움직일 수 없어요' }; return; }
    if (n.quiet >= 50) { const a = count(n, 0), b = count(n, 1); n.result = a === b ? { winners: [], draw: true } : { winners: [a > b ? 0 : 1], reason: '50수 동안 잡지 못해 말 개수로 결정' }; }
  },
  scores: (st) => [count(st, 0), count(st, 1)],
  status: (st) => (st.chain != null ? '연속 잡기! 같은 말로 계속 잡으세요' : ''),
  demo: [
    { cap: '가운데 빈 점으로 한 칸 이동', p: 0, mv: { from: 17, to: 12 } },
    { cap: '상대 말을 뛰어넘으면 잡아요!', p: 1, mv: { from: 7, to: 17 } },
    { cap: '잡을 수 있으면 꼭 잡아야 해요', p: 0, mv: { from: 22, to: 12 } },
  ],
});
