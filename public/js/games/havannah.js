import { svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

const B = 6, M = B - 1; // 한 변에 6칸 (91칸)
const CELLS = [];
for (let q = -M; q <= M; q++) for (let r = -M; r <= M; r++) { const sx = -q - r; if (Math.abs(sx) <= M) CELLS.push([q, r]); }
const INDEX = new Map(CELLS.map(([q, r], i) => [q + ',' + r, i]));
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
const NEI = CELLS.map(([q, r]) => NB.map(([dq, dr]) => INDEX.get(q + dq + ',' + (r + dr))).filter((x) => x != null));
const SIDES = CELLS.map(([q, r]) => { const sx = -q - r, out = []; if (q === M) out.push(0); if (q === -M) out.push(1); if (r === M) out.push(2); if (r === -M) out.push(3); if (sx === M) out.push(4); if (sx === -M) out.push(5); return out; });
const isCorner = (i) => SIDES[i].length === 2;
const onBorder = (i) => SIDES[i].length > 0;

function checkWin(cells, at) {
  const p = cells[at], grp = new Set([at]), q = [at];
  while (q.length) { const u = q.pop(); for (const v of NEI[u]) if (cells[v] === p && !grp.has(v)) { grp.add(v); q.push(v); } }
  const corners = [...grp].filter(isCorner);
  if (corners.length >= 2) return { kind: '다리', line: [...grp] };
  const edges = new Set(); for (const i of grp) if (!isCorner(i)) SIDES[i].forEach((e) => edges.add(e));
  if (edges.size >= 3) return { kind: '포크', line: [...grp] };
  // 고리: 그룹 밖의 칸 중 판 가장자리에서 닿지 않는 칸이 있으면 둘러싸인 것
  const seen = new Set(), st = [];
  CELLS.forEach((_, i) => { if (onBorder(i) && !grp.has(i)) { seen.add(i); st.push(i); } });
  while (st.length) { const u = st.pop(); for (const v of NEI[u]) if (!grp.has(v) && !seen.has(v)) { seen.add(v); st.push(v); } }
  if (seen.size + grp.size < CELLS.length) return { kind: '고리', line: [...grp] };
  return null;
}

export default {
  id: 'havannah', name: '하반나', en: 'Havannah', category: '연결 게임',
  players: { min: 2, max: 2 },
  goal: '다리, 포크, 고리 중 하나를 먼저 완성하자!',
  rules: [
    '두 사람이 교대로 빈칸 하나에 자신의 말을 놓습니다. 놓은 말은 움직이지 않습니다.',
    '다리: 게임판의 꼭짓점 6개 중 두 개를 내 말로 연결합니다.',
    '포크: 게임판의 세 변을 내 말로 연결합니다. (꼭짓점은 변에 포함되지 않아요)',
    '고리: 하나 이상의 칸을 내 말로 빙 둘러쌉니다. 안쪽은 비어 있어도, 다른 말이 있어도 됩니다.',
    '셋 중 하나를 먼저 완성하는 사람이 승리합니다.',
  ],
  controls: '빈 육각형 칸을 누르세요.',
  setup: () => ({ cells: CELLS.map(() => null), turn: 0, result: null, last: null }),
  move(st, mv, p) {
    checkTurn(st, p);
    const i = mv && mv.i;
    if (!(i >= 0 && i < CELLS.length) || st.cells[i] !== null) fail('빈칸을 골라 주세요');
    const n = clone(st);
    n.cells[i] = p; n.last = i;
    const w = checkWin(n.cells, i);
    if (w) n.result = { winners: [p], reason: w.kind + ' 완성!', line: w.line };
    else if (n.cells.every((v) => v !== null)) n.result = { winners: [], draw: true };
    else n.turn = 1 - p;
    return n;
  },
  view(el, st, ctx) {
    const R = 14.5, w = Math.sqrt(3) * R;
    const pos = ([q, r]) => [150 + w * (q + r / 2), 145 + R * 1.5 * r];
    const pts = (x, y) => Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 180) * (60 * k - 30); return `${(x + R * Math.cos(a)).toFixed(1)},${(y + R * Math.sin(a)).toFixed(1)}`; }).join(' ');
    const kids = [];
    CELLS.forEach((c, i) => {
      const [x, y] = pos(c), v = st.cells[i];
      const win = st.result && st.result.line && st.result.line.includes(i);
      kids.push(s('polygon', { points: pts(x, y), fill: v === null ? (isCorner(i) ? '#fde68a' : onBorder(i) ? '#e0e7ff' : '#f8fafc') : COLORS[v], stroke: win ? '#111' : '#94a3b8', 'stroke-width': win ? 2.5 : 1,
        class: 'hexcell' + (v === null && ctx.interactive ? ' can' : '') + (i === st.last ? ' pop' : ''), onclick: () => v === null && ctx.send({ i }) }));
    });
    el.append(svgRoot(300, 290, kids));
  },
  status: () => '노란 칸 = 꼭짓점, 파란 칸 = 변',
  demo: [
    { cap: '빈칸에 번갈아 말을 놓아요', p: 0, mv: { i: INDEX.get('1,0') } },
    { p: 1, mv: { i: INDEX.get('4,0') } },
    { p: 0, mv: { i: INDEX.get('0,-1') } },
    { p: 1, mv: { i: INDEX.get('4,-1') } },
    { p: 0, mv: { i: INDEX.get('-1,0') } },
    { p: 1, mv: { i: INDEX.get('4,-2') } },
    { p: 0, mv: { i: INDEX.get('1,-1') } },
    { p: 1, mv: { i: INDEX.get('4,-3') } },
    { p: 0, mv: { i: INDEX.get('-1,1') } },
    { p: 1, mv: { i: INDEX.get('4,1') } },
    { cap: '빈칸을 빙 둘러싸면 고리 완성!', p: 0, mv: { i: INDEX.get('0,1') } },
  ],
};
