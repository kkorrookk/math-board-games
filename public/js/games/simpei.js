import { makeGraphGame } from './graphkit.js';

// 0~15: 윗 세계 4×4, 16~24: 아랫 세계 3×3 (윗 세계 정사각형의 가운데)
const G = 84, P = 24;
const U = (r, c) => r * 4 + c, D = (r, c) => 16 + r * 3 + c;
const points = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) points.push([P + c * G, P + r * G]);
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) points.push([P + (c + 0.5) * G, P + (r + 0.5) * G]);
const orth = [], diag = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { if (c < 3) orth.push([U(r, c), U(r, c + 1)]); if (r < 3) orth.push([U(r, c), U(r + 1, c)]); }
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) for (const [dr, dc] of [[0, 0], [0, 1], [1, 0], [1, 1]]) diag.push([D(r, c), U(r + dr, c + dc)]);
const adj = points.map(() => []);
for (const [a, b] of diag) { adj[a].push(b); adj[b].push(a); }
const graph = { points, edges: [...orth, ...diag], W: 2 * P + 3 * G, H: 2 * P + 3 * G };
const PIECES = 4;

// 한 세계 안에서 정확히 3개 한 줄 (4개 연속은 인정 안 함)
function line3(cells, p) {
  const worlds = [[4, U], [3, (r, c) => D(r, c)]];
  for (const [n, f] of worlds) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const run = [];
    for (let k = 0; k < 3; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || cc < 0 || rr >= n || cc >= n || cells[f(rr, cc)] !== p) break; run.push(f(rr, cc)); }
    if (run.length < 3) continue;
    const before = [r - dr, c - dc], after = [r + 3 * dr, c + 3 * dc];
    const ext = [before, after].some(([rr, cc]) => rr >= 0 && cc >= 0 && rr < n && cc < n && cells[f(rr, cc)] === p);
    if (!ext) return run;
  }
  return null;
}
const placed = (st, p) => st.cells.filter((v) => v === p).length;
function legal(st, p) {
  const out = [];
  if (placed(st, p) < PIECES) { st.cells.forEach((v, i) => v === null && out.push({ to: i })); return out; }
  st.cells.forEach((v, i) => { if (v === p) for (const j of adj[i]) if (st.cells[j] === null) out.push({ from: i, to: j }); });
  return out;
}
export default makeGraphGame({
  graph, legal, r: 17,
  meta: {
    id: 'simpei', name: '심페이', en: 'Simpei', category: '한 줄 만들기 게임', players: { min: 2, max: 2 },
    goal: '한 세계 안에서 내 말 딱 3개를 한 줄로!',
    rules: [
      '큰 점 16개(4×4)는 "윗 세계", 작은 점 9개(3×3)는 "아랫 세계"입니다.',
      '각자 말 4개를 갖고, 처음 8수 동안은 번갈아 빈 점 아무 곳에나 놓습니다.',
      '모두 놓은 뒤에는 말 하나를 대각선을 따라 이웃한 빈 점으로 옮깁니다. 그래서 말은 윗 세계와 아랫 세계를 번갈아 오가요. 움직일 수 없으면 차례를 넘깁니다.',
      '같은 세계 안에서 내 말 3개를 가로·세로·대각선으로 한 줄로 만들면 승리합니다. 4개가 연속이면 인정되지 않고, 두 세계를 섞은 줄도 안 됩니다.',
      '(원래 게임의 "끼우면 상대 말을 옮기는" 규칙은 앱 초안에서 생략했어요)',
    ],
    controls: '놓기: 빈 점을 누르세요. 이동: 내 말 → 초록 점(대각선으로 이어진 점).',
  },
  setup: () => ({ cells: points.map(() => null), turn: 0, result: null, last: null, n: 0 }),
  apply(n, m, p) {
    if (m.from != null) n.cells[m.from] = null;
    n.cells[m.to] = p; n.n++;
    const line = line3(n.cells, p);
    if (line) { n.result = { winners: [p], line }; return; }
    n.turn = 1 - p;
    if (!legal(n, n.turn).length) { n.turn = p; n.passed = true; } else n.passed = false;
    if (n.n >= 150) n.result = { winners: [], draw: true, reason: '150수가 지나 무승부' };
  },
  status: (st) => (st.passed ? '상대가 움직일 수 없어 차례를 넘겼어요' : ''),
  demo: [
    { cap: '처음엔 빈 점 아무 곳에나 4개씩 놓아요', p: 0, mv: { to: U(1, 1) } },
    { p: 1, mv: { to: D(1, 1) } },
    { p: 0, mv: { to: U(1, 2) } },
    { cap: '같은 세계에서 3개 한 줄을 막아요', p: 1, mv: { to: U(1, 3) } },
    { p: 0, mv: { to: D(0, 0) } },
    { p: 1, mv: { to: U(1, 0) } },
    { p: 0, mv: { to: D(2, 0) } },
    { p: 1, mv: { to: U(3, 3) } },
    { cap: '다 놓으면 대각선을 따라 윗↔아랫 세계로 이동! 3개 한 줄이면 승리', p: 0, mv: { from: U(1, 1), to: D(1, 0) } },
  ],
});
