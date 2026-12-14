import { svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

// 점: 0=A(왼쪽 흰 점), 1=B(오른쪽 흰 점), 2~13 = 3행×4열 격자
const XS = [70, 130, 190, 250].map((x) => x - 10), YS = [60, 140, 220];
const PTS = [[18, 140], [282, 140]];
for (const y of YS) for (const x of XS) PTS.push([x, y]);
const g = (r, c) => 2 + r * 4 + c;
const EDGES = [];
for (let r = 0; r < 3; r++) { EDGES.push([0, g(r, 0)]); EDGES.push([g(r, 3), 1]); for (let c = 0; c < 4; c++) { if (c < 3) EDGES.push([g(r, c), g(r, c + 1)]); if (r < 2) EDGES.push([g(r, c), g(r + 1, c)]); } }

function connected(ok) {
  const seen = new Set([0]), q = [0];
  while (q.length) { const u = q.pop(); EDGES.forEach(([a, b], k) => { if (!ok(k)) return; const v = a === u ? b : b === u ? a : -1; if (v >= 0 && !seen.has(v)) { seen.add(v); q.push(v); } }); }
  return seen.has(1);
}
export default {
  id: 'shannon', name: '섀넌 스위칭 게임', en: 'Shannon Switching Game', category: '연결 게임',
  players: { min: 2, max: 2 },
  goal: '쇼트는 두 흰 점을 잇고, 커트는 끊어라!',
  rules: [
    '두 사람을 쇼트(Short, 빨강)와 커트(Cut, 파랑)라고 합니다. 쇼트가 먼저 합니다.',
    '쇼트는 아직 아무것도 안 한 선(점선) 하나를 골라 색칠합니다.',
    '커트는 색칠되지 않은 선 하나를 골라 끊습니다(✕ 표시).',
    '색칠한 선으로 양쪽 흰 점을 잇는 길을 만들면 쇼트 승리, 길을 만들 수 없게 되면 커트 승리입니다.',
  ],
  controls: '점선 하나를 누르세요. 쇼트는 색칠, 커트는 끊기가 됩니다.',
  setup: () => ({ state: EDGES.map(() => null), turn: 0, result: null, last: null }),
  move(st, mv, p) {
    checkTurn(st, p);
    const e = mv && mv.e;
    if (!(e >= 0 && e < EDGES.length) || st.state[e] !== null) fail('아직 고르지 않은 선을 골라 주세요');
    const n = clone(st);
    n.state[e] = p === 0 ? 'short' : 'cut';
    n.last = e;
    if (connected((k) => n.state[k] === 'short')) n.result = { winners: [0], reason: '두 흰 점이 이어졌어요!' };
    else if (!connected((k) => n.state[k] !== 'cut')) n.result = { winners: [1], reason: '더 이상 길을 만들 수 없어요!' };
    else n.turn = 1 - p;
    return n;
  },
  view(el, st, ctx) {
    const kids = [];
    let path = null;
    if (st.result && st.result.winners[0] === 0) path = true;
    EDGES.forEach(([a, b], k) => {
      const [x1, y1] = PTS[a], [x2, y2] = PTS[b], v = st.state[k];
      if (v === 'short') kids.push(s('line', { x1, y1, x2, y2, stroke: COLORS[0], 'stroke-width': 7, 'stroke-linecap': 'round', class: k === st.last ? 'drawline' : '' }));
      else if (v === 'cut') {
        kids.push(s('line', { x1, y1, x2, y2, stroke: '#cbd5e1', 'stroke-width': 3, 'stroke-dasharray': '4 6' }));
        kids.push(s('text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 + 7, 'text-anchor': 'middle', 'font-size': 20, fill: COLORS[1], class: k === st.last ? 'pop' : '' }, '✕'));
      } else {
        kids.push(s('line', { x1, y1, x2, y2, stroke: '#475569', 'stroke-width': 3, 'stroke-dasharray': '5 5' }));
        kids.push(s('line', { x1, y1, x2, y2, stroke: 'transparent', 'stroke-width': 24, class: 'hit' + (ctx.interactive ? ' can' : ''), onclick: () => ctx.send({ e: k }) }));
      }
    });
    PTS.forEach(([x, y], i) => kids.push(s('circle', { cx: x, cy: y, r: i < 2 ? 12 : 6, fill: i < 2 ? '#fff' : '#1e293b', stroke: '#1e293b', 'stroke-width': i < 2 ? 4 : 0, 'pointer-events': 'none' })));
    el.append(svgRoot(300, 280, kids));
  },
  seatLabel: (s) => (s === 0 ? '쇼트(색칠)' : '커트(끊기)'),
  demo: [
    { cap: '쇼트(빨강)는 선을 색칠해요', p: 0, mv: { e: 0 } },
    { cap: '커트(파랑)는 선을 끊어요', p: 1, mv: { e: 1 } },
    { p: 0, mv: { e: 2 } },
    { p: 1, mv: { e: 5 } },
    { cap: '흰 점 두 개가 이어지면 쇼트 승리, 막히면 커트 승리!', p: 0, mv: { e: 4 } },
  ],
};
