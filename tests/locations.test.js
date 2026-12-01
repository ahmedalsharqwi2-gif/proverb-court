import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { LOCATIONS, validatedIds, byId } from '../engine/locations.js';
import { PLACES as LAB_PLACES } from '../engine/lab.js';
import { PLACES as UI_PLACES } from '../app/i18n.js';

const reg = JSON.parse(readFileSync('data/locations.json', 'utf8'));
const manifest = JSON.parse(readFileSync('data/MANIFEST.json', 'utf8'));

test('engine/locations.js is in sync with data/locations.json', () => {
  assert.deepEqual(LOCATIONS, reg.locations);
});

test('registry migration: the original five places keep their ids, order, names and grid cells; validated Wave 1 cities follow', () => {
  assert.deepEqual(validatedIds(), ['cairo', 'alexandria', 'aswan', 'winchester', 'london', 'tanta', 'paris', 'tokyo', 'new_delhi', 'new_york', 'sydney', 'casablanca', 'cape_town']);
  assert.deepEqual(LAB_PLACES, validatedIds());
  assert.deepEqual(UI_PLACES.london, { ar: 'لندن', en: 'London' });
  assert.deepEqual(UI_PLACES.cairo, { ar: 'القاهرة', en: 'Cairo' });
});

test('every validated location has a data file listed in the manifest with matching coordinates', () => {
  for (const l of LOCATIONS.filter((x) => x.status === 'validated')) {
    const f = `${l.id}.json`;
    assert.ok(existsSync('data/' + f), f);
    const m = manifest.files[f];
    assert.ok(m, `${f} not in manifest`);
    assert.equal(m.meta.lat, l.lat, l.id);
    assert.equal(m.meta.lon, l.lon, l.id);
  }
});

test('ids are unique, lowercase ascii, and have both EN and AR names', () => {
  const seen = new Set();
  for (const l of LOCATIONS) {
    assert.match(l.id, /^[a-z]+(_[a-z]+)*$/);
    assert.ok(!seen.has(l.id)); seen.add(l.id);
    assert.ok(l.name.en && l.name.ar && l.country.en && l.country.ar);
    assert.ok(['validated', 'planned'].includes(l.status));
    assert.ok(l.lat >= -90 && l.lat <= 90 && l.lon >= -180 && l.lon <= 180);
  }
  assert.equal(byId('cairo').countryCode, 'EG');
});

test('fetch_data.py reads the same places from the registry', () => {
  const out = execFileSync('python3', ['-c', 'import sys,json;sys.path.insert(0,"scripts");import fetch_data as f;print(json.dumps(f.PLACES))']).toString();
  const py = JSON.parse(out);
  for (const l of LOCATIONS) assert.deepEqual(py[l.id], { lat: l.lat, lon: l.lon, tz: l.tz, wdir: l.wdir });
});
