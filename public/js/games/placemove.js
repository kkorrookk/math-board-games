// '말을 다 놓은 뒤 이동' 계열(티코, 피카리아 등)을 만드는 공장 함수
import { svgRoot, s, stone, findLine, clone, fail, checkTurn } from '../ui.js';

export function makePlaceMove(cfg) {
  const { N, pieces, winLen, square, repetitionDraw } = cfg;
  const adj = (i) => {
    const r = Math.floor(i / N), c = i % N, out = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < N && cc >= 0 && cc < N) out.push(rr * N + cc);
    }
    return out;
  };
  const placed = (st, p) => st.cells.filter((v) => v === p).length;
  const findWin = (cells, p) => {
    const line = findLine(cells, N, N, winLen, p);
    if (line) return line;
    if (square) for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) {
      const q = [r * N + c, r * N + c + 1, (r + 1) * N + c, (r + 1) * N + c + 1];
      if (q.every((i) => cells[i] === p)) return q;
    }
    return null;
  };
  const hasMove = (st, p) => placed(st, p) < pieces || st.cells.some((v, i) => v === p && adj(i).some((j) => st.cells[j] === null));

  return {
    ...cfg.meta,
    players: { min: 2, max: 2 },
    setup: () => ({ cells: Array(N * N).fill(null), turn: 0, result: null, last: null, seen: {} }),
    move(st, mv, p) {
      checkTurn(st, p);
      const n = clone(st);
      const to = mv && mv.to;
      if (!(to >= 0 && to < N * N) || st.cells[to] !== null) fail('빈 자리를 골라 주세요');
      if (placed(st, p) < pieces) {
        if (mv.from != null) fail(`말 ${pieces}개를 모두 놓기 전에는 움직일 수 없어요`);
        n.cells[to] = p; n.last = { to };
      } else {
        const from = mv.from;
        if (from == null) fail('움직일 내 말을 먼저 고르세요');
        if (st.cells[from] !== p) fail('내 말을 골라 주세요');
        if (!adj(from).includes(to)) fail('선을 따라 한 칸만 움직일 수 있어요');
        n.cells[from] = null; n.cells[to] = p; n.last = { from, to };
      }
      const line = findWin(n.cells, p);
      if (line) { n.result = { winners: [p], line }; return n; }
      n.turn = 1 - p;
      if (repetitionDraw) {
        const key = n.cells.map((v) => (v === null ? '.' : v)).join('') + n.turn;
        n.seen[key] = (n.seen[key] || 0) + 1;
        if (n.seen[key] >= 3) { n.result = { winners: [], draw: true, reason: '같은 배치가 세 번 반복되었어요' }; return n; }
      }
      if (!hasMove(n, n.turn)) n.result = { winners: [p], reason: '상대가 움직일 수 없어요' };
      return n;
    },
    view(el, st, ctx) {
      const G = 300 / N, pad = G / 2, pos = (i) => [pad + (i % N) * G, pad + Math.floor(i / N) * G];
      const kids = [s('rect', { x: 0, y: 0, width: 300, height: 300, rx: 14, class: 'boardbg' })];
      // 선 (가로·세로·대각선)
      for (let i = 0; i < N * N; i++) for (const j of adj(i)) if (j > i) {
        const [x1, y1] = pos(i), [x2, y2] = pos(j);
        kids.push(s('line', { x1, y1, x2, y2, class: 'gridline thin' }));
      }
      const me = ctx.me, ui = ctx.ui;
      const myTurn = ctx.interactive;
      const placing = myTurn && placed(st, me) < pieces;
      const targets = new Set();
      if (myTurn && !placing && ui.sel != null) adj(ui.sel).forEach((j) => st.cells[j] === null && targets.add(j));
      st.cells.forEach((v, i) => {
        const [cx, cy] = pos(i);
        const win = st.result && st.result.line && st.result.line.includes(i);
        const can = myTurn && ((placing && v === null) || targets.has(i) || (!placing && v === me));
        kids.push(s('circle', { cx, cy, r: G * 0.2, class: 'spot' + (targets.has(i) ? ' target' : '') }));
        if (v !== null) kids.push(stone(cx, cy, G * 0.34, v, { class: (st.last && st.last.to === i ? 'pop ' : '') + (win ? 'winstone ' : '') + (ui.sel === i ? 'selected' : '') }));
        kids.push(s('circle', { cx, cy, r: G * 0.48, class: 'hit' + (can ? ' can' : ''), onclick: () => {
          if (!myTurn) return;
          if (placing) { if (v === null) ctx.send({ to: i }); return; }
          if (v === me) { ui.sel = ui.sel === i ? null : i; ctx.rerender(); }
          else if (targets.has(i)) { ctx.send({ from: ui.sel, to: i }); ui.sel = null; }
        } }));
      });
      el.append(svgRoot(300, 300, kids));
    },
    status(st, ctx) {
      const left = [0, 1].map((p) => pieces - placed(st, p));
      if (left[st.turn] > 0) return `놓기 단계 · 남은 말 ${left[st.turn]}개`;
      return ctx && ctx.interactive ? (ctx.ui.sel == null ? '움직일 내 말을 누르세요' : '갈 곳(초록 점)을 누르세요') : '이동 단계';
    },
  };
}
