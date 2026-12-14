import { makeDomino } from './domino.js';
export default makeDomino({
  W: 6, H: 5, fixed: false,
  meta: {
    id: 'cram', name: '크램', en: 'Cram', category: '기타 수학 게임',
    goal: '마지막으로 도미노를 놓는 사람이 승리!',
    rules: [
      '두 사람이 교대로 빈칸 두 개를 차지하는 1×2 도미노를 놓습니다.',
      '가로로도, 세로로도 자유롭게 놓을 수 있습니다.',
      '자기 차례에 놓을 곳이 없으면 패배합니다. 즉, 마지막으로 놓는 사람이 승리합니다.',
    ],
    controls: '빈칸 하나를 누른 뒤, 이웃한 빈칸(초록)을 누르면 도미노가 놓입니다.',
    demo: [
      { cap: '가로든 세로든 두 칸을 차지해요', p: 0, mv: { a: 14, b: 15 } },
      { p: 1, mv: { a: 2, b: 8 } },
      { p: 0, mv: { a: 19, b: 25 } },
      { p: 1, mv: { a: 10, b: 11 } },
      { cap: '마지막 도미노를 놓는 사람이 승리!', p: 0, mv: { a: 0, b: 1 } },
    ],
  },
});
