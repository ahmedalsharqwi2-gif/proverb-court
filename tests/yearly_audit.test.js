import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSeries, computeMetric } from '../engine/metrics.js';
import { compareYearSets } from '../validation/yearly_check.mjs';

const J = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const COPTIC = Array.from({ length: 75 }, (_, i) => 1667 + i);

test('stored yearly hit years equal the engine-derived years for every C1/C2/C3 record', () => {
  const yearly = J('app/yearly.json');
  let n = 0;
  for (const key of Object.keys(yearly)) {
    const [cid, iid, place] = key.split('/');
    if (!['C1', 'C2', 'C3'].includes(cid)) continue;
    const interp = J(`claims/${cid}.json`).interpretations.find((i) => i.id === iid);
    const derived = computeMetric(interp, loadSeries(J(`data/${place}.json`)), COPTIC).hitYears;
    assert.deepEqual(compareYearSets(derived, yearly[key].hits), [], key);
    n++;
  }
  assert.equal(n, 12);
});

test('a corrupted record (same key, same count, one different year) is caught', () => {
  const stored = [...J('app/yearly.json')['C1/C1-a/alexandria'].hits];
  const derived = [...stored];
  stored[0] = COPTIC.find((y) => !stored.includes(y));
  assert.equal(stored.length, derived.length);
  const problems = compareYearSets(derived, stored);
  assert.equal(problems.length, 2);
  assert.match(problems.join(' '), /derived but not stored/);
  assert.match(problems.join(' '), /stored but not derived/);
});

test('duplicate years in a stored list are caught even when the count matches', () => {
  assert.ok(compareYearSets([1667, 1668], [1667, 1667]).length > 0);
});
