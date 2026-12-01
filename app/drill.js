// drill.js — year drilldown for the Evidence Explorer (spec Phase 5).
// Pure model (no DOM) + a small DOM panel. Raw measurements come from the same
// engine as the Lab, over the same ERA5 files; nothing is typed in by hand.
//
// Only definitions that map exactly onto a Lab template get month-by-month
// drilldown (rank-type claims). The tests prove each mapping reproduces the
// frozen hit years exactly. Other claims show their recorded per-year flags.

import { runExperiment } from '../engine/lab.js';

const COPTIC = { from: 1667, to: 1741 };

/** Lab spec equivalent to a frozen rank-type interpretation, or null. */
export function drillSpec(claimId, interpId, place) {
  const base = { template: 'rank', place, calendar: 'coptic', years: COPTIC };
  if (claimId === 'C1' && interpId === 'C1-a') return { ...base, period: { kind: 'month', month: 5 }, variable: 'tmin', stat: 'mean', direction: 'lowest' };
  if (claimId === 'C2' && interpId === 'C2-a') return { ...base, period: { kind: 'month', month: 6 }, variable: 'gust', stat: 'days_ge', threshold: 50, direction: 'highest' };
  // C2-b v2 ranks the 12 regular months only (month_scope 12), which is exactly the Lab's rank scope; the tests prove it reproduces the frozen hit years.
  if (claimId === 'C2' && interpId === 'C2-b') return { ...base, period: { kind: 'month', month: 6 }, variable: 'wind', stat: 'mean', direction: 'highest' };
  return null;
}

/** Per-year drilldown rows for a rank-type claim. */
export function drillRows(claimId, interpId, place, series) {
  const spec = drillSpec(claimId, interpId, place);
  if (!spec) return null;
  const res = runExperiment(spec, series);
  const byYear = new Map(res.rows.map((r) => [r.year, r]));
  return { spec, res, byYear };
}

/** Plain-language reason key for one year. */
export function whyKey(row, spec) {
  if (!row) return 'why.excluded';
  if (row.hit) return 'why.hit';
  if (row.tie) return 'why.tie';
  return 'why.miss';
}

/** Year-level CSV for any claim: year, hit, plus measurements when available. */
export function yearCSV(ticks, drill) {
  const lines = [];
  if (drill) {
    const head = ['year', 'hit', 'target_month_value', 'target_month_rank_of_12', 'winning_month'];
    for (let m = 1; m <= 12; m++) head.push('month_' + m + '_value');
    lines.push(head.join(','));
    for (const tk of ticks) {
      const r = drill.byYear.get(tk.year);
      lines.push(r ? [tk.year, tk.hit ? 1 : 0, r.value, r.rank, r.winner || 'tie', ...r.monthValues].join(',') : [tk.year, tk.hit ? 1 : 0].join(','));
    }
  } else {
    lines.push('year,hit');
    for (const tk of ticks) lines.push(`${tk.year},${tk.hit ? 1 : 0}`);
  }
  return lines.join('\n') + '\n';
}
