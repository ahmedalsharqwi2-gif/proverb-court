// Static CSS guard for the France stats block (.fr-stats). The page once scrolled sideways at 375px
// (scrollWidth 437 vs clientWidth 375). No browser here, so this checks the CSS text instead:
// no fixed min-width or nowrap on the block, and a one-column rule exists for narrow screens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = ['app/style.css', 'app/d3.css', 'app/classroom.css', 'app/share.css'].map((f) => readFileSync(f, 'utf8')).join('\n');
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
// Every rule whose selector mentions .fr-stats (also inside @media blocks).
const rules = [...stripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => /\.fr-stats/.test(m[1])).map((m) => ({ sel: m[1].trim(), body: m[2] }));

test('France stats block has CSS rules', () => { assert.ok(rules.length >= 3); });

test('no rule on .fr-stats (or its dt/dd) sets white-space: nowrap or pre', () => {
  for (const r of rules) assert.doesNotMatch(r.body, /white-space\s*:\s*(nowrap|pre)\b/, r.sel);
});

test('no rule on .fr-stats sets a fixed pixel min-width / min-inline-size / width', () => {
  for (const r of rules) {
    assert.doesNotMatch(r.body, /(^|[;\s])min-(width|inline-size)\s*:\s*[\d.]+px/, r.sel);
    assert.doesNotMatch(r.body, /(^|[;\s])(width|inline-size)\s*:\s*[\d.]+px/, r.sel);
  }
});

test('narrow screens: .fr-stats collapses to a single column', () => {
  assert.match(stripped, /@media\s*\(max-width:\s*\d+px\)\s*\{[^@]*\.fr-stats\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
});

test('.fr-stats uses logical properties (RTL safe), not left/right', () => {
  for (const r of rules) assert.doesNotMatch(r.body, /(^|[;\s])(margin|padding)-(left|right)|text-align\s*:\s*(left|right)/, r.sel);
});
