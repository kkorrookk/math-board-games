// 작은 DOM/SVG 도우미
const SVGNS = 'http://www.w3.org/2000/svg';

function apply(node, attrs, kids, isSvg) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'class') node.setAttribute('class', v);
    else if (k === 'style' && typeof v === 'object') for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) node.style.setProperty(sk, sv); else node.style[sk] = sv; }
    else if (k === 'text') node.textContent = v;
    else if (k === 'html' && !isSvg) node.innerHTML = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(kids || [])) {
    if (c == null || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}
export const h = (tag, attrs, kids) => apply(document.createElement(tag), attrs, kids, false);
export const s = (tag, attrs, kids) => apply(document.createElementNS(SVGNS, tag), attrs, kids, true);
export const svgRoot = (w, hgt, kids, cls = 'board') => s('svg', { viewBox: `0 0 ${w} ${hgt}`, class: cls }, kids);

export const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#14b8a6'];
export const COLOR_NAMES = ['빨강', '파랑', '초록', '주황', '보라', '청록'];

// 말(원) 하나
export function stone(cx, cy, r, seat, extra = {}) {
  return s('circle', { cx, cy, r, fill: COLORS[seat], stroke: '#0003', 'stroke-width': r * 0.12, ...extra });
}

// X / O 마크
export function mark(kind, cx, cy, size, color, cls) {
  const g = s('g', { class: cls });
  if (kind === 'X') {
    const d = size * 0.32;
    g.append(s('path', { d: `M${cx - d} ${cy - d}L${cx + d} ${cy + d}M${cx + d} ${cy - d}L${cx - d} ${cy + d}`, stroke: color, 'stroke-width': size * 0.12, 'stroke-linecap': 'round' }));
  } else {
    g.append(s('circle', { cx, cy, r: size * 0.3, fill: 'none', stroke: color, 'stroke-width': size * 0.11 }));
  }
  return g;
}

export const DICE_PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
export function die(value, { size = 56, held = false, rolling = false, onclick, color = '#fff' } = {}) {
  const pips = (DICE_PIPS[value] || []).map(([x, y]) => s('circle', { cx: 12 + x * 13, cy: 12 + y * 13, r: 4.2, fill: value === 1 ? '#dc2626' : '#222' }));
  return s('svg', { viewBox: '0 0 50 50', width: size, height: size, class: 'die' + (held ? ' held' : '') + (rolling ? ' rolling' : ''), onclick },
    [s('rect', { x: 2, y: 2, width: 46, height: 46, rx: 9, fill: held ? '#fde68a' : color, stroke: held ? '#d97706' : '#555', 'stroke-width': 2.5 }), ...pips]);
}

// 직선 n목 검사: cells[r*w+c] 에서 같은 값이 n개 연속인 줄 찾기
export function findLine(cells, w, hgt, n, value) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < hgt; r++) for (let c = 0; c < w; c++) {
    if (cells[r * w + c] !== value) continue;
    for (const [dr, dc] of dirs) {
      const line = [];
      for (let k = 0; k < n; k++) {
        const rr = r + dr * k, cc = c + dc * k;
        if (rr < 0 || rr >= hgt || cc < 0 || cc >= w || cells[rr * w + cc] !== value) break;
        line.push(rr * w + cc);
      }
      if (line.length === n) return line;
    }
  }
  return null;
}

export const clone = (o) => JSON.parse(JSON.stringify(o));
export function fail(msg) { throw new Error(msg); }
export function checkTurn(state, p) { if (state.result) fail('게임이 끝났습니다'); if (state.turn !== p) fail('지금은 내 차례가 아닙니다'); }
