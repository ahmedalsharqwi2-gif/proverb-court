// Prints the engine/fr.js results for the Paris dataset as JSON (input to validation/validate_fr.py).
import { readFileSync } from 'node:fs';
import { loadSeries } from '../engine/metrics.js';
import { runFR01, runFR03, easterISO } from '../engine/fr.js';
const s = loadSeries(JSON.parse(readFileSync(new URL('../data/paris.json', import.meta.url))));
const strip = ({ rows, ...r }) => r;
const easter = {}; for (let y = 1951; y <= 2025; y++) easter[y] = easterISO(y);
console.log(JSON.stringify({ fr01: strip(runFR01(s)), fr03: strip(runFR03(s)), easter }));
