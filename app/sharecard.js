// sharecard.js — shareable verdict cards, Direction 2 "The Courtroom Paper".
//
// One scene (a flat list of drawing ops) is built per card from the frozen
// verdict, then serialised twice: to SVG (preview + SVG download) and to a
// canvas (PNG export, see cardpng.js). Layout is measured, not guessed: the
// same measure function drives wrapping, fitting and the overlap check.
// Every number on a card is read from the verdict object. Nothing is
// recomputed, nothing is a placeholder. See docs/CARDS.md and
// docs/CARD_DATA_CONTRACT.md.

import qrcode from './vendor/qrcode.js';
import { STAMP_TEXT } from '../engine/verdicts.js';
import { PLACES, getLang } from './i18n.js';

// ── tokens (mirror app/style.css :root) ──────────────────────────────────────
export const C = {
  bg: '#FFFBF2', surface: '#FFFFFF', tint: '#FFF6E9', tintDark: '#F3E9D7',
  ink: '#1F2A2E', ink2: '#52635E', line: '#EDDFC9', brand: '#0A6B5C',
  ok: '#177245', no: '#B23A1D', warn: '#8A5A00',
};
const VERDICT_COLOR = {
  supported: C.ok, partially_supported: C.warn, not_supported: C.no,
  inconclusive: C.warn, insufficient_data: C.ink2, not_testable: C.ink2,
};
export const FAM = {
  displayEn: 'Fraunces', displayAr: 'El Messiri',
  uiEn: 'IBM Plex Sans', uiAr: 'IBM Plex Sans Arabic',
};
const FALLBACK = {
  Fraunces: 'Georgia, serif', 'El Messiri': 'Amiri, serif',
  'IBM Plex Sans': 'system-ui, sans-serif', 'IBM Plex Sans Arabic': '"IBM Plex Sans", system-ui, sans-serif',
};
export const fontCss = (fam) => `"${fam}", ${FALLBACK[fam] || 'sans-serif'}`;

export const SITE_BASE = 'https://ahmedalsharqwi2-gif.github.io/proverb-court/app/';

// Card strings. Arabic here is for Sanad's review (see docs/CARDS.md).
export const CARD_STR = {
  en: {
    wordmark: 'PROVERB COURT', docket: 'CASE', defLabel: 'THE DEFINITION TESTED',
    see: 'See the evidence',
    yearsHit: 'Years hit', chance: 'Chance baseline', interval: '95% interval',
    condYears: 'Years meeting the condition', condHit: 'Condition years that hit', baseRate: 'Base rate, all years', share2: 'Share in other years',
    diffCI: '95% interval of the difference', pLamb: 'Chance for a lamb ending',
    bigHit: 'of years met the definition', bigCond: 'rate in years meeting the condition',
    bigShare: 'easterly share in condition years', bigLamb: 'lamb ending after a lion start',
    of: 'of', pts: 'pts', to: 'to',
    attrib: 'Data: ERA5 reanalysis via Open-Meteo (CC BY 4.0), 1950-2025. A model estimate, not station records. Result for this definition only.',
    undecided: 'The data cannot decide.',
    // UI
    betFirst: 'Bet first to share', preparing: 'Preparing…', shareBtn: 'Share', copyLink: 'Copy link', copied: 'Link copied',
    dlPng: 'Download PNG', dlSvg: 'SVG', dlAll: 'Download all 4 (PNG)', failed: 'Could not prepare the card. Try again.',
    shareTitle: 'Proverb Court verdict',
  },
  ar: {
    wordmark: 'محكمة الأمثال', docket: 'قضية', defLabel: 'التعريف المُختبَر',
    see: 'اطّلع على الأدلة',
    yearsHit: 'السنوات المؤيدة', chance: 'احتمال الصدفة', interval: 'فاصل الثقة ٩٥٪',
    condYears: 'سنوات تحقق المُحفِّز', condHit: 'سنوات المُحفِّز التي تبعتها النتيجة', baseRate: 'النسبة الأساسية (كل السنوات)', share2: 'النسبة في باقي السنوات',
    diffCI: 'فاصل الثقة ٩٥٪ للفرق', pLamb: 'احتمال نهاية «حمل»',
    bigHit: 'من السنوات حقّقت التعريف', bigCond: 'النسبة في سنوات المُحفِّز',
    bigShare: 'نسبة أيام الرياح الشرقية في سنوات المُحفِّز', bigLamb: 'نهاية «حمل» بعد بداية «أسد»',
    of: 'من', pts: 'نقطة مئوية', to: 'إلى',
    attrib: 'البيانات: إعادة تحليل ERA5 عبر Open-Meteo (CC BY 4.0)، ١٩٥٠–٢٠٢٥. قيم مقدَّرة بنموذج وليست سجلات محطات. النتيجة لهذا التعريف فقط.',
    undecided: 'البيانات لا تحسم.',
    betFirst: 'راهن أولًا لتتمكّن من المشاركة', preparing: 'نجهّز البطاقة…', shareBtn: 'شارك', copyLink: 'انسخ الرابط', copied: 'تم نسخ الرابط',
    dlPng: 'نزّل PNG', dlSvg: 'نزّل SVG', dlAll: 'نزّل البطاقات الأربع (PNG)', failed: 'تعذّر تجهيز البطاقة. حاول مرة أخرى.',
    shareTitle: 'حكم محكمة الأمثال',
  },
};

// ── number formatting (Eastern digits and separators in AR) ─────────────────
const EASTERN = '٠١٢٣٤٥٦٧٨٩';
const toE = (s) => String(s).replace(/[0-9]/g, (d) => EASTERN[+d]).replace(/\./g, '٫');
const num = (n, lang) => (lang === 'ar' ? toE(n) : String(n));
const fix = (x, d) => (x * 100).toFixed(d).replace(/\.0$/, '');
export const pct = (x, lang, d = 0) => (lang === 'ar' ? toE(fix(x, d)) + '٪' : fix(x, d) + '%');
const signed = (x, lang, d = 1) => {
  const raw = (Math.abs(x) * 100).toFixed(d).replace(/\.0$/, '');
  const sign = x < 0 ? '\u2212' : x > 0 ? '+' : '';
  return (lang === 'ar' ? toE(raw) : raw) .replace(/^/, sign);
};

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ── measuring ────────────────────────────────────────────────────────────────
// cardpng.js installs a canvas-backed measurer once fonts are loaded. Without
// one (node tests, first paint) a character-budget estimate is used.
let measurer = null;
export function setMeasurer(fn) { measurer = fn; }
function estimate(text, fam, weight, size, ls) {
  const arabic = /[؀-ۿ]/.test(text);
  const base = arabic ? 0.5 : (fam === FAM.displayEn ? 0.5 : 0.47);   // calibrated against canvas widths in e2e/
  const bold = weight >= 700 ? 1.04 : 1;
  return String(text).length * size * base * bold + String(text).length * (ls || 0);
}
export function measureText(text, fam, weight, size, ls = 0) {
  if (measurer) return measurer(text, fam, weight, size, ls);
  return estimate(text, fam, weight, size, ls);
}

/** Greedy word wrap by measured width; ellipsis when text is left over. */
export function wrapByMeasure(text, maxW, maxLines, fam, weight, size) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  let i = 0;
  for (; i < words.length; i++) {
    const next = cur ? `${cur} ${words[i]}` : words[i];
    if (measureText(next, fam, weight, size) <= maxW || !cur) { cur = next; continue; }
    lines.push(cur); cur = words[i];
    if (lines.length === maxLines) break;
  }
  let truncated = false;
  if (lines.length < maxLines) { if (cur) lines.push(cur); if (i < words.length) truncated = true; }
  else truncated = true;
  if (truncated && lines.length) {
    let last = lines[lines.length - 1].replace(/…$/, '');
    while (last.length > 1 && measureText(last + '…', fam, weight, size) > maxW) last = last.replace(/\s*\S+$/, '') || last.slice(0, -1);
    lines[lines.length - 1] = last + '…';
  }
  return { lines: lines.slice(0, maxLines), truncated };
}

// ── model: what the card says, straight from the verdict ────────────────────
/**
 * Pick the headline, ledger rows and interval for one card. Pure: the only
 * inputs are the verdict fields; every figure is formatted, never computed
 * (the one exception is the difference sign, which is formatting).
 */
export function cardModel(v, lang) {
  const s = CARD_STR[lang];
  // The ruling is the frozen verdict_key (what the verdict page stamps). interval_verdict_key is
  // a separate interval-only classification and can disagree with it (e.g. C2/Cairo).
  const key = v.verdict_key;
  let big; let bigLabel; let rows;
  if (v.p_lamb_given_lion != null) {
    big = pct(v.p_lamb_given_lion, lang); bigLabel = s.bigLamb;
    rows = [
      [s.yearsHit, `${num(v.lion_lamb_hits, lang)} ${s.of} ${num(v.lion_n ?? v.cond_n, lang)}`],
      [s.chance, pct(v.chance_baseline ?? 1 / 3, lang, 1)],
      [s.interval, `${pct(v.lamb_lion_lower, lang)} ${s.to} ${pct(v.lamb_lion_upper, lang)}`],
    ];
  } else if (v.welch_diff != null) {
    big = pct(v.trigger_mean_share, lang); bigLabel = s.bigShare;
    rows = [
      [s.condYears, `${num(v.cond_n, lang)} ${s.of} ${num(v.n, lang)}`],
      [s.share2, pct(v.nontrigger_mean_share, lang)],
      [s.diffCI, `${signed(v.welch_lower, lang)} ${s.to} ${signed(v.welch_upper, lang)} ${s.pts}`],
    ];
  } else if (v.diff_estimate != null && v.conditional_rate != null) {
    big = pct(v.conditional_rate, lang); bigLabel = s.bigCond;
    rows = [
      [s.condHit, `${num(v.hitYears, lang)} ${s.of} ${num(v.n, lang)}`],
      [s.baseRate, pct(v.base_rate, lang, 1)],
      [s.diffCI, `${signed(v.diff_lower, lang)} ${s.to} ${signed(v.diff_upper, lang)} ${s.pts}`],
    ];
  } else {
    big = pct(v.hitRate, lang); bigLabel = s.bigHit;
    rows = [
      [s.yearsHit, `${num(v.hitYears, lang)} ${s.of} ${num(v.n, lang)}`],
      [s.chance, pct(v.chance_baseline, lang, 1)],
      [s.interval, `${pct(v.lower, lang)} ${s.to} ${pct(v.upper, lang)}`],
    ];
  }
  return { key, big, bigLabel, rows, undecided: key === 'inconclusive' || key === 'insufficient_data' };
}

/** Live deep link the QR encodes. base defaults to the running origin. */
export function cardBase(o = {}) {
  if (o.baseUrl) return o.baseUrl;
  if (typeof location !== 'undefined' && /^https?:/.test(location.protocol || '')) {
    return location.origin + location.pathname.replace(/index\.html$/, '');
  }
  return SITE_BASE;
}
export function cardUrl({ claim, interp, place, lang, baseUrl }) {
  return `${cardBase({ baseUrl })}#lang=${lang}&claim=${claim.id}&interp=${interp.id}&place=${place}`;
}
// Contract name proverb-court-<claim>-<place>-<lang>-<size>; a claim's second and later
// interpretations add their id so two downloads can never overwrite each other.
export const cardFileName = (o, ext = 'png') => {
  const extra = o.interp && o.interp.id !== `${o.claim.id}-a` ? `-${o.interp.id}` : '';
  return `proverb-court-${o.claim.id}${extra}-${o.place}-${o.lang}-${o.size}.${ext}`;
};

// ── scene ops ────────────────────────────────────────────────────────────────
// text: {k:'text', x, y, text, fam, weight, size, color, align:'left'|'center'|'right', dir, ls, italic}
// rect/line/circle/path/qr/stamp as below. All coordinates are canvas pixels.

const SCALES_PATH = 'M12 3v18M8 21h8M4 7h16M6 7l-2.5 6a3 3 0 0 0 5 0L6 7zM18 7l-2.5 6a3 3 0 0 0 5 0L18 7z';

function T(x, y, text, fam, weight, size, color, align, dir, extra = {}) {
  return { k: 'text', x, y, text, fam, weight, size, color, align, dir, ...extra };
}

function qrOp(url, x, y, box) {
  const q = qrcode(0, 'M');
  q.addData(url);
  q.make();
  const count = q.getModuleCount();
  const cell = Math.floor((box - 24) / count);          // whole pixels: crisp modules
  const size = cell * count;
  const off = Math.floor((box - size) / 2);
  const cells = [];
  for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (q.isDark(r, c)) cells.push([c, r]);
  return { k: 'qr', x, y, box, cell, count, ox: x + off, oy: y + off, cells, quietModules: Math.floor(off / cell), url };
}

/**
 * Build the scene for one card.
 * @param {object} o { claim, interp, place, v, lang, size: 'square'|'story', claimIndex, baseUrl? }
 */
export function buildCardScene(o) {
  const { claim, interp, place, v, lang, size } = o;
  const s = CARD_STR[lang];
  const rtl = lang === 'ar';
  const story = size === 'story';
  const W = 1080; const H = story ? 1920 : 1080;
  const ML = 88; const MR = W - 88; const CW = MR - ML;
  const dir = rtl ? 'rtl' : 'ltr';
  const start = rtl ? 'right' : 'left';
  const end = rtl ? 'left' : 'right';
  const xS = rtl ? MR : ML; const xE = rtl ? ML : MR;
  const dispFam = rtl ? FAM.displayAr : FAM.displayEn;
  const uiFam = rtl ? FAM.uiAr : FAM.uiEn;
  const model = cardModel(v, lang);
  const vColor = VERDICT_COLOR[model.key] || C.ink2;
  const url = cardUrl({ claim, interp, place, lang, baseUrl: o.baseUrl });
  const shortUrl = url.split('#')[0].replace(/^https?:\/\//, '').replace(/\/$/, '');
  const claimNo = claim.id;  // same case id in both languages; docket position can drift when ordering changes
  const placeLabel = (PLACES[place] || { en: place, ar: place })[lang];
  const ops = [];
  const issues = [];

  // paper + double frame (no shadows, flat print)
  ops.push({ k: 'rect', x: 0, y: 0, w: W, h: H, fill: C.bg });
  ops.push({ k: 'rect', x: 36, y: 36, w: W - 72, h: H - 72, stroke: C.ink, sw: 3 });
  ops.push({ k: 'rect', x: 48, y: 48, w: W - 96, h: H - 96, stroke: C.ink, sw: 1 });

  // masthead
  const mastY = story ? 262 : 132;
  const icon = { k: 'path', d: SCALES_PATH, x: rtl ? xS - 44 : xS, y: mastY - 36, scale: 1.8, stroke: C.brand, sw: 1.5 };
  ops.push(icon);
  ops.push(T(rtl ? xS - 60 : xS + 60, mastY, s.wordmark, uiFam, 700, 30, C.ink, start, dir, { ls: rtl ? 0 : 4 }));
  ops.push(T(xE, mastY, `${s.docket} ${num(claimNo, lang)} · ${placeLabel}`, uiFam, 600, 26, C.ink2, end, dir));
  ops.push({ k: 'line', x1: ML, y1: mastY + 24, x2: MR, y2: mastY + 24, stroke: C.ink, sw: 4 });
  ops.push({ k: 'line', x1: ML, y1: mastY + 33, x2: MR, y2: mastY + 33, stroke: C.ink, sw: 1.5 });
  let y = mastY + 33 + (story ? 56 : 40);

  // proverb: spec sizes, max 3 lines
  const provText = rtl ? claim.text_ar : claim.text_en;
  const provBase = story ? (rtl ? 80 : 76) : (rtl ? 68 : 64);
  // Spec sizes first. A saying that needs more than 3 lines steps down 4px at a
  // time (never past ~72% of spec) rather than being cut: a clipped proverb
  // would misquote it. Still too long -> flagged, not hidden.
  let provSize = provBase;
  let prov = wrapByMeasure(provText, CW, 3, dispFam, 700, provSize);
  while (prov.truncated && provSize > Math.round(provBase * 0.72)) {
    provSize -= 4;
    prov = wrapByMeasure(provText, CW, 3, dispFam, 700, provSize);
  }
  if (provSize < provBase) issues.push(`info: proverb set at ${provSize}px (spec ${provBase}px) to avoid clipping`);
  if (prov.truncated) issues.push('proverb truncated');
  const provLh = provSize * (rtl ? (story ? 1.45 : 1.42) : 1.22);
  for (const line of prov.lines) {
    y += provLh;
    ops.push(T(xS, y - provLh * (rtl ? 0.22 : 0.2), line, dispFam, 700, provSize, C.ink, start, dir));
  }
  y += 18;

  // footer geometry first (pinned to the bottom), so the middle can fit to it
  const footTop = story ? 1676 - 160 : H - 48 - 20 - 160;
  const ruleY = footTop - 24;

  // stats zone dimensions
  const stampD = story ? 320 : 300;
  const bigSize = story ? 128 : 112;
  const rowH = story ? 54 : 40;
  const rowFont = story ? 30 : 26;

  // definition: only where space permits
  const needBelow = story
    ? 20 + stampD + 24 + bigSize * 0.82 + 44 + 30 + model.rows.length * rowH + (model.undecided ? 50 : 0) + 10
    : stampD - 6;
  const room = ruleY - y - needBelow - 8;
  const defFont = story ? 26 : 24;
  const defLh = defFont * (rtl ? 1.5 : 1.38);
  const defMaxLines = story ? 5 : 2;
  const defText = rtl ? interp.label_ar : interp.label_en;
  const d = wrapByMeasure(defText, CW, defMaxLines, uiFam, 400, defFont);
  const defH = 38 + d.lines.length * defLh + 10;
  // show the definition whole or not at all: a clipped definition would misstate what was tested
  if (!d.truncated && defH <= room) {
    y += 8;
    ops.push(T(xS, y + 20, s.defLabel, uiFam, 700, 20, C.brand, start, dir, { ls: rtl ? 0 : 2.4 }));
    y += 30;
    for (const line of d.lines) {
      y += defLh;
      ops.push(T(xS, y - defLh * 0.26, line, uiFam, 400, defFont, C.ink2, start, dir, { italic: !rtl }));
    }
    y += 10;
  } else {
    issues.push('definition omitted for space');
  }

  const stampWord = (STAMP_TEXT[model.key] || STAMP_TEXT.insufficient_data)[lang];
  const stampOp = (cx, cy) => ({ k: 'stamp', cx, cy, d: stampD, color: vColor, word: stampWord, sub: s.wordmark, rot: rtl ? 8 : -8, fam: dispFam, subFam: uiFam, dir, rtl });

  if (story) {
    // stamp centred, then the big figure and the ledger
    y += 20;
    ops.push(stampOp(W / 2, y + stampD / 2));
    y += stampD + 24;
    y += bigSize * 0.82;
    ops.push(T(W / 2, y, model.big, FAM.uiEn === uiFam ? uiFam : uiFam, 700, bigSize, vColor, 'center', dir));
    y += 44;
    ops.push(T(W / 2, y, model.bigLabel, uiFam, 400, 28, C.ink2, 'center', dir));
    y += 30;
    for (const [lab, val] of model.rows) {
      y += rowH;
      ops.push(...ledgerRow(lab, val, ML, MR, y, uiFam, rowFont, rtl));
    }
    if (model.undecided) { y += 50; ops.push(T(W / 2, y, s.undecided, uiFam, 600, 30, C.warn, 'center', dir)); }
  } else {
    // big figure + ledger on the start side, stamp on the end side
    const zoneTop = y;
    const colW = CW - stampD + 24 - 36;
    const bx0 = rtl ? MR - colW : ML; const bx1 = rtl ? MR : ML + colW;
    let by = zoneTop + bigSize * 0.86;
    ops.push(T(xS, by, model.big, uiFam, 700, bigSize, vColor, start, dir));
    by += 34;
    const lab = wrapByMeasure(model.bigLabel, colW, 1, uiFam, 400, 24).lines[0];
    ops.push(T(xS, by, lab, uiFam, 400, 24, C.ink2, start, dir));
    by += 14;
    for (const [l, val] of model.rows) {
      by += rowH;
      ops.push(...ledgerRow(l, val, bx0, bx1, by, uiFam, rowFont, rtl));
    }
    if (model.undecided) { by += 38; ops.push(T(xS, by, s.undecided, uiFam, 600, 26, C.warn, start, dir)); }
    const cx = rtl ? ML + stampD / 2 - 16 : MR - stampD / 2 + 16;
    ops.push(stampOp(cx, zoneTop + stampD / 2 - 6));
    y = Math.max(by, zoneTop + stampD - 6);
  }
  if (y > ruleY - 8) issues.push(`content (${Math.round(y)}) runs into footer rule (${ruleY})`);

  // footer: rule, QR (never mirrored), text
  ops.push({ k: 'line', x1: ML, y1: ruleY, x2: MR, y2: ruleY, stroke: C.ink, sw: 1.5 });
  const qr = qrOp(url, ML, footTop, 160);
  // QR stays at the physical left in both languages (it is not text); text sits beside it.
  ops.push(qr);
  const tx0 = ML + 160 + 32;
  const tw = MR - tx0;
  const tAlign = rtl ? 'right' : 'left';
  const tx = rtl ? MR : tx0;
  ops.push(T(tx, footTop + 24, s.see, uiFam, 600, 22, C.ink2, tAlign, dir));
  let uSize = 26;
  while (uSize > 18 && measureText(shortUrl, FAM.uiEn, 600, uSize) > tw) uSize -= 1;
  ops.push(T(tx, footTop + 58, shortUrl, FAM.uiEn, 600, uSize, C.brand, tAlign, 'ltr'));
  const at = wrapByMeasure(s.attrib, tw, 3, uiFam, 400, 19);
  if (at.truncated) issues.push('attribution truncated');
  at.lines.forEach((line, i) => ops.push(T(tx, footTop + 92 + i * (rtl ? 28 : 25), line, uiFam, 400, 19, C.ink2, tAlign, dir)));

  return { W, H, lang, size, dir, ops, url, shortUrl, model, issues, claimId: claim.id, place };
}

function ledgerRow(label, value, x0, x1, y, fam, size, rtl) {
  const dir = rtl ? 'rtl' : 'ltr';
  const lw = measureText(label, fam, 400, size);
  const vw = measureText(value, fam, 600, size);
  const out = [];
  const labelX = rtl ? x1 : x0; const valueX = rtl ? x0 : x1;
  out.push(T(labelX, y, label, fam, 400, size, C.ink, rtl ? 'right' : 'left', dir));
  out.push(T(valueX, y, value, fam, 600, size, C.ink, rtl ? 'left' : 'right', dir));
  // dotted leader between them, only if there is room
  const gapA = rtl ? x1 - lw - 14 : x0 + lw + 14;
  const gapB = rtl ? x0 + vw + 14 : x1 - vw - 14;
  if (Math.abs(gapB - gapA) > 20) out.push({ k: 'line', x1: Math.min(gapA, gapB), y1: y - 6, x2: Math.max(gapA, gapB), y2: y - 6, stroke: C.ink2, sw: 2.2, dash: [0.1, 8], cap: 'round' });
  else out[0].tight = true;
  return out;
}

// ── scene checks (text boxes, margins, overlap) ─────────────────────────────
export function textBox(op) {
  const w = measureText(op.text, op.fam, op.weight, op.size, op.ls || 0);
  const x0 = op.align === 'left' ? op.x : op.align === 'right' ? op.x - w : op.x - w / 2;
  const digitsOnly = /^[0-9٠-٩%٪٫., \u2212+]+$/.test(op.text);   // no descenders
  return { x0, x1: x0 + w, y0: op.y - op.size * (digitsOnly ? 0.74 : 0.92), y1: op.y + op.size * (digitsOnly ? 0.06 : 0.3), w };
}
/** Returns a list of problems: text outside the safe area or overlapping other text/stamp/QR. */
export function validateScene(scene) {
  const probs = [...scene.issues.filter((i) => !/omitted|^info:/.test(i))];
  const items = [];
  for (const op of scene.ops) {
    if (op.k === 'text') {
      const b = textBox(op);
      items.push({ n: `text "${op.text.slice(0, 24)}"`, ...b });
      if (b.x0 < 72 - 1 || b.x1 > scene.W - 72 + 1) {
        // only the stamp may bleed; text may not leave the 72px safe margin
        probs.push(`text outside 72px margin: "${op.text.slice(0, 30)}" (${Math.round(b.x0)}..${Math.round(b.x1)})`);
      }
      if (scene.size === 'story' && (b.y0 < 200 - 1 || b.y1 > 1680 + 1)) probs.push(`text outside story safe zone: "${op.text.slice(0, 30)}"`);
    } else if (op.k === 'stamp') {
      const r = op.d / 2 * 0.98;
      items.push({ n: 'stamp', x0: op.cx - r, x1: op.cx + r, y0: op.cy - r, y1: op.cy + r, round: true });
    } else if (op.k === 'qr') {
      items.push({ n: 'qr', x0: op.x, x1: op.x + op.box, y0: op.y, y1: op.y + op.box });
    }
  }
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i]; const b = items[j];
      const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
      const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (ox > 2 && oy > 2) {
        // text vs round stamp: test against the circle, not its bounding box
        const circ = a.round ? a : b.round ? b : null;
        const other = circ === a ? b : a;
        if (circ) {
          const cx = (circ.x0 + circ.x1) / 2; const cy = (circ.y0 + circ.y1) / 2; const r = (circ.x1 - circ.x0) / 2;
          const nx = Math.max(other.x0, Math.min(cx, other.x1)); const ny = Math.max(other.y0, Math.min(cy, other.y1));
          if ((nx - cx) ** 2 + (ny - cy) ** 2 >= r * r) continue;
        }
        probs.push(`overlap: ${a.n} / ${b.n}`);
      }
    }
  }
  return probs;
}

// ── SVG serialiser ───────────────────────────────────────────────────────────
function fontAttr(op) {
  return `font-family="${esc(fontCss(op.fam))}" font-weight="${op.weight}" font-size="${op.size}"${op.italic ? ' font-style="italic"' : ''}`;
}
function svgText(op) {
  const rtl = op.dir === 'rtl';
  const anchor = op.align === 'center' ? 'middle'
    : op.align === 'left' ? (rtl ? 'end' : 'start')
      : (rtl ? 'start' : 'end');
  const ls = op.ls ? ` letter-spacing="${op.ls}"` : '';
  return `<text x="${+op.x.toFixed(2)}" y="${+op.y.toFixed(2)}" ${fontAttr(op)} fill="${op.color}" text-anchor="${anchor}" direction="${op.dir}" unicode-bidi="embed"${ls}>${esc(op.text)}</text>`;
}
function stampParts(op) {
  const r = op.d / 2; const d = op.d;
  const wordSize = Math.min(d * 0.15, d * 0.7 / Math.max(1, measureText(op.word, op.fam, 700, 1)));
  return { r, wordSize, subSize: d * 0.045, d };
}
function svgStamp(op) {
  const { r, wordSize, subSize, d } = stampParts(op);
  return `<g transform="translate(${op.cx} ${op.cy}) rotate(${op.rot})" opacity="0.94">
<circle r="${r}" fill="none" stroke="${op.color}" stroke-width="${+(d * 0.024).toFixed(2)}"/>
<circle r="${r}" fill="none" stroke="${op.color}" stroke-width="${+(d * 0.024).toFixed(2)}" opacity="0.3" transform="translate(${+(d * 0.012).toFixed(2)} ${+(d * 0.008).toFixed(2)})"/>
<circle r="${+(r - d * 0.055).toFixed(2)}" fill="none" stroke="${op.color}" stroke-width="${+(d * 0.012).toFixed(2)}"/>
<text y="${+(wordSize * 0.2 - d * 0.02).toFixed(2)}" font-family="${esc(fontCss(op.fam))}" font-weight="700" font-size="${+wordSize.toFixed(2)}" fill="${op.color}" text-anchor="middle" direction="${op.dir}" unicode-bidi="embed">${esc(op.word)}</text>
<text y="${+(d * 0.15).toFixed(2)}" font-family="${esc(fontCss(op.subFam))}" font-weight="700" font-size="${+subSize.toFixed(2)}" fill="${op.color}" text-anchor="middle" direction="${op.dir}"${op.rtl ? '' : ` letter-spacing="${+(d * 0.008).toFixed(2)}"`}>${esc(op.sub)}</text>
</g>`;
}
export function sceneToSVG(scene, { defs = '' } = {}) {
  let g = '';
  for (const op of scene.ops) {
    if (op.k === 'rect') {
      g += `<rect x="${op.x}" y="${op.y}" width="${op.w}" height="${op.h}"${op.fill ? ` fill="${op.fill}"` : ' fill="none"'}${op.stroke ? ` stroke="${op.stroke}" stroke-width="${op.sw}"` : ''}/>`;
    } else if (op.k === 'line') {
      g += `<line x1="${op.x1}" y1="${op.y1}" x2="${op.x2}" y2="${op.y2}" stroke="${op.stroke}" stroke-width="${op.sw}"${op.dash ? ` stroke-dasharray="${op.dash.join(' ')}" stroke-linecap="${op.cap || 'butt'}"` : ''}/>`;
    } else if (op.k === 'path') {
      g += `<path transform="translate(${op.x} ${op.y}) scale(${op.scale})" d="${op.d}" fill="none" stroke="${op.stroke}" stroke-width="${op.sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (op.k === 'text') {
      g += svgText(op);
    } else if (op.k === 'stamp') {
      g += svgStamp(op);
    } else if (op.k === 'qr') {
      g += `<rect x="${op.x}" y="${op.y}" width="${op.box}" height="${op.box}" rx="10" fill="${C.surface}" stroke="${C.line}" stroke-width="2"/>`;
      let p = '';
      for (const [c, r] of op.cells) p += `M${op.ox + c * op.cell} ${op.oy + r * op.cell}h${op.cell}v${op.cell}h-${op.cell}z`;
      g += `<path d="${p}" fill="${C.ink}" shape-rendering="crispEdges"/>`;
    }
  }
  const label = scene.lang === 'ar' ? 'بطاقة حكم محكمة الأمثال' : 'Proverb Court verdict card';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${scene.W} ${scene.H}" width="${scene.W}" height="${scene.H}" role="img" aria-label="${label}">${defs}${g}</svg>`;
}
export { stampParts };

/** Build one verdict card as an SVG string. Signature kept from the first version. */
export function shareCardSVG(o) {
  return sceneToSVG(buildCardScene(o));
}

/** All four cards (2 languages × 2 sizes) for one verdict. */
export function allCards({ claim, interp, place, v, claimIndex, baseUrl }) {
  const out = [];
  for (const lang of ['en', 'ar']) {
    for (const size of ['square', 'story']) {
      const params = { claim, interp, place, v, lang, size, claimIndex, baseUrl };
      out.push({ lang, size, params, svg: shareCardSVG(params), fileBase: cardFileName(params, '').slice(0, -1) });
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
 * Share panel. States (spec §3):
 *  - no bet yet: one disabled button "Bet first to share", no card, no number;
 *  - ready: four previews with PNG + SVG downloads, share, copy link, download-all;
 *  - generating: the clicked button reads "Preparing…" until the file is ready.
 * Returns null for a not-testable claim (no card exists for it).
 */
export function buildSharePanel({ claim, interp, place, v, bet, claimIndex, t }) {
  if (!v || v.verdict_key === 'not_testable') return null;
  const ui = CARD_STR[getLang() === 'ar' ? 'ar' : 'en'];
  const section = el('section', 'share-section');
  section.id = 'share';
  section.append(el('h2', 'box-title', t('share.title')));
  if (!bet) {
    const b = el('button', 'btn btn-ghost share-locked', ui.betFirst);
    b.type = 'button'; b.disabled = true;
    section.append(b);
    return section;
  }
  const cards = allCards({ claim, interp, place, v, claimIndex });
  const status = el('p', 'share-status');
  status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');

  // lazy: the raster module (and its fonts) loads on the first click
  const png = () => import('./cardpng.js');
  const busy = async (btn, label, fn) => {
    const old = btn.textContent;
    btn.disabled = true; btn.textContent = label; status.textContent = '';
    try { return await fn(); } catch (e) { status.textContent = ui.failed; console.error(e); return null; } finally { btn.disabled = false; btn.textContent = old; }
  };

  const grid = el('div', 'share-grid');
  for (const card of cards) {
    const cell = el('figure', 'share-cell');
    const holder = el('div', 'share-preview');
    holder.innerHTML = card.svg;
    const cap = el('figcaption', 'share-cap', `${card.lang === 'ar' ? 'العربية' : 'English'} · ${card.size === 'story' ? '1080×1920' : '1080×1080'}`);
    const row = el('div', 'share-actions');
    const bPng = el('button', 'btn btn-ghost share-dl', ui.dlPng);
    bPng.type = 'button';
    bPng.addEventListener('click', () => busy(bPng, ui.preparing, async () => { const m = await png(); await m.downloadPNG(card); }));
    const bSvg = el('button', 'btn btn-ghost share-dl share-dl-svg', ui.dlSvg);
    bSvg.type = 'button';
    bSvg.addEventListener('click', () => busy(bSvg, ui.preparing, async () => { const m = await png(); await m.downloadSVG(card); }));
    row.append(bPng, bSvg);
    cell.append(holder, cap, row);
    grid.append(cell);
  }

  // Previews are built with estimated metrics first; once the card fonts load, rebuild them
  // with real ones so the preview matches the PNG exactly.
  png().then((m) => m.ensureCardFonts()).then(() => {
    const holders = grid.querySelectorAll('.share-preview');
    cards.forEach((c, i) => { holders[i].innerHTML = shareCardSVG(c.params); });
  }).catch(() => { /* previews keep the estimated layout; PNG export reports its own errors */ });

  const bar = el('div', 'share-bar');
  const story = cards.find((c) => c.lang === (getLang() === 'ar' ? 'ar' : 'en') && c.size === 'story');
  const bShare = el('button', 'btn share-main', ui.shareBtn);
  bShare.type = 'button';
  bShare.addEventListener('click', () => busy(bShare, ui.preparing, async () => {
    const m = await png();
    const r = await m.shareCard(story, { title: ui.shareTitle });
    if (r === 'copied') status.textContent = ui.copied;
  }));
  const bCopy = el('button', 'btn btn-ghost', ui.copyLink);
  bCopy.type = 'button';
  bCopy.addEventListener('click', async () => {
    const m = await png();
    status.textContent = (await m.copyLink(story.params)) ? ui.copied : ui.failed;
  });
  const bAll = el('button', 'btn btn-ghost', ui.dlAll);
  bAll.type = 'button';
  bAll.addEventListener('click', () => busy(bAll, ui.preparing, async () => { const m = await png(); await m.downloadAll(cards); }));
  bar.append(bShare, bCopy, bAll);

  section.append(bar, status, grid);
  return section;
}
