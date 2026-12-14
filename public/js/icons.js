// 분류별 대표 그림 (단순한 SVG)
import { s } from './ui.js';
const R = '#ef4444', B = '#3b82f6', Y = '#f59e0b', G = '#22c55e', D = '#334155';
const box = (kids, bg) => s('svg', { viewBox: '0 0 100 100', class: 'caticon' }, [s('rect', { x: 0, y: 0, width: 100, height: 100, rx: 22, fill: bg }), ...kids]);
const X = (cx, cy, c) => s('path', { d: `M${cx - 9} ${cy - 9}L${cx + 9} ${cy + 9}M${cx + 9} ${cy - 9}L${cx - 9} ${cy + 9}`, stroke: c, 'stroke-width': 6, 'stroke-linecap': 'round' });
const dot = (cx, cy, r, c) => s('circle', { cx, cy, r, fill: c });
const line = (x1, y1, x2, y2, c, w = 4, extra = {}) => s('line', { x1, y1, x2, y2, stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', ...extra });

export const CAT_ICONS = {
  '한 줄 만들기 게임': () => box([
    line(38, 18, 38, 82, '#cbd5e1'), line(62, 18, 62, 82, '#cbd5e1'), line(18, 38, 82, 38, '#cbd5e1'), line(18, 62, 82, 62, '#cbd5e1'),
    X(27, 27, R), X(50, 50, R), X(73, 73, R), line(22, 22, 78, 78, Y, 5, { opacity: 0.8 }),
    s('circle', { cx: 73, cy: 27, r: 8, fill: 'none', stroke: B, 'stroke-width': 5 }),
  ], '#fff1f2'),
  '연결 게임': () => box([
    line(14, 50, 86, 50, '#cbd5e1', 3, { 'stroke-dasharray': '4 6' }),
    ...[[22, 70], [38, 55], [55, 45], [72, 30]].map(([x, y], i, a) => (i ? line(a[i - 1][0], a[i - 1][1], x, y, B, 6) : null)).filter(Boolean),
    ...[[22, 70], [38, 55], [55, 45], [72, 30]].map(([x, y]) => dot(x, y, 8, B)),
    line(10, 86, 90, 86, B, 5), line(10, 14, 90, 14, B, 5),
  ], '#eff6ff'),
  '주사위 게임': () => box([
    s('rect', { x: 22, y: 22, width: 56, height: 56, rx: 12, fill: '#fff', stroke: D, 'stroke-width': 4, transform: 'rotate(-12 50 50)' }),
    ...[[36, 36], [50, 50], [64, 64], [64, 36], [36, 64]].map(([x, y]) => s('circle', { cx: x, cy: y, r: 5.5, fill: D, transform: 'rotate(-12 50 50)' })),
  ], '#fefce8'),
  '섬멸 게임': () => box([
    dot(28, 65, 11, D), dot(52, 65, 11, '#e5e7eb'), s('circle', { cx: 52, cy: 65, r: 11, fill: 'none', stroke: '#94a3b8', 'stroke-width': 2 }),
    s('path', { d: 'M30 50 Q52 15 76 50', fill: 'none', stroke: R, 'stroke-width': 5, 'stroke-dasharray': '6 5' }),
    s('path', { d: 'M70 44 L77 52 L82 42', fill: 'none', stroke: R, 'stroke-width': 5, 'stroke-linecap': 'round' }),
    X(52, 65, R),
  ], '#f1f5f9'),
  '막기 게임': () => box([
    dot(50, 50, 12, R), ...[[50, 22], [78, 50], [50, 78], [22, 50]].map(([x, y]) => dot(x, y, 10, B)),
    line(50, 34, 50, 38, D, 3), line(66, 50, 62, 50, D, 3), line(50, 66, 50, 62, D, 3), line(34, 50, 38, 50, D, 3),
  ], '#f0fdf4'),
  '님 게임과 그 변형 게임': () => box([
    ...[0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3].map((c) => (r + c < 5 || (r < 2) ? s('rect', { x: 16 + c * 18, y: 16 + r * 18, width: 15, height: 15, rx: 3, fill: r === 0 && c === 0 ? '#7c2d12' : '#92400e' }) : null))).filter(Boolean),
    s('text', { x: 23.5, y: 28, 'font-size': 11, 'text-anchor': 'middle' }, '☠'),
  ], '#fff7ed'),
  '당파 게임': () => box([
    s('rect', { x: 18, y: 18, width: 22, height: 46, rx: 6, fill: R }),
    s('rect', { x: 46, y: 28, width: 40, height: 20, rx: 6, fill: B }),
    s('rect', { x: 46, y: 56, width: 40, height: 20, rx: 6, fill: B, opacity: 0.4 }),
    s('rect', { x: 18, y: 70, width: 22, height: 16, rx: 5, fill: R, opacity: 0.4 }),
  ], '#f5f3ff'),
  '기타 수학 게임': () => box([
    s('rect', { x: 10, y: 30, width: 80, height: 40, rx: 20, fill: '#b45309' }),
    ...[0, 1, 2].flatMap((i) => [dot(32 + i * 18, 42, 6, '#78350f'), dot(32 + i * 18, 58, 6, '#78350f')]),
    dot(32, 42, 2.5, '#60a5fa'), dot(50, 58, 2.5, '#f472b6'), dot(68, 42, 2.5, '#34d399'), dot(68, 58, 2.5, '#fbbf24'),
  ], '#fffbeb'),
  '예능 속 수학 게임': () => box([
    s('rect', { x: 16, y: 28, width: 68, height: 48, rx: 8, fill: D }),
    s('rect', { x: 22, y: 34, width: 56, height: 36, rx: 4, fill: '#a5b4fc' }),
    line(40, 16, 50, 28, D, 3), line(60, 16, 50, 28, D, 3),
    s('text', { x: 50, y: 59, 'text-anchor': 'middle', 'font-size': 18 }, '★'),
  ], '#eef2ff'),
};
