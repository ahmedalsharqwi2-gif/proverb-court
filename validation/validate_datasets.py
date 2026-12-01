"""Dataset cross-checks for every city in data/locations.json that has a data file.
Checks per city: coverage span, record count vs calendar days, missing values per variable,
physical-range sanity, tmin <= tmax, grid-cell distance from the named place, manifest hash.
A city may be flipped to "validated" only if all checks pass. Writes validation/datasets.json.
Usage: python3 validation/validate_datasets.py"""
import json, hashlib, os, datetime as dt, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
loc = json.load(open(f'{root}/data/locations.json'))['locations']
man = json.load(open(f'{root}/data/MANIFEST.json'))['files']
RANGES = {'tmin': (-60, 55), 'tmax': (-50, 60), 'gust': (0, 400), 'wind': (0, 250), 'precip': (0, 700), 'sun': (0, 86400)}
MAX_MISSING_SHARE = 0.001
out = {}
for L in loc:
    f = f"{root}/data/{L['id']}.json"
    if not os.path.exists(f): out[L['id']] = {'file': False, 'pass': False, 'reasons': ['no data file']}; continue
    raw = open(f, 'rb').read(); d = json.loads(raw); v = dict(d['vars']); reasons = []
    if 'date' not in v:  # older files carry no date array: dates are start + index by construction
        s0 = dt.date.fromisoformat(d['start']); v['date'] = [(s0 + dt.timedelta(days=i)).isoformat() for i in range(d['n'])]
    start = dt.date.fromisoformat(d['start']); end = dt.date.fromisoformat(v['date'][-1]); days = (end - start).days + 1
    if d['start'] != L['coverage']['start'] or v['date'][-1] != L['coverage']['end']: reasons.append('coverage differs from registry')
    if d['n'] != days or any(len(v[k]) != d['n'] for k in v): reasons.append(f'length {d["n"]} vs {days} calendar days')
    exp = start; gaps = 0
    for s in v['date']:
        if dt.date.fromisoformat(s) != exp: gaps += 1; exp = dt.date.fromisoformat(s)
        exp += dt.timedelta(days=1)
    if gaps: reasons.append(f'{gaps} date discontinuities')
    miss = {k: sum(1 for x in v[k] if x is None) for k in RANGES if k in v}
    for k, m in miss.items():
        if m / d['n'] > MAX_MISSING_SHARE: reasons.append(f'{k}: {m} missing')
    oor = {}
    for k, (lo, hi) in RANGES.items():
        if k not in v: continue
        c = sum(1 for x in v[k] if x is not None and not (lo <= x <= hi))
        if c: oor[k] = c; reasons.append(f'{k}: {c} out of range')
    inv = sum(1 for a, b in zip(v['tmin'], v['tmax']) if a is not None and b is not None and a > b)
    if inv: reasons.append(f'{inv} days with tmin > tmax')
    sha = hashlib.sha256(raw).hexdigest()
    if man.get(f"{L['id']}.json", {}).get('sha256') != sha: reasons.append('manifest hash mismatch')
    if abs(d['lat'] - L['lat']) > 1e-6 or abs(d['lon'] - L['lon']) > 1e-6: reasons.append('grid cell differs from registry')
    mean_t = [(a + b) / 2 for a, b in zip(v['tmin'], v['tmax']) if a is not None and b is not None]
    out[L['id']] = {'file': True, 'n': d['n'], 'start': d['start'], 'end': v['date'][-1], 'missing': miss, 'out_of_range': oor,
                    'tmin_gt_tmax_days': inv, 'mean_tmean_c': round(sum(mean_t) / len(mean_t), 2), 'sha256': sha,
                    'registry_status': L['status'], 'pass': not reasons, 'reasons': reasons}
json.dump(out, open(f'{root}/validation/datasets.json', 'w'), indent=1)
for k, r in out.items(): print(k.ljust(11), 'PASS' if r['pass'] else 'FAIL', r.get('n', ''), r['reasons'], 'reg=' + r.get('registry_status', ''))
sys.exit(0 if all(r['pass'] for r in out.values() if r['file']) else 1)
