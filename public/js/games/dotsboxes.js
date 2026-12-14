import { svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

const dotsFor = (n) => (n <= 2 ? 5 : 6);
export default {
  id: 'dotsboxes', name: '점과 상자', en: 'Dots and Boxes', category: '연결 게임',
  players: { min: 2, max: 4 },
  goal: '상자를 가장 많이 완성한 사람이 승리!',
  rules: [
    '교대로 이웃한 두 점 사이에 가로선 또는 세로선을 하나 긋습니다.',
    '네 변을 완성해 작은 상자를 만들면 1점을 얻고, 선을 한 번 더 긋습니다.',
    '선 하나로 상자 두 개를 동시에 얻어도 추가 기회는 한 번뿐입니다.',
    '더 이상 그을 선이 없으면 끝나고, 점수가 가장 많은 사람이 승리합니다.',
  ],
  controls: '두 점 사이(선이 들어갈 자리)를 누르면 선이 그어집니다.',
  setup(n) {
    const D = dotsFor(n);
    return { D, n, h: Array((D) * (D - 1)).fill(null), v: Array((D - 1) * D).fill(null), boxes: Array((D - 1) * (D - 1)).fill(null), score: Array(n).fill(0), turn: 0, result: null, last: null };
  },
  move(st, mv, p) {
    checkTurn(st, p);
    const { D } = st, { k, r, c } = mv || {};
    const arr = k === 'h' ? 'h' : k === 'v' ? 'v' : null;
    if (!arr) fail('선을 골라 주세요');
    const idx = k === 'h' ? (r >= 0 && r < D && c >= 0 && c < D - 1 ? r * (D - 1) + c : -1) : (r >= 0 && r < D - 1 && c >= 0 && c < D ? r * D + c : -1);
    if (idx < 0) fail('선을 골라 주세요');
    if (st[arr][idx] !== null) fail('이미 그어진 선입니다');
    const n = clone(st);
    n[arr][idx] = p; n.last = { k, r, c };
    const B = D - 1;
    const boxDone = (br, bc) => n.h[br * B + bc] !== null && n.h[(br + 1) * B + bc] !== null && n.v[br * D + bc] !== null && n.v[br * D + bc + 1] !== null;
    const cand = k === 'h' ? [[r - 1, c], [r, c]] : [[r, c - 1], [r, c]];
    let got = 0;
    for (const [br, bc] of cand) {
      if (br < 0 || bc < 0 || br >= B || bc >= B) continue;
      if (n.boxes[br * B + bc] === null && boxDone(br, bc)) { n.boxes[br * B + bc] = p; got++; }
    }
    n.score[p] += got;
    if (n.boxes.every((b) => b !== null)) {
      const best = Math.max(...n.score);
      const winners = n.score.map((v, i) => (v === best ? i : -1)).filter((i) => i >= 0);
      n.result = winners.length === n.n ? { winners: [], draw: true } : { winners };
    } else if (!got) n.turn = (p + 1) % n.n;
    return n;
  },
  view(el, st, ctx) {
    const { D } = st, B = D - 1, M = 22, G = (300 - 2 * M) / B, kids = [];
    const L = st.last;
    st.boxes.forEach((o, i) => {
      if (o === null) return;
      const br = Math.floor(i / B), bc = i % B;
      kids.push(s('rect', { x: M + bc * G + 3, y: M + br * G + 3, width: G - 6, height: G - 6, rx: 6, fill: COLORS[o], opacity: 0.55, class: 'pop' }));
    });
    const line = (k, r, c, x1, y1, x2, y2, owner) => {
      const isLast = L && L.k === k && L.r === r && L.c === c;
      if (owner !== null) kids.push(s('line', { x1, y1, x2, y2, stroke: isLast ? COLORS[owner] : '#334155', 'stroke-width': 6, 'stroke-linecap': 'round', class: isLast ? 'drawline' : '' }));
      else kids.push(s('line', { x1, y1, x2, y2, class: 'ghostline' + (ctx.interactive ? ' can' : '') }));
      if (owner === null) kids.push(s('rect', { x: Math.min(x1, x2) - (k === 'v' ? 12 : -4), y: Math.min(y1, y2) - (k === 'h' ? 12 : -4), width: k === 'h' ? G - 8 : 24, height: k === 'v' ? G - 8 : 24, class: 'hit', onclick: () => ctx.send({ k, r, c }) }));
    };
    for (let r = 0; r < D; r++) for (let c = 0; c < B; c++) line('h', r, c, M + c * G, M + r * G, M + (c + 1) * G, M + r * G, st.h[r * B + c]);
    for (let r = 0; r < B; r++) for (let c = 0; c < D; c++) line('v', r, c, M + c * G, M + r * G, M + c * G, M + (r + 1) * G, st.v[r * D + c]);
    for (let r = 0; r < D; r++) for (let c = 0; c < D; c++) kids.push(s('circle', { cx: M + c * G, cy: M + r * G, r: 5.5, fill: '#1e293b' }));
    el.append(svgRoot(300, 300, kids));
  },
  scores: (st) => st.score,
  demo: [
    { cap: '두 점 사이에 선을 하나씩 그어요', p: 0, mv: { k: 'h', r: 0, c: 0 } },
    { p: 1, mv: { k: 'v', r: 0, c: 0 } },
    { p: 0, mv: { k: 'h', r: 1, c: 1 } },
    { p: 1, mv: { k: 'v', r: 0, c: 2 } },
    { cap: '세 번째 변을 그으면 상대에게 기회를 줘요', p: 0, mv: { k: 'h', r: 1, c: 0 } },
    { cap: '네 번째 변을 그어 상자 완성! 1점 + 한 번 더', p: 1, mv: { k: 'v', r: 0, c: 1 } },
    { cap: '연달아 상자를 얻을 수도 있어요', p: 1, mv: { k: 'h', r: 0, c: 1 } },
  ],
};
