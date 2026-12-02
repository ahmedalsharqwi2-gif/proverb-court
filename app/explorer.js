// explorer.js — Evidence Explorer (Muse P1 spec §2).
//
// Three fieldset "exhibit" panels under the comparison section, shown only
// after the belief bet is placed (same no-leak rule as the playground):
//   A — every year: one tick per evaluated year, hit vs miss
//   B — the rate:   the verdict's interval, promoted and labeled
//   C — three eras: period blocks on a shared scale (rate claims only)
// Geometry is exact; the case-file feel comes from labels and strokes only.

import { t, getLang, formatNumber, formatPct, translations } from './i18n.js';
import { drillRows, yearCSV } from './drill.js';
import { getSeries } from './lab.js';
import { monthName, labT, VARU } from './lab_i18n.js';

Object.assign(translations.en, {
  'drill.h': 'Look inside a year', 'drill.pick': 'Select a year in the strip, or from the table.',
  'drill.filter': 'Show years', 'drill.f.all': 'All', 'drill.f.hit': 'Supporting', 'drill.f.miss': 'Opposing',
  'drill.table': 'Show years as a table', 'drill.csv': 'Download year-level data (CSV)',
  'drill.col.year': 'Year', 'drill.col.result': 'Result', 'drill.col.value': 'Value', 'drill.col.rank': 'Rank of 12',
  'drill.col.month': 'Month', 'drill.monthsH': 'The 12 months of {year}',
  'drill.why.hit': 'In {year}, {target} ranked 1st of the 12 months, so this year supports the definition.',
  'drill.why.miss': 'In {year}, {target} ranked {rank} of 12. {winner} came first, so this year does not support the definition.',
  'drill.why.tie': 'In {year}, several months tied for first place. A tie is not counted as a hit.',
  'drill.why.excluded': 'In {year}, too many daily values were missing, so this year was left out.',
  'drill.flags.share': '{year}: {trig}. Share of days in the wind sector: {share}.',
  'drill.flags.tercile': '{year}: early-March storminess was {cond}; late March was {out}.',
  'drill.flags.cond': '{year}: the trigger happened, and the outcome {out}.',
  'drill.upper': 'in the upper third', 'drill.notUpper': 'not in the upper third', 'drill.lower': 'in the lower third', 'drill.notLower': 'not in the lower third',
  'drill.trigYes': 'the trigger day had the trigger condition', 'drill.trigNo': 'the trigger condition was not met',
  'drill.followed': 'followed', 'drill.notFollowed': 'did not follow',
  'drill.c2bScope': 'This definition ranks the 12 regular Coptic months. The 5 or 6 intercalary days are left out of the ranking.',
  'explorer.aswanWindLimit': 'Source limitation: the daily mean wind series for Aswan could not be re-downloaded identically. A later retrieval gave systematically lower values, so the original request cannot be reconstructed. This result uses the stored series and is shown as published. Gust, precipitation and temperature rankings are not affected in the same way.',
  'drill.noRaw': 'Daily values for this claim are not shown in the app; the table lists the recorded result for each year.',
  'drill.dir.lowest': 'lowest', 'drill.dir.highest': 'highest', 'drill.unit': 'Unit',
});
Object.assign(translations.ar, {
  'drill.h': 'افحص سنة بعينها', 'drill.pick': 'اختر سنة من الشريط أو من الجدول.',
  'drill.filter': 'اعرض السنوات', 'drill.f.all': 'الكل', 'drill.f.hit': 'المؤيدة', 'drill.f.miss': 'المعارضة',
  'drill.table': 'اعرض السنوات في جدول', 'drill.csv': 'نزّل بيانات كل سنة (CSV)',
  'drill.col.year': 'السنة', 'drill.col.result': 'النتيجة', 'drill.col.value': 'القيمة', 'drill.col.rank': 'الترتيب من ١٢',
  'drill.col.month': 'الشهر', 'drill.monthsH': 'الأشهر الاثنا عشر في سنة {year}',
  'drill.why.hit': 'في سنة {year} كان ترتيب {target} الأول بين الأشهر الاثني عشر، فهذه السنة تؤيد التعريف.',
  'drill.why.miss': 'في سنة {year} كان ترتيب {target} {rank} من ١٢، والأول هو {winner}، فهذه السنة لا تؤيد التعريف.',
  'drill.why.tie': 'في سنة {year} تعادلت عدة أشهر في المركز الأول، والتعادل لا يُعدّ سنة مؤيدة.',
  'drill.why.excluded': 'في سنة {year} كان عدد كبير من القيم اليومية مفقودًا، فاستُبعدت هذه السنة.',
  'drill.flags.share': '{year}: {trig}. نسبة الأيام في قطاع اتجاه الرياح: {share}.',
  'drill.flags.tercile': '{year}: شدة عواصف أوائل مارس {cond}، وشدة عواصف أواخره {out}.',
  'drill.flags.cond': '{year}: تحقق المُحفِّز، و{out} النتيجة.',
  'drill.upper': 'في الثلث الأعلى', 'drill.notUpper': 'ليست في الثلث الأعلى', 'drill.lower': 'في الثلث الأدنى', 'drill.notLower': 'ليست في الثلث الأدنى',
  'drill.trigYes': 'تحقق شرط المُحفِّز في اليوم المحدد', 'drill.trigNo': 'لم يتحقق شرط المُحفِّز',
  'drill.followed': 'تبعته', 'drill.notFollowed': 'لم تتبعه',
  'drill.c2bScope': 'يرتّب هذا التعريف الأشهر القبطية الاثني عشر المعتادة، ويستبعد من الترتيب أيام النسيء الخمسة أو الستة.',
  'explorer.aswanWindLimit': 'قيد في المصدر: تعذّر إعادة تنزيل سلسلة متوسط سرعة الرياح اليومية لأسوان بالقيم نفسها. أعطى استرجاع لاحق قيمًا أقل بصورة منتظمة، ولذلك لا يمكن إعادة بناء الطلب الأصلي. تستخدم هذه النتيجة السلسلة المحفوظة وتُعرض كما نُشرت. ترتيبات الهبّات والأمطار والحرارة لا تتأثر بالطريقة نفسها.',
  'drill.noRaw': 'القيم اليومية لهذا المثل غير معروضة في التطبيق؛ يعرض الجدول النتيجة المسجلة لكل سنة.',
  'drill.dir.lowest': 'الأدنى', 'drill.dir.highest': 'الأعلى', 'drill.unit': 'الوحدة',
});

const YEARLY_URL = 'yearly.json';
let yearlyCache = null;
function getYearly() {
  if (!yearlyCache) {
    yearlyCache = fetch(YEARLY_URL).then((r) => {
      if (!r.ok) throw new Error(`yearly.json → ${r.status}`);
      return r.json();
    });
  }
  return yearlyCache;
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

// ---------- Pure model (unit-tested without the DOM) ----------

/**
 * Build the explorer's display model from the frozen verdict and its
 * per-year record (app/yearly.json). Pure: no DOM, no fetches.
 * @param {object} v  frozen verdict entry from verdicts.json
 * @param {object} y  yearly record for the same claim/interp/place
 */
export function buildExplorerModel(v, y) {
  const model = { ticks: null, band: null, blocks: null, blocksOverlap: false };

  if (y) {
    if (y.kind === 'rate') {
      const hits = new Set(y.hits);
      model.ticks = y.years.map((yr) => ({ year: yr, hit: hits.has(yr) }));
    } else if (y.kind === 'conditional') {
      // Same denominator as the verdict: only the trigger years (e.g. wet
      // 15 July) are tested; a hit is a trigger year that was followed by the
      // outcome. Falls back to all years when no trigger list is recorded.
      const hits = new Set(y.condHits || y.hits);
      const yrs = (y.trigger && y.trigger.length) ? y.trigger : y.years;
      model.ticks = yrs.map((yr) => ({ year: yr, hit: hits.has(yr) }));
    } else if (y.kind === 'share') {
      model.ticks = y.years.map(([yr, h, tg, s]) => ({ year: yr, hit: h === 1, trigger: tg === 1, share: s }));
    } else if (y.kind === 'tercile') {
      model.ticks = y.years.map(([yr, c, o]) => ({ year: yr, hit: o === 1, condition: c === 1 }));
    }
  }

  if (v.lower != null && v.upper != null && v.hitRate != null && v.chance_baseline != null
      && v.kind !== 'conditional_share' && v.kind !== 'tercile_conditional'
      && v.welch_diff == null && v.diff_estimate == null) {
    model.band = { mode: 'rate', lo: v.lower, hi: v.upper, est: v.hitRate, tick: v.chance_baseline };
  } else if (v.p_lamb_given_lion != null) {
    model.band = { mode: 'rate', lo: v.lamb_lion_lower, hi: v.lamb_lion_upper, est: v.p_lamb_given_lion, tick: v.chance_baseline };
  } else if (v.welch_diff != null) {
    model.band = { mode: 'diff', lo: v.welch_lower, hi: v.welch_upper, est: v.welch_diff, tick: 0 };
  } else if (v.diff_estimate != null) {
    model.band = { mode: 'diff', lo: v.diff_lower, hi: v.diff_upper, est: v.diff_estimate, tick: 0 };
  }

  if (Array.isArray(v.blocks) && v.blocks.length) {
    model.blocks = v.blocks.map((b) => ({
      startYear: b.startYear, endYear: b.endYear,
      lo: b.lower, hi: b.upper, rate: b.hitRate,
    }));
    model.blocksOverlap = v.blocks.every((b) => b.overlap);
    model.blocksTick = v.chance_baseline ?? null;
  }
  return model;
}

// ---------- SVG helpers ----------

const SVGNS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs) {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, val] of Object.entries(attrs)) n.setAttribute(k, val);
  return n;
}

const TICK_W = 4, TICK_GAP = 2, STRIP_H = 30, LABEL_H = 16, PAD_X = 4;

function renderStrip(ticks, verdictKey, onPick, selectedIdx, dimFn) {
  const w = PAD_X * 2 + ticks.length * (TICK_W + TICK_GAP);
  const h = STRIP_H + LABEL_H + 4;
  const svg = svgEl('svg', {
    viewBox: `0 0 ${w} ${h}`, class: 'tick-strip',
    role: 'group', 'aria-label': t('explorer.exhibitA'),
    // year digits are data, not UI direction: keep LTR anchoring even in RTL
    style: 'direction:ltr',
  });
  // decade gridlines + sparse year labels (first, quarter, half, last)
  // Pick the labeled years from the chronological order, so EN and AR (whose
  // strip is mirrored) always label the same years.
  const chrono = [...ticks].sort((a, b) => a.year - b.year);
  const labelYears = new Set([0, Math.floor(ticks.length / 3), Math.floor((2 * ticks.length) / 3), ticks.length - 1]
    .map((k) => chrono[k].year));
  const labelIdx = new Set(ticks.map((tk, i) => (labelYears.has(tk.year) ? i : -1)).filter((i) => i >= 0));
  ticks.forEach((tk, i) => {
    const x = PAD_X + i * (TICK_W + TICK_GAP);
    if (tk.year % 10 === 0) {
      svg.append(svgEl('line', { x1: x, y1: 0, x2: x, y2: STRIP_H, class: 'tick-grid' }));
    }
    const rect = svgEl('rect', {
      x, width: TICK_W,
      y: tk.hit ? 0 : STRIP_H - 10,
      height: tk.hit ? STRIP_H : 10,
      class: `tick ${tk.hit ? 'tick-hit v-' + verdictKey : 'tick-miss'}${i === selectedIdx ? ' tick-sel' : ''}${dimFn && dimFn(tk) ? ' tick-dim' : ''}`,
      tabindex: '0', role: 'button',
      'aria-label': `${formatNumber(tk.year)} · ${t(tk.hit ? 'explorer.hit' : 'explorer.miss')}`,
    });
    rect.addEventListener('click', () => onPick(i));
    rect.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onPick(i); } });
    svg.append(rect);
    if (labelIdx.has(i)) {
      // Edge labels anchor inward so they never clip outside the viewBox.
      const first = i === 0, last = i === ticks.length - 1;
      const label = svgEl('text', {
        x: first ? 2 : last ? w - 2 : x + TICK_W / 2,
        y: STRIP_H + 12,
        'text-anchor': first ? 'start' : last ? 'end' : 'middle',
        class: 'tick-label',
      });
      label.textContent = formatNumber(tk.year);
      svg.append(label);
    }
  });
  svg.append(svgEl('line', { x1: 0, y1: STRIP_H + 0.5, x2: w, y2: STRIP_H + 0.5, class: 'tick-baseline' }));
  return svg;
}

function pctOf(x, lo, span) { return ((x - lo) / span) * 100; }

/** Promoted interval band (Exhibit B). mode 'rate': 0–100% scale, chance tick;
 *  mode 'diff': symmetric scale around 0, "no difference" tick. */
function renderBand(band, verdictKey) {
  const wrap = el('div', 'xband v-' + verdictKey);
  let lo, hi, tickLabel;
  if (band.mode === 'rate') {
    lo = 0; hi = 1;
    tickLabel = `${t('explorer.chance')} · ${formatPct(band.tick, 1)}`;
  } else {
    const m = Math.max(Math.abs(band.lo), Math.abs(band.hi), 0.01) * 1.2;
    lo = -m; hi = m;
    tickLabel = t('explorer.noDiff');
  }
  const span = hi - lo;
  const track = el('div', 'xband-track');
  const bandEl = el('div', 'xband-fill');
  bandEl.style.insetInlineStart = pctOf(band.lo, lo, span) + '%';
  bandEl.style.width = Math.max(0.5, pctOf(band.hi, lo, span) - pctOf(band.lo, lo, span)) + '%';
  const diamond = el('div', 'xband-est');
  diamond.style.insetInlineStart = pctOf(band.est, lo, span) + '%';
  diamond.title = formatPct(band.est, 1);
  const tick = el('div', 'xband-tick');
  tick.style.insetInlineStart = pctOf(band.tick, lo, span) + '%';
  const tickLab = el('div', 'xband-tick-label', tickLabel);
  tickLab.style.insetInlineStart = pctOf(band.tick, lo, span) + '%';
  const tickPct = pctOf(band.tick, lo, span);
  const loPct = pctOf(band.lo, lo, span);
  const hiPct = pctOf(band.hi, lo, span);
  const loLab = el('span', 'xband-end xband-end-lo', formatPct(band.lo, 1));
  loLab.style.insetInlineStart = loPct + '%';
  const hiLab = el('span', 'xband-end xband-end-hi', formatPct(band.hi, 1));
  hiLab.style.insetInlineStart = hiPct + '%';
  // stagger: when the chance tick crowds a band-end label, drop that label
  // to a second row so the two never overlap (common when the interval's
  // lower bound sits near the baseline, e.g. C2)
  if (Math.abs(tickPct - loPct) < 8) { loLab.classList.add('xband-low2'); wrap.classList.add('xband-staggered'); }
  if (Math.abs(tickPct - hiPct) < 8) { hiLab.classList.add('xband-low2'); wrap.classList.add('xband-staggered'); }
  const estLab = el('span', 'xband-est-label', formatPct(band.est, 1));
  estLab.style.insetInlineStart = pctOf(band.est, lo, span) + '%';
  track.append(bandEl, diamond, tick);
  wrap.append(tickLab, track, loLab, hiLab, estLab);
  return wrap;
}

function renderBlocks(model, verdictKey) {
  const wrap = el('div', 'xblocks');
  const tickPct = model.blocksTick != null ? model.blocksTick * 100 : null;
  for (const b of model.blocks) {
    const row = el('div', 'xblock-row v-' + verdictKey);
    const lab = el('span', 'xblock-label', `${formatNumber(b.startYear)}–${formatNumber(b.endYear)}`);
    const track = el('div', 'xblock-track');
    const fill = el('div', 'xblock-fill');
    fill.style.insetInlineStart = (b.lo * 100) + '%';
    fill.style.width = Math.max(0.5, (b.hi - b.lo) * 100) + '%';
    const est = el('div', 'xblock-est');
    est.style.insetInlineStart = (b.rate * 100) + '%';
    track.append(fill, est);
    if (tickPct != null) {
      const tline = el('div', 'xblock-chance');
      tline.style.insetInlineStart = tickPct + '%';
      track.append(tline);
    }
    const val = el('span', 'xblock-val', formatPct(b.rate, 0));
    row.append(lab, track, val);
    wrap.append(row);
  }
  const captionKey = model.blocksOverlap ? 'verdict.blocksNote' : 'explorer.erasNoOverlap';
  wrap.append(el('p', 'xblocks-caption', t(captionKey)));
  return wrap;
}

// ---------- Section ----------

/**
 * Evidence Explorer for one claim page. Returns null when the claim has no
 * numeric verdict to exhibit (not testable / insufficient data).
 * Rendered only after the bet — same no-leak rule as the playground.
 */
export function buildExplorerSection({ claim, interp, place, v }) {
  if (!v || v.verdict_key === 'not_testable' || v.verdict_key == null) return null;

  const section = el('section', 'explorer-section');
  section.id = 'evidence';
  section.append(el('h2', 'box-title', t('explorer.title')));

  const fsA = el('fieldset', 'exhibit');
  fsA.append(el('legend', 'exhibit-legend', t('explorer.exhibitA')));
  const stripBox = el('div', 'exhibit-body');
  stripBox.append(el('div', 'exhibit-skeleton'));
  fsA.append(stripBox);
  const readout = el('p', 'exhibit-readout');
  readout.setAttribute('aria-live', 'polite');
  fsA.append(readout);
  const extra = el('div', 'drill');
  fsA.append(extra);
  section.append(fsA);

  const model0 = buildExplorerModel(v, null);

  if (model0.band) {
    const fsB = el('fieldset', 'exhibit');
    fsB.append(el('legend', 'exhibit-legend', t('explorer.exhibitB')));
    const body = el('div', 'exhibit-body');
    body.append(renderBand(model0.band, v.verdict_key));
    fsB.append(body);
    section.append(fsB);
  }

  if (claim.id === 'C2' && interp.id === 'C2-b' && place === 'aswan') section.append(el('p', 'lab-small aswan-wind-limit', t('explorer.aswanWindLimit')));

  const fsC = el('fieldset', 'exhibit');
  fsC.append(el('legend', 'exhibit-legend', t('explorer.exhibitC')));
  const bodyC = el('div', 'exhibit-body');
  if (model0.blocks) {
    bodyC.append(renderBlocks(model0, v.verdict_key));
  } else {
    bodyC.append(el('p', 'xblocks-caption', t('explorer.noBlocks')));
  }
  fsC.append(bodyC);
  section.append(fsC);

  // Exhibit A needs the per-year record — fill it in async.
  const key = `${claim.id}/${interp.id}/${place}`;
  getYearly().then((all) => {
    const y = all[key];
    const model = buildExplorerModel(v, y);
    stripBox.textContent = '';
    if (!model.ticks || !model.ticks.length) {
      stripBox.append(el('p', 'xblocks-caption', t('explorer.noYearly')));
      return;
    }
    let ticks = model.ticks;
    if (getLang() === 'ar') ticks = [...ticks].reverse(); // earliest at the right
    // default readout: most recent year (index 0 once AR has reversed the strip)
    let selected = getLang() === 'ar' ? 0 : ticks.length - 1;
    const vkey = v.verdict_key;

    const showReadout = () => {
      const tk = ticks[selected];
      let txt = `${formatNumber(tk.year)} · ${t(tk.hit ? 'explorer.hit' : 'explorer.miss')}`;
      if (tk.share != null) txt += ` · ${formatPct(tk.share, 0)}`;
      readout.textContent = txt;
    };
    let filter = 'all', showTable = false, drill = null;
    const dimFn = (tk) => (filter === 'hit' && !tk.hit) || (filter === 'miss' && tk.hit);
    getSeries(place).then((ser) => { drill = drillRows(claim.id, interp.id, place, ser); if (drill) repaint(); }).catch((e) => console.error("drill", e));
    const repaint = () => {
      stripBox.textContent = '';
      const narrow = section.clientWidth > 0 && section.clientWidth < 620;
      if (narrow && ticks.length > 40) {
        const half = Math.ceil(ticks.length / 2);
        const parts = [ticks.slice(0, half), ticks.slice(half)];
        let offset = 0;
        for (const part of parts) {
          const off = offset;
          stripBox.append(renderStrip(part, vkey, (i) => { selected = off + i; repaint(); }, selected - off, dimFn));
          offset += part.length;
        }
      } else {
        stripBox.append(renderStrip(ticks, vkey, (i) => { selected = i; repaint(); }, selected, dimFn));
      }
      showReadout();
      renderDrill();
    };

    const fill = (str, m) => Object.entries(m).reduce((a, [k, v]) => a.replaceAll('{' + k + '}', v), str);
    const yn = (b, yes, no) => t(b ? yes : no);
    const renderDrill = () => {
      extra.textContent = '';
      const chrono = [...ticks].sort((a, b) => a.year - b.year);
      // controls
      const bar = el('div', 'drill-bar');
      bar.append(el('span', 'drill-lab', t('drill.filter')));
      for (const f of ['all', 'hit', 'miss']) {
        const b = el('button', 'btn btn-ghost drill-chip', t('drill.f.' + f));
        b.type = 'button'; b.setAttribute('aria-pressed', String(filter === f));
        b.addEventListener('click', () => { filter = f; repaint(); });
        bar.append(b);
      }
      const tb = el('button', 'btn btn-ghost drill-chip', t('drill.table')); tb.type = 'button'; tb.setAttribute('aria-expanded', String(showTable));
      tb.addEventListener('click', () => { showTable = !showTable; repaint(); });
      const csv = el('button', 'btn btn-ghost drill-chip', t('drill.csv')); csv.type = 'button';
      csv.addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([yearCSV(chrono, drill)], { type: 'text/csv;charset=utf-8' }));
        a.download = `proverb-court-${claim.id}-${interp.id}-${place}-years.csv`;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      });
      bar.append(tb, csv);
      extra.append(bar);
      // detail for the selected year
      const tk = ticks[selected];
      const box = el('div', 'drill-detail');
      box.append(el('h3', 'drill-h', t('drill.h')));
      let why = '';
      if (drill) {
        const row = drill.byYear.get(tk.year);
        const spec = drill.spec;
        if (!row) why = fill(t('drill.why.excluded'), { year: formatNumber(tk.year) });
        else if (row.hit) why = fill(t('drill.why.hit'), { year: formatNumber(tk.year), target: monthName('coptic', spec.period.month) });
        else if (row.winner === 0) why = fill(t('drill.why.tie'), { year: formatNumber(tk.year) });
        else why = fill(t('drill.why.miss'), { year: formatNumber(tk.year), target: monthName('coptic', spec.period.month), rank: formatNumber(row.rank), winner: monthName('coptic', row.winner) });
        box.append(el('p', 'drill-why', why));
        if (row) {
          if (interp.id === 'C2-b') box.append(el('p', 'lab-small', t('drill.c2bScope')));
          box.append(el('h4', 'drill-h5', fill(t('drill.monthsH'), { year: formatNumber(tk.year) })));
          const unit = spec.stat === 'days_ge' || spec.stat === 'days_le' ? '' : t('lab.unit.' + VARU[spec.variable]);
          const tbl = el('table', 'drill-table');
          tbl.append(el('caption', 'sr-only', fill(t('drill.monthsH'), { year: formatNumber(tk.year) })));
          const hr = el('tr'); for (const c of ['month', 'value']) hr.append(Object.assign(el('th', null, t('drill.col.' + c)), { scope: 'col' }));
          { const th0 = el('thead'); th0.append(hr); tbl.append(th0); }
          const bd = el('tbody');
          row.monthValues.forEach((val, i) => {
            const tr = el('tr', i + 1 === spec.period.month ? 'is-target' : (i + 1 === row.winner ? 'is-winner' : ''));
            tr.append(Object.assign(el('th', null, monthName('coptic', i + 1)), { scope: 'row' }), el('td', null, `${formatNumber(Math.round(val * 100) / 100)}${unit ? ' ' + unit : ''}`));
            bd.append(tr);
          });
          tbl.append(bd); box.append(tbl);
          box.append(el('p', 'lab-small', `${t('drill.col.rank')}: ${formatNumber(row.rank)}`));
        }
      } else if (tk.share != null) {
        box.append(el('p', 'drill-why', fill(t('drill.flags.share'), { year: formatNumber(tk.year), trig: yn(tk.trigger, 'drill.trigYes', 'drill.trigNo'), share: formatPct(tk.share, 0) })));
        box.append(el('p', 'lab-small', t('drill.noRaw')));
      } else if (tk.condition !== undefined) {
        box.append(el('p', 'drill-why', fill(t('drill.flags.tercile'), { year: formatNumber(tk.year), cond: yn(tk.condition, 'drill.upper', 'drill.notUpper'), out: yn(tk.hit, 'drill.lower', 'drill.notLower') })));
        box.append(el('p', 'lab-small', t('drill.noRaw')));
      } else {
        box.append(el('p', 'drill-why', fill(t('drill.flags.cond'), { year: formatNumber(tk.year), out: yn(tk.hit, 'drill.followed', 'drill.notFollowed') })));
        box.append(el('p', 'lab-small', t('drill.noRaw')));
      }
      extra.append(box);
      // accessible alternative: filtered year table, each year selectable
      if (showTable) {
        const wrap = el('div', 'drill-tablewrap', null);
        wrap.setAttribute('tabindex', '0'); wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', t('explorer.exhibitA'));
        const tbl = el('table', 'drill-table');
        const hr = el('tr'); for (const c of (drill ? ['year', 'result', 'value', 'rank'] : ['year', 'result'])) hr.append(Object.assign(el('th', null, t('drill.col.' + c)), { scope: 'col' }));
        { const th0 = el('thead'); th0.append(hr); tbl.append(th0); }
        const bd = el('tbody');
        for (const x of chrono) {
          if (dimFn(x)) continue;
          const tr = el('tr');
          const btn = el('button', 'drill-year', formatNumber(x.year)); btn.type = 'button';
          btn.addEventListener('click', () => { selected = ticks.findIndex((q) => q.year === x.year); repaint(); });
          const th = el('th'); th.scope = 'row'; th.append(btn);
          tr.append(th, el('td', null, t(x.hit ? 'explorer.hit' : 'explorer.miss')));
          if (drill) { const r = drill.byYear.get(x.year); tr.append(el('td', null, r ? formatNumber(Math.round(r.value * 100) / 100) : '—'), el('td', null, r ? formatNumber(r.rank) : '—')); }
          bd.append(tr);
        }
        tbl.append(bd); wrap.append(tbl); extra.append(wrap);
      }
    };

    repaint();
  }).catch((err) => {
    console.error('explorer', err);
    stripBox.textContent = '';
    stripBox.append(el('p', 'xblocks-caption', t('explorer.noYearly')));
  });

  return section;
}
