#!/usr/bin/env python3
"""Supplementary scientific checks (Phase 1). Does not change any frozen verdict.
 1. SciPy reference cross-checks of the JS statistics (t quantile, Wilson, Welch).
 2. Disjoint-group re-analysis of G1 (trigger years vs NON-trigger years, Fisher exact + Newcombe).
 3. Temporal dependence: lag-1 autocorrelation of each yearly hit series and a moving-block
    bootstrap interval compared with the Wilson interval (assumes iid).
 4. Multiple comparisons: how many verdicts are reported; Bonferroni-adjusted level.
Run: python3 validation/supplementary.py   (requires scipy, numpy; writes validation/supplementary.json)"""
import json, subprocess, math, random, os
import numpy as np
from scipy import stats
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
out = {}
# 1 ------------------------------------------------------------------
js = subprocess.check_output(['node', '-e', """
import('./engine/student_t.js').then(m=>{const o={};for(const d of [1,2,3,5,8,10,15,20,23.5,30,50,74,120,500]) o[d]=m.t975(d);
const a=[3.1,2.2,4.0,3.3,2.9,3.8,2.5,3.0,3.6,2.8,4.1,3.2];const b=[2.1,2.9,1.8,2.4,3.0,2.2,2.6,1.9,2.7,2.3];
o.welch=m.welchMeanDiff(a,b);console.log(JSON.stringify(o))})"""], cwd=ROOT).decode()
j = json.loads(js)
tmax = max(abs(j[str(d)] - stats.t.ppf(0.975, d)) for d in [1,2,3,5,8,10,15,20,30,50,74,120,500])
tmax = max(tmax, abs(j['23.5'] - stats.t.ppf(0.975, 23.5)))
a=[3.1,2.2,4.0,3.3,2.9,3.8,2.5,3.0,3.6,2.8,4.1,3.2]; b=[2.1,2.9,1.8,2.4,3.0,2.2,2.6,1.9,2.7,2.3]
r = stats.ttest_ind(a, b, equal_var=False); ci = r.confidence_interval(0.95)
w = j['welch']
out['t_quantile_max_abs_err'] = tmax
out['welch'] = {'js': [w['lower'], w['upper'], w['df']], 'scipy': [ci.low + 0, ci.high + 0, r.df]}
out['welch_max_abs_err'] = max(abs(w['lower']-ci.low), abs(w['upper']-ci.high), abs(w['df']-r.df))
verd = json.load(open(os.path.join(ROOT, 'app/verdicts.json')))
werr = 0.0; cnt = 0
for k, v in verd.items():
    if v.get('n') and v.get('hitYears') is not None and v.get('lower') is not None and not k.startswith('G1') and not k.startswith('UK'):
        ci = stats.binomtest(v['hitYears'], v['n']).proportion_ci(0.95, method='wilson')
        werr = max(werr, abs(ci.low - v['lower']), abs(ci.high - v['upper'])); cnt += 1
out['wilson_entries_checked'] = cnt; out['wilson_max_abs_err'] = werr
# 2 ------------------------------------------------------------------
y = json.load(open(os.path.join(ROOT, 'app/yearly.json')))['G1/G1-a/winchester']
trig = set(y['trigger']); hits = set(y['hits']); years = y['years']
nt = [yr for yr in years if yr not in trig]
x1, n1 = len([h for h in hits if h in trig]), len(trig)
x2, n2 = len([h for h in hits if h in set(nt)]), len(nt)
def wil(x, n):
    ci = stats.binomtest(x, n).proportion_ci(0.95, method='wilson'); return ci.low, ci.high
l1, u1 = wil(x1, n1); l2, u2 = wil(x2, n2); p1, p2 = x1/n1, x2/n2
d = p1 - p2
newc = (d - math.sqrt((p1-l1)**2 + (u2-p2)**2), d + math.sqrt((u1-p1)**2 + (p2-l2)**2))
fisher = stats.fisher_exact([[x1, n1-x1], [x2, n2-x2]])
out['G1_disjoint'] = {'trigger': [x1, n1], 'non_trigger': [x2, n2], 'diff': d, 'newcombe95': newc,
  'fisher_two_sided_p': fisher.pvalue, 'frozen_vs_all_years_base': [verd['G1/G1-a/winchester']['diff_lower'], verd['G1/G1-a/winchester']['diff_upper']],
  'note': 'Frozen verdict compares the trigger years with the base rate over ALL 76 years, which includes the trigger years themselves. The disjoint comparison removes that overlap.'}
# 3 ------------------------------------------------------------------
yy = json.load(open(os.path.join(ROOT, 'app/yearly.json')))
random.seed(20261201)
dep = {}
for k in ['C1/C1-a/cairo','C1/C1-a/alexandria','C1/C1-a/aswan','C2/C2-a/cairo','C2/C2-a/alexandria','C2/C2-a/aswan','C3/C3-a/cairo','C3/C3-a/alexandria','C3/C3-a/aswan']:
    e = yy[k]; hs = set(e['hits']); s = np.array([1 if yr in hs else 0 for yr in e['years']], float); n = len(s)
    ac = float(np.corrcoef(s[:-1], s[1:])[0,1]) if s.std() > 0 else None
    L = 5; boots = []
    for _ in range(4000):
        idx = []
        while len(idx) < n:
            st = random.randrange(n - L + 1); idx += list(range(st, st + L))
        boots.append(s[idx[:n]].mean())
    lo, hi = np.percentile(boots, [2.5, 97.5]); wl, wh = wil(int(s.sum()), n)
    dep[k] = {'n': n, 'hit_rate': float(s.mean()), 'lag1_autocorr': ac, 'block_bootstrap_L5_95': [float(lo), float(hi)], 'wilson95': [wl, wh]}
out['dependence'] = dep
# 4 ------------------------------------------------------------------
tested = [k for k, v in verd.items() if v.get('n')]
out['multiple_comparisons'] = {'numeric_verdict_entries': len(tested), 'bonferroni_alpha_per_entry': 0.05/len(tested),
  'note': 'Verdicts use fixed decision rules on 95%% intervals, not p-value thresholds. Reading all entries together, a 5%% per-entry error rate would be expected to mis-flag roughly %.1f entries by chance alone; the Bonferroni-equivalent per-entry level would be %.4f.' % (0.05*len(tested), 0.05/len(tested))}
json.dump(out, open(os.path.join(ROOT, 'validation/supplementary.json'), 'w'), indent=1)
print(json.dumps({k: v for k, v in out.items() if k != 'dependence'}, indent=1))
for k, v in dep.items(): print(k, 'ac=%.2f' % (v['lag1_autocorr'] or 0), 'bb', [round(x,3) for x in v['block_bootstrap_L5_95']], 'wilson', [round(x,3) for x in v['wilson95']])
