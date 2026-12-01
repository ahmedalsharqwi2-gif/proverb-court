// reading.js — "How to read this verdict" panel (spec 1.5). Plain-language, bilingual.
// Pure DOM builder; the seasonal numbers come from app/seasonal_baseline.json
// (written by scripts/seasonal_baseline.mjs from the same data and engine).
import { t, getLang, formatPct } from './i18n.js';

// Month names as the rest of the app spells them (the engine's transliteration differs).
const MONTHS = {
  en: ['', 'Tout', 'Babah', 'Hatour', 'Kiahk', 'Touba', 'Amshir', 'Baramhat', 'Baramouda', 'Bashans', 'Paoni', 'Epip', 'Mesori'],
  ar: ['', 'توت', 'بابة', 'هاتور', 'كيهك', 'طوبة', 'أمشير', 'برمهات', 'برمودة', 'بشنس', 'بؤونة', 'أبيب', 'مسرى'],
};
const copticMonthName = (m, lang) => MONTHS[lang][m];

const BLIND = new Set(['C3', 'G1', 'UK1', 'UK2']);   // definition committed together with its first verdict; NOT pre-registered (science ruling 2026-12-01)
const PINNED = new Set(['C1', 'C2']);                // pinned after an exploratory look (per the record)

let seasonalPromise = null;
function loadSeasonal() {
  if (!seasonalPromise) {
    seasonalPromise = fetch('seasonal_baseline.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  }
  return seasonalPromise;
}

export function seasonalLine(claimId, place, s) {
  const lang = getLang();
  if (claimId === 'C3') return t('reading.seasonal.c3');
  if (!s) return null;
  if (claimId === 'C1') {
    const e = s[`C1-a/${place}`];
    if (!e || e.top_month !== e.proverb_month || e.loo_climatology_hits !== e.proverb_hits) return null;
    return t('reading.seasonal.c1').replace('{top}', copticMonthName(e.top_month, lang)).replace('{rate}', formatPct(e.proverb_rate, 0));
  }
  if (claimId === 'C2') {
    const e = s[`C2-a/${place}`];
    if (!e || e.top_month === e.proverb_month) return null;
    const topCount = e.winners_by_month[String(e.top_month)];
    return t('reading.seasonal.c2')
      .replace('{top}', copticMonthName(e.top_month, lang)).replace('{topRate}', formatPct(topCount / e.n, 0))
      .replace('{proverb}', copticMonthName(e.proverb_month, lang)).replace('{rate}', formatPct(e.proverb_rate, 0));
  }
  return null;
}

function row(h, b) {
  const d = document.createElement('div'); d.className = 'reading-row';
  const hh = document.createElement('h4'); hh.textContent = h;
  const p = document.createElement('p'); p.textContent = b;
  d.append(hh, p); return d;
}

export function buildReadingPanel({ claim, interp, v, place }) {
  const box = document.createElement('section'); box.className = 'reading-box'; box.setAttribute('aria-labelledby', 'reading-h');
  const h = document.createElement('h3'); h.className = 'box-title'; h.id = 'reading-h'; h.textContent = t('reading.title');
  box.append(h, row(t('reading.tested.h'), t('reading.tested.b')));
  if (BLIND.has(claim.id)) box.append(row(t('reading.prov.blind.h'), t('reading.prov.blind.b')));
  else if (PINNED.has(claim.id)) box.append(row(t('reading.prov.pinned.h'), t('reading.prov.pinned.b')));
  box.append(row(t('reading.sure.h'), t('reading.sure.b')));
  if (v.verdict_key === 'inconclusive') {
    const p = document.createElement('p'); p.className = 'reading-inc'; p.textContent = t('reading.inc'); box.append(p);
  }
  box.append(row(t('reading.not.h'), t('reading.not.b')));
  const slot = document.createElement('div'); box.append(slot);
  loadSeasonal().then((s) => { const line = seasonalLine(claim.id, place, s); if (line) slot.replaceWith(row(t('reading.seasonal.h'), line)); });
  return box;
}
