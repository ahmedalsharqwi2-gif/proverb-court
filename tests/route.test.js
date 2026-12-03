import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeHash, BARE_SCREENS } from '../app/route.js';

const IDS = ['C1', 'C2', 'C3', 'C6', 'G1', 'UK1', 'UK2'];

test('every bare screen hash routes to screen=<name>', () => {
  for (const s of BARE_SCREENS) {
    assert.equal(normalizeHash('#' + s, IDS), 'screen=' + s);
    assert.equal(normalizeHash(s, IDS), 'screen=' + s);
    assert.equal(normalizeHash('#/' + s, IDS), 'screen=' + s);
    assert.equal(normalizeHash('#' + s.toUpperCase(), IDS), 'screen=' + s);
    assert.equal(normalizeHash('#' + s + '/', IDS), 'screen=' + s);
  }
});

test('the six reported deep links', () => {
  for (const s of ['atlas', 'calendar', 'lab', 'challenge', 'france', 'classroom']) {
    const p = new URLSearchParams(normalizeHash('#' + s, IDS));
    assert.equal(p.get('screen'), s);
  }
});

test('the existing canonical scheme is returned unchanged', () => {
  for (const h of ['#lang=ar&screen=atlas', '#lang=en&claim=C2&interp=C2-a&place=cairo', '#screen=lab&lang=en', '#lang=en&screen=challenge&cases=C1,C2']) {
    assert.equal(normalizeHash(h, IDS), h.slice(1));
  }
});

test('bare hash keeps extra params and bare claim ids work', () => {
  assert.equal(normalizeHash('#atlas&lang=ar', IDS), 'screen=atlas&lang=ar');
  assert.equal(normalizeHash('#c2', IDS), 'claim=C2');
  assert.equal(normalizeHash('#home', IDS), '');
  assert.equal(normalizeHash('', IDS), '');
  assert.equal(normalizeHash('#nonsense', IDS), 'nonsense');
});
