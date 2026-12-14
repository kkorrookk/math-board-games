import { h, svgRoot, s, COLORS, clone, fail, checkTurn } from '../ui.js';

const N = 4;
// 4×4 판 위의 모든 L 모양 자리(회전·뒤집기 포함) 미리 계산
const SHAPES = (() => {
  const base = [[0, 0], [1, 0], [2, 0], [2, 1]];
  const forms = new Set(), out = [];
  const norm = (cells) => { const mr = Math.min(...cells.map((x) => x[0])), mc = Math.min(...cells.map((x) => x[1])); return cells.map(([r, c]) => [r - mr, c - mc]); };
  let cur = base;
  for (let f = 0; f < 2; f++) {
    for (let k = 0; k < 4; k++) {
      cur = norm(cur.map(([r, c]) => [c, -r]));
      const key = JSON.stringify(cur.map(([r, c]) => r * 10 + c).sort());
      if (!forms.has(key)) { forms.add(key); out.push(cur); }
    }
    cur = norm(cur.map(([r, c]) => [r, -c]));
  }
  const all = [];
  for (const f of out) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const cells = f.map(([dr, dc]) => [r + dr, c + dc]);
    if (cells.every(([rr, cc]) => rr < N && cc < N)) all.push(cells.map(([rr, cc]) => rr * N + cc).sort((a, b) => a - b));
  }
  return all;
})();
const key = (cells) => cells.slice().sort((a, b) => a - b).join(',');
const SHAPE_KEYS = new Set(SHAPES.map(key));
function placements(st, p) {
  const blocked = new Set([...st.L[1 - p], ...st.neutral]);
  const mine = key(st.L[p]);
  return SHAPES.filter((sh) => sh.every((i) => !blocked.has(i)) && key(sh) !== mine);
}

export default {
  id: 'lgame', name: 'L게임', en: 'L Game', category: '기타 수학 게임',
  players: { min: 2, max: 2 },
  goal: '상대의 L 말이 움직일 곳이 없게 만들자!',
  rules: [
    '각자 L 모양 말 하나를 쓰고, 동그란 중립 말 2개는 함께 씁니다.',
    '자기 차례에 먼저 내 L 말을 들어 올려 돌리거나 뒤집어서, 다른 말과 겹치지 않는 새 자리에 놓습니다. (원래 자리와 완전히 같으면 안 돼요)',
    '그다음 원하면 중립 말 하나를 빈칸으로 옮깁니다. 안 옮겨도 됩니다.',
    '상대가 자기 차례에 L 말을 움직일 수 없으면 승리합니다.',
  ],
  controls: '새로 놓을 L 모양 4칸을 차례로 누르세요. 그다음 중립 말을 옮기려면 중립 말 → 빈칸을 누르고, 아니면 "중립 말 그대로 두기"를 누르세요.',
  setup: () => ({ L: [[1, 2, 5, 9], [6, 10, 13, 14]], neutral: [0, 15], turn: 0, result: null, last: null }),
  move(st, mv, p) {
    checkTurn(st, p);
    const l = (mv && mv.l) || [];
    if (l.length !== 4 || !SHAPE_KEYS.has(key(l))) fail('L 모양 4칸을 골라 주세요');
    if (!placements(st, p).some((sh) => key(sh) === key(l))) fail('다른 말과 겹치거나 원래 자리와 같아요');
    const n = clone(st);
    n.L[p] = l.slice().sort((a, b) => a - b);
    if (mv.n) {
      const [from, to] = mv.n;
      const k = n.neutral.indexOf(from);
      const occ = new Set([...n.L[0], ...n.L[1], ...n.neutral]);
      if (k < 0 || occ.has(to) || !(to >= 0 && to < 16)) fail('중립 말은 빈칸으로만 옮길 수 있어요');
      n.neutral[k] = to;
    }
    n.last = { p, n: mv.n || null };
    n.turn = 1 - p;
    if (!placements(n, n.turn).length) n.result = { winners: [p], reason: '상대 L 말이 움직일 곳이 없어요' };
    return n;
  },
  view(el, st, ctx) {
    const C = 70, ui = ctx.ui, me = ctx.me, kids = [];
    ui.pick = ui.pick || [];
    const stage = ui.stage || 'L';
    const occOther = new Set([...(me >= 0 ? st.L[1 - me] : []), ...st.neutral]);
    const newL = stage === 'N' ? ui.pick : null;
    const lOf = (i) => (newL ? (newL.includes(i) ? me : st.L[1 - me].includes(i) ? 1 - me : null) : st.L[0].includes(i) ? 0 : st.L[1].includes(i) ? 1 : null);
    for (let i = 0; i < 16; i++) {
      const x = (i % N) * C, y = Math.floor(i / N) * C, owner = lOf(i);
      const picked = stage === 'L' && ui.pick.includes(i);
      kids.push(s('rect', { x: x + 2, y: y + 2, width: C - 4, height: C - 4, rx: 8, fill: owner != null ? COLORS[owner] : picked ? '#c7d2fe' : '#fff', stroke: picked ? '#4f46e5' : '#cbd5e1', 'stroke-width': picked ? 4 : 2, opacity: owner != null && stage === 'L' && ctx.interactive && owner === me ? 0.45 : 1, class: 'lcell' + (ctx.interactive ? ' can' : ''),
        onclick: () => {
          if (!ctx.interactive) return;
          if (stage === 'L') {
            if (occOther.has(i)) return ctx.toast('다른 말이 있는 칸이에요');
            ui.pick = ui.pick.includes(i) ? ui.pick.filter((x) => x !== i) : [...ui.pick, i].slice(-4);
            if (ui.pick.length === 4) {
              if (!SHAPE_KEYS.has(key(ui.pick))) { ctx.toast('L 모양이 아니에요'); }
              else if (key(ui.pick) === key(st.L[me])) { ctx.toast('원래 자리와 달라야 해요'); }
              else { ui.stage = 'N'; ui.nsel = null; }
            }
            ctx.rerender();
          } else {
            const occ = new Set([...ui.pick, ...st.L[1 - me], ...st.neutral]);
            if (ui.nsel != null && !occ.has(i)) { ctx.send({ l: ui.pick, n: [ui.nsel, i] }); ui.pick = []; ui.stage = 'L'; }
          }
        } }));
      if (picked) kids.push(s('text', { x: x + C / 2, y: y + C / 2 + 8, 'text-anchor': 'middle', 'font-size': 22, 'pointer-events': 'none' }, String(ui.pick.indexOf(i) + 1)));
    }
    st.neutral.forEach((i) => {
      const x = (i % N) * C + C / 2, y = Math.floor(i / N) * C + C / 2;
      const moved = st.last && st.last.n && st.last.n[1] === i;
      kids.push(s('circle', { cx: x, cy: y, r: C * 0.3, fill: '#1e293b', class: (moved ? 'pop ' : '') + (ui.nsel === i ? 'selected' : ''), onclick: () => { if (stage === 'N' && ctx.interactive) { ui.nsel = ui.nsel === i ? null : i; ctx.rerender(); } } }));
    });
    el.append(svgRoot(N * C, N * C, kids));
    if (ctx.interactive) {
      el.append(h('div', { class: 'actions' }, stage === 'L'
        ? [h('button', { class: 'btn secondary', disabled: !ui.pick.length, onclick: () => { ui.pick = []; ctx.rerender(); } }, '다시 고르기')]
        : [h('button', { class: 'btn secondary', onclick: () => { ui.stage = 'L'; ui.pick = []; ctx.rerender(); } }, '↩ L 다시 놓기'), h('button', { class: 'btn', onclick: () => { ctx.send({ l: ui.pick }); ui.pick = []; ui.stage = 'L'; } }, '중립 말 그대로 두기')]));
    }
  },
  status: (st, ctx) => (ctx && ctx.interactive ? (ctx.ui.stage === 'N' ? '중립 말을 옮기려면 검은 원 → 빈칸, 아니면 아래 버튼' : `새 L 자리 4칸을 누르세요 (${(ctx.ui.pick || []).length}/4)`) : ''),
  demo: [
    { cap: 'L 말을 들어서 돌리거나 뒤집어 새 자리에 놓아요', p: 0, mv: { l: [1, 2, 3, 7] } },
    { cap: '원하면 중립 말(검은 원)도 하나 옮겨요', p: 1, mv: { l: [8, 12, 13, 14], n: [15, 11] } },
    { cap: '상대 L이 갈 곳이 없으면 승리!', p: 0, mv: { l: [1, 2, 6, 10] } },
  ],
};
