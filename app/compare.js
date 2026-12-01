// app/compare.js — Geographic comparison ("Same saying, other ground")
//
// Design: docs/design/muse-p1-spec.md §1 (Muse consultation, 2026-12-01).
// One claim's verdict side-by-side across its places. The bet belongs to
// the claim: before a bet, every city card is sealed; after a bet, all
// city verdicts reveal together. Switching places never re-asks the bet.
//
// compareTakeaway() is pure and unit-tested (tests/compare.test.js).

import { t, placeName, getLang, formatNumber, formatPct, PLACES } from './i18n.js';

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
    if (holds.length) parts.push(`بيثبت في ${join(holds)}`);
    if (fails.length) parts.push(`${parts.length ? 'و' : ''}مش بيثبت في ${join(fails)}`);
    if (undecided.length) parts.push(`${parts.length ? 'و' : ''}البيانات مش حاسمة في ${join(undecided)}`);
    if (nodata.length) parts.push(`— ${join(nodata)}: مفيش بيانات كفاية`);
    return parts.length ? parts.join(' ') + '.' : '';
  }
  if (holds.length) parts.push(`Holds in ${join(holds)}`);
  if (fails.length) parts.push(`doesn't hold in ${join(fails)}`);
  if (undecided.length) parts.push(`the data can't decide in ${join(undecided)}`);
  if (nodata.length) parts.push(`${join(nodata)}: not enough data`);
  return parts.length ? parts.join(' — ') + '.' : '';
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
  section.append(el('h3', 'box-title', t('compare.title')));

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

  const tone = takeawayTone(rows);
  const takeaway = el('p', 'takeaway takeaway-' + tone, compareTakeaway(rows, lang));
  section.append(takeaway);
  return section;
}

function pidActive(pid, current) { return pid === current; }

function cityCard(row, bet, index, active) {
  const card = el('article', 'city-card' + (active ? ' current' : ''));
  card.append(el('h4', 'city-name', placeName(row.place)));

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
  card.append(el('p', 'city-n', 'n = ' + formatNumber(v.n) + ' ' + t('compare.years')));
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
