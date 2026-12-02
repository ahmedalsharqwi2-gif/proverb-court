// Headline numbers must agree across the app and the docs:
// 1950-2025 = 76 calendar years, 75 complete Coptic years; 7 proverbs + 2 French sayings = 9.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('record length: 1950-2025 is 76 years, never "75 years of data"', () => {
  assert.equal(2025 - 1950 + 1, 76);
  const i18n = read('app/i18n.js');
  assert.match(i18n, /'home\.statYearsNum': '76'/);
  assert.match(i18n, /'home\.statYearsNum': '٧٦'/);
  for (const f of ['README.md', 'SUBMISSION.md', 'METHODOLOGY.md', 'app/index.html', 'DEMO_STORYBOARD.md']) {
    assert.match(read(f), /76 (calendar )?years/, f);
    assert.doesNotMatch(read(f), /\b75 years of (daily )?(weather|data|ERA5)/i, f);
  }
});

test('sayings: 7 proverbs + 2 French sayings = 9 in total', () => {
  const i18n = read('app/i18n.js');
  assert.match(i18n, /'home\.statSayingsNum': '9'/);
  assert.match(i18n, /'home\.statSayingsNum': '٩'/);
  for (const f of ['README.md', 'SUBMISSION.md', 'app/index.html']) assert.match(read(f), /nine sayings in all|9 sayings in all/, f);
});
