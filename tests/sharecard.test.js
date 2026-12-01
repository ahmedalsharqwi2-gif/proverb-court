// Shareable verdict cards — SVG string tests, no DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shareCardSVG, allCards, buildSharePanel } from '../app/sharecard.js';

const claim = JSON.parse(readFileSync(new URL('../claims/C1.json', import.meta.url)));
const interp = claim.interpretations[0];
const V = {
  hitYears: 53, n: 75, hitRate: 0.7067, lower: 0.5956, upper: 0.7976,
  chance_baseline: 0.0833, verdict_key: 'supported', interval_verdict_key: 'supported',
};
const base = { claim, interp, place: 'cairo', v: V, claimIndex: 1 };

test('square card: 1080² canvas with proverb, stamp word, stats', () => {
  const svg = shareCardSVG({ ...base, lang: 'en', size: 'square' });
  assert.match(svg, /viewBox="0 0 1080 1080"/);
  assert.ok(svg.includes('Touba makes the young'), 'proverb present (wrapped)');
  assert.ok(svg.includes('SUPPORTED'));
  assert.ok(svg.includes('CASE C1 · Cairo'));
  assert.ok(svg.includes('71%'));
  assert.ok(svg.includes('vs chance 8.3%'));
  assert.ok(svg.includes('n = 75 years'));
});

test('story card: 1080×1920 canvas', () => {
  const svg = shareCardSVG({ ...base, lang: 'en', size: 'story' });
  assert.match(svg, /viewBox="0 0 1080 1920"/);
});

test('AR card: Arabic proverb, Eastern digits, no Latin outside the URL/ref', () => {
  const svg = shareCardSVG({ ...base, lang: 'ar', size: 'square' });
  assert.ok(svg.includes('طوبة'), 'Arabic proverb present (wrapped)');
  assert.ok(svg.includes('مدعوم'));
  assert.ok(svg.includes('قضية ١ · القاهرة'), 'AR docket in Eastern digits');
  assert.match(svg, /٧١٪/);
  assert.match(svg, /[٠-٩]/);
  // text nodes only: no Latin except the site URL and the claim reference
  const texts = [...svg.matchAll(/>([^<]+)</g)].map((m) => m[1]).filter((x) => x.trim());
  const body = texts.join(' ')
    .replace(/ahmedalsharqwi2-gif\.github\.io\/proverb-court/g, '')
    .replace(/C1\/C1-a\/cairo/g, '')
    .replace(/n =/g, ''); // the math symbol n is used in the AR UI too ("n = ٧٥ سنة")
  assert.ok(!/[A-Za-z]/.test(body), `no Latin text in AR card body: ${body.match(/[A-Za-z]+/)}`);
});

test('EN card has no Arabic', () => {
  const svg = shareCardSVG({ ...base, lang: 'en', size: 'square' });
  assert.ok(!/[؀-ۿ]/.test(svg));
});

test('QR encodes the live deep link (module path present, rect count high)', () => {
  const svg = shareCardSVG({ ...base, lang: 'en', size: 'square' });
  const modules = (svg.match(/h\d/g) || []).length;
  assert.ok(modules > 200, `expected many QR modules, got ${modules}`);
});

test('headline switches by verdict kind: tercile uses p(lamb|lion)', () => {
  const v = { verdict_key: 'inconclusive', p_lamb_given_lion: 0.35, lamb_lion_lower: 0.2, lamb_lion_upper: 0.5, chance_baseline: 1 / 3, lion_n: 25, n: 76 };
  const svg = shareCardSVG({ ...base, v, lang: 'en', size: 'square' });
  assert.ok(svg.includes('35%'));
  assert.ok(svg.includes('vs chance 33.3%'));
});

test('headline for difference claims uses trigger/conditional rate vs base', () => {
  const v = { verdict_key: 'inconclusive', kind: 'conditional_share', welch_diff: 0.02, welch_lower: -0.07, welch_upper: 0.11, trigger_mean_share: 0.42, nontrigger_mean_share: 0.4, n: 76 };
  const svg = shareCardSVG({ ...base, v, lang: 'en', size: 'square' });
  assert.ok(svg.includes('42%'));
  assert.ok(svg.includes('vs 40%'));
});

test('panel gated on bet + reveal', () => {
  assert.equal(buildSharePanel({ ...base, bet: null }), null);
  assert.equal(buildSharePanel({ ...base, bet: 'true', v: { verdict_key: 'not_testable' } }), null);
});

test('allCards yields 2 langs × 2 sizes', () => {
  const cards = allCards(base);
  assert.equal(cards.length, 4);
  assert.deepEqual(cards.map((c) => c.lang + '/' + c.size), ['en/square', 'en/story', 'ar/square', 'ar/story']);
});
