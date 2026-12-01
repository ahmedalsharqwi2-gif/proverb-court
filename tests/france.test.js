// The France screen reads app/fr_results.json. It must equal a fresh run of engine/fr.js on data/paris.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

test('app/fr_results.json is exactly what scripts/gen_fr_results.mjs writes', () => {
  const before = readFileSync('app/fr_results.json', 'utf8');
  execFileSync('node', ['scripts/gen_fr_results.mjs']);
  assert.equal(readFileSync('app/fr_results.json', 'utf8'), before);
});

test('FR results carry the freeze records and the manifest dataset hash', () => {
  const r = JSON.parse(readFileSync('app/fr_results.json', 'utf8'));
  const m = JSON.parse(readFileSync('data/MANIFEST.json', 'utf8'));
  assert.equal(r.dataset.sha256, m.files['paris.json'].sha256);
  assert.match(r.fr01.freeze.commit, /^[0-9a-f]{40}$/); assert.match(r.fr03.freeze.commit, /^[0-9a-f]{40}$/);
  assert.equal(r.fr01.verdictKey, 'inconclusive'); assert.equal(r.fr03.verdictKey, 'inconclusive');
});
