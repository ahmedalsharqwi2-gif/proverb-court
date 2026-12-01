// lab.js — Science Lab screen: formulate → predict → (lock) → run → inspect → save/share.
// All numbers come from engine/lab.js over the same ERA5 files as the frozen verdicts.
// Results here are EXPLORATORY and never touch a frozen verdict.

import { loadSeries } from '../engine/metrics.js';
import { validateSpec, runExperiment, conclusionKey, specToParams, paramsToSpec, canonicalSpec, resultToCSV, VARIABLES, PLACES, YEAR_RANGE } from '../engine/lab.js';
import { t, getLang, formatNumber, formatPct, placeName, translations } from './i18n.js';
import './ar_overrides.js';
import { statement, monthName, labT, labFill, VARU } from './lab_i18n.js';

Object.assign(translations.en, {
  'lab.kpi.rate': 'Hit rate', 'lab.kpi.trigger': 'Rate after trigger', 'lab.kpi.ref': 'Reference', 'lab.kpi.years': 'Years',
  'lab.loadFail': 'Could not load the climate data for this city.', 'lab.pick.month': 'Month of the period', 'lab.rangeHint': 'Day and month',
  'lab.mode.exp': 'This is an exploratory analysis. It does not change any published verdict.',
  'lab.excl.none': 'No years excluded.', 'lab.excl.some': '{n} years excluded for missing data: {list}.',
  'lab.fp': 'Fingerprint of the definition', 'lab.years.note': 'Coptic years 1667–1741 and Gregorian years 1950–2025 are available.',
  'lab.era.h': 'Does it change over time?', 'lab.era.note': 'Hit rate by era with 95% intervals. Overlapping intervals alone cannot settle whether the rate changed; that takes a direct test of the difference between eras.',
  'lab.era.a': '{a}–{b}',
});
Object.assign(translations.ar, {
  'lab.kpi.rate': 'نسبة الإصابة', 'lab.kpi.trigger': 'النسبة في سنوات المُحفِّز', 'lab.kpi.ref': 'المرجع', 'lab.kpi.years': 'السنوات',
  'lab.loadFail': 'تعذّر تحميل بيانات المناخ لهذه المدينة.', 'lab.pick.month': 'الشهر', 'lab.rangeHint': 'اليوم والشهر',
  'lab.mode.exp': 'هذا تحليل استكشافي. لا يغيّر أي حكم منشور.',
  'lab.excl.none': 'لم تُستبعد أي سنة.', 'lab.excl.some': 'استُبعدت {n} سنة لنقص البيانات: {list}.',
  'lab.fp': 'بصمة التعريف', 'lab.years.note': 'السنوات القبطية ١٦٦٧–١٧٤١ والميلادية ١٩٥٠–٢٠٢٥ متاحة.',
  'lab.era.h': 'هل يتغير مع الزمن؟', 'lab.era.note': 'نسبة الإصابة حسب الحقبة بفواصل ثقة ٩٥٪. تداخل الفواصل وحده لا يحسم هل تغيّرت النسبة؛ الحسم يحتاج اختبارًا مباشرًا للفرق بين الحقب.',
  'lab.era.a': '{a}–{b}',
});

Object.assign(translations.en, {
  'lab.hint.1': 'State exactly what the saying means: which place, which measure and which threshold, so it can be checked against the weather record.',
  'lab.hint.2': 'Before you can run anything, say whether you expect the event more often than not, less often than not, or that you are not sure, so you can compare your guess with the result instead of explaining it away afterwards.',
  'lab.hint.3': 'Locking records on this device the definition you chose before you see a number. It is a local record, not formal pre-registration.',
  'lab.hint.4': 'This runs your definition against the daily weather record and shows the hit rate, a reference rate and a 95% interval.',
});
Object.assign(translations.ar, {
  'lab.hint.1': 'حدّد بدقة ماذا يعني المثل: أي مدينة وأي مقياس وأي حد، ليمكن فحصه على سجل الطقس.',
  'lab.hint.2': 'قبل أن تتمكن من التشغيل، قل هل تتوقع وقوع الحدث في أغلب السنوات أم في أقل من نصفها أم لست متأكدًا، لتقارن توقعك بالنتيجة بدل أن تبرّره لنفسك بعد ظهورها.',
  'lab.hint.3': 'القفل يسجّل على هذا الجهاز التعريف الذي اخترته قبل أن ترى أي رقم. وهو سجل محلي وليس تسجيلًا مسبقًا رسميًا.',
  'lab.hint.4': 'يشغّل تعريفك على سجل الطقس اليومي ويعرض نسبة الإصابة ومعدلًا مرجعيًا وفاصل ثقة ٩٥٪.',
});

const STORE_KEY = 'pc.lab.saved.v1';
export const _seriesCacheKey = 1;
const seriesCache = new Map();
export function getSeries(place) {
  if (!seriesCache.has(place)) seriesCache.set(place, fetch(`../data/${place}.json`).then((r) => { if (!r.ok) throw new Error(place + ' ' + r.status); return r.json().then(loadSeries); }));
  return seriesCache.get(place);
}

const ST = {
  draft: null, predict: null, lock: null, result: null, resultCanon: null, ms: null,
  seen: new Set(), status: 'unlocked', error: null, linkBad: false, busy: false, tableFilter: 'all', showTable: false, focusId: null, note: null,
};

const EXAMPLES = {
  touba: { template: 'rank', place: 'cairo', calendar: 'coptic', years: { from: 1667, to: 1741 }, period: { kind: 'month', month: 5 }, variable: 'tmin', stat: 'mean', direction: 'lowest' },
  july: { template: 'frequency', place: 'cairo', calendar: 'gregorian', years: { from: 1950, to: 2025 }, period: { kind: 'month', month: 7 }, event: { variable: 'tmax', stat: 'days_ge', threshold: 38, k: 10 } },
  feb: { template: 'conditional', place: 'london', calendar: 'gregorian', years: { from: 1950, to: 2025 },
    trigger: { period: { kind: 'month', month: 2 }, event: { variable: 'precip', stat: 'days_ge', threshold: 1, k: 12 } },
    outcome: { period: { kind: 'month', month: 3 }, event: { variable: 'precip', stat: 'days_ge', threshold: 1, k: 12 } } },
};

function defaultDraft(tpl = 'rank') {
  const base = JSON.parse(JSON.stringify(EXAMPLES.touba));
  return fix({ ...base, template: tpl });
}

const evDefault = () => ({ variable: 'tmin', stat: 'days_le', threshold: 10, k: 10 });
const perDefault = (m = 1) => ({ kind: 'month', month: m });

/** Make a draft internally consistent for its template without changing the user's explicit choices. */
function fix(d) {
  d = JSON.parse(JSON.stringify(d));
  const [lo, hi] = YEAR_RANGE[d.calendar];
  d.years = d.years || {};
  d.years.from = Math.max(lo, Math.min(hi, d.years.from ?? lo));
  d.years.to = Math.max(lo, Math.min(hi, d.years.to ?? hi));
  const clampThr = (obj) => { const v = VARIABLES[obj.variable]; if (obj.threshold === undefined || !Number.isFinite(obj.threshold)) obj.threshold = v.min < 0 ? 0 : Math.round((v.min + v.max) / 4); obj.threshold = Math.max(v.min, Math.min(v.max, obj.threshold)); };
  if (d.template === 'rank' || d.template === 'vs_prev') {
    d.period = d.period && d.period.kind === 'month' ? d.period : perDefault(d.template === 'vs_prev' ? 2 : 5);
    d.variable = d.variable || 'tmin';
    const allowed = d.template === 'rank' ? ['mean', 'days_ge', 'days_le', 'total'] : ['mean', 'total'];
    if (!allowed.includes(d.stat)) d.stat = 'mean';
    if (d.stat === 'total' && d.variable !== 'precip') d.stat = d.template === 'rank' ? 'mean' : 'mean';
    if (d.template === 'vs_prev' && d.variable === 'precip') d.stat = 'total';
    if (d.template === 'vs_prev' && d.stat === 'mean' && d.variable === 'precip') d.stat = 'total';
    if (d.stat === 'days_ge' || d.stat === 'days_le') clampThr(d); else delete d.threshold;
    if (d.template === 'rank') { if (!['highest', 'lowest'].includes(d.direction)) d.direction = 'lowest'; }
    else { if (!['higher', 'lower'].includes(d.direction)) d.direction = 'higher'; if (d.period.month < 2) d.period.month = 2; }
    delete d.event; delete d.trigger; delete d.outcome;
  } else if (d.template === 'frequency') {
    d.period = d.period || perDefault(7); d.event = d.event || evDefault();
    clampThr(d.event); delete d.variable; delete d.stat; delete d.direction; delete d.trigger; delete d.outcome; delete d.threshold;
  } else {
    d.trigger = d.trigger || { period: perDefault(2), event: evDefault() };
    d.outcome = d.outcome || { period: perDefault(3), event: evDefault() };
    clampThr(d.trigger.event); clampThr(d.outcome.event);
    delete d.period; delete d.event; delete d.variable; delete d.stat; delete d.direction; delete d.threshold;
  }
  return d;
}

function el(tag, cls, text, attrs) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = text;
  if (attrs) for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}

function hash32(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); }

function loadSaved() { try { return JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); } catch { return null; } }
function storeSaved(list) { try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); return true; } catch { return false; } }

// ---------- form widgets ----------

function field(label, control, id) {
  const wrap = el('div', 'lab-field');
  const l = el('label', 'lab-label', label); l.setAttribute('for', id);
  wrap.append(l, control);
  return wrap;
}
function select(id, options, value, onChange) {
  const s = el('select', 'lab-input', null, { id });
  for (const [v, text] of options) { const o = el('option', null, text); o.value = String(v); if (String(v) === String(value)) o.selected = true; s.appendChild(o); }
  s.addEventListener('change', () => onChange(s.value, id));
  return s;
}
function numInput(id, value, min, max, step, onChange) {
  const i = el('input', 'lab-input', null, { id, type: 'number', inputmode: 'decimal', min, max, step });
  i.value = value;
  i.addEventListener('change', () => { const v = Number(i.value); onChange(Number.isFinite(v) ? v : NaN, id); });
  return i;
}

function monthOptions(cal) { const o = []; for (let m = 1; m <= 12; m++) o.push([m, monthName(cal, m)]); return o; }
function dayOptions() { const o = []; for (let d = 1; d <= 31; d++) o.push([d, formatNumber(d)]); return o; }

function periodControls(box, prefix, d, per, setPer, vsPrevMin) {
  const cal = d.calendar;
  const isRangeAllowed = d.template === 'frequency' || d.template === 'conditional';
  if (isRangeAllowed) {
    box.appendChild(field(t('lab.periodKind'), select(prefix + 'pk', [['month', t('lab.pk.month')], ['range', t('lab.pk.range')]], per.kind, (v, id) => {
      setPer(v === 'month' ? perDefault(per.month || per.m1 || 1) : { kind: 'range', m1: per.month || per.m1 || 1, d1: 1, m2: per.month || per.m1 || 1, d2: cal === 'coptic' ? 30 : 28 }, id);
    }, prefix + 'pk'), prefix + 'pk'));
  }
  if (per.kind === 'month') {
    box.appendChild(field(t('lab.month'), select(prefix + 'm', monthOptions(cal), per.month, (v, id) => setPer({ kind: 'month', month: Number(v) }, id)), prefix + 'm'));
  } else {
    const row = el('div', 'lab-row');
    const mk = (key, label) => {
      const isM = key[0] === 'm';
      const ctrl = select(prefix + key, isM ? monthOptions(cal) : dayOptions(), per[key], (v, id) => setPer({ ...per, [key]: Number(v) }, id));
      return field(label, ctrl, prefix + key);
    };
    row.append(mk('d1', t('lab.from') + ' · ' + t('lab.day')), mk('m1', t('lab.from') + ' · ' + t('lab.month')), mk('d2', t('lab.to') + ' · ' + t('lab.day')), mk('m2', t('lab.to') + ' · ' + t('lab.month')));
    box.appendChild(row);
  }
}

function eventControls(box, prefix, ev, setEv) {
  box.appendChild(field(t('lab.variable'), select(prefix + 'var', Object.keys(VARIABLES).map((k) => [k, t('lab.var.' + k)]), ev.variable, (v, id) => setEv({ ...ev, variable: v }, id)), prefix + 'var'));
  box.appendChild(field(t('lab.stat'), select(prefix + 'st', [['days_ge', t('lab.stat.days_ge')], ['days_le', t('lab.stat.days_le')]], ev.stat, (v, id) => setEv({ ...ev, stat: v }, id)), prefix + 'st'));
  const vv = VARIABLES[ev.variable];
  const unit = t('lab.unit.' + vv.unit);
  box.appendChild(field(`${t('lab.threshold')} (${unit})`, numInput(prefix + 'th', ev.threshold, vv.min, vv.max, vv.step, (v, id) => setEv({ ...ev, threshold: v }, id)), prefix + 'th'));
  box.appendChild(field(t('lab.k'), numInput(prefix + 'k', ev.k, 1, 31, 1, (v, id) => setEv({ ...ev, k: v }, id)), prefix + 'k'));
}

// ---------- screen ----------

export function setLabFromParams(h) {
  ST.linkBad = false;
  if (h.get('t')) {
    const v = paramsToSpec(h);
    if (v.ok) { ST.draft = fix(v.spec); } else { ST.linkBad = true; }
  }
}
export function labParams() {
  if (!ST.draft) return new URLSearchParams();
  const v = validateSpec(ST.draft);
  return v.ok ? specToParams(v.spec) : new URLSearchParams();
}

export function renderLab(container) {
  container.textContent = '';
  if (!ST.draft) ST.draft = defaultDraft();
  const draft = ST.draft;
  const rerender = (focusId) => { ST.focusId = focusId || ST.focusId; ST.note = null; renderLab(container); window.dispatchEvent(new Event('lab-changed')); };
  const edit = (fn, id) => { const nd = JSON.parse(JSON.stringify(ST.draft)); fn(nd); ST.draft = fix(nd); ST.error = null; ST.focusId = id; rerender(id); };

  const head = el('div', 'lab-head');
  head.append(el('h1', 'lab-title', t('lab.title')), el('p', 'lab-intro', t('lab.intro')));
  container.appendChild(head);
  if (ST.linkBad) container.appendChild(el('p', 'lab-warn', t('lab.linkBad'), { role: 'status' }));

  // examples
  const ex = el('div', 'lab-examples');
  ex.appendChild(el('span', 'lab-small', t('lab.ex.h')));
  for (const k of ['touba', 'july', 'feb']) {
    const b = el('button', 'btn btn-ghost lab-chip', t('lab.ex.' + k), { type: 'button' });
    b.addEventListener('click', () => { ST.draft = fix(EXAMPLES[k]); ST.result = null; ST.predict = null; ST.error = null; rerender('lab-template'); });
    ex.appendChild(b);
  }
  container.appendChild(ex);

  // 1 formulate
  const f1 = el('fieldset', 'lab-set');
  f1.appendChild(el('legend', 'lab-legend', t('lab.step1')));
  f1.appendChild(el('p', 'lab-hint', t('lab.hint.1')));
  const grid = el('div', 'lab-grid');
  grid.appendChild(field(t('lab.template'), select('lab-template', ['rank', 'vs_prev', 'frequency', 'conditional'].map((k) => [k, t('lab.tpl.' + k)]), draft.template, (v, id) => edit((d) => { d.template = v; if (v === 'vs_prev') d.stat = 'mean'; }, id)), 'lab-template'));
  grid.appendChild(field(t('lab.place'), select('lab-place', PLACES.map((p) => [p, placeName(p)]), draft.place, (v, id) => edit((d) => { d.place = v; }, id)), 'lab-place'));
  const calChoices = [['coptic', t('lab.cal.coptic')], ['gregorian', t('lab.cal.gregorian')]];
  grid.appendChild(field(t('lab.calendar'), select('lab-cal', calChoices, draft.calendar, (v, id) => edit((d) => {
    d.calendar = v; const [lo, hi] = YEAR_RANGE[v]; d.years = { from: lo, to: hi };
    if (d.template === 'rank' || d.template === 'vs_prev') { /* month index kept */ }
  }, id)), 'lab-cal'));
  const yrow = el('div', 'lab-row');
  const [ylo, yhi] = YEAR_RANGE[draft.calendar];
  yrow.append(field(t('lab.yearFrom'), numInput('lab-y1', draft.years.from, ylo, yhi, 1, (v, id) => edit((d) => { d.years.from = v; }, id)), 'lab-y1'),
    field(t('lab.yearTo'), numInput('lab-y2', draft.years.to, ylo, yhi, 1, (v, id) => edit((d) => { d.years.to = v; }, id)), 'lab-y2'));
  grid.appendChild(yrow);
  f1.appendChild(grid);
  f1.appendChild(el('p', 'lab-small', t('lab.years.note')));

  const sub = el('div', 'lab-grid');
  if (draft.template === 'rank' || draft.template === 'vs_prev') {
    periodControls(sub, 'p', draft, draft.period, (p, id) => edit((d) => { d.period = p; }, id));
    sub.appendChild(field(t('lab.variable'), select('lab-var', Object.keys(VARIABLES).map((k) => [k, t('lab.var.' + k)]), draft.variable, (v, id) => edit((d) => { d.variable = v; }, id)), 'lab-var'));
    const stats = draft.template === 'rank' ? ['mean', 'days_ge', 'days_le', ...(draft.variable === 'precip' ? ['total'] : [])] : (draft.variable === 'precip' ? ['total'] : ['mean']);
    sub.appendChild(field(t('lab.stat'), select('lab-stat', stats.map((s) => [s, t('lab.stat.' + s)]), draft.stat, (v, id) => edit((d) => { d.stat = v; }, id)), 'lab-stat'));
    if (draft.threshold !== undefined) {
      const vv = VARIABLES[draft.variable];
      sub.appendChild(field(`${t('lab.threshold')} (${t('lab.unit.' + vv.unit)})`, numInput('lab-th', draft.threshold, vv.min, vv.max, vv.step, (v, id) => edit((d) => { d.threshold = v; }, id)), 'lab-th'));
    }
    const dirs = draft.template === 'rank' ? ['lowest', 'highest'] : ['higher', 'lower'];
    sub.appendChild(field(t('lab.direction'), select('lab-dir', dirs.map((x) => [x, t('lab.dir.' + x)]), draft.direction, (v, id) => edit((d) => { d.direction = v; }, id)), 'lab-dir'));
  } else if (draft.template === 'frequency') {
    periodControls(sub, 'p', draft, draft.period, (p, id) => edit((d) => { d.period = p; }, id));
    eventControls(sub, 'e', draft.event, (e, id) => edit((d) => { d.event = e; }, id));
  } else {
    for (const [key, tag] of [['trigger', 'a'], ['outcome', 'b']]) {
      const box = el('fieldset', 'lab-sub');
      box.appendChild(el('legend', 'lab-sublegend', t('lab.' + key)));
      const inner = el('div', 'lab-grid');
      periodControls(inner, tag + 'p', draft, draft[key].period, (p, id) => edit((d) => { d[key].period = p; }, id));
      eventControls(inner, tag + 'e', draft[key].event, (e, id) => edit((d) => { d[key].event = e; }, id));
      box.appendChild(inner); f1.appendChild(box);
    }
  }
  if (sub.childNodes.length) f1.appendChild(sub);

  const v = validateSpec(draft);
  const stmt = el('div', 'lab-statement');
  stmt.appendChild(el('h2', 'lab-h', t('lab.statement.h')));
  if (v.ok) {
    stmt.appendChild(el('p', 'lab-stmt-text', statement(v.spec), { id: 'lab-stmt', 'aria-live': 'polite' }));
    stmt.appendChild(el('h3', 'lab-h3', t('lab.def.h')));
    stmt.appendChild(el('p', 'lab-small', t('lab.def.b')));
  } else {
    stmt.appendChild(el('p', 'lab-warn', t('lab.invalid') + v.errors.map(errText).join('; '), { role: 'status', id: 'lab-stmt' }));
  }
  f1.appendChild(stmt);
  container.appendChild(f1);

  // 2 predict
  const f2 = el('fieldset', 'lab-set');
  f2.appendChild(el('legend', 'lab-legend', t('lab.step2')));
  f2.appendChild(el('p', 'lab-hint', t('lab.hint.2')));
  f2.appendChild(el('p', 'lab-small', t('lab.predict.q')));
  const pr = el('div', 'lab-radios', null, { role: 'radiogroup', 'aria-label': t('lab.predict.q') });
  for (const k of ['yes', 'no', 'unsure']) {
    const lab = el('label', 'lab-radio');
    const inp = el('input', null, null, { type: 'radio', name: 'lab-predict', value: k, id: 'lab-pr-' + k });
    inp.checked = ST.predict === k;
    inp.addEventListener('change', () => { ST.predict = k; ST.focusId = 'lab-pr-' + k; rerender('lab-pr-' + k); });
    lab.append(inp, el('span', null, t('lab.predict.' + k)));
    pr.appendChild(lab);
  }
  f2.appendChild(pr);
  container.appendChild(f2);

  // 3 lock
  const f3 = el('fieldset', 'lab-set');
  f3.appendChild(el('legend', 'lab-legend', t('lab.step3')));
  f3.appendChild(el('p', 'lab-hint', t('lab.hint.3')));
  const canon = v.ok ? canonicalSpec(v.spec) : null;
  const lockBtn = el('button', 'btn lab-btn-secondary', t('lab.lock'), { type: 'button', id: 'lab-lock' });
  lockBtn.disabled = !v.ok || (canon && ST.seen.has(canon)) || (ST.lock && ST.lock.canon === canon);
  lockBtn.addEventListener('click', () => { ST.lock = { canon, time: new Date().toISOString(), hash: hash32(canon) }; rerender('lab-lock'); });
  f3.appendChild(lockBtn);
  if (ST.lock) {
    const when = new Date(ST.lock.time);
    const ts = when.toLocaleString(getLang() === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
    f3.appendChild(el('p', 'lab-lockinfo', labFill(t('lab.locked'), { time: ts, hash: ST.lock.hash }), { role: 'status' }));
  }
  f3.appendChild(el('p', 'lab-small', t('lab.lock.note')));
  container.appendChild(f3);

  // 4 run
  const f4 = el('fieldset', 'lab-set');
  f4.appendChild(el('legend', 'lab-legend', t('lab.step4')));
  f4.appendChild(el('p', 'lab-hint', t('lab.hint.4')));
  const run = el('button', 'btn btn-gold lab-run', ST.busy ? t('lab.running') : t('lab.run'), { type: 'button', id: 'lab-run' });
  run.disabled = !v.ok || ST.busy;
  run.addEventListener('click', async () => {
    if (!ST.predict) { ST.error = t('lab.predict.need'); rerender('lab-pr-yes'); return; }
    ST.busy = true; ST.error = null; rerender('lab-run');
    try {
      const series = await getSeries(v.spec.place);
      const t0 = performance.now();
      const res = runExperiment(v.spec, series);
      ST.ms = Math.max(1, Math.round(performance.now() - t0));
      const c = canonicalSpec(res.spec);
      ST.status = ST.lock && ST.lock.canon === c ? 'confirmatory' : (ST.seen.size > 0 && !ST.seen.has(c) ? 'exploratory' : 'unlocked');
      ST.seen.add(c);
      ST.result = res; ST.resultCanon = c; ST.tableFilter = 'all'; ST.showTable = false;
    } catch (e) { console.error(e); ST.error = t('lab.loadFail'); }
    ST.busy = false; rerender('lab-result');
  });
  const reset = el('button', 'btn btn-ghost', t('lab.reset'), { type: 'button', id: 'lab-reset' });
  reset.addEventListener('click', () => { ST.draft = defaultDraft(); ST.predict = null; ST.lock = null; ST.result = null; ST.seen = new Set(); ST.error = null; rerender('lab-template'); });
  const brow = el('div', 'lab-btnrow'); brow.append(run, reset);
  f4.appendChild(brow);
  if (ST.error) f4.appendChild(el('p', 'lab-warn', ST.error, { role: 'alert' }));
  container.appendChild(f4);

  if (ST.result) renderResult(container, ST.result, rerender);
  renderSaved(container, rerender);

  if (ST.focusId) { const n = container.querySelector('#' + ST.focusId); if (n) n.focus({ preventScroll: ST.focusId === 'lab-result' }); if (ST.focusId === 'lab-result') { const r = container.querySelector('#lab-result'); if (r) r.scrollIntoView({ block: 'start' }); } ST.focusId = null; }
}

// Engine messages are English; the interface shows a translated line for each known rule
// (never raw English in Arabic), with the numbers filled in from the message itself.
const ERR_RULES = [
  [/k \((\d+)\) is more than the (\d+) days/, 'lab.err.k', (m) => ({ k: m[1], n: m[2] })],
  [/29 February/, 'lab.err.feb29'],
  [/range ends before it starts/, 'lab.err.rangeOrder'],
  [/cross-year ranges/, 'lab.err.crossYear'],
  [/invalid date range/, 'lab.err.range'],
  [/outcome period must start after/, 'lab.err.order'],
  [/years must lie in (\d+)-(\d+) and span at least (\d+)/, 'lab.err.years', (m) => ({ a: m[1], b: m[2], n: m[3] })],
  [/first year must not come after/, 'lab.err.yearsOrder'],
  [/threshold out of range/, 'lab.err.threshold'],
];
function errText(e) {
  for (const [re, key, args] of ERR_RULES) {
    const m = re.exec(e);
    if (m) {
      let out = t(key);
      if (args) for (const [k, v] of Object.entries(args(m))) out = out.replaceAll('{' + k + '}', formatNumber(Number(v)));
      return out;
    }
  }
  return t('lab.err.generic');
}

// ---------- result ----------

function pct(x, d = 1) { return formatPct(x, d); }

function bar(ci, rate, refRate, refLabel) {
  const w = el('div', 'lab-bar', null, { role: 'img', 'aria-label': `${pct(rate)} [${pct(ci.lower)} – ${pct(ci.upper)}]` + (refRate !== null ? ` · ${refLabel} ${pct(refRate)}` : '') });
  const track = el('div', 'lab-bar-track');
  const iv = el('div', 'lab-bar-iv'); iv.style.insetInlineStart = (ci.lower * 100) + '%'; iv.style.inlineSize = Math.max(1, (ci.upper - ci.lower) * 100) + '%';
  const dot = el('div', 'lab-bar-dot'); dot.style.insetInlineStart = (rate * 100) + '%';
  track.append(iv, dot);
  if (refRate !== null) { const r = el('div', 'lab-bar-ref'); r.style.insetInlineStart = (refRate * 100) + '%'; track.appendChild(r); }
  w.appendChild(track);
  const lab = el('div', 'lab-bar-labels');
  lab.append(el('span', null, `${pct(ci.lower)} – ${pct(ci.upper)}`), refRate !== null ? el('span', null, `${refLabel} ${pct(refRate)}`) : el('span'));
  w.appendChild(lab);
  return w;
}

function kpi(label, value, tone) {
  const k = el('div', 'lab-kpi' + (tone ? ' ' + tone : ''));
  k.append(el('div', 'lab-kpi-v', value), el('div', 'lab-kpi-l', label));
  return k;
}

function renderResult(container, res, rerender) {
  const sec = el('section', 'lab-result', null, { id: 'lab-result', tabindex: '-1', 'aria-label': t('lab.res.title') });
  const hd = el('div', 'lab-result-head');
  hd.appendChild(el('h2', 'lab-h', t('lab.res.title')));
  const tagKey = ST.status === 'confirmatory' ? 'lab.confirmatory' : ST.status === 'exploratory' ? 'lab.exploratory' : 'lab.unlocked';
  hd.appendChild(el('span', 'lab-tag lab-tag-' + ST.status, t(tagKey)));
  sec.appendChild(hd);
  sec.appendChild(el('p', 'lab-small', t(ST.status === 'confirmatory' ? 'lab.confirmatory.note' : ST.status === 'exploratory' ? 'lab.exploratory.note' : 'lab.mode.exp')));
  sec.appendChild(el('p', 'lab-stmt-text', statement(res.spec)));

  const tpl = res.spec.template;
  const kp = el('div', 'lab-kpis');
  if (res.insufficient || !res.n) {
    sec.appendChild(el('p', 'lab-warn', t(tpl === 'conditional' ? 'lab.c.insufficient' : 'lab.c.insufficientYears'), { role: 'status' }));
  } else {
    const main = tpl === 'conditional' ? res.rate : res.rate;
    const ref = res.refs.find((r) => r.id === 'uniform') || res.refs.find((r) => r.id === 'nonTrigger');
    kp.append(kpi(t(tpl === 'conditional' ? 'lab.kpi.trigger' : 'lab.kpi.rate'), pct(main), 'is-main'));
    if (ref) kp.append(kpi(t('lab.kpi.ref'), pct(ref.rate)));
    kp.append(kpi(t('lab.kpi.years'), formatNumber(res.n)));
    sec.appendChild(kp);
    const refRate = ref ? ref.rate : null;
    sec.appendChild(bar(res.ci, res.rate, refRate, t('lab.kpi.ref')));
    sec.appendChild(el('p', 'lab-small', `${formatNumber(res.hits)} / ${formatNumber(tpl === 'conditional' ? res.triggerYears : res.n)} ${tpl === 'conditional' ? '' : t('lab.res.hits')}`.trim()));
  }
  sec.appendChild(el('p', 'lab-small', `${t('lab.res.years')}: ${formatNumber(res.n)} / ${formatNumber(res.years.requested)}. ` + (res.excluded.length ? labFill(t('lab.excl.some'), { n: formatNumber(res.excluded.length), list: res.excluded.map((e) => formatNumber(e.year)).join(', ') }) : t('lab.excl.none'))));
  sec.appendChild(el('p', 'lab-small', labFill(t('lab.res.timing'), { ms: formatNumber(ST.ms) })));
  const pl = { yes: 'lab.predict.yes', no: 'lab.predict.no', unsure: 'lab.predict.unsure' }[ST.predict];
  if (pl) sec.appendChild(el('p', 'lab-small', `${t('lab.res.yourCall')}: ${t(pl)}`));

  // references
  if (!res.insufficient && res.n) {
    sec.appendChild(el('h3', 'lab-h3', t('lab.ref.h')));
    const ul = el('ul', 'lab-list');
    for (const r of res.refs) {
      if (r.id === 'uniform') ul.appendChild(el('li', null, labFill(t(tpl === 'vs_prev' ? 'lab.ref.uniform50' : 'lab.ref.uniform'), { rate: pct(r.rate) })));
      if (r.id === 'seasonal') ul.appendChild(el('li', null, labFill(t('lab.ref.seasonal'), { top: monthName(res.spec.calendar, r.topMonth), rate: pct(r.rate) })));
      if (r.id === 'otherMonths') { const rs = r.others.map((o) => o.rate); ul.appendChild(el('li', null, labFill(t('lab.ref.otherMonths'), { rate: pct(r.rate), lo: pct(Math.min(...rs)), hi: pct(Math.max(...rs)) }))); }
      if (r.id === 'nonTrigger') ul.appendChild(el('li', null, labFill(t('lab.ref.nonTrigger'), { rate: pct(r.rate), hits: formatNumber(res.outcomeInNonTrigger), n: formatNumber(res.nonTriggerYears) })));
    }
    if (tpl === 'conditional' && res.diff) {
      ul.appendChild(el('li', null, labFill(t('lab.cond.table'), { a: formatNumber(res.outcomeInTrigger), b: formatNumber(res.triggerYears), c: formatNumber(res.outcomeInNonTrigger), d: formatNumber(res.nonTriggerYears), diff: pct(res.diff.estimate), lo: pct(res.diff.lower), hi: pct(res.diff.upper), p: formatNumber(Math.round(res.fisherP * 1000) / 1000) })));
    }
    if (tpl === 'vs_prev' && res.meanDiff) {
      const u = t('lab.unit.' + VARU[res.spec.variable]);
      ul.appendChild(el('li', null, labFill(t('lab.meanDiff'), { m: formatNumber(Math.round(res.meanDiff.mean * 100) / 100), u, lo: formatNumber(Math.round(res.meanDiff.lower * 100) / 100), hi: formatNumber(Math.round(res.meanDiff.upper * 100) / 100), n: formatNumber(res.n) })));
    }
    sec.appendChild(ul);
    sec.appendChild(el('h3', 'lab-h3', t('lab.c.h')));
    sec.appendChild(el('p', 'lab-concl', t('lab.c.' + conclusionKey(res))));
  } else {
    sec.appendChild(el('p', 'lab-concl', t('lab.c.insufficient')));
  }

  // era split (simple: three equal eras, Wilson intervals; descriptive)
  if (res.n >= 30 && tpl !== 'conditional') sec.appendChild(eraBars(res));

  // year strip
  sec.appendChild(yearStrip(res));
  // table
  const tb = el('button', 'btn btn-ghost', t('lab.table.toggle'), { type: 'button', 'aria-expanded': String(ST.showTable), id: 'lab-tbl' });
  tb.addEventListener('click', () => { ST.showTable = !ST.showTable; rerender('lab-tbl'); });
  sec.appendChild(tb);
  if (ST.showTable) sec.appendChild(dataTable(res, rerender));

  // limits
  sec.appendChild(el('h3', 'lab-h3', t('lab.lim.h')));
  const lu = el('ul', 'lab-list');
  for (const k of res.limits) lu.appendChild(el('li', null, t('lab.lim.' + k)));
  sec.appendChild(lu);

  // export
  sec.appendChild(el('h3', 'lab-h3', t('lab.export.h')));
  const ex = el('div', 'lab-btnrow');
  const bsave = el('button', 'btn lab-btn-secondary', t('lab.save'), { type: 'button', id: 'lab-save' });
  bsave.addEventListener('click', () => {
    const list = loadSaved();
    if (list === null) { ST.note = t('lab.storageOff'); rerender('lab-save'); return; }
    list.unshift({ at: new Date().toISOString(), canon: ST.resultCanon, status: ST.status, rate: res.rate, n: res.n, predict: ST.predict });
    if (!storeSaved(list.slice(0, 20))) { ST.note = t('lab.storageOff'); rerender('lab-save'); return; }
    ST.note = t('lab.saved'); rerender('lab-save');
  });
  const bcopy = el('button', 'btn lab-btn-secondary', t('lab.copy'), { type: 'button', id: 'lab-copy' });
  bcopy.addEventListener('click', async () => {
    const q = specToParams(res.spec); q.set('screen', 'lab'); q.set('lang', getLang());
    const url = location.origin + location.pathname + '#' + q.toString();
    try { await navigator.clipboard.writeText(url); ST.note = t('lab.copied'); } catch { ST.note = t('lab.copyFail'); }
    rerender('lab-copy');
  });
  const bcsv = el('button', 'btn lab-btn-secondary', t('lab.csv'), { type: 'button', id: 'lab-csv' });
  bcsv.addEventListener('click', () => download('proverb-court-lab.csv', 'text/csv;charset=utf-8', resultToCSV(res)));
  const bjson = el('button', 'btn lab-btn-secondary', t('lab.report'), { type: 'button', id: 'lab-json' });
  bjson.addEventListener('click', () => download('proverb-court-lab-report.json', 'application/json', JSON.stringify(buildReport(res), null, 2)));
  ex.append(bsave, bcopy, bcsv, bjson);
  sec.appendChild(ex);
  if (ST.note) sec.appendChild(el('p', 'lab-small', ST.note, { role: 'status' }));
  container.appendChild(sec);
}

function buildReport(res) {
  return {
    app: 'Proverb Court Science Lab', exploratory: true, status: ST.status, prediction: ST.predict,
    lock: ST.lock && ST.lock.canon === ST.resultCanon ? { time: ST.lock.time, fingerprint: ST.lock.hash, note: 'local lock on this device, not external pre-registration' } : null,
    definition: res.spec, canonical: ST.resultCanon, computedInMs: ST.ms,
    data: 'ERA5 reanalysis via Open-Meteo (CC BY 4.0); same files as the published verdicts',
    summary: { n: res.n, hits: res.hits, rate: res.rate, ci95: res.ci, diff: res.diff || null, fisherP: res.fisherP ?? null, meanDiff: res.meanDiff || null, ties: res.ties ?? null },
    references: res.refs, excludedYears: res.excluded, limits: res.limits, rows: res.rows.map(({ monthValues, ordered, ...r }) => r),
  };
}

function download(name, type, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function yearStrip(res) {
  const w = el('div', 'lab-strip-wrap');
  w.appendChild(el('h3', 'lab-h3', t('lab.viz.h')));
  const all = [...res.rows.map((r) => ({ year: r.year, s: r.hit ? 'hit' : 'miss' })), ...res.excluded.map((e) => ({ year: e.year, s: 'excl' }))].sort((a, b) => a.year - b.year);
  const hitN = all.filter((x) => x.s === 'hit').length;
  const strip = el('div', 'lab-strip', null, { role: 'img', 'aria-label': `${t('lab.viz.h')}: ${formatNumber(hitN)} ${t('lab.viz.hit')}, ${formatNumber(all.filter((x) => x.s === 'miss').length)} ${t('lab.viz.miss')}, ${formatNumber(all.filter((x) => x.s === 'excl').length)} ${t('lab.viz.excl')}` });
  for (const c of all) { const b = el('span', 'lab-cell lab-cell-' + c.s); b.title = `${formatNumber(c.year)}`; strip.appendChild(b); }
  w.appendChild(strip);
  const lg = el('div', 'lab-legend-row');
  for (const s of ['hit', 'miss', 'excl']) { const i = el('span', 'lab-legend-i'); i.append(el('span', 'lab-cell lab-cell-' + s), document.createTextNode(' ' + t('lab.viz.' + s))); lg.appendChild(i); }
  w.appendChild(lg);
  return w;
}

function eraBars(res) {
  const rows = [...res.rows].sort((a, b) => a.year - b.year);
  const w = el('div', 'lab-era');
  w.appendChild(el('h3', 'lab-h3', t('lab.era.h')));
  const third = Math.ceil(rows.length / 3);
  const parts = [rows.slice(0, third), rows.slice(third, 2 * third), rows.slice(2 * third)].filter((p) => p.length >= 5);
  for (const p of parts) {
    const hits = p.filter((r) => r.hit).length;
    const ci = wilsonLocal(hits, p.length);
    const row = el('div', 'lab-era-row');
    row.appendChild(el('span', 'lab-era-l', labFill(t('lab.era.a'), { a: formatNumber(p[0].year), b: formatNumber(p[p.length - 1].year) })));
    const holder = el('div', 'lab-era-bar'); holder.appendChild(bar(ci, hits / p.length, null, ''));
    row.append(holder, el('span', 'lab-era-v', pct(hits / p.length, 0)));
    w.appendChild(row);
  }
  w.appendChild(el('p', 'lab-small', t('lab.era.note')));
  return w;
}

function wilsonLocal(x, n) {
  const z = 1.959964, p = x / n, d = 1 + z * z / n, c = p + z * z / (2 * n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return { lower: Math.max(0, (c - h) / d), upper: Math.min(1, (c + h) / d) };
}

function dataTable(res, rerender) {
  const w = el('div', 'lab-table-wrap');
  const flt = el('div', 'lab-btnrow');
  for (const f of ['all', 'hit', 'miss']) {
    const b = el('button', 'btn btn-ghost lab-chip', t('lab.f.' + f), { type: 'button', 'aria-pressed': String(ST.tableFilter === f), id: 'lab-f-' + f });
    b.addEventListener('click', () => { ST.tableFilter = f; rerender('lab-f-' + f); });
    flt.appendChild(b);
  }
  w.appendChild(flt);
  const tpl = res.spec.template;
  const cols = tpl === 'rank' ? ['year', 'value', 'rank', 'winner', 'hit'] : tpl === 'vs_prev' ? ['year', 'value', 'prev', 'diff', 'hit'] : tpl === 'frequency' ? ['year', 'value', 'hit'] : ['year', 'trig', 'out'];
  const tbl = el('table', 'lab-table');
  const cap = el('caption', 'sr-only', t('lab.viz.h')); tbl.appendChild(cap);
  const hr = el('tr'); for (const c of cols) hr.appendChild(el('th', null, t('lab.col.' + c), { scope: 'col' }));
  tbl.appendChild(el('thead')).appendChild(hr);
  const tb = el('tbody');
  const yn = (b) => (b ? t('lab.yes') : t('lab.no'));
  const num = (x) => formatNumber(Math.round(x * 100) / 100);
  for (const r of res.rows) {
    if (ST.tableFilter === 'hit' && !r.hit) continue;
    if (ST.tableFilter === 'miss' && r.hit) continue;
    const tr = el('tr');
    const vals = tpl === 'rank' ? [formatNumber(r.year), num(r.value), formatNumber(r.rank), r.winner ? monthName(res.spec.calendar, r.winner) : t('lab.col.tie'), yn(r.hit)]
      : tpl === 'vs_prev' ? [formatNumber(r.year), num(r.value), num(r.prev), num(r.diff), yn(r.hit)]
      : tpl === 'frequency' ? [formatNumber(r.year), num(r.value), yn(r.hit)]
      : [formatNumber(r.year), `${yn(r.trigger)} (${num(r.triggerValue)})`, `${yn(r.outcome)} (${num(r.outcomeValue)})`];
    vals.forEach((v, i) => tr.appendChild(el(i === 0 ? 'th' : 'td', null, v, i === 0 ? { scope: 'row' } : undefined)));
    tb.appendChild(tr);
  }
  tbl.appendChild(tb);
  const scroll = el('div', 'lab-table-scroll', null, { tabindex: '0', role: 'region', 'aria-label': t('lab.viz.h') });
  scroll.appendChild(tbl); w.appendChild(scroll);
  return w;
}

function renderSaved(container, rerender) {
  const list = loadSaved();
  const sec = el('section', 'lab-saved');
  sec.appendChild(el('h2', 'lab-h', t('lab.mine.h')));
  if (list === null) { sec.appendChild(el('p', 'lab-small', t('lab.storageOff'))); container.appendChild(sec); return; }
  if (!list.length) sec.appendChild(el('p', 'lab-small', t('lab.mine.none')));
  const ul = el('ul', 'lab-list');
  list.forEach((it, i) => {
    const q = new URLSearchParams(it.canon); const sp = paramsToSpec(q);
    if (!sp.ok) return;
    const li = el('li', 'lab-saved-i');
    li.appendChild(el('span', null, statement(sp.spec)));
    const open = el('button', 'btn btn-ghost lab-chip', t('lab.open'), { type: 'button' });
    open.addEventListener('click', () => { ST.draft = fix(sp.spec); ST.result = null; rerender('lab-template'); window.scrollTo({ top: 0 }); });
    const del = el('button', 'btn btn-ghost lab-chip', t('lab.delete'), { type: 'button' });
    del.addEventListener('click', () => { const l = loadSaved() || []; l.splice(i, 1); storeSaved(l); rerender(); });
    li.append(open, del); ul.appendChild(li);
  });
  sec.appendChild(ul);
  container.appendChild(sec);
}
