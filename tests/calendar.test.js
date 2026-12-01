/**
 * tests/calendar.test.js
 *
 * Property-structured tests for engine/calendar.js (node --test). See
 * tests/generative.test.js for the seeded-random generative counterparts.
 *
 * P1  round-trip: fromCoptic(toCoptic(d)) === d  for all fixture rows
 * P2  month lengths: months 1-12 always 30 days; month 13 = 5 (common) or
 *                    6 (leap, year % 4 === 3)
 * P3  monotonicity: advancing one Gregorian day never decreases the Coptic date
 * P4  fixture full-table match: toCoptic agrees with every fixture row
 * P5  year-range containment: every Gregorian date 1950-01-01..2025-12-31
 *     maps to a Coptic year in [1666, 1742]
 *
 * Anchors verified in calendar.js comment block:
 *   2025-09-11 = Coptic 1742/1/1
 *   1950-01-01 = Coptic 1666/4/23
 */

import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  toCoptic,
  fromCoptic,
  isCopticLeap,
  copticMonthLength,
  copticMonthWindows,
} from '../engine/calendar.js';

// ─── helpers ──────────────────────────────────────────────────────────────────

/** Advance an ISO date string by one Gregorian day. */
function nextDay(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Compare two Coptic dates lexicographically:
 *   -1 if a < b, 0 if equal, +1 if a > b.
 */
function compareCoptic(a, b) {
  if (a.year !== b.year) return a.year < b.year ? -1 : 1;
  if (a.month !== b.month) return a.month < b.month ? -1 : 1;
  if (a.day !== b.day) return a.day < b.day ? -1 : 1;
  return 0;
}

/** Generate every ISO date in [startIso, endIso] inclusive. */
function* dateRange(startIso, endIso) {
  let cur = startIso;
  while (cur <= endIso) {
    yield cur;
    cur = nextDay(cur);
  }
}

// ─── load fixture ─────────────────────────────────────────────────────────────

const FIXTURE_PATH = new URL('./fixtures/coptic_fixture.json', import.meta.url);
const fixture = JSON.parse(readFileSync(FIXTURE_PATH, 'utf8'));
// fixture rows: [isoDate, copticYear, copticMonth, copticDay]

// ─── P1: round-trip via fixture dates ─────────────────────────────────────────

describe('P1 – round-trip toCoptic / fromCoptic', () => {
  it('fromCoptic(toCoptic(d)) === d for all 27 759 fixture dates', () => {
    let failures = 0;
    const failExamples = [];
    for (const [iso] of fixture) {
      const coptic = toCoptic(iso);
      const back = fromCoptic(coptic);
      if (back !== iso) {
        failures++;
        if (failExamples.length < 5) failExamples.push({ iso, coptic, back });
      }
    }
    assert.equal(
      failures,
      0,
      `${failures} round-trip failures.\nFirst examples: ${JSON.stringify(failExamples, null, 2)}`,
    );
  });

  it('anchor: 2025-09-11 → Coptic 1742/1/1 and back', () => {
    const c = toCoptic('2025-09-11');
    assert.deepEqual(c, { year: 1742, month: 1, day: 1 });
    assert.equal(fromCoptic({ year: 1742, month: 1, day: 1 }), '2025-09-11');
  });

  it('anchor: 1950-01-01 → Coptic 1666/4/23 and back', () => {
    const c = toCoptic('1950-01-01');
    assert.deepEqual(c, { year: 1666, month: 4, day: 23 });
    assert.equal(fromCoptic({ year: 1666, month: 4, day: 23 }), '1950-01-01');
  });
});

// ─── P2: month lengths ────────────────────────────────────────────────────────

describe('P2 – Coptic month lengths', () => {
  it('months 1-12 are always 30 days (sample years 1616..1816)', () => {
    for (let year = 1616; year <= 1816; year++) {
      for (let m = 1; m <= 12; m++) {
        const len = copticMonthLength(year, m);
        assert.equal(
          len,
          30,
          `Expected month ${m} of year ${year} to be 30 days, got ${len}`,
        );
      }
    }
  });

  it('month 13 is 6 days in leap years (year % 4 === 3), 5 days otherwise', () => {
    for (let year = 1616; year <= 1816; year++) {
      const expected = year % 4 === 3 ? 6 : 5;
      const actual = copticMonthLength(year, 13);
      assert.equal(
        actual,
        expected,
        `Month 13 of year ${year}: expected ${expected}, got ${actual}`,
      );
    }
  });

  it('isCopticLeap correctly identifies leap years', () => {
    // Leap years end in ...3 mod 4: 1619, 1623, 1627, ...
    for (let y = 1600; y <= 1800; y++) {
      assert.equal(isCopticLeap(y), y % 4 === 3);
    }
  });

  it('copticMonthLength throws for month out of range', () => {
    assert.throws(() => copticMonthLength(1742, 0), RangeError);
    assert.throws(() => copticMonthLength(1742, 14), RangeError);
  });
});

// ─── P3: monotonicity ─────────────────────────────────────────────────────────

describe('P3 – advancing one Gregorian day never decreases the Coptic date', () => {
  it('toCoptic(d+1) >= toCoptic(d) for all days 1950-01-01..2025-12-30', () => {
    let failures = 0;
    const failExamples = [];
    let prev = toCoptic('1950-01-01');
    let cur = '1950-01-02';
    // end one day before 2025-12-31 (so the pair spans 1950-01-01..2025-12-31)
    while (cur <= '2025-12-31') {
      const next = toCoptic(cur);
      if (compareCoptic(next, prev) < 0) {
        failures++;
        if (failExamples.length < 5) {
          failExamples.push({ prev: nextDay(cur), cur, prevCoptic: prev, nextCoptic: next });
        }
      }
      prev = next;
      cur = nextDay(cur);
    }
    assert.equal(
      failures,
      0,
      `${failures} monotonicity violations.\nFirst examples: ${JSON.stringify(failExamples, null, 2)}`,
    );
  });

  it('toCoptic(d+1) advances exactly 1 day or rolls to new month/year', () => {
    // Spot-check: last day of month 12 of year 1742 rolls into month 13
    const lastOfM12 = fromCoptic({ year: 1742, month: 12, day: 30 });
    const firstOfM13 = fromCoptic({ year: 1742, month: 13, day: 1 });
    assert.equal(nextDay(lastOfM12), firstOfM13);

    // Spot-check: last day of month 13 (Nasi) of year 1741 (leap, 1741%4=1, non-leap=5 days)
    // 1743 % 4 = 3 → leap; 1741 % 4 = 1 → non-leap (5 days)
    const lastOfYear1741 = fromCoptic({ year: 1741, month: 13, day: 5 });
    const firstOfYear1742 = fromCoptic({ year: 1742, month: 1, day: 1 });
    assert.equal(nextDay(lastOfYear1741), firstOfYear1742);
  });
});

// ─── P4: fixture full-table match ─────────────────────────────────────────────

describe('P4 – fixture full-table match', () => {
  it('toCoptic matches all 27 759 fixture rows exactly', () => {
    assert.equal(fixture.length, 27759, `Expected 27759 rows, got ${fixture.length}`);

    let failures = 0;
    const failExamples = [];
    for (const [iso, ey, em, ed] of fixture) {
      const got = toCoptic(iso);
      if (got.year !== ey || got.month !== em || got.day !== ed) {
        failures++;
        if (failExamples.length < 5) {
          failExamples.push({ iso, expected: { year: ey, month: em, day: ed }, got });
        }
      }
    }
    assert.equal(
      failures,
      0,
      `${failures} fixture mismatches.\nFirst examples: ${JSON.stringify(failExamples, null, 2)}`,
    );
  });

  it('fixture first row: 1950-01-01 = 1666/4/23', () => {
    const [iso, y, m, d] = fixture[0];
    assert.equal(iso, '1950-01-01');
    assert.deepEqual({ year: y, month: m, day: d }, { year: 1666, month: 4, day: 23 });
  });

  it('fixture last row: 2025-12-31 = 1742/4/22', () => {
    const [iso, y, m, d] = fixture[fixture.length - 1];
    assert.equal(iso, '2025-12-31');
    assert.deepEqual({ year: y, month: m, day: d }, { year: 1742, month: 4, day: 22 });
  });
});

// ─── P5: year-range containment ───────────────────────────────────────────────

describe('P5 – Gregorian 1950-01-01..2025-12-31 → Coptic years 1666..1742', () => {
  it('every date in range maps to a Coptic year in [1666, 1742]', () => {
    let minYear = Infinity;
    let maxYear = -Infinity;
    let violations = 0;
    const violExamples = [];

    for (const iso of dateRange('1950-01-01', '2025-12-31')) {
      const { year } = toCoptic(iso);
      if (year < minYear) minYear = year;
      if (year > maxYear) maxYear = year;
      if (year < 1666 || year > 1742) {
        violations++;
        if (violExamples.length < 5) violExamples.push({ iso, year });
      }
    }

    assert.equal(
      violations,
      0,
      `${violations} dates outside [1666,1742].\nExamples: ${JSON.stringify(violExamples)}`,
    );
    assert.equal(minYear, 1666, `Expected min year 1666, got ${minYear}`);
    assert.equal(maxYear, 1742, `Expected max year 1742, got ${maxYear}`);
  });

  it('anchor: 2025-09-11 (start of 1742) is in the range', () => {
    const { year } = toCoptic('2025-09-11');
    assert.equal(year, 1742);
  });

  it('anchor: 1950-01-01 (in year 1666) is in the range', () => {
    const { year } = toCoptic('1950-01-01');
    assert.equal(year, 1666);
  });
});

// ─── copticMonthWindows partition (also covers P4 property) ───────────────────

describe('copticMonthWindows – 13-month partition for a Coptic year', () => {
  const TEST_YEARS = [1666, 1667, 1740, 1741, 1742, 1743]; // mix leap/non-leap

  for (const cy of TEST_YEARS) {
    it(`year ${cy}: 13 non-empty windows, pairwise disjoint, union = full year`, () => {
      const windows = copticMonthWindows(cy);
      assert.equal(windows.size, 13, `Expected 13 months, got ${windows.size}`);

      const allDates = new Set();
      for (const [m, dates] of windows) {
        assert.ok(dates.length > 0, `Month ${m} is empty`);
        for (const iso of dates) {
          assert.ok(!allDates.has(iso), `Duplicate date ${iso} in month ${m}`);
          allDates.add(iso);
        }
      }

      // Total days should equal 365 (common) or 366 (leap)
      const expectedDays = isCopticLeap(cy) ? 366 : 365;
      assert.equal(allDates.size, expectedDays,
        `Year ${cy}: expected ${expectedDays} unique days, got ${allDates.size}`);
    });
  }
});
