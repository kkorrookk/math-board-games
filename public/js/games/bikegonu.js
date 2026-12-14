import { makeCircuitGame } from './circuit.js';
export default makeCircuitGame({
  N: 4, loops: [1], diagStep: false, loopMove: true, G: 62,
  setupCells: () => [1, 1, null, null, 1, 1, null, null, null, null, 0, 0, null, null, 0, 0],
  meta: {
    id: 'bikegonu', name: '자전거고누', en: 'Jajeongeo Gonu', category: '섬멸 게임', players: { min: 2, max: 2 },
    goal: '고리를 따라 돌아 상대 말을 모두 잡자!',
    rules: [
      '각자 말 4개를 놓고 시작합니다.',
      '자기 차례에 말 하나를 상하좌우로 이웃한 빈 점으로 옮깁니다. 대각선으로는 못 갑니다.',
      '고리선이 가로·세로선과 만나는 점에서는 고리를 따라 이동할 수 있습니다. 원하는 곳에서 멈출 수 있고, 가다가 내 말을 만나면 더 갈 수 없습니다.',
      '상대 말을 잡을 때는 내 말과 상대 말이 같은 고리선 위에 있어야 하고, 적어도 하나의 고리를 돈 뒤 잡을 수 있습니다.',
      '상대 말을 모두 잡으면 승리합니다.',
    ],
    controls: '내 말을 누르면 갈 수 있는 곳과 잡을 수 있는 상대 말이 초록으로 표시됩니다.',
  },
  demo: [
    { cap: '고리를 한 바퀴 돌아 상대 말을 잡을 수 있어요!', p: 0, mv: { from: 10, to: 5 } },
    { p: 1, mv: { from: 4, to: 8 } },
    { cap: '상하좌우로 한 칸씩 움직일 수도 있어요', p: 0, mv: { from: 11, to: 7 } },
  ],
});
