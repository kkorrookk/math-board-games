import { svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

const STORE = [6, 13];
const own = (p, i) => (p === 0 ? i >= 0 && i <= 5 : i >= 7 && i <= 12);
const sideEmpty = (pits, p) => [0, 1, 2, 3, 4, 5].every((k) => pits[p === 0 ? k : k + 7] === 0);

export default {
  id: 'mancala', name: '만칼라', en: 'Mancala', category: '기타 수학 게임',
  players: { min: 2, max: 2 },
  goal: '내 만칼라(창고)에 구슬을 더 많이 모으자!',
  rules: [
    '작은 바구니 12개에 구슬을 4개씩 넣고 시작합니다. 내 앞의 6개 바구니와 오른쪽 큰 바구니(만칼라)가 내 것입니다.',
    '내 바구니 하나를 고르면, 그 안의 구슬을 모두 꺼내 다음 바구니부터 시계 반대 방향으로 하나씩 넣습니다.',
    '내 만칼라에는 넣고, 상대의 만칼라는 건너뜁니다. 만칼라에 들어간 구슬은 다시 움직이지 않습니다.',
    '마지막 구슬이 내 만칼라에 들어가면 한 번 더 합니다. (프리턴)',
    '마지막 구슬이 비어 있던 내 바구니에 들어가면, 그 구슬과 마주 보는 상대 바구니의 구슬을 모두 내 만칼라로 가져옵니다. (잡기)',
    '한쪽의 작은 바구니가 모두 비면 끝나고, 만칼라와 자기 쪽 바구니의 구슬을 더해 많은 쪽이 승리합니다.',
  ],
  controls: '내 쪽(화면 아래) 바구니를 누르세요. 내 만칼라는 오른쪽입니다.',
  setup: () => ({ pits: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], turn: 0, result: null, last: null, note: '' }),
  move(st, mv, p) {
    checkTurn(st, p);
    const i = mv && mv.i;
    if (!own(p, i)) fail('내 쪽 바구니를 골라 주세요');
    if (!st.pits[i]) fail('빈 바구니는 고를 수 없어요');
    const n = clone(st);
    let seeds = n.pits[i], pos = i;
    n.pits[i] = 0;
    const path = [];
    while (seeds > 0) {
      pos = (pos + 1) % 14;
      if (pos === STORE[1 - p]) continue;
      n.pits[pos]++; seeds--; path.push(pos);
    }
    n.last = { i, path }; n.note = '';
    let again = false;
    if (pos === STORE[p]) { again = true; n.note = '프리턴! 한 번 더'; }
    else if (own(p, pos) && n.pits[pos] === 1) {
      const opp = 12 - pos;
      n.pits[STORE[p]] += 1 + n.pits[opp];
      n.note = `잡기! 구슬 ${1 + n.pits[opp]}개 획득`;
      n.pits[pos] = 0; n.pits[opp] = 0;
      n.last.capture = [pos, opp];
    }
    if (sideEmpty(n.pits, 0) || sideEmpty(n.pits, 1)) {
      for (let k = 0; k < 6; k++) { n.pits[6] += n.pits[k]; n.pits[k] = 0; n.pits[13] += n.pits[k + 7]; n.pits[k + 7] = 0; }
      const a = n.pits[6], b = n.pits[13];
      n.result = a === b ? { winners: [], draw: true } : { winners: [a > b ? 0 : 1] };
      return n;
    }
    if (!again) n.turn = 1 - p;
    return n;
  },
  view(el, st, ctx) {
    const me = ctx.me === 1 ? 1 : 0, opp = 1 - me;
    const bottom = [0, 1, 2, 3, 4, 5].map((k) => (me === 0 ? k : k + 7));
    const top = bottom.map((i) => 12 - i); // 마주 보는 칸이 위아래로 맞도록
    const P = 46, ox = 62, kids = [s('rect', { x: 0, y: 0, width: 400, height: 190, rx: 40, class: 'mancalabg' })];
    const changed = new Set(st.last ? st.last.path : []);
    const pit = (i, cx, cy, r, isStore, above) => {
      const cnt = st.pits[i], mine = own(ctx.me, i) && ctx.interactive && cnt > 0;
      const owner = isStore ? (i === 6 ? 0 : 1) : (i <= 5 ? 0 : 1);
      const g = [];
      g.push(isStore ? s('rect', { x: cx - 24, y: cy - r, width: 48, height: r * 2, rx: 24, class: 'pit', stroke: COLORS[owner] })
        : s('circle', { cx, cy, r, class: 'pit' + (mine ? ' can' : '') + (st.last && st.last.i === i ? ' src' : ''), stroke: COLORS[owner], onclick: () => mine && ctx.send({ i }) }));
      const shown = Math.min(cnt, 12);
      for (let k = 0; k < shown; k++) {
        const a = k * 2.4, rr = isStore ? 0 : 4 + 2.2 * Math.sqrt(k);
        const sx = cx + (isStore ? ((k % 3) - 1) * 11 : rr * Math.cos(a)), sy = cy + (isStore ? (Math.floor(k / 3) - 1.5) * 11 : rr * Math.sin(a));
        g.push(s('circle', { cx: sx, cy: sy, r: 4.6, class: 'seed', fill: ['#60a5fa', '#f472b6', '#34d399', '#fbbf24'][k % 4], 'pointer-events': 'none' }));
      }
      g.push(s('text', { x: cx, y: isStore ? cy + r - 10 : above ? cy - r - 6 : cy + r + 15, class: 'count' + (changed.has(i) ? ' bump' : '') + (isStore ? ' storecount' : ''), 'text-anchor': 'middle', 'pointer-events': 'none' }, String(cnt)));
      kids.push(...g);
    };
    top.forEach((i, k) => pit(i, ox + 16 + k * P, 62, 19, false, true));
    bottom.forEach((i, k) => pit(i, ox + 16 + k * P, 122, 19, false));
    pit(STORE[opp], 36, 95, 62, true);
    pit(STORE[me], 364, 95, 62, true);
    el.append(svgRoot(400, 190, kids));
  },
  status: (st) => st.note || '',
  scores: (st) => [st.pits[6], st.pits[13]],
  demo: [
    { cap: '구슬을 하나씩 나눠 넣어요. 마지막이 내 만칼라면 한 번 더!', p: 0, mv: { i: 2 } },
    { cap: '시계 반대 방향으로 계속 넣어요', p: 0, mv: { i: 3 } },
    { p: 1, mv: { i: 12 } },
    { cap: '빈 내 바구니에서 끝나면 마주 보는 구슬을 잡아요!', p: 0, mv: { i: 2 } },
  ],
};
