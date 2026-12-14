import { makeCircuitGame } from './circuit.js';
export default makeCircuitGame({
  N: 6, loops: [1, 2], diagStep: true, loopMove: false, G: 38,
  setupCells: () => Array.from({ length: 36 }, (_, i) => (i < 12 ? 1 : i >= 24 ? 0 : null)),
  meta: {
    id: 'surakarta', name: '수라카르타', en: 'Surakarta', category: '섬멸 게임', players: { min: 2, max: 2 },
    goal: '고리를 따라 돌아 상대 말을 모두 잡자!',
    rules: [
      '각자 말 12개를 두 줄로 놓고 시작합니다.',
      '자기 차례에 말 하나를 상하좌우·대각선으로 이웃한 빈 점으로 한 칸 옮깁니다.',
      '상대 말은 고리를 따라 돌아서만 잡을 수 있습니다. 선을 따라 가다가 모서리의 고리를 적어도 한 번 돌고, 가는 길에 다른 말이 없이 상대 말에 닿으면 그 말을 잡고 그 자리에 섭니다.',
      '같은 색 선(안쪽 고리 / 바깥쪽 고리)끼리 이어져 있습니다.',
      '상대 말을 모두 잡으면 승리합니다. (60수 동안 아무도 못 잡으면 말이 많은 쪽 승리)',
    ],
    controls: '내 말을 누르면 갈 수 있는 곳과 잡을 수 있는 상대 말이 초록으로 표시됩니다.',
  },
  demo: [
    { cap: '이웃한 빈 점으로 한 칸 (대각선도 OK)', p: 0, mv: { from: 24, to: 18 } },
    { p: 1, mv: { from: 6, to: 12 } },
    { p: 0, mv: { from: 18, to: 13 } },
    { p: 1, mv: { from: 0, to: 6 } },
    { cap: '초록 고리를 돌아 길이 비어 있으면 상대 말을 잡아요!', p: 0, mv: { from: 13, to: 3 } },
  ],
});
