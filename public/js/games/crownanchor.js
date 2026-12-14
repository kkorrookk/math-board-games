import { h, COLORS, clone, fail, checkTurn } from '../ui.js';

const SYM = ['♠', '♥', '⚓', '👑', '♣', '♦'];
const SYM_NAME = ['스페이드', '하트', '닻', '왕관', '클로버', '다이아'];
const START = 20, ROUNDS_EACH = 2;
const challengers = (st) => Array.from({ length: st.n }, (_, i) => i).filter((i) => i !== st.banker);

export default {
  icon: '👑', id: 'crownanchor', name: '왕관과 닻', en: 'Crown and Anchor', category: '주사위 게임',
  players: { min: 2, max: 6 },
  goal: '뱅커와 1:1 승부! 칩을 가장 많이 모으자',
  rules: [
    '한 명은 뱅커, 나머지는 도전자가 됩니다. 뱅커는 한 판마다 돌아가며 맡습니다.',
    '도전자는 6개 그림(스페이드, 하트, 닻, 왕관, 클로버, 다이아) 중 하나에 칩을 겁니다. (1~3개)',
    '모두 걸면 뱅커가 그림 주사위 3개를 굴립니다.',
    '내가 건 그림이 1개 나오면 건 만큼, 2개면 2배, 3개면 3배를 뱅커에게서 받습니다. 하나도 안 나오면 건 칩을 뱅커에게 줍니다.',
    `모두가 ${ROUNDS_EACH}번씩 뱅커를 맡으면 끝나고, 칩이 가장 많은 사람이 승리합니다. (처음 칩 ${START}개)`,
  ],
  controls: '도전자: 그림과 칩 개수를 고르고 "걸기". 뱅커: 모두 건 뒤 "주사위 굴리기".',
  setup: (n) => {
    const st = { n, chips: Array(n).fill(START), banker: 0, round: 0, bets: {}, dice: null, rollId: 0, log: '', result: null };
    st.turn = challengers(st)[0];
    return st;
  },
  move(st, mv, p, { roll }) {
    checkTurn(st, p);
    const n = clone(st);
    if (p !== st.banker) {
      const { sym, amt } = mv || {};
      if (!(sym >= 0 && sym < 6)) fail('그림을 골라 주세요');
      if (![1, 2, 3].includes(amt)) fail('칩은 1~3개');
      n.bets[p] = { sym, amt };
      const ch = challengers(n), next = ch.find((i) => !n.bets[i]);
      n.turn = next ?? n.banker;
      n.dice = null; n.log = '';
      return n;
    }
    if (!mv || mv.a !== 'roll') fail('주사위를 굴려 주세요');
    n.dice = [0, 1, 2].map(() => roll() - 1); n.rollId++;
    const lines = [];
    for (const i of challengers(n)) {
      const { sym, amt } = n.bets[i], k = n.dice.filter((d) => d === sym).length;
      const delta = k ? amt * k : -amt;
      n.chips[i] += delta; n.chips[n.banker] -= delta;
      lines.push({ i, sym, delta });
    }
    n.log = lines; n.lastBets = n.bets; n.bets = {};
    n.round++;
    if (n.round >= n.n * ROUNDS_EACH) {
      const best = Math.max(...n.chips), winners = n.chips.map((v, i) => (v === best ? i : -1)).filter((i) => i >= 0);
      n.result = winners.length === n.n ? { winners: [], draw: true } : { winners };
      return n;
    }
    n.banker = n.round % n.n;
    n.turn = challengers(n)[0];
    return n;
  },
  view(el, st, ctx) {
    const ui = ctx.ui; ui.amt = ui.amt || 1;
    const fresh = ui.rollId !== st.rollId; ui.rollId = st.rollId;
    const me = ctx.me, my = ctx.interactive;
    const lastBets = st.dice ? st.lastBets || {} : st.bets;
    el.append(h('div', { class: 'cagrid' }, SYM.map((sy, k) => {
      const betters = Object.entries(lastBets).filter(([, b]) => b.sym === k).map(([i, b]) => h('span', { class: 'chipbadge', style: { background: COLORS[i] } }, String(b.amt)));
      const hit = st.dice && st.dice.includes(k);
      return h('button', { class: 'casym' + (ui.sym === k ? ' on' : '') + (hit ? ' hit' : '') + (k === 1 || k === 5 || k === 3 ? ' red' : ''), disabled: !(my && me !== st.banker), onclick: () => { ui.sym = k; ctx.rerender(); } }, [h('span', { class: 'big' }, sy), h('small', {}, SYM_NAME[k]), h('div', { class: 'badges' }, betters)]);
    })));
    if (st.dice) el.append(h('div', { class: 'dicerow' + (fresh ? ' rolling' : '') }, st.dice.map((d) => h('div', { class: 'cadie' + (fresh ? ' rollin' : '') }, SYM[d]))));
    if (Array.isArray(st.log) && st.log.length) el.append(h('div', { class: 'calog' }, st.log.map(({ i, sym, delta }) => h('div', {}, `${ctx.names[i]}: ${SYM[sym]} → ${delta > 0 ? '+' + delta : delta}`))));
    el.append(h('div', { class: 'bars' }, st.chips.map((v, i) => h('div', { class: 'barrow' + (i === st.turn ? ' on' : '') }, [h('span', { class: 'barname' }, (i === st.banker ? '🏦 ' : '') + ctx.names[i]), h('div', { class: 'bar' }, [h('div', { class: 'barfill', style: { width: Math.max(0, Math.min(100, (v / (START * 2)) * 100)) + '%', background: COLORS[i] } })]), h('b', {}, String(v))]))));
    if (my && me !== st.banker) el.append(h('div', { class: 'actions' }, [
      ...[1, 2, 3].map((a) => h('button', { class: 'btn' + (ui.amt === a ? '' : ' secondary'), onclick: () => { ui.amt = a; ctx.rerender(); } }, `칩 ${a}`)),
      h('button', { class: 'btn', disabled: ui.sym == null, onclick: () => ctx.send({ sym: ui.sym, amt: ui.amt }) }, '걸기'),
    ]));
    if (my && me === st.banker) el.append(h('div', { class: 'actions' }, [h('button', { class: 'btn big', onclick: () => ctx.send({ a: 'roll' }) }, '🎲 주사위 굴리기')]));
  },
  scores: (st) => st.chips,
  seatLabel: () => '',
  status: (st, ctx) => `${Math.floor(st.round / st.n) + 1}바퀴 · 뱅커: ${ctx ? ctx.names[st.banker] : ''}` + (st.turn === st.banker ? ' · 주사위를 굴릴 차례' : ' · 칩을 걸 차례'),
  demo: [
    { cap: '도전자는 그림 하나에 칩을 걸어요', p: 1, mv: { sym: 3, amt: 2 } },
    { cap: '뱅커가 주사위 3개를 굴려요. 왕관 2개 → 2배!', p: 0, mv: { a: 'roll' }, dice: [4, 4, 1] },
  ],
};
