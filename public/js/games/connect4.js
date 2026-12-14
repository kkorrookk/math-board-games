import { svgRoot, s, COLORS, findLine, clone, fail, checkTurn } from '../ui.js';

const W = 7, H = 6;
export default {
  id: 'connect4', name: '커넥트 포', en: 'Connect Four', category: '한 줄 만들기 게임',
  players: { min: 2, max: 2 },
  goal: '내 말 4개를 가로·세로·대각선 한 줄로!',
  rules: [
    '두 사람이 교대로 자신의 말을 하나씩 놓습니다.',
    '말은 아래쪽 칸이 모두 채워진 칸에만 놓을 수 있습니다. (아래부터 쌓여요)',
    '가로, 세로, 대각선 중 한 곳에 자신의 말 4개를 한 줄로 만들면 승리합니다.',
    '판이 다 찰 때까지 아무도 못 만들면 무승부입니다.',
  ],
  controls: '말을 넣을 세로줄 아무 곳이나 누르면 맨 아래 빈칸으로 떨어집니다.',
  setup: () => ({ cells: Array(W * H).fill(null), turn: 0, result: null, last: null }),
  move(st, mv, p) {
    checkTurn(st, p);
    const c = mv && mv.c;
    if (!(c >= 0 && c < W)) fail('줄을 골라 주세요');
    let r = H - 1;
    while (r >= 0 && st.cells[r * W + c] !== null) r--;
    if (r < 0) fail('그 줄은 꽉 찼습니다');
    const n = clone(st);
    n.cells[r * W + c] = p; n.last = r * W + c;
    const line = findLine(n.cells, W, H, 4, p);
    if (line) n.result = { winners: [p], line };
    else if (n.cells.every((v) => v !== null)) n.result = { winners: [], draw: true };
    else n.turn = 1 - p;
    return n;
  },
  view(el, st, ctx) {
    const C = 44, kids = [s('rect', { x: 0, y: 0, width: W * C, height: H * C, rx: 12, fill: '#2563eb' })];
    st.cells.forEach((v, i) => {
      const r = Math.floor(i / W), c = i % W, cx = c * C + C / 2, cy = r * C + C / 2;
      const win = st.result && st.result.line && st.result.line.includes(i);
      if (v === null) kids.push(s('circle', { cx, cy, r: C * 0.38, fill: '#f8fafc' }));
      else {
        const piece = s('circle', { cx, cy, r: C * 0.38, fill: COLORS[v], stroke: win ? '#fff' : '#0003', 'stroke-width': win ? 4 : 2, class: i === st.last ? 'drop' : '' });
        if (i === st.last) piece.style.setProperty('--dy', `${-(r + 1) * C}px`);
        kids.push(piece);
      }
    });
    for (let c = 0; c < W; c++) kids.push(s('rect', { x: c * C, y: 0, width: C, height: H * C, class: 'col' + (ctx.interactive && st.cells[c] === null ? ' can' : ''), onclick: () => ctx.send({ c }) }));
    el.append(svgRoot(W * C, H * C, kids));
  },
  demo: [
    { cap: '말은 아래부터 차곡차곡 쌓여요', p: 0, mv: { c: 3 } },
    { p: 1, mv: { c: 3 } },
    { p: 0, mv: { c: 4 } },
    { p: 1, mv: { c: 4 } },
    { cap: '양쪽이 열린 3개는 막기 어려워요', p: 0, mv: { c: 2 } },
    { p: 1, mv: { c: 5 } },
    { cap: '4개가 한 줄이면 승리!', p: 0, mv: { c: 1 } },
  ],
};
