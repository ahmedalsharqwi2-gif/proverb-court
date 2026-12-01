#!/usr/bin/env python3
"""Writes data/MANIFEST.json: SHA-256, size, metadata and missing-value counts for the frozen data files."""
import json, hashlib, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
man = {'generated_by': 'scripts/make_manifest.py',
 'note': 'Checksums of the FROZEN committed data files. They identify exactly what every verdict was computed from. The original pull parameters are not fully recoverable (see DATA_PROVENANCE.md, "Known provenance gap"); this manifest does not claim they are.',
 'source': 'ERA5 reanalysis via Open-Meteo Historical Weather API (archive-api.open-meteo.com/v1/archive), CC BY 4.0 attribution',
 'files': {}}
for f in sorted(os.listdir('data')):
    if not f.endswith('.json') or f in ('MANIFEST.json', 'locations.json'): continue
    raw = open('data/' + f, 'rb').read(); d = json.loads(raw)
    meta = {k: v for k, v in d.items() if k != 'vars'}
    vs = {}
    for k, a in d['vars'].items():
        vals = [x for x in a if x is not None]
        vs[k] = {'length': len(a), 'missing': len(a) - len(vals), 'min': min(vals), 'max': max(vals)} if vals and all(isinstance(x, (int, float)) for x in vals) else {'length': len(a), 'missing': len(a) - len(vals)}
    man['files'][f] = {'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw), 'meta': meta, 'variables': vs}
json.dump(man, open('data/MANIFEST.json', 'w'), indent=1)
print('wrote data/MANIFEST.json', len(man['files']), 'files')
