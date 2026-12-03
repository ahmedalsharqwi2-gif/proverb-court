// Audit v2: place identifiers, coordinates and coverage used by the map and loaders
// versus the frozen data files. Read-only. Run: node validation/audit_v2_places.mjs
import { readFileSync, existsSync } from 'node:fs';
import { LOCATIONS } from '../engine/locations.js';
import { PLACES } from '../engine/lab.js';
import { loadSeries, computeMetric } from '../engine/metrics.js';
import { compareYearSets } from './yearly_check.mjs';

const J = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const manifest = J('data/MANIFEST.json').files;
const verdicts = J('app/verdicts.json');
const verdictKeys = Object.keys(verdicts);
const yearly = J('app/yearly.json');
const yearlyKeys = Object.keys(yearly);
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
// Yearly hit lists: compare each stored set of hit years with the one the engine derives
// from the frozen data (C1, C2, C3 at the three Egyptian places). `--corrupt` swaps one year
// in memory (same key, same count) to show the check fails; it never writes a file.
const corrupt = process.argv.includes('--corrupt');
const COPTIC = Array.from({ length: 75 }, (_, i) => 1667 + i);
let compared = 0;
for (const key of yearlyKeys) {
  const [cid, iid, place] = key.split('/');
  if (!['C1', 'C2', 'C3'].includes(cid)) continue;
  const interp = J(`claims/${cid}.json`).interpretations.find((i) => i.id === iid);
  const derived = computeMetric(interp, loadSeries(J(`data/${place}.json`)), COPTIC).hitYears;
  let stored = [...yearly[key].hits];
  if (corrupt && key === 'C1/C1-a/alexandria') stored[0] = COPTIC.find((y) => !stored.includes(y));
  compared++;
  const problems = compareYearSets(derived, stored);
  if (stored.length !== verdicts[key].hitYears) problems.push(`count ${stored.length} != verdicts.json ${verdicts[key].hitYears}`);
  if (problems.length) fail(`yearly ${key}: ${problems.join('; ')}`);
}
console.log(`yearly hit-year sets compared with engine: ${compared}`);
console.log(`verdict keys ${verdictKeys.length}, yearly keys ${yearlyKeys.length}, locations ${LOCATIONS.length}, manifest files ${Object.keys(manifest).length}`);
console.log('PROBLEMS:', bad);
process.exit(bad ? 1 : 0);
