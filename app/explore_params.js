// explore_params.js — adjustable-parameter specs for the exploratory
// thresholds panel (R8/R15). Pure data, no engine imports, so Node tests can
// verify the specs against the frozen claims/*.json defaults.
//
// Each spec: path into interpretation.metric, i18n label/unit keys, slider
// range, and `fallback` matching the engine's own default when the claim does
// not set the field explicitly. The frozen default is always read from the
// claim first; fallback only covers unset fields.

export const EXPLORE_PARAMS = {
  'C2/C2-a': [
    { path: ['threshold_gte'], labelKey: 'explore.param.thresholdGust', unitKey: 'explore.unit.kmh', min: 20, max: 100, step: 5, fallback: 50 },
  ],
  'G1/G1-a': [
    { path: ['threshold_gte'], labelKey: 'explore.param.thresholdRain', unitKey: 'explore.unit.mm', min: 0.2, max: 5, step: 0.2, fallback: 1.0 },
    { path: ['window_length'], labelKey: 'explore.param.window', unitKey: 'explore.unit.days', min: 20, max: 60, step: 5, fallback: 40 },
    { path: ['min_wet_days'], labelKey: 'explore.param.minWet', unitKey: 'explore.unit.days', min: 5, max: 35, step: 1, fallback: 40 },
  ],
  'UK1/UK1-a': [
    { path: ['min_share'], labelKey: 'explore.param.minShare', unitKey: 'explore.unit.pct', min: 0.3, max: 0.8, step: 0.05, fallback: 0.5, percent: true },
    { path: ['window_length'], labelKey: 'explore.param.window', unitKey: 'explore.unit.days', min: 30, max: 120, step: 1, fallback: 89 },
  ],
  'UK2/UK2-a': [
    { path: ['early', 'days'], labelKey: 'explore.param.earlyDays', unitKey: 'explore.unit.days', min: 3, max: 14, step: 1, fallback: 7 },
    { path: ['late', 'days'], labelKey: 'explore.param.lateDays', unitKey: 'explore.unit.days', min: 3, max: 14, step: 1, fallback: 7 },
  ],
};

export function getPath(obj, path) {
  let cur = obj;
  for (const k of path) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[k];
  }
  return cur;
}

/** The frozen value for a param: the claim's explicit metric value, else the engine fallback. */
export function frozenValue(metric, spec) {
  const v = getPath(metric, spec.path);
  return v === undefined || v === null ? spec.fallback : v;
}
