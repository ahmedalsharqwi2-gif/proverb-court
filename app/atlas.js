// atlas.js — "Atlas" screen: every place in the registry, validated or planned.
// Counts are computed from data/locations.json (via engine/locations.js), app/verdicts.json and app/fr_results.json.
// Charts are computed in the browser from the committed ERA5 files; every chart has a visible text summary.
// The map is schematic (grid latitude and longitude, no basemap). The list view is a full alternative to it.

import { LOCATIONS } from '../engine/locations.js';
import { t, getLang, formatNumber, translations } from './i18n.js';
import { monthName } from './lab_i18n.js';

Object.assign(translations.en, {
  'atlas.title': 'Atlas',
  'atlas.intro': 'Every place the app has data for. A place is live only after its data passes the coverage and missing-day checks. Other places are listed as planned and carry no numbers.',
  'atlas.summary': '{c} places live in {k} countries. {v} cases have a published verdict, and {p} more places are planned.',
  'atlas.view': 'View', 'atlas.list': 'List', 'atlas.map': 'Map',
  'atlas.live': 'Live', 'atlas.planned': 'Planned',
  'atlas.group.live': 'Live places', 'atlas.group.planned': 'Planned places',
  'atlas.row.cov': 'ERA5 data, {a} to {b}',
  'atlas.row.cases': 'Cases with a verdict here: {n}',
  'atlas.row.none': 'No case is tested here yet',
  'atlas.row.planned': 'Planned. Data not yet validated, so no numbers are shown.',
  'atlas.open': 'Open profile',
  'atlas.back': 'Back to all places',
  'atlas.mapNote': 'Where the places sit (schematic, by grid latitude and longitude; not a basemap). Solid marks are live places. Hollow dashed marks are planned.',
  'atlas.mapLabel': 'Map of live and planned places',
  'atlas.coords': 'Grid cell centre {lat}, {lon}',
  'atlas.loading': 'Loading the data for this place…',
  'atlas.loadFail': 'The data for this place could not be loaded.',
  'atlas.temp.h': 'Temperature by month',
  'atlas.temp.cap': 'Average daily high and low for each month, {a} to {b}.',
  'atlas.temp.sum': 'Warmest month: {wm}, with an average high of {wv} degrees Celsius. Coldest month: {cm}, with an average low of {cv} degrees Celsius.',
  'atlas.pre.h': 'Rainfall by month',
  'atlas.pre.cap': 'Average rainfall total for each month in millimetres, {a} to {b}.',
  'atlas.pre.sum': 'Wettest month: {wm}, {wv} mm on average. Driest month: {dm}, {dv} mm on average. Average yearly total: {yv} mm.',
  'atlas.high': 'Average high', 'atlas.low': 'Average low', 'atlas.mm': 'mm',
  'atlas.cases.h': 'Cases tested here',
  'atlas.cases.none': 'No case is tested at this place yet.',
  'atlas.cases.fr': 'France sayings: see the France page.',
  'atlas.limits.h': 'Data and source limits',
  'atlas.limits.b': 'ERA5 reanalysis via Open-Meteo, about 25 km grid cell, not a station record. Values describe the cell, not a single street. Coverage 1950 to 2025.',
  'atlas.verdict': 'Verdict',
});
Object.assign(translations.ar, {
  'atlas.title': 'الأطلس',
  'atlas.intro': 'كل مكان لدى التطبيق بيانات عنه. لا يصبح المكان فعّالًا إلا بعد أن تجتاز بياناته فحوص التغطية والأيام الناقصة. وتُدرج الأماكن الأخرى بوصفها مخططًا لها دون أي أرقام.',
  'atlas.summary': 'الأماكن الفعّالة: {c} في {k} من البلدان. الدعاوى التي لها حكم منشور: {v}. أماكن أخرى مخطط لها: {p}.',
  'atlas.view': 'العرض', 'atlas.list': 'قائمة', 'atlas.map': 'خريطة',
  'atlas.live': 'فعّال', 'atlas.planned': 'مخطط له',
  'atlas.group.live': 'الأماكن الفعّالة', 'atlas.group.planned': 'الأماكن المخطط لها',
  'atlas.row.cov': 'بيانات ERA5، من {a} إلى {b}',
  'atlas.row.cases': 'الدعاوى التي لها حكم هنا: {n}',
  'atlas.row.none': 'لا تُختبر أي دعوى هنا بعد',
  'atlas.row.planned': 'مخطط له. لم تُعتمد بياناته بعد، فلا تُعرض أرقام.',
  'atlas.open': 'افتح صفحة المكان',
  'atlas.back': 'العودة إلى كل الأماكن',
  'atlas.mapNote': 'مواضع الأماكن (رسم تخطيطي بحسب خطي العرض والطول لخلايا الشبكة، وليس خريطة أساس). العلامات الممتلئة أماكن فعّالة، والعلامات المفرغة بخط متقطع أماكن مخطط لها.',
  'atlas.mapLabel': 'خريطة الأماكن الفعّالة والمخطط لها',
  'atlas.coords': 'مركز خلية الشبكة: خط العرض {lat}، وخط الطول {lon}',
  'atlas.loading': 'جارٍ تحميل بيانات هذا المكان…',
  'atlas.loadFail': 'تعذّر تحميل بيانات هذا المكان.',
  'atlas.temp.h': 'درجة الحرارة حسب الشهر',
  'atlas.temp.cap': 'متوسط العظمى والصغرى اليومية لكل شهر، من {a} إلى {b}.',
  'atlas.temp.sum': 'أدفأ شهر: {wm}، بمتوسط عظمى {wv} درجة مئوية. وأبرد شهر: {cm}، بمتوسط صغرى {cv} درجة مئوية.',
  'atlas.pre.h': 'الأمطار حسب الشهر',
  'atlas.pre.cap': 'متوسط مجموع الأمطار لكل شهر بالملّيمتر، من {a} إلى {b}.',
  'atlas.pre.sum': 'أكثر الأشهر مطرًا: {wm}، بمتوسط {wv} مم. وأقلها مطرًا: {dm}، بمتوسط {dv} مم. ومتوسط المجموع السنوي {yv} مم.',
  'atlas.high': 'متوسط العظمى', 'atlas.low': 'متوسط الصغرى', 'atlas.mm': 'مم',
  'atlas.cases.h': 'الدعاوى المختبرة هنا',
  'atlas.cases.none': 'لا تُختبر أي دعوى في هذا المكان بعد.',
  'atlas.cases.fr': 'المثلان الفرنسيان: انظر صفحة فرنسا.',
  'atlas.limits.h': 'حدود البيانات والمصدر',
  'atlas.limits.b': 'إعادة التحليل ERA5 عبر Open-Meteo، بخلية شبكية نحو ٢٥ كم، وليست سجل محطة. القيم تصف خلية الشبكة كلها، لا شارعًا بعينه. التغطية من ١٩٥٠ إلى ٢٠٢٥.',
  'atlas.verdict': 'الحكم',
});

const ST = { view: 'list', city: null };
let VERDICTS = {}, FR = null, CLAIMS = [];
const cache = {};
export function setAtlasData(v, fr, claims) { VERDICTS = v; FR = fr; CLAIMS = claims || []; }
export function setAtlasFromParams(h) { ST.view = h.get('view') === 'map' ? 'map' : 'list'; ST.city = LOCATIONS.some((l) => l.id === h.get('city')) ? h.get('city') : null; }
export function atlasParams() { const p = []; if (ST.city) p.push(['city', ST.city]); else if (ST.view === 'map') p.push(['view', 'map']); return p; }

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (k in o ? o[k] : `{${k}}`));
const nm = (L) => L.name[getLang()];
const yr = (iso) => formatNumber(iso.slice(0, 4));
const live = () => LOCATIONS.filter((l) => l.status === 'validated');
const casesAt = (id) => new Set(Object.keys(VERDICTS).filter((k) => k.split('/')[2] === id).map((k) => k.split('/')[0])).size + (id === 'paris' && FR ? 2 : 0);
const f1 = (x) => formatNumber(x.toFixed(1).replace(/\.0$/, ''));
const mon = (m) => monthName('gregorian', m);

function summaryLine() {
  const L = live();
  const countries = new Set(L.map((l) => l.countryCode)).size;
  const verdictCases = new Set(Object.keys(VERDICTS).filter((k) => VERDICTS[k] && VERDICTS[k].verdict_key && VERDICTS[k].verdict_key !== 'not_testable').map((k) => k.split('/')[0])).size + (FR ? 2 : 0);
  return fill(t('atlas.summary'), { c: formatNumber(L.length), k: formatNumber(countries), v: formatNumber(verdictCases), p: formatNumber(LOCATIONS.length - L.length) });
}

function toggle(root, ctx) {
  const g = el('div', 'atlas-toggle'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', t('atlas.view'));
  for (const v of ['list', 'map']) {
    const b = el('button', 'btn' + (ST.view === v ? ' btn-primary' : ''), t('atlas.' + v)); b.type = 'button'; b.setAttribute('aria-pressed', String(ST.view === v));
    b.addEventListener('click', () => { ST.view = v; renderAtlas(root, ctx); window.dispatchEvent(new Event('atlas-changed')); });
    g.append(b);
  }
  return g;
}

function openCity(id, root, ctx) { ST.city = id; renderAtlas(root, ctx); window.dispatchEvent(new Event('atlas-changed')); window.scrollTo({ top: 0 }); }

function row(L, root, ctx) {
  const li = el('li', 'atlas-row' + (L.status === 'validated' ? '' : ' atlas-planned'));
  const head = el('div', 'atlas-row-head');
  head.append(el('strong', null, nm(L)), el('span', 'atlas-chip ' + (L.status === 'validated' ? 'atlas-chip-live' : 'atlas-chip-plan'), t(L.status === 'validated' ? 'atlas.live' : 'atlas.planned')));
  li.append(head, el('div', 'lab-small', L.country[getLang()]));
  if (L.status === 'validated') {
    li.append(el('div', 'lab-small', fill(t('atlas.row.cov'), { a: yr(L.coverage.start), b: yr(L.coverage.end) })));
    const n = casesAt(L.id);
    li.append(el('div', 'lab-small', n ? fill(t('atlas.row.cases'), { n: formatNumber(n) }) : t('atlas.row.none')));
    const b = el('button', 'btn', t('atlas.open')); b.type = 'button'; b.setAttribute('aria-label', `${t('atlas.open')}: ${nm(L)}`);
    b.addEventListener('click', () => openCity(L.id, root, ctx)); li.append(b);
  } else li.append(el('div', 'lab-small', t('atlas.row.planned')));
  return li;
}

function listView(root, ctx) {
  const box = el('div');
  for (const [key, items] of [['live', live()], ['planned', LOCATIONS.filter((l) => l.status !== 'validated')]]) {
    if (!items.length) continue;
    const h = el('h2', 'lab-h', `${t('atlas.group.' + key)} (${formatNumber(items.length)})`); const ul = el('ul', 'atlas-list');
    for (const L of items) ul.append(row(L, root, ctx));
    box.append(h, ul);
  }
  return box;
}

function mapView(root, ctx) {
  const W = 720, H = 360, NS = 'http://www.w3.org/2000/svg';
  const box = el('div', 'atlas-map');
  box.tabIndex = 0;  // keyboard access to the horizontal scroll (axe: scrollable-region-focusable)
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', t('atlas.mapLabel'));
  const x = (lon) => ((lon + 180) / 360) * W, y = (lat) => ((90 - lat) / 180) * H;
  const mk = (tag, a) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); return n; };
  svg.append(mk('rect', { x: 0, y: 0, width: W, height: H, fill: '#E6F3EE' }));
  for (let lon = -180; lon <= 180; lon += 30) svg.append(mk('line', { x1: x(lon), y1: 0, x2: x(lon), y2: H, stroke: '#CDE8DF', 'stroke-width': 1 }));
  for (let lat = -90; lat <= 90; lat += 30) svg.append(mk('line', { x1: 0, y1: y(lat), x2: W, y2: y(lat), stroke: '#CDE8DF', 'stroke-width': 1 }));
  const placed = [];
  for (const L of LOCATIONS) {
    const on = L.status === 'validated';
    const c = mk('circle', { cx: x(L.lon), cy: y(L.lat), r: 5, fill: on ? '#0B6B57' : '#fff', stroke: '#0B6B57', 'stroke-width': 2 });
    if (!on) c.setAttribute('stroke-dasharray', '3 2');
    const tt = document.createElementNS(NS, 'title'); tt.textContent = nm(L); c.append(tt); svg.append(c);
    // Clustered places (Egyptian delta, UK/France) collide at 12px; stagger labels vertically.
    const name = nm(L);
    const lx = x(L.lon) + 9, wEst = name.length * 7 + 4;
    let dy = 0;
    for (const cand of [0, 16, -16, 32, -32, 48]) {
      const clash = placed.some((p) => Math.abs(lx - p.lx) < (wEst + p.w) / 2 + 6 && Math.abs(y(L.lat) + 5 + cand - p.ly) < 14);
      if (!clash) { dy = cand; break; }
      dy = cand;
    }
    placed.push({ lx, ly: y(L.lat) + 5 + dy, w: wEst });
    const lab = mk('text', { x: lx, y: y(L.lat) + 5 + dy, 'font-size': 12, fill: '#1c1c1c', class: 'atlas-city-label' }); lab.textContent = name; svg.append(lab);
  }
  box.append(svg, el('p', 'lab-small', t('atlas.mapNote')));
  return box;
}

async function loadMonthly(id) {
  if (cache[id]) return cache[id];
  const res = await fetch(`../data/${id}.json`); if (!res.ok) throw new Error(String(res.status));
  const d = await res.json(); const v = d.vars;
  const start = new Date(d.start + 'T00:00:00Z');
  const hi = Array(12).fill(0), lo = Array(12).fill(0), pr = Array(12).fill(0), nh = Array(12).fill(0), nl = Array(12).fill(0), np = Array(12).fill(0);
  const years = new Set();
  for (let i = 0; i < d.n; i++) {
    const dt = new Date(start.getTime() + i * 86400000); const m = dt.getUTCMonth(); years.add(dt.getUTCFullYear());
    if (v.tmax[i] != null) { hi[m] += v.tmax[i]; nh[m]++; }
    if (v.tmin[i] != null) { lo[m] += v.tmin[i]; nl[m]++; }
    if (v.precip[i] != null) { pr[m] += v.precip[i]; np[m]++; }
  }
  const ny = years.size;
  // Monthly rainfall = mean over years of the monthly total (daily sum scaled by days present per year).
  const out = { hi: hi.map((s, m) => s / nh[m]), lo: lo.map((s, m) => s / nl[m]), pr: pr.map((s, m) => (s / np[m]) * [31, 28.2425, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m]), ny };
  cache[id] = out; return out;
}

function barChart(series, opts) {
  const NS = 'http://www.w3.org/2000/svg', W = 360, H = 180, L = 34, B = 22, T = 8;
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', opts.label);
  const mk = (tag, a, txt) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (txt != null) n.textContent = txt; return n; };
  const all = series.flatMap((s) => s.values); const max = Math.max(...all, 0), min = Math.min(...all, 0);
  const top = Math.ceil(max / opts.step) * opts.step, bot = min < 0 ? Math.floor(min / opts.step) * opts.step : 0;
  const y = (v) => T + (1 - (v - bot) / (top - bot || 1)) * (H - T - B);
  for (let g = bot; g <= top; g += opts.step) {
    svg.append(mk('line', { x1: L, y1: y(g), x2: W, y2: y(g), stroke: '#E5DFD0', 'stroke-width': 1 }));
    svg.append(mk('text', { x: L - 4, y: y(g) + 3, 'text-anchor': 'end', 'font-size': 9, fill: '#5a5a4f' }, formatNumber(g)));
  }
  const rtl = getLang() === 'ar', bw = (W - L) / 12;
  for (let m = 0; m < 12; m++) {
    const cx = L + (rtl ? 11 - m : m) * bw + bw / 2;
    series.forEach((s, i) => {
      const w = bw * 0.7 / series.length, x0 = cx - (bw * 0.7) / 2 + i * w;
      const v = s.values[m], y0 = y(Math.max(v, 0)), y1 = y(Math.min(v, 0));
      svg.append(mk('rect', { x: x0, y: y0, width: w, height: Math.max(1, y1 - y0), fill: s.color }));
    });
    svg.append(mk('text', { x: cx, y: H - 7, 'text-anchor': 'middle', 'font-size': 9, fill: '#5a5a4f' }, formatNumber(m + 1)));
  }
  return svg;
}

function chartCard(title, caption, svg, summary, legend) {
  const s = el('section', 'atlas-chart'); const h = el('h3', 'fr-sub', title); s.append(h, svg);
  if (legend) { const lg = el('p', 'lab-small'); lg.append(...legend); s.append(lg); }
  s.append(el('p', 'lab-small', caption), el('p', null, summary));
  return s;
}

function cityView(root, ctx) {
  const L = LOCATIONS.find((l) => l.id === ST.city);
  const box = el('div');
  const back = el('button', 'btn atlas-back', t('atlas.back')); back.type = 'button';
  back.addEventListener('click', () => { ST.city = null; renderAtlas(root, ctx); window.dispatchEvent(new Event('atlas-changed')); });
  box.append(back, el('h2', 'lab-h', `${nm(L)}، ${L.country[getLang()]}`.replace('،', getLang() === 'ar' ? '،' : ',')));
  box.append(el('p', 'lab-small', fill(t('atlas.coords'), { lat: '\u2066' + formatNumber(L.lat) + '\u2069', lon: '\u2066' + formatNumber(L.lon) + '\u2069' }) + '. ' + fill(t('atlas.row.cov'), { a: yr(L.coverage.start), b: yr(L.coverage.end) })));
  const slot = el('div', 'atlas-charts'); slot.append(el('p', 'lab-small', t('atlas.loading'))); box.append(slot);
  const lang = getLang();
  loadMonthly(L.id).then((d) => {
    if (getLang() !== lang || ST.city !== L.id) return;
    slot.textContent = '';
    const a = yr(L.coverage.start), b = yr(L.coverage.end);
    const wm = d.hi.indexOf(Math.max(...d.hi)), cm = d.lo.indexOf(Math.min(...d.lo));
    const sw = (c, txt) => { const i = el('span', 'atlas-key'); i.style.setProperty('--k', c); return [i, document.createTextNode(' ' + txt + '  ')]; };
    slot.append(chartCard(t('atlas.temp.h'), fill(t('atlas.temp.cap'), { a, b }), barChart([{ values: d.hi, color: '#0B6B57' }, { values: d.lo, color: '#8aa6a0' }], { step: 10, label: t('atlas.temp.h') }),
      fill(t('atlas.temp.sum'), { wm: mon(wm + 1), wv: f1(d.hi[wm]), cm: mon(cm + 1), cv: f1(d.lo[cm]) }), [...sw('#0B6B57', t('atlas.high')), ...sw('#8aa6a0', t('atlas.low'))]));
    const wet = d.pr.indexOf(Math.max(...d.pr)), dry = d.pr.indexOf(Math.min(...d.pr)), tot = d.pr.reduce((p, c) => p + c, 0);
    const step = Math.max(...d.pr) > 60 ? 50 : (Math.max(...d.pr) > 20 ? 20 : 5);
    slot.append(chartCard(t('atlas.pre.h'), fill(t('atlas.pre.cap'), { a, b }), barChart([{ values: d.pr, color: '#4FA79A' }], { step, label: t('atlas.pre.h') }),
      fill(t('atlas.pre.sum'), { wm: mon(wet + 1), wv: f1(d.pr[wet]), dm: mon(dry + 1), dv: f1(d.pr[dry]), yv: formatNumber(Math.round(tot)) })));
  }).catch(() => { slot.textContent = ''; slot.append(el('p', 'lab-small', t('atlas.loadFail'))); });
  box.append(el('h3', 'fr-sub', t('atlas.cases.h')));
  const keys = Object.keys(VERDICTS).filter((k) => k.split('/')[2] === L.id);
  if (!keys.length && L.id !== 'paris') box.append(el('p', null, t('atlas.cases.none')));
  const ul = el('ul', 'atlas-list');
  for (const k of keys) {
    const [cid, iid] = k.split('/'); const li = el('li', 'atlas-row');
    const c = CLAIMS.find((x) => x.id === cid); const txt = c ? c['text_' + getLang()] : iid;
    const it = c && (c.interpretations || []).find((x) => x.id === iid); const il = it ? it['label_' + getLang()] : '';
    const sp = el('strong', null, txt); sp.lang = getLang(); li.append(sp);
    if (il && (c.interpretations || []).length > 1) li.append(el('div', 'lab-small', il));
    const vd = el('div', 'lab-small');
    // Bet-first: the pill shows only after the user bet on this exact case key;
    // before that the city profile shows the same Sealed wording as the compare cards.
    if (sessionStorage.getItem('bet:' + k) != null) {
      vd.append(t('atlas.verdict') + ': ', el('span', 'verdict-pill v-' + VERDICTS[k].verdict_key, t('stamp.' + VERDICTS[k].verdict_key)));
    } else {
      vd.append(t('atlas.verdict') + ': ', el('span', 'verdict-pill v-insufficient_data', t('compare.sealed')));
    }
    li.append(vd);
    ul.append(li);
  }
  if (keys.length) box.append(ul);
  if (L.id === 'paris') box.append(el('p', null, t('atlas.cases.fr')));
  box.append(el('h3', 'fr-sub', t('atlas.limits.h')), el('p', 'lab-small', t('atlas.limits.b')));
  return box;
}

export function renderAtlas(root, ctx) {
  root.textContent = '';
  const city = ST.city && LOCATIONS.find((l) => l.id === ST.city && l.status === 'validated');
  if (city) { root.append(el('h1', 'lab-title', t('atlas.title'))); root.append(cityView(root, ctx)); return; }  // no intro repeat above a city profile (Muse P1)
  root.append(el('h1', 'lab-title', t('atlas.title')), el('p', null, t('atlas.intro')), el('p', 'lab-small', summaryLine()));
  ST.city = null;
  root.append(toggle(root, ctx));
  root.append(ST.view === 'map' ? mapView(root, ctx) : listView(root, ctx));
}
