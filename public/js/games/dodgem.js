import { svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

const N = 3, OUT = -1;
// 자리0(빨강): 앞=오른쪽, 옆=위/아래, 오른쪽으로 나감 / 자리1(파랑): 앞=위, 옆=왼쪽/오른쪽, 위로 나감
const DIRS = [[[0, 1], [-1, 0], [1, 0]], [[-1, 0], [0, -1], [0, 1]]];
function targets(cells, p, from) {
  const r = Math.floor(from / N), c = from % N, out = [];
  DIRS[p].forEach(([dr, dc], k) => {
    const rr = r + dr, cc = c + dc;
    if (k === 0 && ((p === 0 && cc === N) || (p === 1 && rr < 0))) { out.push(OUT); return; }
    if (rr >= 0 && rr < N && cc >= 0 && cc < N && cells[rr * N + cc] === null) out.push(rr * N + cc);
  });
  return out;
}
const anyMove = (cells, p) => cells.some((v, i) => v === p && targets(cells, p, i).length);

export default {
  id: 'dodgem', name: '도젬', en: 'Dodgem', category: '막기 게임',
  players: { min: 2, max: 2 },
  goal: '내 차 2대를 먼저 판 밖으로 내보내자!',
  rules: [
    '교대로 내 차 하나를 이웃한 빈칸으로 한 칸 움직입니다.',
    '빨강 차는 앞(오른쪽) 또는 옆(위·아래)으로, 파랑 차는 앞(위) 또는 옆(왼쪽·오른쪽)으로 움직입니다. 뒤로는 못 가요.',
    '차는 앞쪽으로만 판 밖으로 나갈 수 있습니다. (빨강은 오른쪽, 파랑은 위쪽)',
    '내 차를 모두 먼저 내보내면 승리합니다.',
    '상대 때문에 내 차가 하나도 움직일 수 없게 되면, 막힌 쪽이 승리합니다. 상대를 꽉 막지 않게 조심하세요!',
  ],
  controls: '내 차를 누른 뒤, 초록으로 표시된 칸(또는 판 밖 출구)을 누르세요.',
  setup: () => ({ cells: [0, null, null, 0, null, null, null, 1, 1], out: [0, 0], turn: 0, result: null, last: null }),
  move(st, mv, p) {
    checkTurn(st, p);
    const { from, to } = mv || {};
    if (st.cells[from] !== p) fail('내 차를 골라 주세요');
    if (!targets(st.cells, p, from).includes(to)) fail('그쪽으로는 갈 수 없어요');
    const n = clone(st);
    n.cells[from] = null;
    if (to === OUT) n.out[p]++; else n.cells[to] = p;
    n.last = { from, to };
    if (n.out[p] === 2) { n.result = { winners: [p] }; return n; }
    n.turn = 1 - p;
    if (!anyMove(n.cells, n.turn)) n.result = { winners: [n.turn], reason: '막혀서 움직일 수 없는 쪽이 승리해요' };
    return n;
  },
  view(el, st, ctx) {
    const C = 80, ox = 10, oy = 60, kids = [], ui = ctx.ui, me = ctx.me;
    const tg = ctx.interactive && ui.sel != null ? targets(st.cells, me, ui.sel) : [];
    // 출구
    kids.push(s('rect', { x: ox + N * C + 6, y: oy, width: 44, height: N * C, rx: 10, class: 'exit' + (tg.includes(OUT) && me === 0 ? ' target' : ''), stroke: COLORS[0], onclick: () => tg.includes(OUT) && me === 0 && send(OUT) }));
    kids.push(s('rect', { x: ox, y: oy - 50, width: N * C, height: 44, rx: 10, class: 'exit' + (tg.includes(OUT) && me === 1 ? ' target' : ''), stroke: COLORS[1], onclick: () => tg.includes(OUT) && me === 1 && send(OUT) }));
    kids.push(s('text', { x: ox + N * C + 28, y: oy + N * C / 2 + 6, 'text-anchor': 'middle', class: 'exitlabel', fill: COLORS[0] }, '➜'));
    kids.push(s('text', { x: ox + N * C / 2, y: oy - 20, 'text-anchor': 'middle', class: 'exitlabel', fill: COLORS[1] }, '⬆'));
    function send(to) { ctx.send({ from: ui.sel, to }); ui.sel = null; }
    st.cells.forEach((v, i) => {
      const x = ox + (i % N) * C, y = oy + Math.floor(i / N) * C;
      kids.push(s('rect', { x: x + 2, y: y + 2, width: C - 4, height: C - 4, rx: 8, class: 'cell sq' + (tg.includes(i) ? ' target' : ''), onclick: () => {
        if (!ctx.interactive) return;
        if (tg.includes(i)) send(i);
        else if (v === me) { ui.sel = ui.sel === i ? null : i; ctx.rerender(); }
      } }));
      if (v !== null) {
        const car = s('g', { class: 'car' + (st.last && st.last.to === i ? ' pop' : '') + (ui.sel === i ? ' selected' : ''), 'pointer-events': 'none',
          transform: `translate(${x + C / 2} ${y + C / 2}) rotate(${v === 0 ? 0 : -90})` }, [
          s('rect', { x: -28, y: -17, width: 56, height: 34, rx: 9, fill: COLORS[v], stroke: '#0004', 'stroke-width': 2 }),
          s('rect', { x: 4, y: -12, width: 14, height: 24, rx: 3, fill: '#fff9' }),
          s('circle', { cx: -16, cy: -18, r: 5, fill: '#222' }), s('circle', { cx: 14, cy: -18, r: 5, fill: '#222' }),
          s('circle', { cx: -16, cy: 18, r: 5, fill: '#222' }), s('circle', { cx: 14, cy: 18, r: 5, fill: '#222' }),
        ]);
        kids.push(car);
      }
    });
    el.append(svgRoot(ox + N * C + 60, oy + N * C + 10, kids));
  },
  status: (st) => `나간 차 — 빨강 ${st.out[0]}대 · 파랑 ${st.out[1]}대`,
  demo: [
    { cap: '빨강은 오른쪽으로, 파랑은 위로 달려요', p: 0, mv: { from: 3, to: 4 } },
    { p: 1, mv: { from: 7, to: 6 } },
    { cap: '옆으로 비켜 갈 수도 있어요', p: 0, mv: { from: 0, to: 1 } },
    { p: 1, mv: { from: 8, to: 5 } },
    { p: 0, mv: { from: 1, to: 2 } },
    { p: 1, mv: { from: 6, to: 3 } },
    { cap: '판 밖으로 탈출! 2대를 먼저 다 내보내면 승리', p: 0, mv: { from: 2, to: OUT } },
  ],
};
