import { makePlaceMove } from './placemove.js';

export default makePlaceMove({
  N: 3, pieces: 3, winLen: 3, repetitionDraw: true,
  meta: {
    id: 'picaria', name: '피카리아', en: 'Picaria', category: '한 줄 만들기 게임',
    goal: '내 말 3개를 한 줄로 세우자!',
    rules: [
      '각자 말 3개를 갖고, 교대로 9개의 교차점 중 빈 곳에 하나씩 놓습니다.',
      '3개를 모두 놓기 전에는 말을 움직일 수 없습니다.',
      '모두 놓은 뒤에는 교대로 내 말 하나를 선을 따라 한 칸 옮깁니다. 다른 말을 뛰어넘을 수 없습니다.',
      '차례를 넘길 수 없습니다. (움직일 수 없으면 패배)',
      '같은 배치가 세 번 반복되면 무승부입니다.',
      '한 줄에 내 말 3개를 연속으로 놓으면 승리합니다.',
    ],
    controls: '놓기 단계: 빈 점을 누르세요. 이동 단계: 내 말을 누른 뒤 초록 점을 누르세요.',
    demo: [
      { cap: '먼저 말 3개를 번갈아 놓아요', p: 0, mv: { to: 4 } },
      { p: 1, mv: { to: 0 } },
      { p: 0, mv: { to: 2 } },
      { cap: '상대의 줄을 막아요', p: 1, mv: { to: 6 } },
      { p: 0, mv: { to: 3 } },
      { p: 1, mv: { to: 5 } },
      { cap: '다 놓으면 선을 따라 한 칸씩 이동!', p: 0, mv: { from: 2, to: 1 } },
      { p: 1, mv: { from: 5, to: 8 } },
      { cap: '한 줄에 3개면 승리!', p: 0, mv: { from: 3, to: 7 } },
    ],
  },
});
