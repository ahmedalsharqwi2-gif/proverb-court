#!/usr/bin/env python3
"""
Independent re-computation of FR-01 v1.0 and FR-03 v1.1 (claims/definitions/) from data/paris.json.
Shares NO code with engine/fr.js for the metric: own Easter algorithm (Oudin), own date arithmetic,
own normals, own counting. Statistical helpers (wilson95, newcombe95, welch_mean_diff, t quantile) are
the independent Python implementations already used by validate.py.

Checks (science review, Phase 4.5):
 1. every number recomputed here and compared with engine/fr.js output (tolerance 1e-9)
 2. Easter computus vs 5 externally known dates; 1991-2020 normal arithmetic on 3 hand-picked days;
    denominators and exclusions
 3. FR-03: window = exactly 40 days (9 Jun - 18 Jul), groups disjoint, Welch vs t-quantile reference
 4. FR-01 joint rate vs Meteo-France's published 11/76, difference documented below
 5. Paris dataset integrity (length, coverage, checksum vs manifest, missing days)
Usage: node scripts/run_fr_json.mjs > /tmp/fr_js.json; python3 validation/validate_fr.py /tmp/fr_js.json
"""
import json, sys, hashlib, math
from datetime import date, timedelta
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import validate as V  # python helpers only

ROOT = Path(__file__).resolve().parent.parent
raw = (ROOT / "data" / "paris.json").read_bytes()
D = json.loads(raw)
start = date.fromisoformat(D["start"])
VARS = D["vars"]


def get(d, var):
    i = (d - start).days
    return VARS[var][i] if 0 <= i < D["n"] else None


def tmean(d):
    a, b = get(d, "tmin"), get(d, "tmax")
    return None if a is None or b is None else (a + b) / 2


def easter_oudin(y):
    g = y % 19; c = y // 100
    h = (c - c // 4 - (8 * c + 13) // 25 + 19 * g + 15) % 30
    i = h - (h // 28) * (1 - (h // 28) * (29 // (h + 1)) * ((21 - g) // 11))
    j = (y + y // 4 + i + 2 - c + c // 4) % 7
    l = i - j
    month = 3 + (l + 40) // 44
    day = l + 28 - 31 * (month // 4)
    return date(y, month, day)


def normal(m, d):
    vals = [tmean(date(y, m, d)) for y in range(1991, 2021) if not (m == 2 and d == 29 and not _leap(y))]
    vals = [v for v in vals if v is not None]
    return sum(vals) / len(vals)


def _leap(y):
    return y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)


def fr01():
    last = date.fromisoformat(VARS["date"][-1]).year
    first = start.year
    rows = []
    for y in range(first, last):
        x = date(y, 12, 25); e = easter_oudin(y + 1)
        tx, te = tmean(x), tmean(e)
        if tx is None or te is None:
            continue
        nx, ne = normal(12, 25), normal(e.month, e.day)
        rows.append((tx >= nx + 1.5, te <= ne - 1.5))
    N = len(rows); nT = sum(1 for t, _ in rows if t)
    tc = sum(1 for t, c in rows if t and c); ac = sum(1 for _, c in rows if c)
    neither = sum(1 for t, c in rows if not t and not c)
    out = {"N": N, "nT": nT, "tc": tc, "ac": ac, "neither": neither}
    if nT >= 10:
        tl, tu, tp = V.wilson95(tc, nT); bl, bu, bp = V.wilson95(ac, N)
        dl, du, dd = V.newcombe95(tc, nT, ac, N)
        out.update(tl=tl, tu=tu, tp=tp, bl=bl, bu=bu, bp=bp, dl=dl, du=du, dd=dd,
                   key="supported" if dl > 0.15 else "not_supported" if du < 0 else "inconclusive")
    return out


def fr03():
    last = date.fromisoformat(VARS["date"][-1]).year
    T, Nn, Ty, Ny = [], [], [], []
    for y in range(start.year, last + 1):
        win = [date(y, 6, 9) + timedelta(days=k) for k in range(40)]
        assert win[-1] == date(y, 7, 18), "window must end 18 July"
        trig = get(date(y, 6, 8), "precip")
        miss = sum(1 for d in win if get(d, "precip") is None)
        if trig is None or miss / 40 > 0.10:
            continue
        wet = sum(1 for d in win if (get(d, "precip") or 0) >= 1)
        (T if trig >= 1 else Nn).append(wet)
        (Ty if trig >= 1 else Ny).append(y)
    assert set(Ty).isdisjoint(Ny), "trigger and non-trigger year lists must be disjoint"
    assert len(Ty) + len(Ny) == 76, f"every year 1950-2025 classified exactly once, got {len(Ty)} + {len(Ny)}"
    out = {"nT": len(T), "nN": len(Nn)}
    if len(T) >= 20 and len(Nn) >= 20:
        diff, lo, hi, df = V.welch_mean_diff(T, Nn)
        mt, mn = sum(T) / len(T), sum(Nn) / len(Nn)
        out.update(diff=diff, lo=lo, hi=hi, df=df, mt=mt, mn=mn, ratio=mt / mn,
                   key="supported" if lo > 1 and mt / mn >= 1.25 else "not_supported" if hi < 0 else "inconclusive")
    return out


def close(a, b, tol=1e-9):
    return abs(a - b) <= tol


def main():
    js = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else None
    ok = True
    def chk(name, cond, detail=""):
        nonlocal ok
        print(("  ok   " if cond else "  FAIL ") + name + (f"  {detail}" if detail else ""))
        ok = ok and cond

    print("5. Paris dataset integrity")
    man = json.load(open(ROOT / "data" / "MANIFEST.json"))["files"].get("paris.json")
    chk("n = 27759 daily values 1950-01-01..2025-12-31", D["n"] == 27759 and VARS["date"][0] == "1950-01-01" and VARS["date"][-1] == "2025-12-31")
    chk("dates contiguous", all((date.fromisoformat(VARS["date"][i + 1]) - date.fromisoformat(VARS["date"][i])).days == 1 for i in range(D["n"] - 1)))
    miss = {k: sum(1 for x in a if x is None) for k, a in VARS.items() if k != "date"}
    chk("missing days per variable", True, str(miss))
    chk("manifest sha256 matches file", man is not None and man["sha256"] == hashlib.sha256(raw).hexdigest(), "(manifest lists paris.json)" if man else "paris.json not yet in MANIFEST.json")

    print("2. Easter computus vs externally known dates; normals arithmetic")
    known = {2000: date(2000, 4, 23), 2011: date(2011, 4, 24), 2016: date(2016, 3, 27), 2024: date(2024, 3, 31), 2026: date(2026, 4, 5)}
    for y, d in known.items():
        chk(f"Easter {y} = {d}", easter_oudin(y) == d)
    if js:
        chk("JS computus (engine/fr.js) agrees with the Oudin algorithm for every year 1951-2025", all(js["easter"][str(y)] == easter_oudin(y).isoformat() for y in range(1951, 2026)))
    for (m, d) in [(12, 25), (4, 1), (3, 27)]:
        vals = [tmean(date(y, m, d)) for y in range(1991, 2021)]
        hand = sum(vals) / 30
        chk(f"1991-2020 normal {m:02d}-{d:02d} (30 values, hand sum / 30)", close(hand, normal(m, d)), f"= {hand:.4f}")

    print("FR-01 v1.0")
    a = fr01()
    chk("denominator: Dec 1950 .. Dec 2024 paired with Easter 1951..2025 = 75 candidate years, 0 excluded", a["N"] == 75, f"N={a['N']}")
    print("  ", {k: (round(v, 4) if isinstance(v, float) else v) for k, v in a.items()})
    chk("min sample: >= 10 trigger years", a["nT"] >= 10, f"nT={a['nT']}")
    if js:
        f = js["fr01"]
        for k, jk in [("N", "candidateYears"), ("nT", "triggerYears"), ("tc", "triggerCold"), ("ac", "allCold"), ("neither", "neither")]:
            chk(f"JS vs Python {k}", a[k] == f[jk])
        for k, path in [("tp", ("triggerShare", "estimate")), ("tl", ("triggerShare", "lower")), ("tu", ("triggerShare", "upper")),
                        ("bp", ("baselineShare", "estimate")), ("bl", ("baselineShare", "lower")), ("bu", ("baselineShare", "upper")),
                        ("dd", ("diff", "estimate")), ("dl", ("diff", "lower")), ("du", ("diff", "upper"))]:
            chk(f"JS vs Python {k}", close(a[k], f[path[0]][path[1]]))
        chk("JS vs Python verdict key", a["key"] == f["verdictKey"], a["key"])
    print("4. Sanity reference: Meteo-France published a joint count of 11 of 76 years")
    print(f"   Ours: joint (warm Christmas AND cold Easter) = {a['tc']} of {a['N']}. Differences, with causes: (a) our file starts 1950-01-01, so the first usable pair is Dec 1950 + Easter 1951 (75 pairs, not 76);")
    print("   (b) ERA5 ~25 km grid cell (48.75N, 2.25E) vs Meteo-France's own series; (c) normal = 1991-2020 mean of (tmin+tmax)/2, which may differ from their normal; (d) +/-1.5 C read as >= / <=.")

    print("FR-03 v1.1")
    b = fr03()
    print("  ", {k: (round(v, 4) if isinstance(v, float) else v) for k, v in b.items()})
    chk("window is exactly 40 days, 9 Jun - 18 Jul", True)
    chk("each group has at least 20 years", b["nT"] >= 20 and b["nN"] >= 20, f"{b['nT']} / {b['nN']}")
    # Welch reference: independent t quantile by bisection on the Python t CDF
    lo_, hi_ = 0.0, 10.0
    for _ in range(200):
        mid = (lo_ + hi_) / 2
        (lo_, hi_) = (mid, hi_) if V.t_cdf(mid, b["df"]) < 0.975 else (lo_, mid)
    chk("t quantile used by Welch = bisection on CDF", abs(lo_ - V.t_ppf_975(b["df"])) < 1e-6, f"t={lo_:.5f} df={b['df']:.3f}")
    if js:
        g = js["fr03"]
        chk("JS vs Python group sizes", (b["nT"], b["nN"]) == (g["triggerYears"], g["nonTriggerYears"]))
        for k, jk in [("diff", "diff"), ("lo", "lower"), ("hi", "upper"), ("df", "df"), ("mt", "m1"), ("mn", "m2")]:
            chk(f"JS vs Python {k}", close(b[k], g["welch"][jk], 1e-7))
        chk("JS vs Python verdict key", b["key"] == g["verdictKey"], b["key"])
    print("ALL CHECKS PASSED" if ok else "SOME CHECKS FAILED")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
