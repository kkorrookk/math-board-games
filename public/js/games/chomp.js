import { svgRoot, s, clone, fail, checkTurn } from '../ui.js';

const W = 7, H = 5;
export default {
  id: 'chomp', name: '참프', en: 'Chomp', category: '님 게임과 그 변형 게임',
  players: { min: 2, max: 2 },
  goal: '독이 든 왼쪽 위 초콜릿을 먹는 사람이 진다!',
  rules: [
    '왼쪽 위 칸에 독이 든 초콜릿 바에서 시작합니다.',
    '교대로 초콜릿 한 칸을 고르면, 그 칸과 그 오른쪽·아래쪽에 있는 초콜릿을 모두 먹어 없앱니다.',
    '독이 든 초콜릿을 고르는 사람이 패배합니다.',
  ],
  controls: '먹을 칸을 누르세요. 손가락을 올리면 함께 사라질 부분이 표시됩니다.',
  setup: () => ({ alive: Array(W * H).fill(true), turn: 0, result: null, last: null, eaten: [] }),
  move(st, mv, p) {
    checkTurn(st, p);
    const { r, c } = mv || {};
    if (!(r >= 0 && r < H && c >= 0 && c < W) || !st.alive[r * W + c]) fail('남아 있는 칸을 골라 주세요');
    const n = clone(st);
    n.last = { r, c }; n.eaten = [];
    if (r === 0 && c === 0) { n.alive[0] = false; n.result = { winners: [1 - p], reason: '독 초콜릿을 먹었어요!' }; return n; }
    for (let rr = r; rr < H; rr++) for (let cc = c; cc < W; cc++) if (n.alive[rr * W + cc]) { n.alive[rr * W + cc] = false; n.eaten.push(rr * W + cc); }
    n.turn = 1 - p;
    return n;
  },
  view(el, st, ctx) {
    const C = 42, kids = [];
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const i = r * W + c, x = c * C, y = r * C;
      if (!st.alive[i]) {
        if (st.eaten.includes(i)) kids.push(s('rect', { x: x + 2, y: y + 2, width: C - 4, height: C - 4, rx: 5, class: 'eaten' }));
        continue;
      }
      kids.push(s('rect', { x: x + 2, y: y + 2, width: C - 4, height: C - 4, rx: 5, class: 'choco' + (ctx.interactive ? ' can' : ''), 'data-r': r, 'data-c': c,
        onpointerenter: (e) => { if (!ctx.interactive) return; e.target.ownerSVGElement.querySelectorAll('.choco').forEach((el) => el.classList.toggle('preview', +el.dataset.r >= r && +el.dataset.c >= c)); },
        onclick: () => ctx.send({ r, c }) }));
      kids.push(s('rect', { x: x + 9, y: y + 9, width: C - 18, height: C - 18, rx: 3, fill: 'none', stroke: '#0002', 'stroke-width': 2, 'pointer-events': 'none' }));
      if (i === 0) kids.push(s('text', { x: x + C / 2, y: y + C / 2 + 8, 'text-anchor': 'middle', 'font-size': 24, 'pointer-events': 'none' }, '☠️'));
    }
    el.append(svgRoot(W * C, H * C, kids));
  },
  status: (st) => `남은 초콜릿 ${st.alive.filter(Boolean).length}칸`,
  demo: [
    { cap: '한 칸을 고르면 그 칸과 오른쪽·아래가 모두 사라져요', p: 0, mv: { r: 2, c: 3 } },
    { p: 1, mv: { r: 0, c: 5 } },
    { p: 0, mv: { r: 3, c: 0 } },
    { p: 1, mv: { r: 1, c: 1 } },
    { p: 0, mv: { r: 0, c: 3 } },
    { p: 1, mv: { r: 2, c: 0 } },
    { p: 0, mv: { r: 0, c: 2 } },
    { p: 1, mv: { r: 1, c: 0 } },
    { p: 0, mv: { r: 0, c: 1 } },
    { cap: '독 초콜릿만 남으면… 먹는 사람이 패배!', p: 1, mv: { r: 0, c: 0 } },
  ],
};
