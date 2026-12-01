import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSeries } from '../engine/metrics.js';
import { drillSpec, drillRows, yearCSV } from '../app/drill.js';

const series = (p) => loadSeries(JSON.parse(readFileSync(new URL(`../data/${p}.json`, import.meta.url))));
const Y = JSON.parse(readFileSync(new URL('../app/yearly.json', import.meta.url)));

test('drilldown mapping reproduces the frozen hit YEARS exactly (C1-a, C2-a x 3 cities)', () => {
  for (const [c, i] of [['C1', 'C1-a'], ['C2', 'C2-a']]) {
    for (const p of ['cairo', 'alexandria', 'aswan']) {
      const d = drillRows(c, i, p, series(p));
      const frozen = new Set(Y[`${c}/${i}/${p}`].hits);
      const mine = new Set(d.res.rows.filter((r) => r.hit).map((r) => r.year));
      assert.deepEqual([...mine].sort(), [...frozen].sort(), `${c}/${i}/${p}`);
      assert.equal(d.res.rows.length, 75);
    }
  }
});

test('non rank claims have no drill spec; CSV falls back to year,hit', () => {
  assert.equal(drillSpec('C2', 'C2-b', 'cairo'), null);
  assert.equal(drillSpec('G1', 'G1-a', 'winchester'), null);
  assert.equal(yearCSV([{ year: 1950, hit: true }], null), 'year,hit\n1950,1\n');
});

test('Amshir drilldown names the month with the most gale days in a year', () => {
  const d = drillRows('C2', 'C2-a', 'cairo', series('cairo'));
  const r = d.res.rows[0];
  assert.equal(r.monthValues.length, 12);
  const best = Math.max(...r.monthValues);
  if (r.winner) assert.equal(r.monthValues[r.winner - 1], best);
});
