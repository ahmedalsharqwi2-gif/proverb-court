#!/usr/bin/env python3
"""Independent re-derivation of the stored Egyptian verdicts (audit v2).

Written without importing or porting engine/*.js. Uses only the Python standard
library. Calendar maths is done with datetime ordinals and the rule
"Coptic year Y starts on 11 Sept of Gregorian year Y+283, or 12 Sept when
Y+284 is a Gregorian leap year", not the JDN walk used by engine/calendar.js.

Reads frozen data/*.json (never writes them), claims/*.json, app/verdicts.json.
Usage: python3 validation/audit_v2.py [place ...]   (default: alexandria aswan)
"""
import json
import hashlib
import sys
from datetime import date, timedelta

ROOT = __file__.rsplit('/validation/', 1)[0]


def is_greg_leap(y):
    return y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)


def coptic_year_start(cy):
    g = cy + 283
    return date(g, 9, 12 if is_greg_leap(g + 1) else 9 + 2)


def wilson(h, n, z=1.96):
    p = h / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    m = z * ((p * (1 - p) / n + z * z / (4 * n * n)) ** 0.5) / d
    return max(0.0, c - m), min(1.0, c + m)


def load(place):
    d = json.load(open(f'{ROOT}/data/{place}.json'))
    start = date.fromisoformat(d['start'])
    return d, start


def month_slices(cy):
    """Return {month: (first_ordinal, last_ordinal)} for months 1..13."""
    s = coptic_year_start(cy)
    nxt = coptic_year_start(cy + 1)
    out = {}
    for m in range(1, 13):
        a = s + timedelta(days=30 * (m - 1))
        out[m] = (a, a + timedelta(days=29))
    out[13] = (s + timedelta(days=360), nxt - timedelta(days=1))
    return out


def strict_top1(vals, target):
    """Hit iff target is strictly the unique maximum."""
    t = vals[target]
    return all(v < t for m, v in vals.items() if m != target)


def derive(place, claim, interp, scope):
    d, start = load(place)
    v = d['vars']
    var = {'C1': 'tmin', 'C2-a': 'gust', 'C2-b': 'wind', 'C3': 'tmin'}[interp]

    def series(a, b):
        i0, i1 = (a - start).days, (b - start).days
        return v[var][i0:i1 + 1]

    hits, n, skipped = [], 0, 0
    for cy in range(1667, 1742):
        sl = month_slices(cy)
        lo, hi = sl[1][0], sl[13][1]
        if (lo - start).days < 0 or (hi - start).days >= d['n']:
            skipped += 1
            continue
        months = [m for m in sl if m <= scope]
        if interp == 'C1':
            vals = {m: -sum(series(*sl[m])) / len(series(*sl[m])) for m in months}
            hit = strict_top1(vals, 5)
        elif interp == 'C2-a':
            vals = {m: sum(1 for x in series(*sl[m]) if x >= 50) for m in months}
            hit = strict_top1(vals, 6)
        elif interp == 'C2-b':
            vals = {m: sum(series(*sl[m])) / len(series(*sl[m])) for m in months}
            hit = strict_top1(vals, 6)
        else:  # C3: Babah (2) mean tmin lower than Thout (1)
            a = series(*sl[2])
            b = series(*sl[1])
            hit = sum(a) / len(a) < sum(b) / len(b)
        n += 1
        hits.append(hit)
    return sum(hits), n, skipped, hits


def verdict(rate, base, rules):
    if rate >= rules['supported_min'] and rate / base >= rules['min_lift_over_chance']:
        return 'supported'
    if rate >= rules['partial_min']:
        return 'partially_supported'
    return 'not_supported'


def main(places):
    stored = json.load(open(f'{ROOT}/app/verdicts.json'))
    claims = {c: json.load(open(f'{ROOT}/claims/{c}.json')) for c in ('C1', 'C2', 'C3')}
    rows = []
    bad = 0
    for place in places:
        for cid, iid, tag, scopes in (('C1', 'C1-a', 'C1', (13, 12)),
                                      ('C2', 'C2-a', 'C2-a', (13, 12)),
                                      ('C2', 'C2-b', 'C2-b', (12, 13)),
                                      ('C3', 'C3-a', 'C3', (13,))):
            interp = next(i for i in claims[cid]['interpretations'] if i['id'] == iid)
            key = f'{cid}/{iid}/{place}'
            st = stored[key]
            res = {}
            for scope in scopes:
                h, n, sk, _ = derive(place, cid, tag, scope)
                res[scope] = (h, n, sk)
            h, n, sk = res[scopes[0]]
            lo, hi = wilson(h, n)
            vk = verdict(h / n, interp['chance_baseline'], interp['verdict_rules'])
            ok = (h == st['hitYears'] and n == st['n'] and vk == st['verdict_key']
                  and abs(lo - st['lower']) < 1e-6 and abs(hi - st['upper']) < 1e-6)
            bad += 0 if ok else 1
            other = ''
            if len(scopes) > 1:
                o = res[scopes[1]]
                other = f' | alt scope {scopes[1]}: {o[0]}/{o[1]}'
            print(f'{"OK  " if ok else "FAIL"} {key:24s} derived {h}/{n} '
                  f'[{lo*100:.1f},{hi*100:.1f}] {vk:14s} stored {st["hitYears"]}/{st["n"]} '
                  f'[{st["lower"]*100:.1f},{st["upper"]*100:.1f}] {st["verdict_key"]}'
                  f' skipped={sk}{other}')
    print('MISMATCHES:', bad)
    return bad


if __name__ == '__main__':
    sys.exit(1 if main(sys.argv[1:] or ['alexandria', 'aswan']) else 0)
