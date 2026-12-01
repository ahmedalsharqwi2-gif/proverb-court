// Writes app/fr_results.json from engine/fr.js on data/paris.json. tests/france.test.js fails if it drifts.
import { readFileSync, writeFileSync, createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { loadSeries } from '../engine/metrics.js';
import { runFR01, runFR03 } from '../engine/fr.js';
const raw = readFileSync(new URL('../data/paris.json', import.meta.url));
const s = loadSeries(JSON.parse(raw));
const a = runFR01(s), b = runFR03(s);
const out = {
  dataset: { place: 'paris', sha256: createHash('sha256').update(raw).digest('hex') },
  fr01: { definition: 'FR-01 v1.0', freeze: { commit: '5de037c4cfc800035e3a1681b4853920d30f9fb2', at: '2026-12-01T14:14:48+02:00' },
    candidateYears: a.candidateYears, triggerYears: a.triggerYears, triggerCold: a.triggerCold, allCold: a.allCold, joint: a.joint,
    triggerShare: a.triggerShare.estimate, baselineShare: a.baselineShare.estimate,
    diff: a.diff.estimate, diffLower: a.diff.lower, diffUpper: a.diff.upper, verdictKey: a.verdictKey },
  fr03: { definition: 'FR-03 v1.1', freeze: { commit: '7ee1c244f88de326c2f8c3b57009cd2f60d1319c', at: '2026-12-01T14:20:55+02:00' },
    years: b.years, triggerYears: b.triggerYears, nonTriggerYears: b.nonTriggerYears,
    triggerMean: b.welch.m1, otherMean: b.welch.m2, diff: b.welch.diff, diffLower: b.welch.lower, diffUpper: b.welch.upper,
    ratio: b.ratio, verdictKey: b.verdictKey },
};
writeFileSync(new URL('../app/fr_results.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log('wrote app/fr_results.json');
