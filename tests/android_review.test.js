import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildExplorerModel } from '../app/explorer.js';

const yearly = JSON.parse(readFileSync(new URL('../app/yearly.json', import.meta.url)));
const verdicts = JSON.parse(readFileSync(new URL('../app/verdicts.json', import.meta.url)));

test('G1 strip uses the verdict denominator: 24 trigger years, 0 hits', () => {
  const k = 'G1/G1-a/winchester';
  const m = buildExplorerModel({ ...verdicts[k], kind: 'conditional' }, yearly[k]);
  assert.equal(m.ticks.length, verdicts[k].n);
  assert.equal(m.ticks.filter((t) => t.hit).length, verdicts[k].hitYears);
});

test('G1 trigger list in yearly.json has exactly n entries', () => {
  const k = 'G1/G1-a/winchester';
  assert.equal(yearly[k].trigger.length, verdicts[k].n);
});
