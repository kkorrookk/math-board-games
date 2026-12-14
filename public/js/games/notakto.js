import { svgRoot, s, mark, findLine, clone, fail, checkTurn } from '../ui.js';

export default {
  id: 'notakto', name: '노탁토', en: 'Notakto', category: '한 줄 만들기 게임',
  players: { min: 2, max: 2 },
  goal: '마지막 판에 X 세 줄을 만드는 사람이 진다!',
  rules: [
    '게임판 3개를 놓고, 두 사람이 교대로 아무 판의 빈칸에 X를 표시합니다. (둘 다 X만 씁니다)',
    '한 판에서 X 3개가 가로·세로·대각선으로 한 줄이 되면 그 판은 더 이상 쓸 수 없습니다.',
    '마지막으로 남은 판에서 X 3개를 한 줄로 만든 사람이 패배합니다.',
  ],
  controls: '살아 있는 판의 빈칸을 누르세요. 회색 판은 끝난 판입니다.',
  setup: () => ({ boards: [0, 1, 2].map(() => Array(9).fill(0)), dead: [null, null, null], turn: 0, result: null, last: null }),
  move(st, mv, p) {
    checkTurn(st, p);
    const { b, i } = mv || {};
    if (!(b >= 0 && b < 3 && i >= 0 && i < 9)) fail('칸을 골라 주세요');
    if (st.dead[b]) fail('이미 끝난 판입니다');
    if (st.boards[b][i]) fail('빈칸을 골라 주세요');
    const n = clone(st);
    n.boards[b][i] = 1; n.last = { b, i };
    const line = findLine(n.boards[b], 3, 3, 3, 1);
    if (line) n.dead[b] = line;
    if (n.dead.every(Boolean)) n.result = { winners: [1 - p], reason: '마지막 판에 줄을 만들었어요' };
    else n.turn = 1 - p;
    return n;
  },
  view(el, st, ctx) {
    const C = 32, B = C * 3, G = 14, kids = [];
    st.boards.forEach((cells, b) => {
      const ox = b * (B + G);
      const dead = st.dead[b];
      kids.push(s('rect', { x: ox, y: 0, width: B, height: B, rx: 6, class: 'subboard' + (dead ? ' dead' : '') }));
      for (let k = 1; k < 3; k++) kids.push(s('line', { x1: ox + k * C, y1: 4, x2: ox + k * C, y2: B - 4, class: 'gridline thin' }), s('line', { x1: ox + 4, y1: k * C, x2: ox + B - 4, y2: k * C, class: 'gridline thin' }));
      cells.forEach((v, i) => {
        const x = ox + (i % 3) * C, y = Math.floor(i / 3) * C;
        kids.push(s('rect', { x, y, width: C, height: C, class: 'cell' + (!v && !dead && ctx.interactive ? ' can' : '') + (dead && dead.includes(i) ? ' win' : ''), onclick: () => !v && !dead && ctx.send({ b, i }) }));
        if (v) kids.push(mark('X', x + C / 2, y + C / 2, C, dead ? '#888' : '#333', st.last && st.last.b === b && st.last.i === i ? 'pop' : ''));
      });
    });
    el.append(svgRoot(3 * B + 2 * G, B, kids));
  },
  status: (st) => `남은 판 ${st.dead.filter((d) => !d).length}개`,
  demo: [
    { cap: '판이 3개! 둘 다 X만 표시해요', p: 0, mv: { b: 0, i: 0 } },
    { p: 1, mv: { b: 0, i: 1 } },
    { cap: '한 판에 X 세 줄이 생기면 그 판은 끝', p: 0, mv: { b: 0, i: 2 } },
    { p: 1, mv: { b: 1, i: 4 } },
    { p: 0, mv: { b: 1, i: 0 } },
    { p: 1, mv: { b: 1, i: 8 } },
    { p: 0, mv: { b: 2, i: 4 } },
    { p: 1, mv: { b: 2, i: 0 } },
    { p: 0, mv: { b: 2, i: 5 } },
    { cap: '마지막 판에서 줄을 만들면 패배!', p: 1, mv: { b: 2, i: 3 } },
  ],
};
