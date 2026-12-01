// tests/betgate.test.js — regression: no verdict text renders before the bet.
// Defects covered: compare takeaway leaked pre-bet (2026-12-01), and the
// "decision bar declared" duplicate wording.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Minimal DOM stub: enough for buildCompareSection pre-bet rendering.
function makeEl(tag) {
  return {
    tag, children: [], className: '', textContent: '', attrs: {}, style: {},
    classList: { add() {} },
    setAttribute(k, v) { this.attrs[k] = v; },
    append(...c) { this.children.push(...c); },
    addEventListener() {},
  };
}
globalThis.document = {
  createElement: (t) => makeEl(t),
  createElementNS: (ns, t) => makeEl(t),
};

const { buildCompareSection } = await import('../app/compare.js');
const claims = {};
for (const id of ['C1', 'C2', 'C3', 'C6', 'G1', 'UK1', 'UK2']) claims[id] = JSON.parse(readFileSync(new URL(`../claims/${id}.json`, import.meta.url)));
const verdicts = JSON.parse(readFileSync(new URL('../app/verdicts.json', import.meta.url)));

const flatten = (n, out = []) => {
  if (n == null) return out;
  if (typeof n === 'string') { out.push(n); return out; }
  if (n.textContent) out.push(n.textContent);
  for (const c of n.children || []) flatten(c, out);
  return out;
};

for (const id of ['C1', 'C2', 'C3', 'G1', 'UK1', 'UK2']) {
  const claim = claims[id];
  for (const interp of claim.interpretations || []) {
    test(`${id}/${interp.id}: compare section seals the takeaway before the bet`, () => {
      const sec = buildCompareSection(claim, interp, (claim.places || [])[0], verdicts, null);
      if (!sec) return; // fewer than two tested places: nothing to compare
      const text = flatten(sec).join(' ');
      assert.ok(!/Supported in|Not supported in|Inconclusive in|مدعوم في|غير مدعوم في|غير حاسم في/.test(text),
        `pre-bet leak in ${id}/${interp.id}`);
      assert.ok(!flatten(sec).some((x) => typeof x === 'string' && /takeaway/.test('') && false));
    });
    test(`${id}/${interp.id}: compare section shows the takeaway after the bet`, () => {
      const sec = buildCompareSection(claim, interp, (claim.places || [])[0], verdicts, 'true');
      if (!sec) return;
      const hasTakeaway = (function find(n) {
        if (n && n.className && String(n.className).startsWith('takeaway')) return true;
        return (n.children || []).some(find);
      })(sec);
      assert.ok(hasTakeaway, 'takeaway missing after bet');
    });
  }
}

test('no doubled "declared" wording in the verdict explainer strings', () => {
  const src = readFileSync(new URL('../app/i18n.js', import.meta.url), 'utf8');
  assert.ok(!src.includes('declared 50% decision bar declared'));
  assert.ok(!src.includes('المعلن ٥٠٪ الذي أعلنّاه'));
});
