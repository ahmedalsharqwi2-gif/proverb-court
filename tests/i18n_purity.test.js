// i18n_purity.test.js — enforces the zero-mixing language rule:
//   EN strings: no Arabic characters.
//   AR strings: no Latin letters and no ASCII digits, except whitelisted
//   product names (ERA5, Open-Meteo).
// Applies to the UI dictionary, place names, and claims' display strings.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { translations, PLACES } from '../app/i18n.js';
import '../app/ar_overrides.js';
import '../app/france.js';
import '../app/atlas.js';

const LATIN_WHITELIST = /ERA5|Open-Meteo|CC BY 4\.0/g;
const ARABIC_RE = /[؀-ۿ]/;
const LATIN_RE = /[A-Za-z]/;
const ASCII_DIGIT_RE = /[0-9]/;

function* iterStrings() {
  for (const [lang, dict] of Object.entries(translations)) {
    for (const [key, s] of Object.entries(dict)) yield [`i18n ${lang}:${key}`, lang, s];
  }
  for (const [pid, names] of Object.entries(PLACES)) {
    for (const lang of ['ar', 'en']) yield [`place ${pid}.${lang}`, lang, names[lang]];
  }
  for (const f of readdirSync('claims').filter((x) => x.endsWith('.json'))) {
    const c = JSON.parse(readFileSync('claims/' + f, 'utf8'));
    for (const lang of ['ar', 'en']) {
      if (c['text_' + lang]) yield [`${c.id} text_${lang}`, lang, c['text_' + lang]];
      if (c.source?.['short_' + lang] || (lang === 'en' && c.source?.short)) {
        yield [`${c.id} source.short_${lang}`, lang, c.source['short_' + lang] ?? c.source.short];
      }
      for (const i of c.interpretations || []) {
        if (i['label_' + lang]) yield [`${c.id}/${i.id} label_${lang}`, lang, i['label_' + lang]];
        if (i['tab_' + lang]) yield [`${c.id}/${i.id} tab_${lang}`, lang, i['tab_' + lang]];
      }
    }
  }
}

test('EN strings contain no Arabic characters', () => {
  for (const [where, lang, s] of iterStrings()) {
    if (lang !== 'en') continue;
    assert.ok(!ARABIC_RE.test(s), `${where} contains Arabic: "${s}"`);
  }
});

test('AR strings contain no Latin letters (except product names) and no ASCII digits', () => {
  for (const [where, lang, s] of iterStrings()) {
    if (lang !== 'ar') continue;
    const scrubbed = s.replace(LATIN_WHITELIST, '').replace(/{[a-zA-Z]+}/g, '');
    assert.ok(!LATIN_RE.test(scrubbed), `${where} contains Latin: "${s}"`);
    assert.ok(!ASCII_DIGIT_RE.test(scrubbed), `${where} contains ASCII digits: "${s}"`);
  }
});
