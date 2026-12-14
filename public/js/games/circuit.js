// 고리(원)를 따라 돌아 상대 말을 잡는 게임: 수라카르타, 자전거고누
import { s } from '../ui.js';
import { makeGraphGame } from './graphkit.js';

export function makeCircuitGame({ N, loops, diagStep, loopMove, setupCells, meta, demo, G = 44 }) {
  const PAD = Math.max(...loops) * G + 18;
  const id = (r, c) => r * N + c;
  const points = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) points.push([PAD + c * G, PAD + r * G]);
  const edges = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { if (c < N - 1) edges.push([id(r, c), id(r, c + 1)]); if (r < N - 1) edges.push([id(r, c), id(r + 1, c)]); }
  const W = 2 * PAD + (N - 1) * G;
  const graph = { points, edges, W, H: W };
  // 회로: 칸 번호 목록과, 각 칸 사이에 고리를 지나는지 표시
  const circuits = loops.map((k) => {
    const seq = [], loopAfter = [];
    const push = (cells) => { cells.forEach((x, i) => { seq.push(x); loopAfter.push(i === cells.length - 1); }); };
    push([...Array(N).keys()].map((c) => id(k, c)));                 // k행 → 오른쪽
    push([...Array(N).keys()].map((r) => id(r, N - 1 - k)));         // (N-1-k)열 ↓
    push([...Array(N).keys()].map((c) => id(N - 1 - k, N - 1 - c)));// (N-1-k)행 ←
    push([...Array(N).keys()].map((r) => id(N - 1 - r, k)));         // k열 ↑
    return { seq, loopAfter };
  });
  function circuitMoves(st, p, from) {
    const out = [];
    for (const { seq, loopAfter } of circuits) {
      const L = seq.length;
      seq.forEach((x, start) => {
        if (x !== from) return;
        for (const dir of [1, -1]) {
          let loopsPassed = 0, pos = start;
          for (let step = 0; step < L; step++) {
            const nxt = (pos + dir + L) % L;
            if (dir === 1 ? loopAfter[pos] : loopAfter[nxt]) loopsPassed++;
            pos = nxt;
            const cell = seq[pos];
            const v = cell === from ? null : st.cells[cell];
            if (v === null) { if (loopMove && loopsPassed > 0 && cell !== from) out.push({ from, to: cell }); continue; }
            if (v === 1 - p && loopsPassed > 0) out.push({ from, to: cell, cap: true });
            break;
          }
        }
      });
    }
    return out;
  }
  function legal(st, p) {
    const out = [];
    st.cells.forEach((v, i) => {
      if (v !== p) return;
      const r = Math.floor(i / N), c = i % N;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if ((!dr && !dc) || (!diagStep && dr && dc)) continue;
        const rr = r + dr, cc = c + dc;
        if (rr >= 0 && rr < N && cc >= 0 && cc < N && st.cells[id(rr, cc)] === null) out.push({ from: i, to: id(rr, cc) });
      }
      for (const m of circuitMoves(st, p, i)) if (!out.some((x) => x.to === m.to)) out.push(m); else if (m.cap) out.push(m);
    });
    return out;
  }
  const count = (st, p) => st.cells.filter((v) => v === p).length;
  const LOOP_COLORS = ['#0ea5b7', '#16a34a', '#a855f7'];
  return makeGraphGame({
    graph, legal, r: Math.min(15, G * 0.34), meta, demo,
    setup: () => ({ cells: setupCells(), turn: 0, result: null, last: null, quiet: 0 }),
    apply(n, m, p) {
      const captured = n.cells[m.to] === 1 - p;
      n.cells[m.from] = null; n.cells[m.to] = p;
      n.quiet = captured ? 0 : n.quiet + 1;
      n.turn = 1 - p;
      if (!count(n, 1 - p)) { n.result = { winners: [p], reason: '상대 말을 모두 잡았어요' }; return; }
      if (!legal(n, n.turn).length) { n.result = { winners: [p], reason: '상대가 움직일 수 없어요' }; return; }
      if (n.quiet >= 60) { const a = count(n, 0), b = count(n, 1); n.result = a === b ? { winners: [], draw: true, reason: '60수 동안 잡지 못했어요' } : { winners: [a > b ? 0 : 1], reason: '60수 동안 잡지 못해 말 개수로 결정' }; }
    },
    background: () => {
      const out = [];
      loops.forEach((k, li) => {
        const rr = k * G, col = LOOP_COLORS[li % 3];
        const corners = [[PAD, PAD], [PAD + (N - 1) * G, PAD], [PAD + (N - 1) * G, PAD + (N - 1) * G], [PAD, PAD + (N - 1) * G]];
        const [a, b, c, d] = corners;
        // 각 모서리마다 3/4 원
        out.push(s('path', { d: `M${a[0]} ${a[1] + rr} A${rr} ${rr} 0 1 1 ${a[0] + rr} ${a[1]}`, fill: 'none', stroke: col, 'stroke-width': 3 }));
        out.push(s('path', { d: `M${b[0] - rr} ${b[1]} A${rr} ${rr} 0 1 1 ${b[0]} ${b[1] + rr}`, fill: 'none', stroke: col, 'stroke-width': 3 }));
        out.push(s('path', { d: `M${c[0]} ${c[1] - rr} A${rr} ${rr} 0 1 1 ${c[0] - rr} ${c[1]}`, fill: 'none', stroke: col, 'stroke-width': 3 }));
        out.push(s('path', { d: `M${d[0] + rr} ${d[1]} A${rr} ${rr} 0 1 1 ${d[0]} ${d[1] - rr}`, fill: 'none', stroke: col, 'stroke-width': 3 }));
        for (const x of [k, N - 1 - k]) {
          out.push(s('line', { x1: PAD + x * G, y1: PAD, x2: PAD + x * G, y2: PAD + (N - 1) * G, stroke: col, 'stroke-width': 3 }));
          out.push(s('line', { x1: PAD, y1: PAD + x * G, x2: PAD + (N - 1) * G, y2: PAD + x * G, stroke: col, 'stroke-width': 3 }));
        }
      });
      return out;
    },
    scores: (st) => [count(st, 0), count(st, 1)],
  });
}
