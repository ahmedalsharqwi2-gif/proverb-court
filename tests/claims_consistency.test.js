// claims_consistency.test.js — guards against wording/definition drift
// (e.g. a proverb text that does not match its frozen tested definition)
// and against verdict labels that disagree with the frozen claim rules.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { applyVerdictRules } from '../engine/verdicts.js';

const claims = readdirSync('claims')
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync('claims/' + f, 'utf8')));
const verdicts = JSON.parse(readFileSync('app/verdicts.json', 'utf8'));

test('wording anchors appear in both the proverb text and the tested definitions', () => {
  for (const c of claims) {
    if (!c.anchors || !c.interpretations?.length) continue;
    for (const lang of ['en', 'ar']) {
      const text = (c['text_' + lang] || '').toLowerCase();
      const labels = c.interpretations
        .map((i) => (i['label_' + lang] || '').toLowerCase())
        .join('\n');
      for (const group of c.anchors[lang]) {
        assert.ok(
          group.some((a) => text.includes(a.toLowerCase())),
          `${c.id} anchor [${group}] missing from text_${lang}: "${c['text_' + lang]}"`,
        );
        assert.ok(
          group.some((a) => labels.includes(a.toLowerCase())),
          `${c.id} anchor [${group}] missing from interpretation labels_${lang}`,
        );
      }
    }
  }
});

test('every stored verdict_key equals the frozen claim rules recomputed from the stats', () => {
  const byId = Object.fromEntries(claims.map((c) => [c.id, c]));
  for (const [key, v] of Object.entries(verdicts)) {
    if (!Number.isFinite(v.hitRate)) continue;
    const [cid, iid] = key.split('/');
    const interp = byId[cid]?.interpretations.find((i) => i.id === iid);
    assert.ok(interp, `interpretation for ${key}`);
    const rules = interp.verdict_rules;
    if (rules?.method === 'conditional_wilson_ci') {
      const expected = v.diff_lower > 0 ? 'supported' : v.diff_upper < 0 ? 'not_supported' : 'inconclusive';
      assert.equal(v.verdict_key, expected, `${key}: stored verdict ${v.verdict_key} disagrees with Newcombe CI rule`);
      continue;
    }
    assert.equal(
      v.verdict_key,
      applyVerdictRules(rules, v.hitRate, v.n, v.chance_baseline),
      `${key}: stored verdict ${v.verdict_key} disagrees with frozen rules`,
    );
  }
});

test('CI-based verdicts (Welch / Wilson-conditional) match their frozen supported_if rules', () => {
  const byId = Object.fromEntries(claims.map((c) => [c.id, c]));
  for (const [key, v] of Object.entries(verdicts)) {
    const [cid, iid] = key.split('/');
    const rules = byId[cid]?.interpretations.find((i) => i.id === iid)?.verdict_rules;
    if (rules?.supported_if === 'welch_ci_lower_gt_0') {
      const expected = v.welch_lower > 0 ? 'supported' : v.welch_upper < 0 ? 'not_supported' : 'inconclusive';
      assert.equal(v.verdict_key, expected, `${key}: ${v.verdict_key} vs Welch CI [${v.welch_lower}, ${v.welch_upper}]`);
    }
    if (rules?.supported_if === 'wilson_ci_lower_gt_1_3') {
      const third = 1 / 3;
      const expected = v.lower > third ? 'supported' : v.upper < third ? 'not_supported' : 'inconclusive';
      assert.equal(v.verdict_key, expected, `${key}: ${v.verdict_key} vs CI [${v.lower}, ${v.upper}] vs 1/3`);
    }
  }
});

test('a not_supported rank verdict never carries an interval above the 50% bar', () => {
  const byId = Object.fromEntries(claims.map((c) => [c.id, c]));
  for (const [key, v] of Object.entries(verdicts)) {
    if (!Number.isFinite(v.hitRate)) continue;
    const [cid, iid] = key.split('/');
    const interp = byId[cid]?.interpretations.find((i) => i.id === iid);
    if (interp?.comparison?.type !== 'rank') continue;
    if (v.verdict_key === 'supported') {
      assert.ok(v.hitRate >= interp.verdict_rules.supported_min, `${key} supported but under bar`);
    } else {
      assert.ok(v.hitRate < interp.verdict_rules.supported_min, `${key} not supported but over bar`);
    }
  }
});
