import { makePlaceMove } from './placemove.js';

export default makePlaceMove({
  N: 5, pieces: 4, winLen: 4, square: true,
  meta: {
    id: 'teeko', name: '티코', en: 'Teeko', category: '한 줄 만들기 게임',
    goal: '말 4개로 한 줄 또는 작은 정사각형을 만들자!',
    rules: [
      '각자 말 4개를 갖고, 교대로 25개의 교차점 중 빈 곳에 하나씩 놓습니다.',
      '4개를 모두 놓기 전에는 말을 움직일 수 없습니다.',
      '모두 놓은 뒤에는 교대로 내 말 하나를 선을 따라 이웃한 빈 점으로 한 칸 옮깁니다.',
      '가로·세로·대각선으로 4개를 연속해서 놓거나, 4개가 서로 이웃한 정사각형을 만들면 승리합니다.',
    ],
    controls: '놓기 단계: 빈 점을 누르세요. 이동 단계: 내 말을 누른 뒤 초록 점을 누르세요.',
    demo: [
      { cap: '먼저 말 4개를 번갈아 놓아요', p: 0, mv: { to: 12 } },
      { p: 1, mv: { to: 6 } },
      { p: 0, mv: { to: 13 } },
      { p: 1, mv: { to: 14 } },
      { p: 0, mv: { to: 7 } },
      { p: 1, mv: { to: 18 } },
      { p: 0, mv: { to: 3 } },
      { p: 1, mv: { to: 0 } },
      { cap: '다 놓으면 선을 따라 한 칸씩 이동해요. 정사각형도 승리!', p: 0, mv: { from: 3, to: 8 } },
    ],
  },
});
