// explore.js — exploratory thresholds panel (R8/R15).
//
// Lets a visitor move a frozen definition's numeric thresholds and watch the
// raw statistics recompute live in the browser, using the SAME engine modules
// as the frozen pipeline. The frozen verdict above is never touched: the
// panel is badged EXPLORATORY, shows only recomputed statistics, and resets
// to the frozen defaults in one click.

import { loadSeries, computeMetric } from '../engine/metrics.js';
import { wilson95 } from '../engine/intervals.js';
import { t, formatNumber, formatPct } from './i18n.js';
import { EXPLORE_PARAMS, getPath, frozenValue } from './explore_params.js';

// Same 75 complete Coptic years as the frozen pipeline (scripts/compute_verdicts.mjs).
const COPTIC_YEARS = [];
for (let y = 1667; y <= 1741; y++) COPTIC_YEARS.push(y);

const seriesCache = new Map(); // place → Promise<Series>

function getSeries(place) {
  if (!seriesCache.has(place)) {
    seriesCache.set(place, fetch(`../data/${place}.json`).then((r) => {
      if (!r.ok) throw new Error(`data ${place} → ${r.status}`);
      return r.json().then(loadSeries);
    }));
  }
  return seriesCache.get(place);
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function setPath(obj, path, value) {
  let cur = obj;
  for (let i = 0; i < path.length - 1; i++) cur = cur[path[i]];
  cur[path[path.length - 1]] = value;
}

/** Recompute the metric with overridden params and return display stats. */
function exploreStats(interp, overrides, series) {
  const cloned = structuredClone(interp);
  for (const [pathStr, value] of Object.entries(overrides)) {
    setPath(cloned.metric, pathStr.split('.'), value);
  }
  const r = computeMetric(cloned, series, COPTIC_YEARS);
  if (!r) return null;

  if (r.kind === 'conditional') {
    return [
      { labelKey: 'explore.result.cond', value: formatPct(r.conditional) },
      { labelKey: 'explore.result.base', value: formatPct(r.baseRate) },
      { labelKey: 'explore.result.condN', value: formatNumber(r.condN) },
    ];
  }
  if (r.kind === 'conditional_share') {
    return [
      { labelKey: 'explore.result.cond', value: formatPct(r.conditionalShare) },
      { labelKey: 'explore.result.base', value: formatPct(r.baseShare) },
      { labelKey: 'explore.result.condN', value: formatNumber(r.condN) },
    ];
  }
  if (r.kind === 'tercile_conditional') {
    return [
      { labelKey: 'explore.result.cond', value: formatPct(r.conditional) },
      { labelKey: 'explore.result.base', value: formatPct(r.baseRate) },
      { labelKey: 'explore.result.condN', value: formatNumber(r.condN) },
    ];
  }
  // rank / count_days / delta: hit rate + Wilson interval, as in the frozen pipeline
  const hits = r.hitYears.length;
  const n = r.totalYears;
  if (n === 0) return null;
  const ci = wilson95(hits, n);
  return [
    { labelKey: 'explore.result.rate', value: formatPct(hits / n) },
    { labelKey: 'explore.result.interval', value: `[${formatPct(ci.lower)} – ${formatPct(ci.upper)}]` },
    { labelKey: 'explore.result.n', value: formatNumber(n) },
  ];
}

/**
 * Build the exploratory panel for a claim interpretation at a place.
 * Returns null when the claim has no adjustable parameters.
 */
export function buildExplorePanel(claim, interp, place) {
  const specs = EXPLORE_PARAMS[`${claim.id}/${interp.id}`];
  if (!specs) return null;

  const overrides = {}; // pathStr → current value (starts at frozen defaults)
  for (const s of specs) overrides[s.path.join('.')] = frozenValue(interp.metric, s);

  const box = el('section', 'explore-box');
  const head = el('div', 'explore-head');
  head.append(el('h2', 'box-title', t('explore.title')));
  head.append(el('span', 'explore-badge', t('explore.badge')));
  box.append(head);
  box.append(el('p', 'explore-note', t('explore.note')));

  const resultRow = el('div', 'explore-results');
  const status = el('p', 'explore-status', '');
  const rowsWrap = el('div', 'explore-rows');

  async function recompute() {
    status.textContent = t('explore.computing');
    try {
      const series = await getSeries(place);
      const stats = exploreStats(interp, overrides, series);
      resultRow.textContent = '';
      if (!stats) {
        status.textContent = t('explore.noResult');
        return;
      }
      for (const s of stats) {
        const chip = el('div', 'stat explore-stat');
        chip.append(el('span', 'stat-value', s.value), el('span', 'stat-label', t(s.labelKey)));
        resultRow.append(chip);
      }
      status.textContent = '';
    } catch (e) {
      status.textContent = t('explore.error');
    }
  }

  for (const s of specs) {
    const pathStr = s.path.join('.');
    const frozen = frozenValue(interp.metric, s);
    const row = el('label', 'explore-row');
    const valueShown = el('span', 'explore-value');
    const fmt = (v) => (s.percent ? formatPct(v) : formatNumber(v));
    valueShown.textContent = fmt(frozen);

    const input = el('input');
    input.type = 'range';
    input.min = String(s.min);
    input.max = String(s.max);
    input.step = String(s.step);
    input.value = String(frozen);
    input.addEventListener('input', () => {
      overrides[pathStr] = Number(input.value);
      valueShown.textContent = fmt(Number(input.value));
      recompute();
    });

    row.append(
      el('span', 'explore-label', t(s.labelKey)),
      input,
      valueShown,
      el('span', 'explore-unit', t(s.unitKey)),
    );
    rowsWrap.append(row);
  }

  const reset = el('button', 'btn btn-ghost explore-reset', t('explore.reset'));
  reset.type = 'button';
  reset.addEventListener('click', () => {
    for (const s of specs) overrides[s.path.join('.')] = frozenValue(interp.metric, s);
    for (const [i, input] of [...rowsWrap.querySelectorAll('input')].entries()) {
      const s = specs[i];
      input.value = String(frozenValue(interp.metric, s));
      input.dispatchEvent(new Event('input'));
    }
    overrides && recompute();
  });

  box.append(rowsWrap, resultRow, status, reset);
  recompute();
  return box;
}
