import { makeHackenbush, EDGE_ID } from './hackenkit.js';
export default makeHackenbush({
  colored: false,
  meta: {
    id: 'hackenbush', name: '하켄부시', en: 'Hackenbush', category: '님 게임과 그 변형 게임',
    goal: '마지막으로 선을 지우는 사람이 승리!',
    rules: [
      '땅(아래 갈색 선)에서 시작하는 점과 선으로 된 그림으로 시작합니다.',
      '두 사람이 번갈아 그림의 선(모서리) 하나를 골라 지웁니다.',
      '선을 지웠을 때 땅과 이어져 있지 않게 된 부분은 모두 함께 사라집니다.',
      '마지막으로 선을 지우는 사람이 승리합니다. (지울 선이 없으면 패배)',
    ],
    controls: '지우고 싶은 선을 누르세요.',
  },
  demo: [
    { cap: '선 하나를 지워요', p: 0, mv: { e: EDGE_ID('l', 'q') } },
    { cap: '땅과 끊긴 부분은 통째로 사라져요!', p: 1, mv: { e: EDGE_ID('c', 'd') } },
    { p: 0, mv: { e: EDGE_ID('x', 'y') } },
    { cap: '나무 밑동을 자르면 나무 전체가 쓰러져요', p: 1, mv: { e: EDGE_ID('j', 'k') } },
  ],
});
