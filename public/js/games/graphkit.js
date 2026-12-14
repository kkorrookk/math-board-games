// '점과 선' 판 위에서 말을 놓고/옮기고/잡는 게임을 쉽게 만드는 공용 도구.
// 게임은 legal(st, p) 로 가능한 수 목록 [{from?, to?, at?, ...}] 만 알려 주면
// 화면 조작(말 고르기 → 초록 점 누르기)과 규칙 검사는 여기서 처리합니다.
import { svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

export const same = (a, b) => (a.from ?? null) === (b.from ?? null) && (a.to ?? null) === (b.to ?? null) && (a.at ?? null) === (b.at ?? null);

// 격자 + (r+c 짝수 점의) 대각선을 가진 판 (알케르케, 바그찰, 고누 등)
export function gridGraph(cols, rows, { diag = 'even', size = 300, pad = 30 } = {}) {
  const gx = (size - 2 * pad) / Math.max(cols - 1, 1), gy = gx;
  const points = [], edges = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) points.push([pad + c * gx, pad + r * gy]);
  const id = (r, c) => r * cols + c;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (c < cols - 1) edges.push([id(r, c), id(r, c + 1)]);
    if (r < rows - 1) edges.push([id(r, c), id(r + 1, c)]);
    const dOk = diag === 'all' || (diag === 'even' && (r + c) % 2 === 0);
    if (dOk && r < rows - 1) {
      if (c < cols - 1) edges.push([id(r, c), id(r + 1, c + 1)]);
      if (c > 0) edges.push([id(r, c), id(r + 1, c - 1)]);
    }
    if (diag === 'even' && (r + c) % 2 === 1 && r < rows - 1) { /* 홀수 점은 대각선 없음 */ }
  }
  return { points, edges, W: pad * 2 + (cols - 1) * gx, H: pad * 2 + (rows - 1) * gy };
}

export function adjacency(n, edges) {
  const adj = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
  return adj;
}

// 같은 직선 위로 a → b → c (뛰어넘기) 찾기: b가 a와 c의 정확한 중점이고 a-b, b-c가 모두 선으로 이어져 있을 때
export function jumpTable(points, adj) {
  const jumps = points.map(() => []);
  points.forEach(([ax, ay], a) => {
    for (const b of adj[a]) for (const c of adj[b]) {
      if (c === a) continue;
      const [bx, by] = points[b], [cx, cy] = points[c];
      if (Math.abs(bx * 2 - ax - cx) < 0.5 && Math.abs(by * 2 - ay - cy) < 0.5) jumps[a].push([b, c]);
    }
  });
  return jumps;
}

export function makeGraphGame(def) {
  const { graph } = def;
  const glyph = def.glyph || (() => null);
  return {
    ...def.meta,
    setup: def.setup,
    legal: def.legal,
    move(st, mv, p, env) {
      checkTurn(st, p);
      const moves = def.legal(st, p);
      const m = moves.find((x) => same(x, mv || {}));
      if (!m) fail(def.illegalMsg ? def.illegalMsg(st, mv, p) : '그곳으로는 둘 수 없어요');
      const n = clone(st);
      n.last = { from: m.from ?? null, to: m.to ?? null, at: m.at ?? null };
      def.apply(n, m, p, env);
      if (!n.result && def.after) def.after(n, p);
      return n;
    },
    view(el, st, ctx) {
      const g = typeof graph === 'function' ? graph(st) : graph;
      const ui = ctx.ui, me = ctx.me;
      const moves = ctx.interactive ? def.legal(st, me) : [];
      const drops = new Set(moves.filter((m) => m.from == null).map((m) => m.to ?? m.at));
      const froms = new Set(moves.filter((m) => m.from != null).map((m) => m.from));
      if (ui.sel != null && !froms.has(ui.sel)) ui.sel = null;
      if (ui.sel == null && froms.size === 1 && !drops.size && def.autoSelect) ui.sel = [...froms][0];
      const targets = new Set(moves.filter((m) => m.from === ui.sel && ui.sel != null).map((m) => m.to));
      const kids = [];
      if (def.background) kids.push(...def.background(g, st));
      for (const [a, b] of g.edges) { const [x1, y1] = g.points[a], [x2, y2] = g.points[b]; kids.push(s('line', { x1, y1, x2, y2, class: 'gridline thin' })); }
      if (def.decor) kids.push(...def.decor(g, st));
      const R = def.r || 13;
      g.points.forEach(([x, y], i) => {
        const v = def.at ? def.at(st, i) : st.cells[i];
        const isT = targets.has(i) || (drops.has(i) && v == null);
        kids.push(s('circle', { cx: x, cy: y, r: R * 0.42, class: 'spot' + (isT ? ' target' : '') }));
        if (v != null && v !== -1) {
          const lastTo = st.last && (st.last.to === i);
          const gly = glyph(v, st, i);
          const cls = (lastTo ? 'pop ' : '') + (ui.sel === i ? 'selected ' : '') + (drops.has(i) ? 'removable' : '') + (st.result && st.result.line && st.result.line.includes(i) ? ' winstone' : '');
          if (gly) kids.push(s('g', { class: cls, 'pointer-events': 'none' }, [s('circle', { cx: x, cy: y, r: R, fill: gly.bg || COLORS[v], stroke: '#0003', 'stroke-width': 2 }), s('text', { x, y: y + R * 0.38, 'text-anchor': 'middle', 'font-size': R * 1.1 }, gly.t)]));
          else kids.push(s('circle', { cx: x, cy: y, r: R, fill: def.color ? def.color(v) : COLORS[v], stroke: '#0003', 'stroke-width': 2, class: cls, 'pointer-events': 'none' }));
        }
        if (v === -1) kids.push(s('text', { x, y: y + 6, 'text-anchor': 'middle', 'font-size': 18, 'pointer-events': 'none' }, '✖'));
        const can = drops.has(i) || froms.has(i) || targets.has(i);
        kids.push(s('circle', { cx: x, cy: y, r: R * 1.35, class: 'hit' + (can ? ' can' : ''), onclick: () => {
          if (!ctx.interactive) return;
          if (ui.sel != null && targets.has(i)) { const m = moves.find((x) => x.from === ui.sel && x.to === i); ui.sel = null; ctx.send(strip(m)); return; }
          if (froms.has(i)) { ui.sel = ui.sel === i ? null : i; ctx.rerender(); return; }
          if (drops.has(i)) { const m = moves.find((x) => x.from == null && (x.to === i || x.at === i)); ctx.send(strip(m)); return; }
          if (ui.sel != null) { ui.sel = null; ctx.rerender(); }
        } }));
      });
      if (def.overlay) kids.push(...def.overlay(g, st, ctx));
      el.append(svgRoot(g.W, g.H, kids));
      if (def.extraView) def.extraView(el, st, ctx, moves);
    },
    status: def.status,
    scores: def.scores,
    seatLabel: def.seatLabel,
    demo: def.demo,
    icon: def.icon,
  };
}
const strip = (m) => { const o = {}; for (const k of ['from', 'to', 'at']) if (m[k] != null) o[k] = m[k]; return o; };
