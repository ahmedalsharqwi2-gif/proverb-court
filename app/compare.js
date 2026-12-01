// app/compare.js — Geographic comparison ("Same saying, other ground")
//
// Design: docs/design/muse-p1-spec.md §1 (Muse consultation, 2026-12-01).
// One claim's verdict side-by-side across its places. The bet belongs to
// the claim: before a bet, every city card is sealed; after a bet, all
// city verdicts reveal together. Switching places never re-asks the bet.
//
// compareTakeaway() is pure and unit-tested (tests/compare.test.js).

import { LOCATIONS } from '../engine/locations.js';
import { t, placeName, getLang, formatNumber, formatPct, PLACES, translations } from './i18n.js';

Object.assign(translations.en, {
  'compare.scale': 'All bars use the same 0–100% scale. The band is the 95% interval; the tick is the chance rate.',
  'compare.nlabel': 'n = ',
  'compare.interval': '95% interval',
  'compare.chance': 'Chance rate',
  'compare.diff': 'Observed minus chance (descriptive, no significance test)',
  'compare.pts': 'percentage points',
  'compare.caveat': 'Each city is tested separately with the same definition. These are side-by-side results, not a test of whether cities differ from each other: a gap between two cities can be chance, and no significance test between cities is run here. Reanalysis data on a coarse grid, not station records.',
  'compare.why': 'The app does not explain why verdicts differ between places. Cities differ in coast, desert and latitude, but this comparison cannot say which, if any, matters.',
  'compare.map': 'Where the places sit (schematic, by grid latitude and longitude; not a basemap).',
  'compare.nav': 'Go to',
  'compare.nav.case': 'This case',
  'compare.nav.explorer': 'Evidence Explorer',
  'compare.nav.lab': 'Science Lab',
  'compare.nav.explorerNeeds': 'Evidence Explorer (place your bet first)',
});
Object.assign(translations.ar, {
  'compare.scale': 'كل الأشرطة بمقياس واحد من ٠ إلى ١٠٠٪. الشريط الملوّن هو فاصل الثقة ٩٥٪، والعلامة هي نسبة الصدفة.',
  'compare.nlabel': 'العدد: ',
  'compare.interval': 'فاصل الثقة ٩٥٪',
  'compare.chance': 'نسبة الصدفة',
  'compare.diff': 'المرصود مطروحًا منه المتوقع بالصدفة (وصفي، دون اختبار للدلالة الإحصائية)',
  'compare.pts': 'نقطة مئوية',
  'compare.caveat': 'كل مدينة تُختبر على حدة بالتعريف نفسه. هذه نتائج متجاورة، وليست اختبارًا لوجود فرق بين المدن: فالفجوة بين مدينتين قد تكون صدفة، ولا يُجرى هنا أي اختبار دلالة بين المدن. البيانات إعادة تحليل على شبكة خشنة، وليست سجلات محطات.',
  'compare.why': 'لا يفسّر التطبيق لماذا تختلف الأحكام بين الأماكن. المدن تختلف في الساحل والصحراء وخط العرض، لكن هذه المقارنة لا تقول أيّها يؤثر، إن كان أيٌّ منها يؤثر.',
  'compare.map': 'مواضع الأماكن (رسم تخطيطي بخط العرض والطول للشبكة، وليس خريطة أساس).',
  'compare.nav': 'انتقل إلى',
  'compare.nav.case': 'هذه القضية',
  'compare.nav.explorer': 'مستكشف الأدلة',
  'compare.nav.lab': 'معمل العلوم',
  'compare.nav.explorerNeeds': 'مستكشف الأدلة (راهن أولًا)',
});

/** Descriptive numbers for one city card (no significance implied). */
export function cmpStats(v) {
  const hr = v.hitRate, ch = v.chance_baseline;
  return { lo: v.lower, hi: v.upper, chance: ch, diffPts: Math.round((hr - ch) * 1000) / 10 };
}

/** Schematic equirectangular positions in a W×H box, longitude scaled by cos(latitude). */
export function mapPoints(ids, W = 320, H = 150, pad = 28) {
  const pts = ids.map((id) => ({ id, lat: GEO[id].lat, lon: GEO[id].lon }));
  const lat0 = pts.reduce((a, p) => a + p.lat, 0) / pts.length;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const xs = pts.map((p) => p.lon * k), ys = pts.map((p) => p.lat);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const sx = maxX > minX ? (W - 2 * pad) / (maxX - minX) : 0;
  const sy = maxY > minY ? (H - 2 * pad) / (maxY - minY) : 0;
  const sc = Math.min(sx || Infinity, sy || Infinity);
  const f = Number.isFinite(sc) ? sc : 1;
  const offX = (W - (maxX - minX) * f) / 2, offY = (H - (maxY - minY) * f) / 2;
  return pts.map((p, i) => ({ id: p.id, x: offX + (xs[i] - minX) * f, y: H - (offY + (ys[i] - minY) * f) }));
}

// Grid-cell centres used for the data (data/*.json lat/lon).
const GEO = Object.fromEntries(LOCATIONS.filter((l) => l.status === 'validated').map((l) => [l.id, { lat: l.lat, lon: l.lon }]));

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

/**
 * Build the takeaway sentence from per-place verdict keys.
 * @param {Array<{place: string, verdictKey: string}>} rows
 * @param {'en'|'ar'} lang
 * @returns {string}
 */
export function compareTakeaway(rows, lang) {
  const holds = rows.filter(r => r.verdictKey === 'supported').map(r => r.place);
  const fails = rows.filter(r => r.verdictKey === 'not_supported').map(r => r.place);
  const undecided = rows.filter(r => r.verdictKey === 'inconclusive').map(r => r.place);
  const nodata = rows.filter(r => !r.verdictKey).map(r => r.place);

  const name = (pid) => (lang === 'ar' ? placeNameAr(pid) : placeNameEn(pid));
  const join = (list) => lang === 'ar'
    ? list.map(name).join(list.length > 2 ? '، ' : ' و')
    : list.length > 1
      ? list.slice(0, -1).map(name).join(', ') + ' and ' + name(list[list.length - 1])
      : name(list[0]);

  const parts = [];
  if (lang === 'ar') {
    const w = () => (parts.length ? 'و' : '');
    if (holds.length) parts.push(`${w()}مدعوم في ${join(holds)}`);
    if (fails.length) parts.push(`${w()}غير مدعوم في ${join(fails)}`);
    if (undecided.length) parts.push(`${w()}الحكم غير حاسم في ${join(undecided)}`);
    let out = parts.join(' ');
    if (nodata.length) out += (out ? '. ' : '') + `${join(nodata)}: لا توجد بيانات كافية`;
    return out ? out + '.' : '';
  }
  if (holds.length) parts.push(`${parts.length ? 's' : 'S'}upported in ${join(holds)}`);
  if (fails.length) parts.push(`${parts.length ? 'n' : 'N'}ot supported in ${join(fails)}`);
  if (undecided.length) parts.push(`${parts.length ? 'i' : 'I'}nconclusive in ${join(undecided)}`);
  let out = parts.join('; ');
  if (nodata.length) out += (out ? '. ' : '') + `${join(nodata)}: not enough data`;
  return out ? out + '.' : '';
}

// Local names via PLACES; small wrappers keep the pure function free of
// global lang state by accepting lang explicitly.
function placeNameAr(pid) { return PLACES[pid]?.ar ?? pid; }
function placeNameEn(pid) { return PLACES[pid]?.en ?? pid; }

/**
 * Majority verdict ink for the takeaway border (warn if all differ).
 */
function takeawayTone(rows) {
  const keys = rows.map(r => r.verdictKey).filter(Boolean);
  const uniq = new Set(keys);
  if (uniq.size === 1) {
    const k = keys[0];
    return k === 'supported' ? 'ok' : (k === 'not_supported' ? 'bad' : 'warn');
  }
  const counts = {};
  for (const k of keys) counts[k] = (counts[k] || 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
  return top === 'supported' ? 'ok' : (top === 'not_supported' ? 'bad' : 'warn');
}

/**
 * Build the comparison section for a claim + interpretation.
 * @returns {HTMLElement|null} null when fewer than 2 places have any entry.
 */
export function buildCompareSection(claim, interp, currentPlace, verdicts, bet) {
  const places = (claim.places || []).filter(pid => verdicts[`${claim.id}/${interp.id}/${pid}`]);
  if (places.length < 2) return null;

  const lang = getLang();
  const rows = places.map(pid => {
    const v = verdicts[`${claim.id}/${interp.id}/${pid}`];
    return { place: pid, verdictKey: v ? v.verdict_key : null, v };
  });

  const section = el('section', 'compare-section');
  section.append(el('h2', 'box-title', t('compare.title')));

  // Bet summary bar — proof the bet survives the switch
  if (bet) {
    const bar = el('p', 'bet-summary',
      t('compare.yourCall') + ' ' + t(bet === 'true' ? 'compare.callHolds' : 'compare.callFails'));
    section.append(bar);
  }

  const grid = el('div', 'compare-grid');
  for (const [i, r] of rows.entries()) {
    grid.append(cityCard(r, bet, i, pidActive(r.place, currentPlace)));
  }
  section.append(grid);
  if (bet) {
    section.append(el('p', 'compare-scale', t('compare.scale')));
    const map = geoMap(rows);
    if (map) section.append(map);
  }

  // The takeaway names verdicts, so it stays sealed until the bet, like the city cards.
  if (bet) {
    const tone = takeawayTone(rows);
    const takeaway = el('p', 'takeaway takeaway-' + tone, compareTakeaway(rows, lang));
    section.append(takeaway);
    section.append(el('p', 'compare-caveat', t('compare.caveat')));
    section.append(el('p', 'compare-caveat', t('compare.why')));
  }
  section.append(compareNav(!!bet));
  return section;
}

function pidActive(pid, current) { return pid === current; }

function cityCard(row, bet, index, active) {
  const card = el('article', 'city-card' + (active ? ' current' : ''));
  card.append(el('h3', 'city-name', placeName(row.place)));

  if (!bet) {
    // Sealed: dashed circle + label, stats as tint blocks
    const seal = el('div', 'sealed-circle');
    seal.setAttribute('aria-hidden', 'true');
    card.append(seal);
    card.append(el('p', 'sealed-label', t('compare.sealed')));
    const blocks = el('div', 'sealed-blocks');
    blocks.append(el('span', 'sealed-block'), el('span', 'sealed-block short'));
    card.append(blocks);
    return card;
  }

  if (!row.v) {
    const stamp = el('div', 'stamp stamp-mini v-nodata');
    stamp.setAttribute('aria-hidden', 'true');
    const ring = el('div', 'stamp-ring');
    ring.append(el('span', 'stamp-word', t('compare.nodata')), el('span', 'stamp-sub', t('stamp.app')));
    stamp.append(ring);
    card.append(stamp);
    card.append(el('p', 'sealed-label', t('compare.nodataLine')));
    return card;
  }

  const v = row.v;
  const stamp = el('div', `stamp stamp-mini v-${v.verdict_key} slam-in`);
  stamp.style.animationDelay = `${index * 90}ms`;
  stamp.setAttribute('aria-hidden', 'true');
  const ring = el('div', 'stamp-ring');
  ring.append(el('span', 'stamp-word', t('stamp.' + v.verdict_key)), el('span', 'stamp-sub', t('stamp.app')));
  stamp.append(ring);
  card.append(stamp);

  const rate = el('p', 'city-rate ink-' + toneOf(v.verdict_key), formatPct(v.hitRate, 0));
  card.append(rate);
  card.append(miniRangeBar(v));
  const st = cmpStats(v);
  const dl = el('dl', 'city-stats');
  const add = (k, val) => { dl.append(el('dt', null, t(k)), el('dd', null, val)); };
  add('compare.interval', `${formatPct(st.lo, 0)}–${formatPct(st.hi, 0)}`);
  add('compare.chance', formatPct(st.chance, 1));
  add('compare.diff', `\u2066${st.diffPts > 0 ? '+' : (st.diffPts < 0 ? '−' : '')}${formatNumber(Math.abs(st.diffPts))}\u2069 ${t('compare.pts')}`);
  card.append(dl);
  card.append(el('p', 'city-n', t('compare.nlabel') + formatNumber(v.n) + ' ' + t('compare.years')));
  return card;
}

function toneOf(key) {
  return key === 'supported' ? 'ok' : (key === 'not_supported' ? 'no' : 'warn');
}

/** Compact range bar: track, interval band, chance tick. */
function miniRangeBar(v) {
  const bar = el('div', 'cmp-bar');
  bar.setAttribute('role', 'img');
  const lo = Math.max(0, Math.min(1, v.lower ?? 0));
  const hi = Math.max(0, Math.min(1, v.upper ?? 1));
  const base = Math.max(0, Math.min(1, v.chance_baseline ?? 0));
  const band = el('span', 'cmp-band bg-' + toneOf(v.verdict_key));
  band.style.insetInlineStart = (lo * 100) + '%';
  band.style.width = ((hi - lo) * 100) + '%';
  const tick = el('span', 'cmp-tick');
  tick.style.insetInlineStart = (base * 100) + '%';
  bar.append(band, tick);
  bar.setAttribute('aria-label',
    `${formatPct(lo)}–${formatPct(hi)}, ${t('verdict.chance')} ${formatPct(base)}`);
  return bar;
}


const COLOR = { supported: '#1d6b43', not_supported: '#9b2c2c', inconclusive: '#8a5a00' };

/** Lightweight schematic map: dots at grid lat/lon, coloured only by the engine's verdict. */
function geoMap(rows) {
  const ok = rows.filter((r) => r.v && GEO[r.place]);
  if (ok.length < 2) return null;
  const W = 320, H = 160;
  const pts = mapPoints(ok.map((r) => r.place), W, H, 34);
  const NS = 'http://www.w3.org/2000/svg';
  const wrap = el('figure', 'geo-map');
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('geo-svg');
  const frame = document.createElementNS(NS, 'rect');
  frame.setAttribute('x', 1); frame.setAttribute('y', 1); frame.setAttribute('width', W - 2); frame.setAttribute('height', H - 2);
  frame.setAttribute('rx', 8); frame.setAttribute('fill', 'none'); frame.setAttribute('stroke', '#d9d2c3');
  svg.append(frame);
  const X = (pt) => pt.x; // geography is never mirrored, in either language
  for (const pt of pts) {
    const r = ok.find((x) => x.place === pt.id);
    const cx = X(pt);
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', cx); c.setAttribute('cy', pt.y); c.setAttribute('r', 8);
    c.setAttribute('fill', COLOR[r.v.verdict_key] || '#555');
    // Labels beside the dot; when two dots are close, push their labels to opposite sides.
    const near = pts.find((o) => o !== pt && Math.abs(X(o) - cx) < 70 && Math.abs(o.y - pt.y) < 30);
    let anchor = 'middle', lx = cx, ly = pt.y + 24;
    if (near) { const left = X(near) > cx; anchor = left ? 'end' : 'start'; lx = cx + (left ? -14 : 14); ly = pt.y + 4; }
    const tx = document.createElementNS(NS, 'text');
    tx.setAttribute('x', lx); tx.setAttribute('y', ly); tx.setAttribute('text-anchor', anchor); tx.setAttribute('direction', 'ltr');
    tx.setAttribute('font-size', '12'); tx.setAttribute('fill', '#1f2a24'); tx.textContent = placeName(pt.id);
    svg.append(c, tx);
  }
  wrap.append(svg, el('figcaption', 'geo-cap', t('compare.map')));
  return wrap;
}

function compareNav(hasBet) {
  const nav = el('nav', 'compare-nav');
  nav.setAttribute('aria-label', t('compare.nav'));
  const mk = (label, fn, disabled) => {
    const b = el('button', 'btn btn-ghost', label);
    b.type = 'button';
    if (disabled) b.disabled = true;
    else b.addEventListener('click', fn);
    return b;
  };
  nav.append(
    mk(t('compare.nav.case'), () => {
      const target = document.querySelector('.verdict-panel:not([hidden])') || document.querySelector('.gate') || document.body;
      target.scrollIntoView({ block: 'start' });
    }),
    mk(t(hasBet ? 'compare.nav.explorer' : 'compare.nav.explorerNeeds'), () => {
      document.getElementById('evidence')?.scrollIntoView({ block: 'start' });
    }, !hasBet),
    mk(t('compare.nav.lab'), () => { document.getElementById('nav-lab')?.click(); }),
  );
  return nav;
}
