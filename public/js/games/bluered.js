import { makeHackenbush, EDGE_ID } from './hackenkit.js';
export default makeHackenbush({
  colored: true,
  meta: {
    id: 'bluered', name: '블루-레드 하켄부시', en: 'Blue-Red Hackenbush', category: '당파 게임',
    goal: '내 색 선을 지우며 마지막까지 버티자!',
    rules: [
      '땅에서 시작하는 빨간 선과 파란 선으로 된 그림으로 시작합니다.',
      '빨강은 빨간 선만, 파랑은 파란 선만 하나씩 번갈아 지웁니다.',
      '선을 지웠을 때 땅과 이어져 있지 않게 된 부분은 색과 상관없이 모두 함께 사라집니다.',
      '마지막으로 선을 지우는 사람이 승리합니다. (내 차례에 지울 내 색 선이 없으면 패배)',
    ],
    controls: '내 색깔 선을 누르면 지워집니다.',
  },
  demo: [
    { cap: '빨강은 빨간 선만 지워요', p: 0, mv: { e: EDGE_ID('l', 'p') } },
    { cap: '파랑은 파란 선만 지워요', p: 1, mv: { e: EDGE_ID('l', 'q') } },
    { cap: '땅과 끊기면 상대 선도 함께 사라져요!', p: 0, mv: { e: EDGE_ID('c', 'd') } },
    { p: 1, mv: { e: EDGE_ID('j', 'k') } },
  ],
});
