// 도미노 놓기 계열: 도미니어링(방향 고정) / 크램(방향 자유)
import { svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

export function makeDomino(cfg) {
  const { W, H, fixed } = cfg; // fixed: true면 자리0=세로, 자리1=가로
  const orient = (a, b) => (b - a === W ? 'v' : b - a === 1 && a % W !== W - 1 ? 'h' : null);
  const canPlace = (cells, p) => {
    for (let i = 0; i < W * H; i++) {
      if (cells[i] !== null) continue;
      const r = Math.floor(i / W), c = i % W;
      const vOk = r < H - 1 && cells[i + W] === null, hOk = c < W - 1 && cells[i + 1] === null;
      if (fixed ? (p === 0 ? vOk : hOk) : vOk || hOk) return true;
    }
    return false;
  };
  return {
    ...cfg.meta,
    players: { min: 2, max: 2 },
    setup: () => ({ cells: Array(W * H).fill(null), pieces: [], turn: 0, result: null, last: null }),
    move(st, mv, p) {
      checkTurn(st, p);
      let { a, b } = mv || {};
      if (a > b) [a, b] = [b, a];
      if (!(a >= 0 && b < W * H)) fail('칸을 골라 주세요');
      const o = orient(a, b);
      if (!o) fail('이웃한 두 칸을 골라 주세요');
      if (fixed && o !== (p === 0 ? 'v' : 'h')) fail(p === 0 ? '세로 방향으로만 놓을 수 있어요' : '가로 방향으로만 놓을 수 있어요');
      if (st.cells[a] !== null || st.cells[b] !== null) fail('빈칸에만 놓을 수 있어요');
      const n = clone(st);
      n.cells[a] = n.cells[b] = p; n.pieces.push({ a, b, p }); n.last = n.pieces.length - 1;
      n.turn = 1 - p;
      if (!canPlace(n.cells, n.turn)) n.result = { winners: [p], reason: '상대가 더 놓을 곳이 없어요' };
      return n;
    },
    view(el, st, ctx) {
      const C = 300 / Math.max(W, H), kids = [], ui = ctx.ui, me = ctx.me;
      const tap = (i) => {
        if (!ctx.interactive || st.cells[i] !== null) return;
        const r = Math.floor(i / W), c = i % W;
        if (fixed) {
          const cand = me === 0 ? [[i, i + W, r < H - 1], [i - W, i, r > 0]] : [[i, i + 1, c < W - 1], [i - 1, i, c > 0]];
          const ok = cand.find(([x, y, inb]) => inb && st.cells[x] === null && st.cells[y] === null);
          if (ok) ctx.send({ a: ok[0], b: ok[1] }); else ctx.toast('여기에는 놓을 수 없어요');
          return;
        }
        if (ui.sel != null && ui.sel !== i && orient(Math.min(ui.sel, i), Math.max(ui.sel, i))) { ctx.send({ a: ui.sel, b: i }); ui.sel = null; return; }
        const nbs = [i - W, i + W, c > 0 ? i - 1 : -1, c < W - 1 ? i + 1 : -1].filter((j) => j >= 0 && j < W * H && st.cells[j] === null);
        if (!nbs.length) { ctx.toast('여기에는 놓을 수 없어요'); return; }
        if (nbs.length === 1) { ctx.send({ a: i, b: nbs[0] }); ui.sel = null; return; }
        ui.sel = ui.sel === i ? null : i; ctx.rerender();
      };
      for (let i = 0; i < W * H; i++) {
        const x = (i % W) * C, y = Math.floor(i / W) * C;
        const nearSel = ui.sel != null && st.cells[i] === null && orient(Math.min(ui.sel, i), Math.max(ui.sel, i));
        kids.push(s('rect', { x: x + 1, y: y + 1, width: C - 2, height: C - 2, rx: 4, class: 'cell sq' + (ctx.interactive && st.cells[i] === null ? ' can' : '') + (ui.sel === i ? ' selcell' : '') + (nearSel ? ' target' : ''), onclick: () => tap(i) }));
      }
      st.pieces.forEach(({ a, b, p }, k) => {
        const x = (a % W) * C, y = Math.floor(a / W) * C, v = b - a === W;
        kids.push(s('rect', { x: x + 5, y: y + 5, width: (v ? C : 2 * C) - 10, height: (v ? 2 * C : C) - 10, rx: 8, fill: COLORS[p], stroke: '#0003', 'stroke-width': 2, class: k === st.last ? 'pop' : '', 'pointer-events': 'none' }));
      });
      el.append(svgRoot(W * C, H * C, kids));
    },
    seatLabel: fixed ? (seat) => (seat === 0 ? '세로' : '가로') : undefined,
  };
}
