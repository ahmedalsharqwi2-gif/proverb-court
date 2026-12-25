// Compare a derived hit-year list with the one stored in app/yearly.json.
// Compares the SETS of years, so a record with the right key and the right
// count but one wrong year is reported. Pure; used by audit_v2_places.mjs and tests.
export function compareYearSets(derived, stored) {
  const d = new Set(derived), s = new Set(stored), problems = [];
  if (s.size !== stored.length) problems.push('stored list has duplicate years');
  const onlyD = [...d].filter((y) => !s.has(y)).sort((a, b) => a - b);
  const onlyS = [...s].filter((y) => !d.has(y)).sort((a, b) => a - b);
  if (onlyD.length) problems.push(`derived but not stored: ${onlyD.join(',')}`);
  if (onlyS.length) problems.push(`stored but not derived: ${onlyS.join(',')}`);
  return problems;
}
