import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge, ruleFamily } from '../app/challenge.js';

test('judge: match, uncertain and cautious notes', () => {
  assert.deepEqual(judge('supported', 'supported'), { match: true, note: null });
  assert.equal(judge('supported', 'inconclusive').note, 'uncertain');
  assert.equal(judge('inconclusive', 'supported').note, 'cautious');
  assert.equal(judge('not_testable', 'inconclusive').match, false);
});

test('ruleFamily follows the metric aggregation', () => {
  assert.equal(ruleFamily({ metric: { aggregation: 'rank' } }), 'rate');
  assert.equal(ruleFamily({ metric: { aggregation: 'conditional' } }), 'diff');
  assert.equal(ruleFamily({ metric: { aggregation: 'conditional_share' } }), 'share');
  assert.equal(ruleFamily({ metric: { aggregation: 'tercile_conditional' } }), 'tercile');
});

import { setChallengeCases, challengeCases, CHALLENGE_IDS } from '../app/challenge.js';
test('class subset: ordered, filtered, and all-seven means no subset', () => {
  setChallengeCases(['UK2', 'C1', 'bogus']);
  assert.deepEqual(challengeCases(), ['C1', 'UK2']);
  setChallengeCases(CHALLENGE_IDS.slice().reverse());
  assert.deepEqual(challengeCases(), []);
  setChallengeCases(['nope']);
  assert.deepEqual(challengeCases(), []);
});
