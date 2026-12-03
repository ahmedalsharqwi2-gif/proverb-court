// WCAG AA contrast check for nav, chips and the source box (tokens from app/style.css and app/d3.css).
// Usage: node scripts/contrast_check.mjs   (exit 1 if any pair fails)
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (fg, bg, a) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(fg.slice(i, i + 2), 16) * a + parseInt(bg.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join('');
const T = { bg: '#FFFBF2', surface: '#FFFFFF', tint: '#FFF6E9', ink: '#1F2A2E', ink2: '#52635E', brand: '#0A6B5C', brandTint: '#E2F3EE', okInk: '#177245', okTint: '#E2F4E6', warnInk: '#8A5A00', warnTint: '#FFF0C4', noInk: '#B23A1D', noTint: '#FFE9DF' };
const W = '#FFFFFF', B = T.brand;
const rows = [
  ['nav link idle (teal header)', '#E2F3EE', B], ['nav link hover', W, mix(W, B, 0.12)], ['nav link current', W, B], ['nav chevron cue', W, B],
  ['language toggle', W, mix(W, B, 0.10)], ['language toggle hover', W, mix(W, B, 0.16)], ['brand text', W, B],
  ['place chip idle', T.ink2, T.surface], ['place chip active', T.brand, T.brandTint], ['lab/drill chip pressed', T.brand, T.brandTint], ['claim number chip', T.brand, T.brandTint],
  ['called-it chip', T.okInk, T.okTint], ['source box body', T.ink, T.tint], ['source hint / original / transliteration', T.ink2, T.tint], ['source label chip', T.ink2, T.surface],
  ['warning note', T.warnInk, T.warnTint], ['verdict not-supported tint', T.noInk, T.noTint],
];
let bad = 0;
for (const [n, f, b] of rows) { const r = cr(f, b); const ok = r >= 4.5; if (!ok) bad++; console.log(n.padEnd(42), f, b, r.toFixed(2), ok ? 'PASS' : 'FAIL'); }
console.log(bad ? bad + ' failing' : 'all pairs >= 4.5:1');
process.exit(bad ? 1 : 0);
