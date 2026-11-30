/**
 * tests/explore_params.test.js
 *
 * The exploratory playground must never drift from the frozen claims: for
 * every adjustable parameter, the value the frozen pipeline uses (the claim's
 * explicit metric value, else the engine fallback) must sit inside the
 * slider's range and land on a step.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EXPLORE_PARAMS, getPath, frozenValue } from '../app/explore_params.js';

function claimJson(id) {
  return JSON.parse(readFileSync(new URL(`../claims/${id}.json`, import.meta.url)));
}

describe('explore parameter specs match the frozen claims', () => {
  for (const [key, specs] of Object.entries(EXPLORE_PARAMS)) {
    const [claimId, interpId] = key.split('/');
    const claim = claimJson(claimId);
    const interp = claim.interpretations.find((i) => i.id === interpId);

    it(`${key}: interpretation exists`, () => assert.ok(interp, `${key} not in claims`));

    for (const s of specs) {
      it(`${key} ${s.path.join('.')}: frozen value inside stepped range`, () => {
        const frozen = frozenValue(interp.metric, s);
        assert.ok(frozen >= s.min && frozen <= s.max, `${frozen} outside [${s.min}, ${s.max}]`);
        const steps = (frozen - s.min) / s.step;
        assert.ok(Math.abs(steps - Math.round(steps)) < 1e-9, `${frozen} off-step`);
      });
    }
  }
});
