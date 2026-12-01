// Shareable verdict cards (Direction 2): scene, model, contract. No DOM, no canvas.
// Pixel, QR-decode, glyph and safe-area checks run in headless Chrome: see e2e/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  shareCardSVG, allCards, buildCardScene, cardModel, cardUrl, cardFileName, validateScene, wrapByMeasure, CARD_STR,
} from '../app/sharecard.js';

const verdicts = JSON.parse(readFileSync(new URL('../app/verdicts.json', import.meta.url)));
const claims = {};
for (const id of ['C1', 'C2', 'C3', 'C6', 'G1', 'UK1', 'UK2']) claims[id] = JSON.parse(readFileSync(new URL(`../claims/${id}.json`, import.meta.url)));
const BASE = 'https://example.test/app/';
function args(key, extra = {}) {
  const [cid, iid, place] = key.split('/');
  const claim = claims[cid];
  return { claim, interp: claim.interpretations.find((i) => i.id === iid), place, v: verdicts[key], claimIndex: Object.keys(claims).indexOf(cid) + 1, baseUrl: BASE, ...extra };
}
const texts = (scene) => scene.ops.filter((o) => o.k === 'text').map((o) => o.text);
const allKeys = Object.keys(verdicts).filter((k) => k.includes('/'));

test('sizes: square 1080x1080, story 1080x1920', () => {
  assert.match(shareCardSVG({ ...args('C1/C1-a/cairo'), lang: 'en', size: 'square' }), /viewBox="0 0 1080 1080"/);
  assert.match(shareCardSVG({ ...args('C1/C1-a/cairo'), lang: 'en', size: 'story' }), /viewBox="0 0 1080 1920"/);
});

test('C1/Cairo EN: every required item is on the card, from the verdict', () => {
  const sc = buildCardScene({ ...args('C1/C1-a/cairo'), lang: 'en', size: 'story' });
  const t = texts(sc).join(' | ');
  for (const need of ['PROVERB COURT', 'CASE C1 · Cairo', 'Touba makes the young', '71%', '53 of 75', '8.3%', '60% to 80%', 'Open-Meteo', 'CC BY 4.0', 'not station records', 'See the evidence']) {
    assert.ok(t.includes(need), `missing "${need}" in: ${t}`);
  }
  assert.ok(sc.ops.some((o) => o.k === 'stamp' && o.word === 'SUPPORTED'));
  assert.ok(t.includes('lowest monthly mean'), 'story has room for the tested definition');
});

test('stamp follows verdict_key, not interval_verdict_key (C2/Cairo is NOT SUPPORTED)', () => {
  const v = verdicts['C2/C2-a/cairo'];
  assert.equal(v.verdict_key, 'not_supported');
  assert.notEqual(v.interval_verdict_key, v.verdict_key, 'fixture still shows the disagreement');
  const sc = buildCardScene({ ...args('C2/C2-a/cairo'), lang: 'en', size: 'square' });
  assert.ok(sc.ops.some((o) => o.k === 'stamp' && o.word === 'NOT SUPPORTED'));
  const ar = buildCardScene({ ...args('C2/C2-a/cairo'), lang: 'ar', size: 'square' });
  assert.ok(ar.ops.some((o) => o.k === 'stamp' && o.word === 'مرفوض'));
});

test('AR card: mirrored (right-aligned text, stamp at the start-side left), Eastern digits', () => {
  const sc = buildCardScene({ ...args('C1/C1-a/cairo'), lang: 'ar', size: 'square' });
  assert.equal(sc.dir, 'rtl');
  const prov = sc.ops.find((o) => o.k === 'text' && o.text.includes('طوبة'));
  assert.equal(prov.align, 'right'); assert.equal(prov.dir, 'rtl');
  const stamp = sc.ops.find((o) => o.k === 'stamp');
  assert.ok(stamp.cx < 540, 'AR stamp sits on the left (inline-end)');
  assert.equal(stamp.rot, 8);
  const en = buildCardScene({ ...args('C1/C1-a/cairo'), lang: 'en', size: 'square' }).ops.find((o) => o.k === 'stamp');
  assert.ok(en.cx > 540); assert.equal(en.rot, -8);
  const t = texts(sc);
  assert.ok(t.includes('٧١٪'));
  assert.ok(t.some((x) => x.includes('٥٣ من ٧٥')));
  assert.ok(t.some((x) => x.includes('٦٠٪ إلى ٨٠٪')));
  assert.ok(t.some((x) => x === 'قضية C١ · القاهرة'));
});

test('AR card: no stray Latin or Western digits (only attribution names, URL, case id)', () => {
  for (const key of allKeys) {
    const sc = buildCardScene({ ...args(key), lang: 'ar', size: 'story' });
    const body = texts(sc).filter((x) => x !== sc.shortUrl).join(' ')
      .replace(/ERA5|Open-Meteo|CC BY 4\.0|(?:C|G|UK)[\u0660-\u0669\u06F0-\u06F9]/g, '');
    assert.ok(!/[A-Za-z0-9]/.test(body), `${key}: ${body.match(/[A-Za-z0-9]+/)}`);
  }
});

test('EN card has no Arabic', () => {
  for (const key of allKeys) {
    const svg = shareCardSVG({ ...args(key), lang: 'en', size: 'square' });
    assert.ok(!/[؀-ۿ]/.test(svg), key);
  }
});

test('QR/URL: the real deep link, short URL is the same without the hash, no placeholder host', () => {
  const a = { ...args('UK2/UK2-a/london'), lang: 'ar', size: 'square' };
  const sc = buildCardScene(a);
  assert.equal(sc.url, `${BASE}#lang=ar&claim=UK2&interp=UK2-a&place=london`);
  assert.equal(sc.url, cardUrl(a));
  assert.equal(sc.shortUrl, 'example.test/app');
  const qr = sc.ops.find((o) => o.k === 'qr');
  assert.equal(qr.url, sc.url);
  assert.ok(qr.cells.length > 300);
  assert.ok(qr.quietModules >= 4, `quiet zone ${qr.quietModules} modules`);
  assert.ok(!shareCardSVG(a).includes('proverbcourt.app'));
});

test('model: each metric kind uses its own frozen fields', () => {
  const g1 = cardModel(verdicts['G1/G1-a/winchester'], 'en');
  assert.equal(g1.big, '0%');
  assert.deepEqual(g1.rows.map((r) => r[1]), ['0 of 24', '7.9%', '\u221216.2 to +6.5 pts']);
  const uk1 = cardModel(verdicts['UK1/UK1-a/london'], 'en');
  assert.equal(uk1.big, '22%');
  assert.deepEqual(uk1.rows[0], ['Years meeting the condition', '4 of 76']);
  const uk2 = cardModel(verdicts['UK2/UK2-a/london'], 'en');
  assert.equal(uk2.big, '28%');
  assert.deepEqual(uk2.rows.map((r) => r[1]), ['7 of 25', '33.3%', '14% to 48%']);
  assert.ok(uk2.undecided);
});

test('inconclusive cards are shareable and say the data cannot decide', () => {
  for (const key of ['UK2/UK2-a/london', 'G1/G1-a/winchester', 'UK1/UK1-a/london']) {
    for (const lang of ['en', 'ar']) {
      const sc = buildCardScene({ ...args(key), lang, size: 'square' });
      assert.ok(texts(sc).includes(CARD_STR[lang].undecided), `${key} ${lang}`);
      assert.ok(sc.ops.some((o) => o.k === 'stamp' && o.color === '#8A5A00'));
    }
  }
});

test('no number is invented: every figure on every card appears in the model built from v', () => {
  for (const key of allKeys) {
    for (const lang of ['en', 'ar']) {
      const v = verdicts[key];
      const m = cardModel(v, lang);
      const allowed = new Set([m.big, ...m.rows.map((r) => r[1])]);
      const sc = buildCardScene({ ...args(key), lang, size: 'story' });
      const figures = sc.ops.filter((o) => o.k === 'text' && /[0-9٠-٩]/.test(o.text)
        && o.size >= 26 && o.weight >= 600 && !/Fraunces|El Messiri/.test(o.fam) && o.text !== sc.shortUrl && !/CASE|قضية|·/.test(o.text));
      for (const f of figures) assert.ok(allowed.has(f.text), `${key} ${lang}: "${f.text}" is not from the verdict`);
    }
  }
});

test('layout: all 15 verdicts x 4 variants build without clipping or overlap (estimated metrics)', () => {
  let n = 0;
  for (const key of allKeys) {
    for (const card of allCards(args(key))) {
      const sc = buildCardScene(card.params);
      const probs = validateScene(sc);
      assert.deepEqual(probs, [], `${key} ${card.lang} ${card.size}`);
      n++;
    }
  }
  assert.equal(n, 60);
});

test('long sayings are never cut: font steps down, text stays whole', () => {
  const sc = buildCardScene({ ...args('UK1/UK1-a/london'), lang: 'en', size: 'story' });
  const joined = texts(sc).join(' ');
  assert.ok(joined.includes('second of May'), 'UK1 saying shown to the end');
  assert.ok(!joined.includes('…') || !sc.issues.includes('proverb truncated'));
});

test('wrapByMeasure: wraps at width, ellipsises only on overflow', () => {
  const r = wrapByMeasure('one two three four five six seven eight nine ten', 200, 2, 'IBM Plex Sans', 400, 20);
  assert.equal(r.lines.length, 2);
  assert.ok(r.truncated && r.lines[1].endsWith('…'));
  const ok = wrapByMeasure('short text', 800, 2, 'IBM Plex Sans', 400, 20);
  assert.deepEqual(ok.lines, ['short text']); assert.ok(!ok.truncated);
});

test('definition appears whole or not at all', () => {
  for (const key of allKeys) {
    for (const size of ['square', 'story']) {
      const a = args(key);
      const t = texts(buildCardScene({ ...a, lang: 'en', size })).join(' ');
      if (t.includes('THE DEFINITION TESTED')) {
        assert.ok(!/…/.test(t), `${key} ${size}: definition clipped`);
        assert.ok(t.includes(a.interp.label_en.split(' ').slice(-2).join(' ')), `${key} ${size}: definition cut short`);
      }
    }
  }
});

test('file names: contract pattern, interpretation id only for non-default interpretations', () => {
  const a = { ...args('C1/C1-a/cairo'), lang: 'en', size: 'square' };
  assert.equal(cardFileName(a), 'proverb-court-C1-cairo-en-square.png');
  assert.equal(cardFileName({ ...args('C2/C2-b/cairo'), lang: 'ar', size: 'story' }, 'svg'), 'proverb-court-C2-C2-b-cairo-ar-story.svg');
});

test('allCards: 2 sizes x 2 languages, each carries params for the PNG path', () => {
  const cards = allCards(args('C1/C1-a/cairo'));
  assert.equal(cards.length, 4);
  assert.deepEqual(cards.map((c) => `${c.lang}-${c.size}`), ['en-square', 'en-story', 'ar-square', 'ar-story']);
  for (const c of cards) assert.equal(c.params.lang, c.lang);
});
