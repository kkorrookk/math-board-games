// 하켄부시: 땅에 연결된 그림의 선을 하나씩 지우는 게임
import { svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

const GROUND = 270;
const P = {
  // 사람
  a: [45, 270], b: [75, 270], c: [60, 228], d: [60, 188], e: [38, 205], f: [82, 205], g: [48, 168], h: [60, 150], i: [72, 168],
  // 나무
  j: [150, 270], k: [150, 222], l: [150, 182], m: [124, 200], n: [176, 200], o: [132, 152], p: [168, 152], q: [150, 135],
  // 집
  r: [222, 270], t: [282, 270], u: [222, 220], v: [282, 220], w: [252, 186], x: [252, 270], y: [252, 220],
};
// [끝점1, 끝점2, 색(0=빨강,1=파랑)]
const EDGES = [
  ['a', 'c', 0], ['b', 'c', 1], ['c', 'd', 0], ['d', 'e', 1], ['d', 'f', 0], ['d', 'g', 1], ['g', 'h', 0], ['h', 'i', 1], ['i', 'd', 0],
  ['j', 'k', 1], ['k', 'l', 0], ['k', 'm', 1], ['k', 'n', 0], ['l', 'o', 1], ['l', 'p', 0], ['l', 'q', 1],
  ['r', 'u', 0], ['t', 'v', 1], ['u', 'y', 1], ['y', 'v', 0], ['u', 'w', 0], ['w', 'v', 1], ['x', 'y', 0],
];

export function makeHackenbush({ colored, meta, demo }) {
  const legal = (st, p) => st.alive.map((a, k) => (a && (!colored || EDGES[k][2] === p) ? k : -1)).filter((k) => k >= 0);
  function prune(alive) {
    // 땅과 이어진 선만 남기기
    const reach = new Set(Object.keys(P).filter((k) => P[k][1] >= GROUND));
    let changed = true;
    while (changed) {
      changed = false;
      EDGES.forEach(([u, v], k) => { if (!alive[k]) return; if (reach.has(u) !== reach.has(v)) { reach.add(u); reach.add(v); changed = true; } });
    }
    const gone = [];
    EDGES.forEach(([u, v], k) => { if (alive[k] && !reach.has(u) && !reach.has(v)) { alive[k] = false; gone.push(k); } });
    return gone;
  }
  return {
    ...meta,
    players: { min: 2, max: 2 },
    setup: () => ({ alive: EDGES.map(() => true), turn: 0, result: null, last: null, fell: [] }),
    move(st, mv, p) {
      checkTurn(st, p);
      const e = mv && mv.e;
      if (!legal(st, p).includes(e)) fail(colored ? (p === 0 ? '빨간 선만 지울 수 있어요' : '파란 선만 지울 수 있어요') : '남아 있는 선을 골라 주세요');
      const n = clone(st);
      n.alive[e] = false;
      n.fell = prune(n.alive);
      n.last = { e, p };
      n.turn = 1 - p;
      if (!legal(n, n.turn).length) n.result = { winners: [p], reason: '상대가 지울 선이 없어요' };
      return n;
    },
    view(el, st, ctx) {
      const kids = [s('rect', { x: 0, y: GROUND, width: 310, height: 24, fill: '#d6b38a' }), s('line', { x1: 0, y1: GROUND, x2: 310, y2: GROUND, stroke: '#7c4a1e', 'stroke-width': 5 })];
      const mine = ctx.interactive ? new Set(legal(st, ctx.me)) : new Set();
      EDGES.forEach(([u, v, c], k) => {
        const [x1, y1] = P[u], [x2, y2] = P[v];
        if (!st.alive[k]) {
          if ((st.last && st.last.e === k) || st.fell.includes(k)) kids.push(s('line', { x1, y1, x2, y2, stroke: '#94a3b8', 'stroke-width': 3, 'stroke-dasharray': '3 5', class: 'fadeout' }));
          return;
        }
        kids.push(s('line', { x1, y1, x2, y2, stroke: colored ? COLORS[c] : '#16a34a', 'stroke-width': 7, 'stroke-linecap': 'round', class: mine.has(k) ? 'edgecan' : '' }));
        kids.push(s('line', { x1, y1, x2, y2, stroke: 'transparent', 'stroke-width': 22, class: 'hit' + (mine.has(k) ? ' can' : ''), onclick: () => ctx.send({ e: k }) }));
      });
      Object.values(P).forEach(([x, y]) => kids.push(s('circle', { cx: x, cy: y, r: 3.5, fill: '#334155', 'pointer-events': 'none' })));
      el.append(svgRoot(310, 294, kids));
    },
    status: (st) => `남은 선 ${st.alive.filter(Boolean).length}개` + (st.fell.length ? ` · 땅과 끊긴 선 ${st.fell.length}개가 함께 사라졌어요` : ''),
    seatLabel: colored ? undefined : () => '',
    demo,
  };
}
export const EDGE_ID = (u, v) => EDGES.findIndex((e) => (e[0] === u && e[1] === v) || (e[0] === v && e[1] === u));
