// Phase 1 scientific-integrity pins: data checksums, seasonal-baseline script vs frozen verdicts,
// supplementary SciPy cross-check results. These pin the published numbers; they do not define them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const R = (p) => new URL('../' + p, import.meta.url);
const J = (p) => JSON.parse(readFileSync(R(p)));

test('data files match the SHA-256 manifest (frozen data never silently swapped)', () => {
  const m = J('data/MANIFEST.json');
  for (const f of ['cairo', 'alexandria', 'aswan', 'winchester', 'london']) assert.ok(m.files[f + '.json'], f + ' (the original five stay pinned)');
  const onDisk = readdirSync(R('data')).filter((f) => f.endsWith('.json') && f !== 'MANIFEST.json' && f !== 'locations.json').sort();
  assert.deepEqual(Object.keys(m.files).sort(), onDisk, 'every data file is in the manifest and vice versa');
  for (const [f, e] of Object.entries(m.files)) {
    assert.equal(createHash('sha256').update(readFileSync(R('data/' + f))).digest('hex'), e.sha256, f);
    assert.equal(e.meta.n, 27759, f);
  }
});

test('seasonal baseline: proverb-month hits equal the frozen verdict hit counts (C1-a, C2-a, all cities)', () => {
  const b = J('validation/seasonal_baseline.json');
  const v = J('app/verdicts.json');
  for (const place of ['cairo', 'alexandria', 'aswan']) {
    assert.equal(b[`C1-a/${place}`].proverb_hits, v[`C1/C1-a/${place}`].hitYears);
    assert.equal(b[`C2-a/${place}`].proverb_hits, v[`C2/C2-a/${place}`].hitYears);
    assert.equal(b[`C1-a/${place}`].n, 75);
  }
});

test('seasonal baseline finding: for C1 the climatological winner IS Touba (no information beyond seasonality); for C2 it is not Amshir', () => {
  const b = J('validation/seasonal_baseline.json');
  for (const place of ['cairo', 'alexandria', 'aswan']) {
    assert.equal(b[`C1-a/${place}`].top_month, 5);
    assert.equal(b[`C1-a/${place}`].loo_climatology_hits, b[`C1-a/${place}`].proverb_hits);
    assert.notEqual(b[`C2-a/${place}`].top_month, 6);
  }
});

test('SciPy cross-check results are within tolerance', () => {
  const s = J('validation/supplementary.json');
  assert.ok(s.t_quantile_max_abs_err < 1e-8);
  assert.ok(s.welch_max_abs_err < 1e-10);
  assert.ok(s.wilson_max_abs_err < 1e-5); // JS uses z = 1.96, SciPy 1.959964
  assert.equal(s.wilson_entries_checked, 12);
});

test('G1 disjoint-group re-analysis keeps the verdict inconclusive (interval includes 0)', () => {
  const s = J('validation/supplementary.json').G1_disjoint;
  assert.deepEqual(s.trigger, [0, 24]);
  assert.deepEqual(s.non_trigger, [6, 52]);
  assert.ok(s.newcombe95[0] < 0 && s.newcombe95[1] > 0);
});
