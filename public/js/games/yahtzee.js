import { h, die, COLORS, clone, fail, checkTurn } from '../ui.js';

const CATS = [
  ['ones', 'Aces (1)', '1눈의 합'], ['twos', 'Twos (2)', '2눈의 합'], ['threes', 'Threes (3)', '3눈의 합'],
  ['fours', 'Fours (4)', '4눈의 합'], ['fives', 'Fives (5)', '5눈의 합'], ['sixes', 'Sixes (6)', '6눈의 합'],
  ['three', '3 of a Kind', '같은 눈 3개 이상: 모든 눈의 합'], ['four', '4 of a Kind', '같은 눈 4개 이상: 모든 눈의 합'],
  ['full', 'Full House', '3개+2개: 25점'], ['small', 'Small Straight', '연속 4개: 30점'], ['large', 'Large Straight', '연속 5개: 40점'],
  ['yahtzee', 'Yahtzee', '5개 모두 같음: 50점'], ['chance', 'Chance', '모든 눈의 합'],
];
const UPPER = CATS.slice(0, 6).map((c) => c[0]);

function calc(cat, dice, sheet) {
  const cnt = [0, 0, 0, 0, 0, 0, 0]; dice.forEach((d) => cnt[d]++);
  const sum = dice.reduce((a, b) => a + b, 0), mx = Math.max(...cnt);
  const has = (seq) => seq.every((v) => cnt[v] > 0);
  const joker = mx === 5 && sheet && sheet.yahtzee != null; // 추가 야찌는 조커로 인정
  const ui = UPPER.indexOf(cat);
  if (ui >= 0) return cnt[ui + 1] * (ui + 1);
  switch (cat) {
    case 'three': return mx >= 3 ? sum : 0;
    case 'four': return mx >= 4 ? sum : 0;
    case 'full': return (cnt.includes(3) && cnt.includes(2)) || joker ? 25 : 0;
    case 'small': return has([1, 2, 3, 4]) || has([2, 3, 4, 5]) || has([3, 4, 5, 6]) || joker ? 30 : 0;
    case 'large': return has([1, 2, 3, 4, 5]) || has([2, 3, 4, 5, 6]) || joker ? 40 : 0;
    case 'yahtzee': return mx === 5 ? 50 : 0;
    case 'chance': return sum;
  }
  return 0;
}
function totals(sheet, yb) {
  const upper = UPPER.reduce((a, c) => a + (sheet[c] || 0), 0);
  const bonus = upper >= 63 ? 35 : 0;
  const lower = CATS.slice(6).reduce((a, [c]) => a + (sheet[c] || 0), 0);
  return { upper, bonus, lower, yb, total: upper + bonus + lower + yb };
}

export default {
  icon: '🎲', id: 'yahtzee', name: '야찌', en: 'Yahtzee', category: '주사위 게임',
  players: { min: 1, max: 6 },
  goal: '주사위 5개로 족보를 만들어 13칸을 채우고 최고 점수를!',
  rules: [
    '자기 차례에 주사위 5개를 최대 3번까지 굴릴 수 있습니다. 남기고 싶은 주사위는 눌러서 고정하세요.',
    '굴린 뒤 점수판의 빈칸 하나를 골라 점수를 기록해야 합니다. (조건이 맞지 않으면 0점)',
    '상단(1~6): 해당 눈의 합. 상단 합이 63점 이상이면 보너스 35점.',
    '3 of a Kind / 4 of a Kind: 같은 눈 3개/4개 이상이면 모든 눈의 합.',
    'Full House 25점, Small Straight(연속 4개) 30점, Large Straight(연속 5개) 40점, Yahtzee(5개 모두 같음) 50점, Chance는 모든 눈의 합.',
    'Yahtzee 칸에 50점을 받은 뒤 또 Yahtzee가 나오면 1개당 100점 보너스!',
    '모두 13칸을 채우면 끝나고 총점이 가장 높은 사람이 승리합니다.',
  ],
  controls: '"굴리기"를 누르고, 남길 주사위를 눌러 노란색으로 고정하세요. 점수판에서 초록 숫자를 누르면 기록됩니다.',
  setup: (n) => ({ n, sheets: Array.from({ length: n }, () => ({})), yb: Array(n).fill(0), dice: [1, 2, 3, 4, 5], held: [false, false, false, false, false], rollsLeft: 3, rollId: 0, turn: 0, result: null, lastScore: null }),
  move(st, mv, p, { roll }) {
    checkTurn(st, p);
    const n = clone(st);
    const a = mv && mv.a;
    if (a === 'roll') {
      if (n.rollsLeft <= 0) fail('이번 차례에는 더 굴릴 수 없어요. 점수 칸을 고르세요');
      n.dice = n.dice.map((d, i) => (n.rollsLeft < 3 && n.held[i] ? d : roll()));
      n.rollsLeft--; n.rollId++; n.lastScore = null;
    } else if (a === 'hold') {
      if (n.rollsLeft === 3) fail('먼저 굴려 주세요');
      const i = mv.i; if (!(i >= 0 && i < 5)) fail('주사위를 골라 주세요');
      n.held[i] = !n.held[i];
    } else if (a === 'score') {
      if (n.rollsLeft === 3) fail('먼저 굴려 주세요');
      const sheet = n.sheets[p], cat = mv.cat;
      if (!CATS.some((c) => c[0] === cat)) fail('칸을 골라 주세요');
      if (sheet[cat] != null) fail('이미 기록한 칸입니다');
      const isY = n.dice.every((d) => d === n.dice[0]);
      if (isY && sheet.yahtzee === 50) n.yb[p] += 100;
      sheet[cat] = calc(cat, n.dice, sheet);
      n.lastScore = { p, cat, v: sheet[cat] };
      n.held = [false, false, false, false, false]; n.rollsLeft = 3;
      const done = n.sheets.every((sh) => CATS.every(([c]) => sh[c] != null));
      if (done) {
        const tot = n.sheets.map((sh, i) => totals(sh, n.yb[i]).total), best = Math.max(...tot);
        const winners = tot.map((v, i) => (v === best ? i : -1)).filter((i) => i >= 0);
        n.result = winners.length > 1 && winners.length === n.n ? { winners: [], draw: true } : { winners };
      } else n.turn = (p + 1) % n.n;
    } else fail('알 수 없는 동작');
    return n;
  },
  view(el, st, ctx) {
    const fresh = ctx.ui.rollId !== st.rollId; ctx.ui.rollId = st.rollId;
    const rolled = st.rollsLeft < 3;
    const my = ctx.interactive;
    el.append(h('div', { class: 'dicerow' }, st.dice.map((d, i) => die(rolled ? d : 0, { size: 52, held: rolled && st.held[i], rolling: fresh && !(st.held[i]), onclick: () => my && rolled && ctx.send({ a: 'hold', i }) }))));
    if (my) el.append(h('div', { class: 'actions' }, [
      h('button', { class: 'btn big', disabled: st.rollsLeft === 0, onclick: () => ctx.send({ a: 'roll' }) }, st.rollsLeft === 3 ? '🎲 굴리기' : `🎲 다시 굴리기 (${st.rollsLeft}번 남음)`),
    ]));
    const head = h('tr', {}, [h('th', {}, ''), ...st.sheets.map((_, i) => h('th', { style: { color: COLORS[i] }, class: i === st.turn ? 'on' : '' }, ctx.names[i]))]);
    const rows = [];
    const addRow = (label, cells, cls = '') => rows.push(h('tr', { class: cls }, [h('td', { class: 'cat' }, label), ...cells]));
    CATS.forEach(([cat, label, help], ci) => {
      addRow(h('span', { title: help }, label), st.sheets.map((sh, i) => {
        const v = sh[cat];
        if (v != null) return h('td', { class: st.lastScore && st.lastScore.p === i && st.lastScore.cat === cat ? 'pop justscored' : '' }, String(v));
        if (my && i === ctx.me && rolled) { const pv = calc(cat, st.dice, sh); return h('td', { class: 'pick' + (pv ? '' : ' zero'), onclick: () => ctx.send({ a: 'score', cat }) }, String(pv)); }
        return h('td', { class: 'empty' }, '');
      }));
      if (ci === 5) addRow('보너스 (63↑ 35점)', st.sheets.map((sh, i) => { const t = totals(sh, st.yb[i]); return h('td', { class: 'sub' }, `${t.upper}/63${t.bonus ? ' +35' : ''}`); }), 'subrow');
    });
    addRow('야찌 보너스', st.yb.map((v) => h('td', { class: 'sub' }, v ? `+${v}` : '')), 'subrow');
    addRow('총점', st.sheets.map((sh, i) => h('td', { class: 'total' }, String(totals(sh, st.yb[i]).total))), 'totalrow');
    el.append(h('div', { class: 'tablewrap' }, h('table', { class: 'scorecard' }, [h('thead', {}, head), h('tbody', {}, rows)])));
  },
  scores: (st) => st.sheets.map((sh, i) => totals(sh, st.yb[i]).total),
  status: (st) => (st.rollsLeft === 3 ? '주사위를 굴리세요' : `남은 굴리기 ${st.rollsLeft}번 · 점수 칸을 고르세요`),
  demo: [
    { cap: '주사위 5개를 굴려요 (최대 3번)', p: 0, mv: { a: 'roll' }, dice: [3, 3, 5, 3, 1] },
    { cap: '남길 주사위를 눌러 고정해요', p: 0, mv: { a: 'hold', i: 0 } },
    { p: 0, mv: { a: 'hold', i: 1 } },
    { p: 0, mv: { a: 'hold', i: 3 } },
    { cap: '나머지만 다시 굴려요', p: 0, mv: { a: 'roll' }, dice: [3, 6] },
    { p: 0, mv: { a: 'roll' }, dice: [3, 3] },
    { cap: '5개 모두 같으면 야찌! 50점', p: 0, mv: { a: 'score', cat: 'yahtzee' } },
  ],
};
