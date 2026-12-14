import { svgRoot, s, mark, COLORS, findLine, clone, fail, checkTurn } from '../ui.js';

const SYM = ['X', 'O'];
export default {
  id: 'tictactoe', name: '틱택토', en: 'Tic-Tac-Toe', category: '한 줄 만들기 게임',
  players: { min: 2, max: 2 },
  goal: '가로·세로·대각선으로 내 표시 3개를 한 줄로!',
  rules: [
    '두 사람이 교대로 빈칸에 X와 O를 표시합니다.',
    '가로, 세로, 대각선 중 하나에 자신의 표시 3개를 한 줄로 만들면 승리합니다.',
    '둘 다 한 줄을 만들지 못하면 무승부입니다.',
  ],
  controls: '빈칸을 누르면 내 표시가 놓입니다.',
  setup: () => ({ cells: Array(9).fill(null), turn: 0, result: null, last: null }),
  move(st, mv, p) {
    checkTurn(st, p);
    const i = mv && mv.i;
    if (!(i >= 0 && i < 9) || st.cells[i] !== null) fail('빈칸을 골라 주세요');
    const n = clone(st);
    n.cells[i] = p; n.last = i;
    const line = findLine(n.cells, 3, 3, 3, p);
    if (line) n.result = { winners: [p], line };
    else if (n.cells.every((c) => c !== null)) n.result = { winners: [], draw: true };
    else n.turn = 1 - p;
    return n;
  },
  view(el, st, ctx) {
    const S = 100, kids = [];
    for (let k = 1; k < 3; k++) kids.push(s('line', { x1: k * S, y1: 8, x2: k * S, y2: 292, class: 'gridline' }), s('line', { x1: 8, y1: k * S, x2: 292, y2: k * S, class: 'gridline' }));
    st.cells.forEach((v, i) => {
      const x = (i % 3) * S, y = Math.floor(i / 3) * S;
      const win = st.result && st.result.line && st.result.line.includes(i);
      kids.push(s('rect', { x, y, width: S, height: S, class: 'cell' + (v === null && ctx.interactive ? ' can' : '') + (win ? ' win' : ''), onclick: () => v === null && ctx.send({ i }) }));
      if (v !== null) kids.push(mark(SYM[v], x + 50, y + 50, S, COLORS[v], i === st.last ? 'pop' : ''));
    });
    el.append(svgRoot(300, 300, kids));
  },
  seatLabel: (seat) => SYM[seat],
  demo: [
    { cap: '두 사람이 번갈아 X와 O를 표시해요', p: 0, mv: { i: 4 } },
    { p: 1, mv: { i: 1 } },
    { p: 0, mv: { i: 0 } },
    { cap: '상대의 한 줄을 막아요', p: 1, mv: { i: 8 } },
    { cap: 'X가 두 곳을 동시에 노려요', p: 0, mv: { i: 6 } },
    { p: 1, mv: { i: 2 } },
    { cap: '세 개가 한 줄이 되면 승리!', p: 0, mv: { i: 3 } },
  ],
};
