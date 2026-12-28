// Small drawing kit shared by every lesson picture. All drawings are original.
export const K = '#1d2730', P = '#fffdf7', R = '#e2332a', Y = '#f2b51d', B = '#2c74b8', O = '#f08a24', G = '#8a959c', T = '#24272b', S = '#4a5157';
export const svg = (label, body) => `<svg viewBox="0 0 340 190" role="img" aria-label="${label}">${body}</svg>`;
export const t = (x, y, s, o = '') => `<text x="${x}" y="${y}" ${o}>${s}</text>`;
export const mid = 'text-anchor="middle"';
export const ln = (d, c = K, w = 4, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
export const arr = (x1, y1, x2, y2, c = K, w = 5) => { const a = Math.atan2(y2 - y1, x2 - x1), h = w * 2.6, q = (d, s) => `${(x2 + Math.cos(a + d) * s).toFixed(1)} ${(y2 + Math.sin(a + d) * s).toFixed(1)}`;
  return `<path d="M${x1} ${y1}L${(x2 - Math.cos(a) * h).toFixed(1)} ${(y2 - Math.sin(a) * h).toFixed(1)}" stroke="${c}" stroke-width="${w}"/><path d="M${x2} ${y2}L${q(2.6, h * 1.35)}L${q(-2.6, h * 1.35)}Z" fill="${c}"/>`; };
export const r = (x, y, w, h, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`;
export const c = (x, y, q, f, o = '') => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${o}/>`;
export const p = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`;
export const wheel = (x, y, q) => c(x, y, q, T) + c(x, y, q * 0.58, G) + c(x, y, q * 0.18, K);
export const person = (x, y, f = B, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${c(0, -62, 13, K)}${p('M-14 -46h28l5 46h-38z', f)}</g>`;
// Upside-down wing: flat side up, belly down.
export const foil = (x, y, s, f, o = '') => `<path transform="translate(${x} ${y}) ${s}" d="M0 12C2 -2 40 -4 128 -22C104 6 62 34 26 32C8 31 -1 24 0 12Z" fill="${f}" ${o}/>`;
export const car = (x, y, s = 1, body = P) => `<g transform="translate(${x} ${y}) scale(${s})">${p('M0 -14L34 -26L70 -32L84 -48L104 -50L112 -40L150 -34L176 -20V-8H0Z', body)}${r(168, -52, 6, 26, K)}${r(158, -56, 24, 7, K)}${r(-8, -12, 30, 6, K)}${c(92, -47, 8, R)}${wheel(36, -14, 16)}${wheel(146, -16, 18)}</g>`;
// Car seen from above, nose to the right.
export const top = (x, y, deg = 0, f = P, s = 1) => `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${s})">${[[-22, -15], [-22, 9], [14, -13], [14, 8]].map(([a, b]) => r(a, b, 13, 6, T, 'rx="2"')).join('')}${p('M-28 -8H-6L10 -4H34V4H10L-6 8H-28Z', f, `stroke="${K}" stroke-width="2"`)}${r(30, -12, 5, 24, K)}${r(-34, -11, 5, 22, K)}${c(-6, 0, 4, R)}</g>`;
export const bars = (list, base = 146, w = 50) => { const gap = 300 / list.length; return list.map(([n, h, f, v], i) => { const x = 20 + gap * (i + 0.5); return r(x - w / 2, base - h, w, h, f) + (v ? t(x, base - h - 8, v, mid) : '') + t(x, base + 22, n, mid); }).join('') + r(20, base, 300, 3, K); };
export const flag = (x, y, f, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${r(-3, -4, 5, 92, K)}${p('M2 0q22 -12 44 0t44 0v50q-22 12 -44 0t-44 0z', f, `stroke="${K}" stroke-width="2"`)}</g>`;
export const clock = (x, y, q, part, f = R) => { const a = part * Math.PI * 2 - Math.PI / 2, X = x + Math.cos(a) * q * 0.82, Y2 = y + Math.sin(a) * q * 0.82; return c(x, y, q, P, `stroke="${K}" stroke-width="5"`) + p(`M${x} ${y}V${y - q * 0.82}A${q * 0.82} ${q * 0.82} 0 ${part > 0.5 ? 1 : 0} 1 ${X.toFixed(1)} ${Y2.toFixed(1)}Z`, f) + c(x, y, 4, K); };
export const cell = (x, y, part, f = '#2f9e57', w = 100) => r(x, y, w, 46, P, `rx="6" stroke="${K}" stroke-width="5"`) + r(x + w + 2, y + 14, 8, 18, K) + r(x + 7, y + 7, Math.max(2, (w - 14) * part), 32, f);
export const road = (y = 150) => r(0, y, 340, 190 - y, S);
export const dash = (d, f = P) => ln(d, f, 4, 'stroke-dasharray="9 9"');
