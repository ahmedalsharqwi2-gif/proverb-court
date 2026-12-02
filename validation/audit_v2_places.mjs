// Audit v2: place identifiers, coordinates and coverage used by the map and loaders
// versus the frozen data files. Read-only. Run: node validation/audit_v2_places.mjs
import { readFileSync, existsSync } from 'node:fs';
import { LOCATIONS } from '../engine/locations.js';
import { PLACES } from '../engine/lab.js';

const J = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const manifest = J('data/MANIFEST.json').files;
const verdictKeys = Object.keys(J('app/verdicts.json'));
const yearlyKeys = Object.keys(J('app/yearly.json'));
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };

for (const L of LOCATIONS) {
  const f = `data/${L.id}.json`;
  if (!existsSync(new URL('../' + f, import.meta.url))) { fail(`${L.id}: no ${f}`); continue; }
  const d = J(f);
  const m = manifest[`${L.id}.json`];
  const end = new Date(Date.parse(d.start + 'T00:00:00Z') + (d.n - 1) * 86400000).toISOString().slice(0, 10);
  const checks = [
    ['id==file place', d.place === L.id],
    ['lat', d.lat === L.lat], ['lon', d.lon === L.lon], ['tz', d.tz === L.tz],
    ['manifest lat/lon', m && m.meta.lat === L.lat && m.meta.lon === L.lon],
    ['coverage.start', d.start === L.coverage.start], ['coverage.end', end === L.coverage.end],
    ['lat range', L.lat >= -90 && L.lat <= 90], ['lon range', L.lon >= -180 && L.lon <= 180],
    ['on 0.25 deg grid', L.lat % 0.25 === 0 && L.lon % 0.25 === 0],
    ['lab PLACES has id', PLACES.includes(L.id)],
  ];
  const failed = checks.filter(([, ok]) => !ok).map(([n]) => n);
  console.log(`${failed.length ? 'FAIL' : 'ok  '} ${L.id.padEnd(11)} ${String(L.lat).padStart(7)} ${String(L.lon).padStart(7)} ${d.start}..${end} n=${d.n}${failed.length ? ' failed: ' + failed.join(',') : ''}`);
  bad += failed.length ? 1 : 0;
}
const ids = new Set(LOCATIONS.map((l) => l.id));
for (const k of [...verdictKeys, ...yearlyKeys]) {
  const place = k.split('/')[2];
  if (place && !ids.has(place)) fail(`verdict/yearly key ${k} names unknown place ${place}`);
}
console.log(`verdict keys ${verdictKeys.length}, yearly keys ${yearlyKeys.length}, locations ${LOCATIONS.length}, manifest files ${Object.keys(manifest).length}`);
console.log('PROBLEMS:', bad);
process.exit(bad ? 1 : 0);
