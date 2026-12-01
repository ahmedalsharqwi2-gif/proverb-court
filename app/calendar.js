// calendar.js — Coptic Calendar screen ("The calendar on trial").
// Dates are computed from the Coptic year by engine/calendar.js, never typed in.
// The screen is cultural context plus a door to the cases; it makes no weather claims of its own.

import { toCoptic, fromCoptic, copticMonthLength } from '../engine/calendar.js';
import { t, getLang, formatNumber, translations } from './i18n.js';
import { monthName } from './lab_i18n.js';
import { CLAIM_MONTH, SEASON, SOURCES, SAYINGS } from './calendar_data.js';

Object.assign(translations.en, {
  'cal.title': 'The Coptic calendar',
  'cal.intro': 'Thirteen months, each with its sayings where one is recorded. Dates are worked out from the Coptic year you pick, not fixed in advance.',
  'cal.year': 'Coptic year',
  'cal.yearAM': '{y} A.M.',
  'cal.prev': 'Previous year', 'cal.next': 'Next year', 'cal.today': 'Today',
  'cal.todayLine': 'Today, {g}, is {d} {m}, Coptic year {y}.',
  'cal.grid': 'Months of the Coptic year',
  'cal.days': '{n} days', 'cal.days.few': '{n} days', 'cal.days.many': '{n} days',
  'cal.case': 'Case {id}',
  'cal.nocase': 'No case',
  'cal.sayings': 'Sayings',
  'cal.nosaying': 'No saying is recorded for this month in the sources consulted. None is supplied here.',
  'cal.tested': "The app tests this month's saying in Case {id}.",
  'cal.open': 'Open the case',
  'cal.notTested': 'The app does not test a saying for this month.',
  'cal.recon': 'Arabic script reconstructed from a transliteration; provisional.',
  'cal.variants': 'Two recorded wordings that differ by one letter and mean opposite things. Both are kept.',
  'cal.s.DOC': 'Recorded in a reference', 'cal.s.PRESS': 'Appeared in the press',
  'cal.s.DOC.note': 'Recorded in a scholarly or official reference. This does not mean the saying is true or old.',
  'cal.src': 'Source',
  'cal.season.akhet': 'Flood season (Akhet)', 'cal.season.peret': 'Growing season (Peret)', 'cal.season.shemu': 'Harvest season (Shemu)',
  'cal.season.none': 'Five extra days at the end of the year, six in a Coptic leap year',
  'cal.caution': 'The farming calendar behind these sayings belongs to the basin-irrigation era, before the Aswan High Dam. It is history and folklore, not a planting guide and not a forecast.',
  'cal.qr.h': 'Quick reference', 'cal.qr.cap': 'The thirteen months of Coptic year {y}, with the first recorded saying for each',
  'cal.qr.month': 'Month', 'cal.qr.dates': 'Dates', 'cal.qr.saying': 'Saying', 'cal.qr.meaning': 'Meaning', 'cal.qr.none': 'None recorded',
  'cal.name13': 'Nasi', 'cal.sub13': 'Also called "the little month".',
});
Object.assign(translations.ar, {
  'cal.title': 'التقويم القبطي',
  'cal.intro': 'ثلاثة عشر شهرًا، ولكل شهر أمثاله حيثما سُجّلت. التواريخ تُحسب من السنة القبطية التي تختارها، وليست مكتوبة بشكل ثابت.',
  'cal.year': 'السنة القبطية',
  'cal.yearAM': '{y} للشهداء',
  'cal.prev': 'السنة السابقة', 'cal.next': 'السنة التالية', 'cal.today': 'اليوم',
  'cal.todayLine': 'اليوم، {g}، هو {d} {m} من السنة القبطية {y}.',
  'cal.grid': 'أشهر السنة القبطية',
  'cal.days': '{n} أيام', 'cal.days.few': '{n} أيام', 'cal.days.many': '{n} يومًا',
  'cal.case': 'القضية {id}',
  'cal.nocase': 'بلا قضية',
  'cal.sayings': 'الأمثال',
  'cal.nosaying': 'لا يوجد مثل مسجّل لهذا الشهر في المصادر التي رُجع إليها، ولا نضيف مثلًا من عندنا.',
  'cal.tested': 'يختبر التطبيق مثل هذا الشهر في القضية {id}.',
  'cal.open': 'افتح القضية',
  'cal.notTested': 'لا يختبر التطبيق مثلًا لهذا الشهر.',
  'cal.recon': 'النص العربي أُعيد بناؤه من كتابة لاتينية للمثل؛ وهو مؤقت.',
  'cal.variants': 'صيغتان مسجّلتان تختلفان بحرف واحد ومعناهما متعاكس. أبقينا الاثنتين.',
  'cal.s.DOC': 'مدوَّن في مرجع', 'cal.s.PRESS': 'ورد في الصحافة',
  'cal.s.DOC.note': 'مدوَّن في مرجع علمي أو رسمي. هذا لا يعني أن المثل صحيح أو قديم.',
  'cal.src': 'المصدر',
  'cal.season.akhet': 'موسم الفيضان', 'cal.season.peret': 'موسم الإنبات والنمو', 'cal.season.shemu': 'موسم الحصاد',
  'cal.season.none': 'خمسة أيام إضافية في آخر السنة، وستة في السنة القبطية الكبيسة',
  'cal.caution': 'التقويم الزراعي الذي تصفه هذه الأمثال ينتمي إلى عهد الري بالحياض، قبل السد العالي. هو تاريخ وموروث شعبي، وليس دليلًا للزراعة ولا توقعًا للطقس.',
  'cal.qr.h': 'مرجع سريع', 'cal.qr.cap': 'أشهر السنة القبطية {y} الثلاثة عشر، مع أول مثل مسجّل لكل شهر',
  'cal.qr.month': 'الشهر', 'cal.qr.dates': 'التواريخ', 'cal.qr.saying': 'المثل', 'cal.qr.meaning': 'المعنى', 'cal.qr.none': 'لا يوجد مثل مسجّل',
  'cal.name13': 'النسيء', 'cal.sub13': 'ويسمى أيضًا «الشهر الصغير».',
});

const ST = { year: null, month: null, nowYear: null };

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const mName = (m) => (m === 13 ? t('cal.name13') : monthName('coptic', m));
const gName = (g) => monthName('gregorian', g);
const daysText = (n) => fill(t(n >= 11 ? 'cal.days.many' : 'cal.days.few'), { n: formatNumber(n) });
const caseNo = (id) => (getLang() === 'ar' ? formatNumber(id.slice(1)) : id);

function isoToday() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const parts = (iso) => { const [y, m, d] = iso.split('-').map(Number); return { y, m, d }; };

/** "11 Sep – 10 Oct" computed for one Coptic month of one Coptic year. */
export function monthRange(cy, m) {
  const a = parts(fromCoptic({ year: cy, month: m, day: 1 }));
  const b = parts(fromCoptic({ year: cy, month: m, day: copticMonthLength(cy, m) }));
  return { a, b, days: copticMonthLength(cy, m) };
}
function rangeText(cy, m) {
  const { a, b } = monthRange(cy, m);
  const short = (x) => `${formatNumber(x.d)} ${gName(x.m)}`;
  return `${short(a)} – ${short(b)}`;
}

export function calendarParams() { return ST.year ? [['cy', ST.year], ['cm', ST.month]] : []; }
export function setCalendarFromParams(h) {
  const y = Number(h.get('cy')), m = Number(h.get('cm'));
  if (Number.isInteger(y) && y >= 1600 && y <= 1900) ST.year = y;
  if (Number.isInteger(m) && m >= 1 && m <= 13) ST.month = m;
}

export function renderCalendar(root, ctx) {
  const iso = isoToday();
  const today = toCoptic(iso);
  ST.nowYear = today.year;
  if (!ST.year) ST.year = today.year;
  if (!ST.month) ST.month = today.month;
  root.textContent = '';
  const viewingNow = ST.year === today.year;

  root.append(el('h1', 'lab-title', t('cal.title')), el('p', 'lab-intro', t('cal.intro')));
  const g = parts(iso);
  root.append(el('p', 'cal-today', fill(t('cal.todayLine'), { g: `${formatNumber(g.d)} ${gName(g.m)} ${formatNumber(g.y)}`, d: formatNumber(today.day), m: mName(today.month), y: formatNumber(today.year) })));

  const bar = el('div', 'cal-yearbar');
  const mkBtn = (label, dy) => { const b = el('button', 'btn', label); b.type = 'button'; b.addEventListener('click', () => { ST.year += dy; ctx.actions.refreshCalendar(); }); return b; };
  const yl = el('span', 'cal-year', `${t('cal.year')}: ${fill(t('cal.yearAM'), { y: formatNumber(ST.year) })}`);
  yl.setAttribute('role', 'status');
  bar.append(mkBtn(t('cal.prev'), -1), yl, mkBtn(t('cal.next'), +1));
  if (!viewingNow) { const b = el('button', 'btn', t('cal.today')); b.type = 'button'; b.addEventListener('click', () => { ST.year = today.year; ST.month = today.month; ctx.actions.refreshCalendar(); }); bar.append(b); }
  root.append(bar);

  const grid = el('div', 'cal-grid');
  grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', t('cal.grid'));
  for (let m = 1; m <= 13; m++) {
    const b = el('button', 'cal-tile' + (viewingNow && m === today.month ? ' is-today' : ''));
    b.type = 'button';
    b.setAttribute('aria-pressed', String(ST.month === m));
    b.append(el('span', 'cal-tile-name', mName(m)), el('span', 'cal-tile-range', rangeText(ST.year, m)));
    const cid = CLAIM_MONTH[m];
    b.append(el('span', 'cal-tile-meta' + (cid ? ' has-case' : ''), cid ? fill(t('cal.case'), { id: caseNo(cid) }) : (m === 13 ? daysText(monthRange(ST.year, 13).days) : '')));
    if (viewingNow && m === today.month) b.append(el('span', 'cal-today-badge', t('cal.today')));
    b.addEventListener('click', () => { ST.month = m; ctx.actions.refreshCalendar(); });
    grid.append(b);
  }
  root.append(grid);

  // Quick reference: one row per month, built only from the sourced entries in calendar_data.js.
  const qr = el('section', 'cal-qr'); qr.setAttribute('aria-labelledby', 'cal-qr-h');
  const qh = el('h2', 'lab-h', t('cal.qr.h')); qh.id = 'cal-qr-h'; qr.append(qh);
  const wrap = el('div', 'cal-qr-scroll'); wrap.tabIndex = 0;
  const tbl = el('table', 'cal-qr-table');
  tbl.append(el('caption', 'sr-only', fill(t('cal.qr.cap'), { y: formatNumber(ST.year) })));
  const hr = el('tr');
  const cols = ['month', 'dates', 'saying'].concat(getLang() === 'en' ? ['meaning'] : []);
  for (const c of cols) { const th = el('th', null, t('cal.qr.' + c)); th.scope = 'col'; hr.append(th); }
  const thead = el('thead'); thead.append(hr); tbl.append(thead);
  const tb = el('tbody');
  for (let mm = 1; mm <= 13; mm++) {
    const tr = el('tr'); const first = (SAYINGS[mm] || [])[0];
    const th = el('th', null, mName(mm)); th.scope = 'row'; tr.append(th, el('td', null, rangeText(ST.year, mm)));
    if (first) { const td = el('td', 'cal-qr-ar', first.ar); td.lang = 'ar'; td.dir = 'rtl'; tr.append(td); if (getLang() === 'en') tr.append(el('td', null, first.en)); }
    else { const td = el('td', 'lab-small', t('cal.qr.none')); td.colSpan = cols.length - 2; tr.append(td); }
    tb.append(tr);
  }
  tbl.append(tb); wrap.append(tbl); qr.append(wrap); root.append(qr);

  // Detail panel
  const m = ST.month;
  const panel = el('section', 'cal-detail');
  panel.setAttribute('aria-label', mName(m));
  panel.append(el('h2', 'lab-h', mName(m)));
  panel.append(el('p', 'lab-small', `${rangeText(ST.year, m)} · ${fill(t('cal.yearAM'), { y: formatNumber(ST.year) })} · ${SEASON[m] ? t('cal.season.' + SEASON[m]) : t('cal.season.none')}`));
  if (m === 13) panel.append(el('p', 'lab-small', t('cal.sub13')));
  const cid = CLAIM_MONTH[m];
  if (cid) {
    const row = el('p', 'cal-case');
    row.append(el('span', null, fill(t('cal.tested'), { id: caseNo(cid) }) + ' '));
    const open = el('button', 'btn', t('cal.open')); open.type = 'button';
    open.addEventListener('click', () => ctx.actions.openClaim(cid));
    row.append(open); panel.append(row);
  } else panel.append(el('p', 'lab-small', t('cal.notTested')));

  panel.append(el('h3', 'lab-h3', t('cal.sayings')));
  const list = SAYINGS[m] || [];
  if (!list.length) panel.append(el('p', 'lab-small', t('cal.nosaying')));
  const lang = getLang();
  const ul = el('ul', 'cal-sayings');
  for (const s of list) {
    const li = el('li', 'cal-saying');
    const ar = el('p', 'cal-saying-ar', s.ar); ar.lang = 'ar'; ar.dir = 'rtl';
    li.append(ar);
    if (lang === 'en') li.append(el('p', 'cal-saying-en', s.en));
    const meta = el('p', 'lab-small');
    meta.append(el('span', 'cal-badge cal-badge-' + s.status.toLowerCase(), t('cal.s.' + s.status)), document.createTextNode(` · ${t('cal.src')}: ${SOURCES[s.src][lang]}`));
    li.append(meta);
    if (s.recon) li.append(el('p', 'lab-small', t('cal.recon')));
    ul.append(li);
  }
  panel.append(ul);
  if (list.some((s) => s.status === 'DOC')) panel.append(el('p', 'lab-small', t('cal.s.DOC.note')));
  if (list.some((s) => s.variantOf)) panel.append(el('p', 'lab-small', t('cal.variants')));
  panel.append(el('p', 'lab-warn', t('cal.caution')));
  root.append(panel);
}
