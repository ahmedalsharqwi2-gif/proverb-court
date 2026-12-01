// FR-01 / FR-03 engine: computus, exact thresholds, and agreement with the frozen definitions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSeries } from '../engine/metrics.js';
import { easterISO, runFR01, runFR03, FR01, FR03 } from '../engine/fr.js';

test('Easter (Western) matches five externally known dates', () => {
  for (const [y, d] of [[2000, '2000-04-23'], [2011, '2011-04-24'], [2016, '2016-03-27'], [2024, '2024-03-31'], [2026, '2026-04-05']]) assert.equal(easterISO(y), d);
});

test('frozen thresholds are the ones in the committed definition files', () => {
  const d1 = readFileSync('claims/definitions/FR-01-v1.0.md', 'utf8'), d3 = readFileSync('claims/definitions/FR-03-v1.1.md', 'utf8');
  assert.match(d1, /\+ 1\.5 °C/); assert.match(d1, /exceeds \+0\.15/); assert.equal(FR01.delta, 1.5); assert.equal(FR01.supportedLowerAbove, 0.15);
  assert.match(d3, /exceeds \+1 rainy day/); assert.match(d3, /at least 1\.25x/); assert.match(d3, /at least 20 years in each group/);
  assert.equal(FR03.supportedLowerAbove, 1); assert.equal(FR03.supportedRatio, 1.25); assert.equal(FR03.minGroup, 20);
});

const paris = loadSeries(JSON.parse(readFileSync('data/paris.json', 'utf8')));
test('FR-01 on Paris: 75 candidate years, groups consistent, verdict key follows the pre-declared rule', () => {
  const r = runFR01(paris);
  assert.equal(r.candidateYears, 75);
  assert.ok(r.triggerYears >= FR01.minTriggerYears);
  assert.equal(r.rows.filter((x) => x.trigger && x.cold).length, r.joint);
  const exp = r.diff.lower > 0.15 ? 'supported' : r.diff.upper < 0 ? 'not_supported' : 'inconclusive';
  assert.equal(r.verdictKey, exp);
});

test('FR-03 on Paris: a 40-day window 9 Jun - 18 Jul, disjoint groups covering every usable year', () => {
  const r = runFR03(paris);
  assert.equal(r.windowDays, 40);
  assert.equal(r.triggerYears + r.nonTriggerYears, r.years);
  assert.equal(r.years + r.excluded.length, 76);
  const exp = (r.welch.lower > 1 && r.ratio >= 1.25) ? 'supported' : r.welch.upper < 0 ? 'not_supported' : 'inconclusive';
  assert.equal(r.verdictKey, exp);
});
