import { h, die, COLORS, clone, fail, checkTurn } from '../ui.js';

const GOAL = 5000;
// 고른 주사위들의 점수. all=false 이면 점수 안 되는 주사위가 섞여 있음
export function scoreSet(vals) {
  const cnt = [0, 0, 0, 0, 0, 0, 0]; vals.forEach((v) => cnt[v]++);
  if (vals.length === 6 && cnt.slice(1).every((c) => c === 1)) return { score: 1500, all: true };
  if (vals.length === 6 && cnt.filter((c) => c === 2).length === 3) return { score: 1500, all: true };
  let score = 0, used = 0;
  for (let f = 1; f <= 6; f++) {
    let c = cnt[f];
    if (c >= 3) { const base = f === 1 ? 1000 : f * 100; score += base * (c - 2); used += c; c = 0; }
    if (f === 1) { score += c * 100; used += c; }
    if (f === 5) { score += c * 50; used += c; }
  }
  return { score, all: used === vals.length };
}
const anyScore = (vals) => scoreSet(vals).score > 0;

export default {
  icon: '🎲', id: 'farkle', name: '파클', en: 'Farkle', category: '주사위 게임',
  players: { min: 2, max: 6 },
  goal: `주사위 6개로 점수 조합을 만들어 먼저 ${GOAL.toLocaleString()}점!`,
  rules: [
    '자기 차례에 주사위 6개를 굴립니다. 굴릴 때마다 점수가 되는 주사위를 적어도 하나 골라 따로 빼 두어야 합니다.',
    '점수: 1 하나 = 100점, 5 하나 = 50점, 같은 눈 3개 = 눈×100점(1 세 개는 1000점), 같은 눈 4·5·6개 = 3개 점수의 2·3·4배, 1~6 스트레이트 = 1500점, 세 쌍 = 1500점.',
    '남은 주사위로 계속 굴릴지, 이번 차례 점수를 저금하고 멈출지 고릅니다.',
    '굴렸는데 점수 되는 주사위가 하나도 없으면 "파클!" 이번 차례 점수가 모두 사라집니다.',
    '6개를 모두 점수로 빼 두면 6개를 다시 모두 굴릴 수 있습니다. (핫 다이스)',
    `먼저 ${GOAL.toLocaleString()}점에 도달하면 승리합니다. (원래 규칙은 10,000점이지만 앱에서는 빠른 진행을 위해 ${GOAL.toLocaleString()}점)`,
  ],
  controls: '"굴리기" 후 점수로 뺄 주사위를 눌러 고르세요(노랑). 그다음 "고른 것 빼고 다시 굴리기" 또는 "저금하고 멈추기".',
  setup: (n) => ({ n, score: Array(n).fill(0), dice: [1, 2, 3, 4, 5, 6], locked: Array(6).fill(false), rolled: false, turnScore: 0, rollId: 0, msg: '', turn: 0, result: null }),
  move(st, mv, p, { roll }) {
    checkTurn(st, p);
    const n = clone(st);
    const keep = (mv && mv.keep) || [];
    if (st.rolled) {
      if (!keep.length) fail('점수가 되는 주사위를 하나 이상 골라 주세요');
      if (new Set(keep).size !== keep.length || keep.some((i) => !(i >= 0 && i < 6) || st.locked[i])) fail('고를 수 없는 주사위예요');
      const sc = scoreSet(keep.map((i) => st.dice[i]));
      if (!sc.score || !sc.all) fail('고른 주사위가 모두 점수 조합이어야 해요');
      n.turnScore += sc.score; keep.forEach((i) => { n.locked[i] = true; });
    } else if (mv && mv.a === 'bank') fail('먼저 굴려 주세요');
    n.msg = '';
    if (mv && mv.a === 'bank') {
      n.score[p] += n.turnScore; n.msg = `${n.turnScore}점 저금!`;
      if (n.score[p] >= GOAL) { n.result = { winners: [p] }; return n; }
      return nextTurn(n, p);
    }
    if (mv && mv.a !== 'roll') fail('알 수 없는 동작');
    if (n.locked.every(Boolean)) { n.locked = Array(6).fill(false); n.msg = '핫 다이스! 6개 모두 다시'; }
    n.dice = n.dice.map((d, i) => (n.locked[i] ? d : roll()));
    n.rolled = true; n.rollId++;
    const fresh = n.dice.filter((_, i) => !n.locked[i]);
    if (!anyScore(fresh)) { n.msg = `파클! ${n.turnScore}점이 날아갔어요`; n.turnScore = 0; n.farkle = true; return nextTurn(n, p, true); }
    n.farkle = false;
    return n;
  },
  view(el, st, ctx) {
    const ui = ctx.ui; ui.keep = ui.keep || [];
    const fresh = ui.rollId !== st.rollId; ui.rollId = st.rollId;
    const my = ctx.interactive;
    const sel = ui.keep.map((i) => st.dice[i]);
    const sc = scoreSet(sel);
    el.append(h('div', { class: 'dicerow' }, st.dice.map((d, i) => die(d, { size: 50, held: st.locked[i] || ui.keep.includes(i), rolling: fresh && !st.locked[i], color: st.locked[i] ? '#e5e7eb' : '#fff',
      onclick: () => { if (!my || !st.rolled || st.locked[i]) return; ui.keep = ui.keep.includes(i) ? ui.keep.filter((x) => x !== i) : [...ui.keep, i]; ctx.rerender(); } }))));
    el.append(h('div', { class: 'turntotal' + (st.farkle ? ' bust' : '') }, st.msg || `이번 차례 점수: ${st.turnScore}점` + (ui.keep.length ? ` (+${sc.all ? sc.score : '?'})` : '')));
    el.append(h('div', { class: 'bars' }, st.score.map((v, i) => h('div', { class: 'barrow' + (i === st.turn ? ' on' : '') }, [h('span', { class: 'barname' }, ctx.names[i]), h('div', { class: 'bar' }, [h('div', { class: 'barfill', style: { width: Math.min(100, (v / GOAL) * 100) + '%', background: COLORS[i] } })]), h('b', {}, String(v))]))));
    if (my) {
      const ok = sc.score > 0 && sc.all;
      el.append(h('div', { class: 'actions' }, !st.rolled
        ? [h('button', { class: 'btn big', onclick: () => ctx.send({ a: 'roll' }) }, '🎲 굴리기')]
        : [h('button', { class: 'btn', disabled: !ok, onclick: () => { const keep = ui.keep; ui.keep = []; ctx.send({ a: 'roll', keep }); } }, '🎲 고른 것 빼고 다시 굴리기'),
          h('button', { class: 'btn secondary', disabled: !ok, onclick: () => { const keep = ui.keep; ui.keep = []; ctx.send({ a: 'bank', keep }); } }, `✋ 저금하고 멈추기 (+${ok ? st.turnScore + sc.score : st.turnScore})`)]));
    }
  },
  scores: (st) => st.score,
  status: (st) => (st.rolled ? '점수 되는 주사위를 골라요' : '주사위를 굴려요'),
  demo: [
    { cap: '주사위 6개를 굴려요', p: 0, mv: { a: 'roll' }, dice: [1, 3, 3, 3, 6, 2] },
    { cap: '1(100점)과 3 세 개(300점)를 빼고 다시 굴려요', p: 0, mv: { a: 'roll', keep: [0, 1, 2, 3] }, dice: [5, 4] },
    { cap: '5(50점)를 빼고 저금! 450점', p: 0, mv: { a: 'bank', keep: [4] } },
    { cap: '점수 되는 주사위가 없으면 파클!', p: 1, mv: { a: 'roll' }, dice: [2, 2, 3, 4, 6, 6] },
  ],
};
function nextTurn(n, p, farkled) {
  n.turnScore = 0; n.rolled = false; n.locked = Array(6).fill(false);
  n.turn = (p + 1) % n.n;
  if (!farkled) n.farkle = false;
  return n;
}
