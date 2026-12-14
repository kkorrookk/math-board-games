import { makeDomino } from './domino.js';
export default makeDomino({
  W: 6, H: 6, fixed: true,
  meta: {
    id: 'domineering', name: '도미니어링', en: 'Domineering', category: '당파 게임',
    goal: '마지막으로 도미노를 놓는 사람이 승리!',
    rules: [
      '두 사람이 교대로 빈칸 두 개를 차지하는 1×2 도미노를 놓습니다.',
      '빨강은 세로(2×1)로만, 파랑은 가로(1×2)로만 놓을 수 있습니다.',
      '자기 차례에 놓을 곳이 없으면 패배합니다. 즉, 마지막으로 놓는 사람이 승리합니다.',
    ],
    controls: '빈칸을 누르면 내 방향(세로 또는 가로)으로 도미노가 놓입니다.',
    demo: [
      { cap: '빨강은 세로로만 놓아요', p: 0, mv: { a: 14, b: 20 } },
      { cap: '파랑은 가로로만 놓아요', p: 1, mv: { a: 8, b: 9 } },
      { p: 0, mv: { a: 0, b: 6 } },
      { p: 1, mv: { a: 26, b: 27 } },
      { p: 0, mv: { a: 4, b: 10 } },
      { p: 1, mv: { a: 32, b: 33 } },
      { cap: '내 차례에 놓을 곳이 없으면 패배해요', p: 0, mv: { a: 23, b: 29 } },
    ],
  },
});
