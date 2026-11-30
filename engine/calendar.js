/**
 * engine/calendar.js — Coptic calendar engine (pure ESM, no globals, no I/O)
 *
 * Algorithm: Julian Day Number (JDN) based.
 *
 * EPOCH:  Coptic 1/1/1 = Julian 284-08-29 = JDN 1825030
 *         Rata Die 103605  (JDN 1825030 − RD_EPOCH 1721425 = 103605)
 *
 * LEAP RULE:  Coptic year y is leap  iff  y % 4 === 3
 *             Leap day: 6th day of month 13 (Nasie / Nasi)
 *             Common year: month 13 has 5 days; months 1-12 have 30 days each.
 *
 * ANCHORS (verified):
 *   Coptic 1742/1/1  = Gregorian 2025-09-11   (epoch confirmation)
 *   Coptic 1666/1/1  = Gregorian 1949-09-11
 *   Coptic 1666/4/23 = Gregorian 1950-01-01
 *   JDN of epoch     = 1825030                 (integer, noon convention)
 *
 * NOTE: T4 of tasks.md states a spot-check "1950-01-01 → Coptic 1666/5/17".
 * That value is incorrect per the standard JDN algorithm and all three other
 * anchors.  The correct conversion is 1666/4/23.  The epoch 1825030 is the
 * one consistent with both the design spec (RD 103605, Julian 284-08-29) and
 * the confirmed anchor 2025-09-11 = 1742/1/1.
 */

// ─── JDN helpers ─────────────────────────────────────────────────────────────

/** JDN of a proleptic Gregorian date (integer JDN, noon convention). */
function _jdnFromGregorian(year, month, day) {
  const a2 = Math.floor((14 - month) / 12);
  const y = year + 4800 - a2;
  const m = month + 12 * a2 - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/** Proleptic Gregorian date {year,month,day} from JDN. */
function _gregorianFromJDN(jdn) {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day   = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year  = 100 * b + d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

// ─── Coptic epoch ─────────────────────────────────────────────────────────────

/** JDN of Coptic day 1/1/1 (= Julian 284-08-29). */
const COPTIC_EPOCH_JDN = 1825030;

// ─── Core conversion ─────────────────────────────────────────────────────────

/**
 * Convert a Gregorian ISO date string ('YYYY-MM-DD') to a Coptic date.
 * @param {string} isoString  e.g. '2025-09-11'
 * @returns {{year:number, month:number, day:number}}
 */
export function toCoptic(isoString) {
  const [y, m, d] = isoString.split('-').map(Number);
  const jdn = _jdnFromGregorian(y, m, d);
  const elapsed = jdn - COPTIC_EPOCH_JDN;         // days since Coptic epoch (0-based)

  // 4-year Coptic cycle = 1460 + 1 (leap) = 1461 days
  const cycles = Math.floor(elapsed / 1461);
  let rem = elapsed - cycles * 1461;
  let year = cycles * 4 + 1;

  // Walk within the remaining partial cycle (0, 1, 2, or 3 extra years)
  while (true) {
    const ylen = year % 4 === 3 ? 366 : 365;
    if (rem < ylen) break;
    rem -= ylen;
    year += 1;
  }

  // rem is now a 0-based day-of-year within the Coptic year
  const month = Math.floor(rem / 30) + 1;
  const day   = rem - 30 * (month - 1) + 1;

  return { year, month, day };
}

/**
 * Convert a Coptic date back to a Gregorian ISO date string ('YYYY-MM-DD').
 * @param {{year:number, month:number, day:number}} copticDate
 * @returns {string}  ISO 8601 date, e.g. '2025-09-11'
 */
export function fromCoptic({ year, month, day }) {
  // Days elapsed from epoch to start of this Coptic year
  const cycles  = Math.floor((year - 1) / 4);
  const remYears = (year - 1) - cycles * 4;        // 0, 1, 2, or 3

  let daysInRemYears = 0;
  for (let i = 0; i < remYears; i++) {
    const y = cycles * 4 + 1 + i;                  // actual Coptic year
    daysInRemYears += y % 4 === 3 ? 366 : 365;
  }

  const daysToYearStart = cycles * 1461 + daysInRemYears;
  const daysInYear = 30 * (month - 1) + (day - 1); // 0-based day-of-year
  const jdn = COPTIC_EPOCH_JDN + daysToYearStart + daysInYear;

  const { year: gy, month: gm, day: gd } = _gregorianFromJDN(jdn);
  return `${String(gy).padStart(4, '0')}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
}

// ─── Calendar helpers ─────────────────────────────────────────────────────────

/**
 * Is the given Coptic year a leap year?
 * @param {number} year  Coptic year (A.M.)
 * @returns {boolean}
 */
export function isCopticLeap(year) {
  return year % 4 === 3;
}

/**
 * Length of a Coptic month in days.
 *   months 1–12 → 30 days (always)
 *   month  13   → 6 days if leap, 5 days if common
 * @param {number} year
 * @param {number} month  1–13
 * @returns {5|6|30}
 */
export function copticMonthLength(year, month) {
  if (month < 1 || month > 13) throw new RangeError(`Coptic month ${month} out of range 1-13`);
  if (month !== 13) return 30;
  return isCopticLeap(year) ? 6 : 5;
}

// ─── Month names ──────────────────────────────────────────────────────────────

/** Coptic month names indexed 1-13. */
const MONTH_NAMES = {
  ar: [
    null,          // index 0 unused
    'توت',         // 1  Thout
    'بابة',        // 2  Paopi
    'هاتور',       // 3  Hathor
    'كيهك',        // 4  Koiak
    'طوبة',        // 5  Tobi
    'أمشير',       // 6  Meshir
    'برمهات',      // 7  Paremhat
    'برمودة',      // 8  Parmouti
    'بشنس',        // 9  Pashons
    'بؤونة',       // 10 Paoni
    'أبيب',        // 11 Epip
    'مسرى',        // 12 Mesori
    'النسيء',      // 13 Nasi (epagomenal days)
  ],
  en: [
    null,
    'Thout',       // 1
    'Paopi',       // 2
    'Hathor',      // 3
    'Koiak',       // 4
    'Tobi',        // 5
    'Meshir',      // 6
    'Paremhat',    // 7
    'Parmouti',    // 8
    'Pashons',     // 9
    'Paoni',       // 10
    'Epip',        // 11
    'Mesori',      // 12
    'Nasi',        // 13
  ],
};

/**
 * Name of a Coptic month.
 * @param {number} month  1–13
 * @param {'ar'|'en'} lang
 * @returns {string}
 */
export function copticMonthName(month, lang) {
  if (month < 1 || month > 13) throw new RangeError(`Coptic month ${month} out of range 1-13`);
  const names = MONTH_NAMES[lang];
  if (!names) throw new RangeError(`Unknown language '${lang}': use 'ar' or 'en'`);
  return names[month];
}

// ─── Shortcut ─────────────────────────────────────────────────────────────────

/**
 * Which Coptic year does a Gregorian date fall in?  (Used for period-block assignment.)
 * @param {string} isoString
 * @returns {number}
 */
export function gregDateToCopticYear(isoString) {
  return toCoptic(isoString).year;
}

// ─── copticMonthWindows  (also used by tests/metrics.test.js) ─────────────────

/**
 * Return all Gregorian ISO date strings that fall in each Coptic month of a
 * given Coptic year, as a Map<month → isoDate[]>.
 *
 * This is the canonical partition used by P4 (no overlap, no gap).
 *
 * @param {number} copticYear
 * @returns {Map<number, string[]>}  keys 1–13
 */
export function copticMonthWindows(copticYear) {
  const windows = new Map();
  for (let m = 1; m <= 13; m++) {
    const len = copticMonthLength(copticYear, m);
    const dates = [];
    for (let d = 1; d <= len; d++) {
      dates.push(fromCoptic({ year: copticYear, month: m, day: d }));
    }
    windows.set(m, dates);
  }
  return windows;
}
