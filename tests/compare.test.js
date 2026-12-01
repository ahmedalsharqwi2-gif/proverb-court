// tests/compare.test.js — takeaway sentence for the geographic comparison
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareTakeaway } from '../app/compare.js';

const ROWS3 = [
  { place: 'cairo', verdictKey: 'supported' },
  { place: 'alexandria', verdictKey: 'supported' },
  { place: 'aswan', verdictKey: 'not_supported' },
];

test('EN: mixed verdicts name both groups', () => {
  const s = compareTakeaway(ROWS3, 'en');
  assert.equal(s, "Supported in Cairo and Alexandria; not supported in Aswan.");
});

test('AR: mixed verdicts name both groups in Arabic only', () => {
  const s = compareTakeaway(ROWS3, 'ar');
  assert.ok(s.includes('مدعوم في القاهرة'), s);
  assert.ok(s.includes('وغير مدعوم في أسوان'), s);
  assert.ok(!/[A-Za-z]/.test(s), 'no Latin letters');
  assert.ok(!/[0-9]/.test(s), 'no ASCII digits');
});

test('EN: all agree collapses to one clause', () => {
  const rows = ROWS3.map(r => ({ ...r, verdictKey: 'supported' }));
  assert.equal(compareTakeaway(rows, 'en'), 'Supported in Cairo, Alexandria and Aswan.');
});

test('EN: inconclusive and no-data groups appear', () => {
  const rows = [
    { place: 'cairo', verdictKey: 'inconclusive' },
    { place: 'aswan', verdictKey: null },
  ];
  const s = compareTakeaway(rows, 'en');
  assert.ok(s.includes('Inconclusive in Cairo'), s);
  assert.ok(s.includes('Aswan: not enough data'), s);
});

test('AR: no-data city is named', () => {
  const rows = [
    { place: 'cairo', verdictKey: 'supported' },
    { place: 'aswan', verdictKey: null },
  ];
  const s = compareTakeaway(rows, 'ar');
  assert.ok(s.includes('أسوان'), s);
  assert.ok(s.includes('لا توجد بيانات كافية'), s);
});

test('AR: all-fail starts without a conjunction', () => {
  const rows = ROWS3.map(r => ({ ...r, verdictKey: 'not_supported' }));
  const s = compareTakeaway(rows, 'ar');
  assert.ok(s.startsWith('غير مدعوم في'), s);
});

import { cmpStats, mapPoints } from '../app/compare.js';
test('cmpStats: observed minus chance in percentage points, no significance field', () => {
  const s = cmpStats({ hitRate: 0.7067, chance_baseline: 0.0833, lower: 0.5956, upper: 0.7976 });
  assert.equal(s.diffPts, 62.3);
  assert.deepEqual(Object.keys(s).sort(), ['chance', 'diffPts', 'hi', 'lo']);
});
test('mapPoints: positions stay inside the box, north is up, order preserved', () => {
  const pts = mapPoints(['cairo', 'alexandria', 'aswan'], 320, 150, 28);
  for (const p of pts) { assert.ok(p.x >= 0 && p.x <= 320 && p.y >= 0 && p.y <= 150); }
  const by = Object.fromEntries(pts.map((p) => [p.id, p]));
  assert.ok(by.alexandria.y < by.cairo.y && by.cairo.y < by.aswan.y);
  assert.ok(by.alexandria.x < by.cairo.x);
});
