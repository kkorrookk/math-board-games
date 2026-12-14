import { h, svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

const N = 16, OFF = 3;
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
const key = (x, y) => y * N + x;
// 그리스 십자가 모양 시작점 36개
const START = (() => {
  const v = [[3, 0], [6, 0], [6, 3], [9, 3], [9, 6], [6, 6], [6, 9], [3, 9], [3, 6], [0, 6], [0, 3], [3, 3]];
  const out = [];
  v.forEach(([x1, y1], i) => { const [x2, y2] = v[(i + 1) % v.length]; const dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1); for (let k = 0; k < 3; k++) out.push(key(x1 + dx * k + OFF, y1 + dy * k + OFF)); });
  return out;
})();
const segKey = (x, y, d) => `${x},${y},${d}`;
function linesAt(st, x, y) {
  const out = [];
  if (st.pts.includes(key(x, y))) return out;
  const has = new Set(st.pts), used = new Set(st.segs);
  DIRS.forEach(([dx, dy], d) => {
    for (let k = 0; k < 5; k++) {
      const sx = x - k * dx, sy = y - k * dy, ex = sx + 4 * dx, ey = sy + 4 * dy;
      if ([sx, ex].some((v) => v < 0 || v >= N) || [sy, ey].some((v) => v < 0 || v >= N)) continue;
      let ok = true;
      for (let j = 0; j < 5 && ok; j++) { const px = sx + j * dx, py = sy + j * dy; if (!(px === x && py === y) && !has.has(key(px, py))) ok = false; }
      for (let j = 0; j < 4 && ok; j++) if (used.has(segKey(sx + j * dx, sy + j * dy, d))) ok = false;
      if (ok) out.push({ x, y, d, k });
    }
  });
  return out;
}
function allMoves(st) { const out = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) out.push(...linesAt(st, x, y)); return out; }

export default {
  id: 'morpion', name: '모르피온 솔리테어', en: 'Morpion Solitaire', category: '한 줄 만들기 게임',
  players: { min: 1, max: 4 },
  goal: '십자가 5개를 잇는 직선을 최대한 많이 그리자! (혼자 또는 함께)',
  rules: [
    '십자가(✚) 모양으로 놓인 점 36개에서 시작합니다.',
    '교차점 한 곳에 새 십자가를 하나 추가하고, 그 십자가와 기존 십자가 4개를 지나는 직선(점 5개)을 긋습니다. 선 하나에 1점!',
    '직선은 가로·세로·대각선 방향으로 그을 수 있습니다.',
    '이미 그린 직선과 점(끝점)은 같이 써도 되지만, 선의 일부가 겹치면 안 됩니다.',
    '더 이상 새 직선을 그을 수 없으면 끝납니다. 최대한 많은 점수를 얻는 것이 목표입니다. (여러 명이면 번갈아 그으며 함께 점수를 쌓아요)',
  ],
  controls: '초록 점(새 직선을 그을 수 있는 곳)을 누르세요. 가능한 선이 여러 개면 "다른 선 보기"로 고른 뒤 "이 선 긋기".',
  setup: (n) => ({ n, pts: START.slice(), segs: [], lines: [], turn: 0, result: null, last: null }),
  move(st, mv, p) {
    checkTurn(st, p);
    const { x, y, d, k } = mv || {};
    const m = linesAt(st, x, y).find((c) => c.d === d && c.k === k);
    if (!m) fail('그 선은 그을 수 없어요');
    const n = clone(st);
    const [dx, dy] = DIRS[d], sx = x - k * dx, sy = y - k * dy;
    n.pts.push(key(x, y));
    for (let j = 0; j < 4; j++) n.segs.push(segKey(sx + j * dx, sy + j * dy, d));
    n.lines.push({ sx, sy, ex: sx + 4 * dx, ey: sy + 4 * dy, p });
    n.last = key(x, y);
    n.turn = (p + 1) % n.n;
    if (!allMoves(n).length) n.result = { winners: Array.from({ length: n.n }, (_, i) => i), reason: `직선 ${n.lines.length}개 완성! 최종 점수 ${n.lines.length}점` };
    return n;
  },
  view(el, st, ctx) {
    const G = 19, P = 12, ui = ctx.ui;
    const X = (x) => P + x * G, Y = (y) => P + y * G;
    const moves = ctx.interactive ? allMoves(st) : [];
    const playable = new Set(moves.map((m) => key(m.x, m.y)));
    const kids = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) kids.push(s('circle', { cx: X(x), cy: Y(y), r: 1.4, fill: '#cbd5e1' }));
    st.lines.forEach((L, i) => kids.push(s('line', { x1: X(L.sx), y1: Y(L.sy), x2: X(L.ex), y2: Y(L.ey), stroke: st.n > 1 ? COLORS[L.p] : '#4f46e5', 'stroke-width': 2.4, 'stroke-linecap': 'round', class: i === st.lines.length - 1 ? 'drawline' : '' })));
    const cand = ui.cands && ui.cands[ui.ci || 0];
    if (cand) { const [dx, dy] = DIRS[cand.d], sx = cand.x - cand.k * dx, sy = cand.y - cand.k * dy; kids.push(s('line', { x1: X(sx), y1: Y(sy), x2: X(sx + 4 * dx), y2: Y(sy + 4 * dy), stroke: '#22c55e', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.7 })); }
    st.pts.forEach((pk, i) => {
      const x = pk % N, y = Math.floor(pk / N), isStart = i < START.length;
      kids.push(s('path', { d: `M${X(x) - 4.5} ${Y(y)}H${X(x) + 4.5}M${X(x)} ${Y(y) - 4.5}V${Y(y) + 4.5}`, stroke: isStart ? '#1e293b' : '#4f46e5', 'stroke-width': 2.6, class: pk === st.last ? 'pop' : '' }));
    });
    playable.forEach((pk) => {
      const x = pk % N, y = Math.floor(pk / N);
      kids.push(s('circle', { cx: X(x), cy: Y(y), r: 5, fill: cand && key(cand.x, cand.y) === pk ? '#16a34a' : '#86efac', class: 'hit can', onclick: () => {
        const c = moves.filter((m) => key(m.x, m.y) === pk);
        if (c.length === 1) { ui.cands = null; ctx.send(strip(c[0])); return; }
        ui.cands = c; ui.ci = 0; ctx.rerender();
      } }));
    });
    el.append(svgRoot(2 * P + (N - 1) * G, 2 * P + (N - 1) * G, kids));
    if (ctx.interactive && ui.cands) el.append(h('div', { class: 'actions' }, [
      h('button', { class: 'btn secondary', onclick: () => { ui.ci = ((ui.ci || 0) + 1) % ui.cands.length; ctx.rerender(); } }, `다른 선 보기 (${(ui.ci || 0) + 1}/${ui.cands.length})`),
      h('button', { class: 'btn', onclick: () => { const m = ui.cands[ui.ci || 0]; ui.cands = null; ctx.send(strip(m)); } }, '이 선 긋기'),
    ]));
  },
  status: (st) => `현재 점수: 직선 ${st.lines.length}개`,
  scores: (st) => Array.from({ length: st.n }, (_, i) => st.lines.filter((l) => l.p === i).length),
  demo: [
    { cap: '점 하나를 더해 십자가 5개를 한 줄로 이어요', p: 0, mv: { x: 5, y: 3, d: 0, k: 0 } },
    { cap: '대각선도 OK! 선 하나에 1점', p: 1, mv: { x: 5, y: 5, d: 3, k: 2 } },
    { cap: '끝점은 같이 써도 되지만 선이 겹치면 안 돼요', p: 0, mv: { x: 10, y: 5, d: 2, k: 2 } },
  ],
};
const strip = ({ x, y, d, k }) => ({ x, y, d, k });
