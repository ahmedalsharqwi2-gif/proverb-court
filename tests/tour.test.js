import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOUR_STEPS, TOUR_CASE, TOUR_STORAGE_KEY, tourHash, tourDismissed, dismissTour, fill, verdictYearSpan } from '../app/tour.js';
import { normalizeHash, BARE_SCREENS } from '../app/route.js';
import { translations, PLACES } from '../app/i18n.js';

const IDS = ['C3', 'C1', 'C2', 'C6', 'G1', 'UK1', 'UK2'];
const verdicts = JSON.parse(readFileSync('app/verdicts.json', 'utf8'));
const links = TOUR_STEPS.flatMap((s) => s.links);

test('tour has the four steps in order: pick, bet, evidence, lab/classroom', () => {
  assert.deepEqual(TOUR_STEPS.map((s) => s.id), ['pick', 'bet', 'evidence', 'explore']);
});

test('every tour link is a canonical hash that the router leaves unchanged', () => {
  for (const lang of ['en', 'ar']) {
    for (const l of links) {
      const h = tourHash(l, lang);
      assert.ok(h.startsWith('#lang=' + lang));
      assert.equal(normalizeHash(h, IDS), h.slice(1));
    }
  }
});

test('tour links point at existing screens, claims, interpretations and places', () => {
  for (const l of links) {
    const p = l.params;
    if (p.screen) assert.ok(BARE_SCREENS.includes(p.screen), p.screen);
    if (p.claim) {
      const c = JSON.parse(readFileSync(`claims/${p.claim}.json`, 'utf8'));
      assert.ok(IDS.includes(p.claim));
      assert.ok(c.interpretations.some((i) => i.id === p.interp), 'interp ' + p.interp);
      assert.ok(c.places.includes(p.place) && PLACES[p.place], 'place ' + p.place);
      assert.ok(verdicts[`${p.claim}/${p.interp}/${p.place}`], 'a stored verdict exists');
    }
  }
});

test('no tour link pre-places a bet (the visitor bets themselves)', () => {
  for (const l of links) assert.ok(!('bet' in l.params));
});

test('step 4 offers both the Science Lab and the Classroom', () => {
  const screens = TOUR_STEPS[3].links.map((l) => l.params.screen).sort();
  assert.deepEqual(screens, ['classroom', 'lab']);
});

test('tour case differs from the home example so the bet stays blind', () => {
  assert.notEqual(TOUR_CASE.claim, 'C2');
});

test('every tour i18n key exists in both languages', () => {
  const keys = TOUR_STEPS.flatMap((s) => [s.titleKey, s.textKey, s.action?.labelKey, ...s.links.map((l) => l.labelKey)]).filter(Boolean);
  keys.push('tour.cta', 'tour.dismiss', 'tour.title', 'why.title', 'why.lead', 'why.example', 'why.caveat');
  for (const lang of ['en', 'ar']) for (const k of keys) assert.ok(translations[lang][k], `${lang}:${k}`);
});

test('dismissal is stored once and survives; broken storage never throws', () => {
  const mem = new Map();
  const store = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
  assert.equal(tourDismissed(store), false);
  assert.equal(dismissTour(store), true);
  assert.equal(mem.get(TOUR_STORAGE_KEY), '1');
  assert.equal(tourDismissed(store), true);
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  assert.equal(tourDismissed(broken), false);
  assert.equal(dismissTour(broken), false);
  assert.equal(tourDismissed(null), false);
});

test('"Why this matters" example fills from the stored C2-a Cairo verdict', () => {
  const v = verdicts['C2/C2-a/cairo'];
  const span = verdictYearSpan(v);
  assert.deepEqual(span, { start: 1667, end: 1741 });
  assert.equal(v.hitYears, 13);
  assert.equal(v.n, 75);
  assert.equal(v.verdict_key, 'not_supported');
  const out = fill(translations.en['why.example'], {
    saying: 's', interp: 'i', place: 'p', from: span.start, to: span.end, hits: v.hitYears, n: v.n,
    rate: 'r', lo: 'l', hi: 'h', verdict: 'v',
  });
  assert.ok(!/\{\w+\}/.test(out), out);
  assert.ok(out.includes('13 of 75'));
});

test('fill leaves unknown placeholders visible', () => {
  assert.equal(fill('a {x} {y}', { x: 1 }), 'a 1 {y}');
});
