import { h, die, COLORS, clone, fail, checkTurn } from '../ui.js';

const GOAL = 100;
export default {
  icon: '🐷', id: 'pig', name: '피그', en: 'Pig', category: '주사위 게임',
  players: { min: 2, max: 6 },
  goal: `주사위로 먼저 ${GOAL}점을 모으자! 단, 1이 나오면 꽝`,
  rules: [
    '자기 차례에 원하는 만큼 주사위를 계속 던질 수 있습니다.',
    '나온 눈은 이번 차례 점수에 더해집니다.',
    '언제든 멈추면 이번 차례 점수가 내 총점에 저금됩니다.',
    '1이 나오면 이번 차례에 모은 점수가 모두 사라지고 다음 사람 차례가 됩니다.',
    `먼저 ${GOAL}점을 얻은 사람이 승리합니다.`,
  ],
  controls: '"던지기"로 주사위를 굴리고, "멈추기"로 점수를 저금하세요.',
  setup: (n) => ({ n, score: Array(n).fill(0), turnTotal: 0, roll: null, rollId: 0, bust: false, turn: 0, result: null, log: [] }),
  move(st, mv, p, { roll }) {
    checkTurn(st, p);
    const n = clone(st);
    if (mv && mv.a === 'roll') {
      const d = roll();
      n.roll = d; n.rollId++; n.bust = d === 1;
      if (d === 1) { n.log = [`${p}:1`]; n.turnTotal = 0; n.turn = (p + 1) % n.n; n.bustBy = p; }
      else { n.turnTotal += d; n.bustBy = null; }
    } else if (mv && mv.a === 'hold') {
      if (!n.turnTotal) fail('먼저 주사위를 던져 주세요');
      n.score[p] += n.turnTotal; n.turnTotal = 0; n.bust = false; n.roll = null; n.bustBy = null;
      if (n.score[p] >= GOAL) n.result = { winners: [p] };
      else n.turn = (p + 1) % n.n;
    } else fail('알 수 없는 동작');
    return n;
  },
  view(el, st, ctx) {
    const fresh = ctx.ui.rollId !== st.rollId; ctx.ui.rollId = st.rollId;
    const box = h('div', { class: 'dicezone' }, [
      st.roll ? die(st.roll, { size: 96, rolling: fresh }) : h('div', { class: 'dieplaceholder' }, '🎲'),
      h('div', { class: 'turntotal' + (st.bust ? ' bust' : '') }, st.bust ? `1이 나왔어요! ${ctx.names[st.bustBy] ?? ''} 이번 차례 점수 0점` : `이번 차례 점수: ${st.turnTotal}점`),
    ]);
    const bars = h('div', { class: 'bars' }, st.score.map((v, i) => h('div', { class: 'barrow' + (i === st.turn ? ' on' : '') }, [
      h('span', { class: 'barname' }, ctx.names[i]),
      h('div', { class: 'bar' }, [h('div', { class: 'barfill', style: { width: Math.min(100, (v / GOAL) * 100) + '%', background: COLORS[i] } }),
        i === st.turn && st.turnTotal ? h('div', { class: 'barfill ghost', style: { left: Math.min(100, (v / GOAL) * 100) + '%', width: Math.min(100, (st.turnTotal / GOAL) * 100) + '%', background: COLORS[i] } }) : null]),
      h('b', {}, String(v)),
    ])));
    el.append(box, bars);
    if (ctx.interactive) el.append(h('div', { class: 'actions' }, [
      h('button', { class: 'btn big', onclick: () => ctx.send({ a: 'roll' }) }, '🎲 던지기'),
      h('button', { class: 'btn big secondary', disabled: !st.turnTotal, onclick: () => ctx.send({ a: 'hold' }) }, `✋ 멈추기 (+${st.turnTotal})`),
    ]));
  },
  scores: (st) => st.score,
  demo: [
    { cap: '주사위를 던지면 나온 눈만큼 점수가 쌓여요', p: 0, mv: { a: 'roll' }, dice: [5] },
    { cap: '더 던질까, 멈출까?', p: 0, mv: { a: 'roll' }, dice: [4] },
    { cap: '멈추면 점수를 저금해요', p: 0, mv: { a: 'hold' } },
    { p: 1, mv: { a: 'roll' }, dice: [6] },
    { p: 1, mv: { a: 'roll' }, dice: [3] },
    { cap: '1이 나오면 이번 차례 점수는 모두 사라져요!', p: 1, mv: { a: 'roll' }, dice: [1] },
  ],
};
