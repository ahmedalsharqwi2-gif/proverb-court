/**
 * engine/fr.js: FR-01 (Noël au balcon, Pâques au tison) and FR-03 (Saint-Médard).
 * Implements the FROZEN definitions in claims/definitions/FR-01-v1.0.md and FR-03-v1.1.md
 * exactly. Thresholds and decision rules are constants copied from those files; do not edit
 * them without a new definition version. Independent re-computation: validation/validate_fr.py.
 */
import { wilson95 } from './intervals.js';
import { newcombe95 } from './lab.js';
import { welchMeanDiff } from './student_t.js';

const pad = (n) => String(n).padStart(2, '0');

/** Western (Gregorian) Easter Sunday, "Anonymous Gregorian" algorithm (Meeus/Jones/Butcher). Returns ISO date. */
export function easterISO(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${pad(month)}-${pad(day)}`;
}

export const FR01 = { normalFrom: 1991, normalTo: 2020, delta: 1.5, supportedLowerAbove: 0.15, minTriggerYears: 10 };
export const FR03 = { precipMm: 1, windowDays: 40, minGroup: 20, supportedLowerAbove: 1, supportedRatio: 1.25, maxMissingShare: 0.10 };

const tmean = (s, d) => {
  const a = s.get(d, 'tmin'), b = s.get(d, 'tmax');
  return a === null || b === null ? null : (a + b) / 2;
};

/** 1991-2020 normal of tmean for calendar day MM-DD: mean over the 30 years (Feb 29 over its leap years only). */
export function normalTmean(s, mmdd) {
  let sum = 0, n = 0;
  for (let y = FR01.normalFrom; y <= FR01.normalTo; y++) {
    const v = tmean(s, `${y}-${mmdd}`);
    if (v !== null) { sum += v; n++; }
  }
  return n ? sum / n : null;
}

export function runFR01(s) {
  const lastYear = Number(s.vars.date[s.n - 1].slice(0, 4));
  const firstYear = Number(s.start.slice(0, 4));
  const rows = [], excluded = [];
  for (let y = firstYear; y < lastYear; y++) {
    const xmas = `${y}-12-25`, easter = easterISO(y + 1);
    const tx = tmean(s, xmas), te = tmean(s, easter);
    if (tx === null || te === null) { excluded.push({ year: y, reason: 'missing day' }); continue; }
    const nx = normalTmean(s, '12-25'), ne = normalTmean(s, easter.slice(5));
    rows.push({ year: y, easter, tXmas: tx, tEaster: te, anomXmas: tx - nx, anomEaster: te - ne,
      trigger: tx >= nx + FR01.delta, cold: te <= ne - FR01.delta });
  }
  const N = rows.length, T = rows.filter((r) => r.trigger), nT = T.length;
  const triggerCold = T.filter((r) => r.cold).length, allCold = rows.filter((r) => r.cold).length;
  const out = { definition: 'FR-01 v1.0', candidateYears: N, excluded, triggerYears: nT, triggerCold, allCold,
    joint: triggerCold, neither: rows.filter((r) => !r.trigger && !r.cold).length, rows };
  if (nT < FR01.minTriggerYears) { out.verdictKey = 'insufficient_data'; return out; }
  out.triggerShare = wilson95(triggerCold, nT);
  out.baselineShare = wilson95(allCold, N);
  out.diff = newcombe95(triggerCold, nT, allCold, N);
  out.verdictKey = out.diff.lower > FR01.supportedLowerAbove ? 'supported' : out.diff.upper < 0 ? 'not_supported' : 'inconclusive';
  return out;
}

export function runFR03(s) {
  const lastYear = Number(s.vars.date[s.n - 1].slice(0, 4));
  const firstYear = Number(s.start.slice(0, 4));
  const rows = [], excluded = [];
  for (let y = firstYear; y <= lastYear; y++) {
    const trig = s.get(`${y}-06-08`, 'precip');
    const days = []; // 9 June .. 18 July
    for (let i = 0; i < FR03.windowDays; i++) days.push(new Date(Date.UTC(y, 5, 9 + i)).toISOString().slice(0, 10));
    let miss = 0, wet = 0;
    for (const d of days) { const v = s.get(d, 'precip'); if (v === null) miss++; else if (v >= FR03.precipMm) wet++; }
    if (trig === null || miss / days.length > FR03.maxMissingShare) { excluded.push({ year: y, reason: 'missing data' }); continue; }
    rows.push({ year: y, trigger: trig >= FR03.precipMm, wetDays: wet });
  }
  const T = rows.filter((r) => r.trigger).map((r) => r.wetDays), N = rows.filter((r) => !r.trigger).map((r) => r.wetDays);
  const out = { definition: 'FR-03 v1.1', years: rows.length, excluded, triggerYears: T.length, nonTriggerYears: N.length,
    windowFirst: '06-09', windowLast: '07-18', windowDays: FR03.windowDays, rows };
  if (T.length < FR03.minGroup || N.length < FR03.minGroup) { out.verdictKey = 'insufficient_data'; return out; }
  const w = welchMeanDiff(T, N);
  out.welch = w;
  out.ratio = w.m1 / w.m2;
  out.verdictKey = (w.lower > FR03.supportedLowerAbove && out.ratio >= FR03.supportedRatio) ? 'supported' : w.upper < 0 ? 'not_supported' : 'inconclusive';
  return out;
}
