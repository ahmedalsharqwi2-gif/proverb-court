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
  assert.equal(s, "Holds in Cairo and Alexandria — doesn't hold in Aswan.");
});

test('AR: mixed verdicts name both groups in Arabic only', () => {
  const s = compareTakeaway(ROWS3, 'ar');
  assert.ok(s.includes('بيثبت في القاهرة'), s);
  assert.ok(s.includes('مش بيثبت في أسوان'), s);
  assert.ok(!/[A-Za-z]/.test(s), 'no Latin letters');
  assert.ok(!/[0-9]/.test(s), 'no ASCII digits');
});

test('EN: all agree collapses to one clause', () => {
  const rows = ROWS3.map(r => ({ ...r, verdictKey: 'supported' }));
  assert.equal(compareTakeaway(rows, 'en'), 'Holds in Cairo, Alexandria and Aswan.');
});

test('EN: inconclusive and no-data groups appear', () => {
  const rows = [
    { place: 'cairo', verdictKey: 'inconclusive' },
    { place: 'aswan', verdictKey: null },
  ];
  const s = compareTakeaway(rows, 'en');
  assert.ok(s.includes("can't decide in Cairo"), s);
  assert.ok(s.includes('Aswan: not enough data'), s);
});

test('AR: no-data city is named', () => {
  const rows = [
    { place: 'cairo', verdictKey: 'supported' },
    { place: 'aswan', verdictKey: null },
  ];
  const s = compareTakeaway(rows, 'ar');
  assert.ok(s.includes('أسوان'), s);
  assert.ok(s.includes('مفيش بيانات'), s);
});

test('AR: all-fail starts without a conjunction', () => {
  const rows = ROWS3.map(r => ({ ...r, verdictKey: 'not_supported' }));
  const s = compareTakeaway(rows, 'ar');
  assert.ok(s.startsWith('مش بيثبت في'), s);
});
