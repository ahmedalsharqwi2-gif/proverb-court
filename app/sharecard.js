// sharecard.js — shareable verdict cards (Muse P1 spec §3).
//
// One SVG template per size (1080² post, 1080×1920 story), parameterized by
// locale + direction. Every number on the card comes from the frozen verdict;
// the QR encodes the live deep link to the claim page. Cards exist only
// after a bet + reveal (buildSharePanel returns null otherwise).

import qrcode from './vendor/qrcode.js';
import { STAMP_TEXT } from '../engine/verdicts.js';
import { PLACES } from './i18n.js';

// ── tokens (mirror app/style.css :root) ──────────────────────────────────────
const C = {
  bg: '#FFFBF2', surface: '#FFFFFF', tint: '#FFF6E9', tintDark: '#F3E9D7',
  ink: '#1F2A2E', ink2: '#52635E', line: '#EDDFC9', brand: '#0A6B5C',
  ok: '#177245', no: '#B23A1D', warn: '#8A5A00',
};
const VERDICT_COLOR = {
  supported: C.ok, partially_supported: C.warn, not_supported: C.no,
  inconclusive: C.warn, insufficient_data: C.ink2, not_testable: C.ink2,
};
const FONT = {
  displayEn: 'Fraunces, Georgia, serif',
  displayAr: '"El Messiri", Amiri, serif',
  uiEn: '"IBM Plex Sans", system-ui, sans-serif',
  uiAr: '"IBM Plex Sans Arabic", "IBM Plex Sans", sans-serif',
};

const STR = {
  en: { wordmark: 'PROVERB COURT', see: 'See the evidence', vsChance: 'vs chance', years: 'years', caseW: 'CASE', site: 'ahmedalsharqwi2-gif.github.io/proverb-court' },
  ar: { wordmark: 'محكمة الأمثال', see: 'شوف الأدلة', vsChance: 'مقابل الصدفة', years: 'سنة', caseW: 'قضية', site: 'ahmedalsharqwi2-gif.github.io/proverb-court' },
};

const EASTERN = '٠١٢٣٤٥٦٧٨٩';
const toE = (s) => String(s).replace(/[0-9]/g, (d) => EASTERN[+d]);
const num = (n, lang) => (lang === 'ar' ? toE(n) : String(n));
const pct = (x, lang, d = 0) => {
  const raw = (x * 100).toFixed(d).replace(/\.0$/, '');
  return lang === 'ar' ? toE(raw) + '٪' : raw + '%';
};

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Greedy word wrap by estimated character budget; ellipsize at maxLines. */
function wrapText(text, maxChars, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (next.length <= maxChars) { cur = next; continue; }
    lines.push(cur || w);
    cur = cur ? w : '';
    if (lines.length === maxLines) break;
    if (!cur) break;
  }
  if (lines.length < maxLines && cur) lines.push(cur);
  // anything left over?
  const used = lines.join(' ').length;
  if (used < String(text).length && lines.length) {
    lines[lines.length - 1] = lines[lines.length - 1].replace(/…?$/, '') + '…';
  }
  return lines.slice(0, maxLines);
}

function qrRects(url, x, y, box, quiet) {
  const q = qrcode(0, 'M');
  q.addData(url);
  q.make();
  const count = q.getModuleCount();
  const inner = box - quiet * 2;
  const cell = inner / count;
  let out = `<rect x="${x}" y="${y}" width="${box}" height="${box}" rx="12" fill="${C.surface}" stroke="${C.line}" stroke-width="2"/>`;
  let path = '';
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (q.isDark(r, c)) {
        path += `M${(x + quiet + c * cell).toFixed(2)} ${(y + quiet + r * cell).toFixed(2)}h${cell.toFixed(2)}v${cell.toFixed(2)}h-${cell.toFixed(2)}z`;
      }
    }
  }
  out += `<path d="${path}" fill="${C.ink}"/>`;
  return out;
}

function stampSvg(cx, cy, d, verdictKey, lang, rotate) {
  const color = VERDICT_COLOR[verdictKey] || C.ink2;
  const word = (STAMP_TEXT[verdictKey] || STAMP_TEXT.insufficient_data)[lang];
  const sub = STR[lang].wordmark;
  const r = d / 2;
  const wordSize = word.length > 12 ? d * 0.10 : d * 0.125;
  const font = lang === 'ar' ? FONT.displayAr : FONT.displayEn;
  return `<g transform="translate(${cx} ${cy}) rotate(${rotate})" opacity="0.95">
  <circle r="${r}" fill="none" stroke="${color}" stroke-width="${d * 0.024}"/>
  <circle r="${r}" fill="none" stroke="${color}" stroke-width="${d * 0.024}" opacity="0.35" transform="translate(${d * 0.012} ${d * 0.008})"/>
  <circle r="${r - d * 0.055}" fill="none" stroke="${color}" stroke-width="${d * 0.012}"/>
  <text y="${-d * 0.01}" text-anchor="middle" font-family="${font}" font-weight="700" font-size="${wordSize}" fill="${color}">${esc(word)}</text>
  <text y="${d * 0.12}" text-anchor="middle" font-family="${lang === 'ar' ? FONT.uiAr : FONT.uiEn}" font-weight="700" font-size="${d * 0.045}" letter-spacing="${lang === 'ar' ? 0 : d * 0.006}" fill="${color}">${esc(sub)}</text>
</g>`;
}

/** Headline stat per verdict kind, always from the frozen numbers. */
function headline(v, lang) {
  const s = STR[lang];
  if (v.p_lamb_given_lion != null) {
    return { big: pct(v.p_lamb_given_lion, lang), sub1: `${s.vsChance} ${pct(v.chance_baseline ?? 1 / 3, lang, 1)}`, sub2: `n = ${num(v.lion_n ?? v.n, lang)} ${s.years}` };
  }
  if (v.welch_diff != null) {
    return { big: pct(v.trigger_mean_share, lang), sub1: `${s.vsChance === 'vs chance' ? 'vs' : 'مقابل'} ${pct(v.nontrigger_mean_share, lang)}`, sub2: `n = ${num(v.n, lang)} ${s.years}` };
  }
  if (v.diff_estimate != null && v.conditional_rate != null) {
    return { big: pct(v.conditional_rate, lang), sub1: `${s.vsChance === 'vs chance' ? 'vs' : 'مقابل'} ${pct(v.base_rate, lang, 1)}`, sub2: `n = ${num(v.n, lang)} ${s.years}` };
  }
  return { big: pct(v.hitRate, lang), sub1: `${s.vsChance} ${pct(v.chance_baseline, lang, 1)}`, sub2: `n = ${num(v.n, lang)} ${s.years}` };
}

const SCALES_PATH = '<path d="M12 3v18"/><path d="M8 21h8"/><path d="M4 7h16"/><path d="M6 7l-2.5 6a3 3 0 0 0 5 0L6 7z"/><path d="M18 7l-2.5 6a3 3 0 0 0 5 0L18 7z"/>';

/**
 * Build one verdict card as an SVG string.
 * @param {object} o { claim, interp, place, v, lang: 'en'|'ar', size: 'square'|'story', claimIndex }  claimIndex = 1-based position (AR docket shows it in Eastern digits)
 */
export function shareCardSVG(o) {
  const { claim, interp, place, v, lang, size } = o;
  const s = STR[lang];
  const rtl = lang === 'ar';
  const story = size === 'story';
  const W = 1080, H = story ? 1920 : 1080;
  const ML = 96, MR = W - 96;                 // content column
  const display = rtl ? FONT.displayAr : FONT.displayEn;
  const ui = rtl ? FONT.uiAr : FONT.uiEn;
  const vColor = VERDICT_COLOR[v.interval_verdict_key || v.verdict_key] || C.ink2;
  const claimNo = lang === 'ar' ? toE(o.claimIndex || 1) : claim.id;

  const url = `https://ahmedalsharqwi2-gif.github.io/proverb-court/app/#lang=${lang}&claim=${claim.id}&interp=${interp.id}&place=${place}`;

  // Anchors: SVG start/end follow each element's own direction, so every
  // text sets direction explicitly (Arabic rtl, Latin ltr) and 'start'
  // always means the reading-start edge. Position xStart/xEnd accordingly.
  const xStart = rtl ? MR : ML;
  const xEnd = rtl ? ML : MR;
  const aStart = 'start';
  const aEnd = 'end';

  // header
  const headY = story ? 268 : 148;
  const iconX = rtl ? MR - 44 : ML;
  let g = `<rect width="${W}" height="${H}" fill="${C.bg}"/>`;
  g += `<rect x="48" y="48" width="${W - 96}" height="${H - 96}" rx="48" fill="${C.surface}"/>`;
  g += `<g transform="translate(${iconX} ${headY - 40}) scale(2)" fill="none" stroke="${C.brand}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${SCALES_PATH}</g>`;
  g += `<text x="${rtl ? MR - 60 : ML + 60}" y="${headY}" font-family="${ui}" font-weight="700" font-size="30" letter-spacing="${rtl ? 0 : 3.6}" fill="${C.brand}" text-anchor="${aStart}" direction="${rtl ? 'rtl' : 'ltr'}">${esc(s.wordmark)}</text>`;
  const placeLabel = (PLACES[place] || { en: place, ar: place })[lang];
  g += `<text x="${xEnd}" y="${headY}" font-family="${ui}" font-weight="600" font-size="26" fill="${C.ink2}" text-anchor="${aEnd}" direction="${rtl ? 'rtl' : 'ltr'}">${esc(`${s.caseW} ${num(claimNo, lang)} · ${placeLabel}`)}</text>`;

  // proverb
  const provSize = story ? (rtl ? 80 : 76) : (rtl ? 60 : 64);
  const provLh = provSize * (rtl ? (story ? 1.6 : 1.45) : 1.25);
  const maxChars = Math.floor((MR - ML) / (provSize * (rtl ? 0.62 : 0.52)));
  const provLines = wrapText(rtl ? claim.text_ar : claim.text_en, maxChars, 3);
  let py = story ? 420 : 260;
  for (const line of provLines) {
    g += `<text x="${xStart}" y="${py}" font-family="${display}" font-weight="600" font-size="${provSize}" fill="${C.ink}" text-anchor="${aStart}" direction="${rtl ? 'rtl' : 'ltr'}">${esc(line)}</text>`;
    py += provLh;
  }

  // gloss (interpretation label, one line)
  const gloss = rtl ? interp.label_ar : interp.label_en;
  const glossLine = wrapText(gloss, Math.floor((MR - ML - (story ? 0 : 230)) / 15), 1)[0] || '';
  g += `<text x="${xStart}" y="${py + 22}" font-family="${ui}" font-style="${rtl ? 'normal' : 'italic'}" font-size="30" fill="${C.ink2}" text-anchor="${aStart}" direction="${rtl ? 'rtl' : 'ltr'}">${esc(glossLine)}</text>`;

  // stats panel
  const spY = story ? 1020 : 580;
  const spH = story ? 340 : 230;
  g += `<rect x="${ML}" y="${spY}" width="${MR - ML}" height="${spH}" rx="36" fill="${C.tint}"/>`;
  const hl = headline(v, lang);
  const bigSize = story ? 144 : 120;
  const bigX = rtl ? MR - 70 : ML + 70;
  g += `<text x="${bigX}" y="${spY + spH / 2 + bigSize * 0.18}" font-family="${ui}" font-weight="700" font-size="${bigSize}" fill="${vColor}" text-anchor="${aStart}" direction="${rtl ? 'rtl' : 'ltr'}">${esc(hl.big)}</text>`;
  // subs sit beside the big number, clear of the stamp zone at the panel's end
  const subX = rtl ? MR - 380 : ML + 380;
  g += `<text x="${subX}" y="${spY + spH / 2 - 14}" font-family="${ui}" font-size="34" fill="${C.ink}" text-anchor="${aStart}" direction="${rtl ? 'rtl' : 'ltr'}">${esc(hl.sub1)}</text>`;
  g += `<text x="${subX}" y="${spY + spH / 2 + 44}" font-family="${ui}" font-size="34" fill="${C.ink}" text-anchor="${aStart}" direction="${rtl ? 'rtl' : 'ltr'}">${esc(hl.sub2)}</text>`;

  // stamp
  if (story) {
    // 360px stamp, centered, overlapping the stats panel's top edge by 60px
    g += stampSvg(W / 2, spY - 120, 360, v.interval_verdict_key || v.verdict_key, lang, rtl ? 8 : -8);
  } else {
    // 300px stamp on the stats panel's top-end corner, 40px up, 24px bleed
    // toward the end — kept fully inside the canvas
    const cx = rtl ? ML + 150 - 24 : MR - 150 + 24;
    g += stampSvg(cx, spY + 30, 300, v.interval_verdict_key || v.verdict_key, lang, rtl ? 8 : -8);
  }

  // footer: QR + see-the-evidence + URL
  // Muse spec: the QR does not mirror — bottom-left in both languages
  // (inline-end in AR), URL text to its right (right-aligned in AR).
  const qrX = ML;
  const fY = story ? 1440 : H - 96 - 160;
  g += qrRects(url, qrX, fY, 160, 16);
  const txX = rtl ? MR : qrX + 192;
  g += `<text x="${txX}" y="${fY + 58}" font-family="${ui}" font-size="24" fill="${C.ink2}" text-anchor="${aStart}" direction="${rtl ? 'rtl' : 'ltr'}">${esc(s.see)}</text>`;
  const aLatin = rtl ? 'end' : 'start';
  g += `<text x="${txX}" y="${fY + 108}" font-family="${ui}" font-weight="600" font-size="26" fill="${C.brand}" text-anchor="${aLatin}" direction="ltr">${esc(s.site)}</text>`;
  g += `<text x="${txX}" y="${fY + 148}" font-family="${ui}" font-weight="600" font-size="22" fill="${C.ink2}" text-anchor="${aLatin}" direction="ltr">${esc(`${claim.id}/${interp.id}/${place}`)}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Proverb Court verdict card">${g}</svg>`;
}

/** All four cards (2 sizes × 2 languages) for one verdict. */
export function allCards({ claim, interp, place, v, claimIndex }) {
  const out = [];
  for (const lang of ['en', 'ar']) {
    for (const size of ['square', 'story']) {
      out.push({ lang, size, svg: shareCardSVG({ claim, interp, place, v, lang, size, claimIndex }) });
    }
  }
  return out;
}

// ── DOM panel ────────────────────────────────────────────────────────────────

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

/**
 * Share panel: four card previews with SVG downloads. Returns null until a
 * bet + reveal exist (the caller renders it only in that state anyway).
 */
export function buildSharePanel({ claim, interp, place, v, bet, claimIndex, t }) {
  if (!bet || !v || v.verdict_key === 'not_testable') return null;
  const section = el('section', 'share-section');
  section.id = 'share';
  section.append(el('h3', 'box-title', t('share.title')));
  const grid = el('div', 'share-grid');
  for (const card of allCards({ claim, interp, place, v, claimIndex })) {
    const cell = el('figure', 'share-cell');
    const holder = el('div', 'share-preview');
    holder.innerHTML = card.svg;
    const cap = el('figcaption', 'share-cap', `${card.lang === 'ar' ? 'العربية' : 'English'} · ${card.size === 'story' ? '1080×1920' : '1080×1080'}`);
    const btn = el('button', 'btn btn-ghost share-dl', t('share.download'));
    btn.type = 'button';
    btn.addEventListener('click', () => {
      const blob = new Blob([card.svg], { type: 'image/svg+xml' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `proverb-court-${claim.id}-${place}-${card.lang}-${card.size}.svg`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
    cell.append(holder, cap, btn);
    grid.append(cell);
  }
  section.append(grid);
  return section;
}
