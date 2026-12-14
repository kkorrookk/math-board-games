import { makeGraphGame } from './graphkit.js';

const G = 44, P = 18;
export function makeMorris({ meta, diagonals = false, PIECES = 9, markers = false, flying = true, demo }) {
const rc = (k, j) => [[k, k], [k, 3], [k, 6 - k], [3, 6 - k], [6 - k, 6 - k], [6 - k, 3], [6 - k, k], [3, k]][j];
const points = [], edges = [], mills = [];
for (let k = 0; k < 3; k++) for (let j = 0; j < 8; j++) { const [r, c] = rc(k, j); points.push([P + c * G, P + r * G]); }
for (let k = 0; k < 3; k++) {
  for (let j = 0; j < 8; j++) edges.push([k * 8 + j, k * 8 + ((j + 1) % 8)]);
  for (const j of [0, 2, 4, 6]) mills.push([k * 8 + j, k * 8 + j + 1, k * 8 + ((j + 2) % 8)]);
}
for (const j of [1, 3, 5, 7]) { edges.push([j, 8 + j]); edges.push([8 + j, 16 + j]); mills.push([j, 8 + j, 16 + j]); }
if (diagonals) for (const j of [0, 2, 4, 6]) { edges.push([j, 8 + j]); edges.push([8 + j, 16 + j]); mills.push([j, 8 + j, 16 + j]); }
const adj = points.map(() => []);
for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
const graph = { points, edges, W: 2 * P + 6 * G, H: 2 * P + 6 * G };

const inMill = (cells, i) => cells[i] != null && cells[i] >= 0 && mills.some((m) => m.includes(i) && m.every((x) => cells[x] === cells[i]));
const onBoard = (st, p) => st.cells.filter((v) => v === p).length;
function legal(st, p) {
  if (st.remove) {
    const opp = st.cells.map((v, i) => (v === 1 - p ? i : -1)).filter((i) => i >= 0);
    const free = opp.filter((i) => !inMill(st.cells, i));
    return (free.length ? free : opp).map((i) => ({ at: i }));
  }
  const out = [];
  if (st.placed[p] < PIECES) { st.cells.forEach((v, i) => v === null && out.push({ to: i })); return out; }
  const fly = flying && onBoard(st, p) === 3;
  st.cells.forEach((v, i) => {
    if (v !== p) return;
    const dests = fly ? st.cells.map((w, j) => (w === null ? j : -1)).filter((j) => j >= 0) : adj[i].filter((j) => st.cells[j] === null);
    for (const j of dests) out.push({ from: i, to: j });
  });
  return out;
}
const total = (st, p) => onBoard(st, p) + (PIECES - st.placed[p]);

return makeGraphGame({
  graph, legal, r: 14, meta,
  setup: () => ({ cells: Array(24).fill(null), placed: [0, 0], turn: 0, result: null, last: null, remove: false }),
  demo,
  apply(n, m, p) {
    if (m.at != null) {
      n.cells[m.at] = markers && n.placed[0] + n.placed[1] < 2 * PIECES ? -1 : null; n.remove = false; n.last = { to: null, at: m.at };
      if (total(n, 1 - p) < 3) { n.result = { winners: [p], reason: '상대 말이 2개만 남았어요' }; return; }
    } else {
      if (m.from != null) n.cells[m.from] = null; else n.placed[p]++;
      n.cells[m.to] = p;
      if (inMill(n.cells, m.to)) { n.remove = true; return; } // 같은 사람이 이어서 제거
    }
    n.turn = 1 - p;
    // 배치가 모두 끝나면 표식 말(✖) 제거
    if (markers && n.placed[0] + n.placed[1] === 2 * PIECES) n.cells = n.cells.map((v) => (v === -1 ? null : v));
    if (markers && n.placed[0] + n.placed[1] === 2 * PIECES && !legal(n, n.turn).length && !legal(n, 1 - n.turn).length) { n.result = { winners: [], draw: true, reason: '판이 꽉 차서 아무도 움직일 수 없어요' }; return; }
    if (!legal(n, n.turn).length) n.result = { winners: [p], reason: '상대가 움직일 수 없어요' };
  },
  status: (st) => {
    if (st.remove) return '밀 완성! 제거할 상대 말을 고르세요';
    const p = st.turn, left = PIECES - st.placed[p];
    return left > 0 ? `배치 단계 · 남은 말 ${left}개` : onBoard(st, p) === 3 ? '비행 단계 · 아무 빈 점으로' : '이동 단계';
  },
  scores: (st) => [total(st, 0), total(st, 1)],
});
}
