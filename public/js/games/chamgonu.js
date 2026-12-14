import { makeMorris } from './morriskit.js';

export default makeMorris({
  diagonals: true, PIECES: 12, markers: true, flying: false,
  meta: {
    id: 'chamgonu', name: '참고누', en: 'Cham Gonu', category: '섬멸 게임', players: { min: 2, max: 2 },
    goal: '세 개를 한 줄로 만들어("고누!") 상대 말을 2개 이하로!',
    rules: [
      '각자 말 12개를 갖고, 교대로 교차점 중 한 곳에 놓습니다.',
      '놓다가 내 말 3개가 가로·세로·대각선으로 한 줄이 되면 "고누!" 상대 말 하나를 제거하고, 그 자리에 표식(✖)을 놓아 아무도 못 놓게 합니다.',
      '모든 말을 다 놓으면 표식을 모두 없애고, 교대로 내 말 하나를 선을 따라 이웃한 빈 점으로 옮깁니다. 이때도 한 줄이 되면 상대 말 하나를 제거합니다.',
      '상대 말이 2개 이하가 되면 승리합니다. (상대가 움직일 수 없어도 승리)',
    ],
    controls: '놓기: 빈 점을 누르세요. 이동: 내 말 → 초록 점. 한 줄을 만들면 제거할 상대 말을 누르세요.',
  },
  demo: [
    { cap: '번갈아 말을 놓아요. 대각선 줄도 있어요', p: 0, mv: { to: 0 } },
    { p: 1, mv: { to: 1 } },
    { p: 0, mv: { to: 8 } },
    { p: 1, mv: { to: 9 } },
    { cap: '세 개가 한 줄이면 "고누!" 상대 말 제거', p: 0, mv: { to: 16 } },
    { cap: '제거한 자리에는 ✖ 표식을 놓아요', p: 0, mv: { at: 9 } },
  ],
});
