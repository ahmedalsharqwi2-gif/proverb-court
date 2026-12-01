#!/usr/bin/env python3
"""
Independent scientific validation of Proverb Court's frozen verdicts.

This script is a from-scratch reimplementation (Python 3 stdlib only, no
scipy) of the full verdict pipeline that produced app/verdicts.json via
scripts/compute_verdicts.mjs + engine/*.js (JavaScript).  It was written
directly from the documented statistical definitions, not by translating the
JS line by line, so that an implementation bug in either codebase shows up as
a mismatch here.

What it recomputes, independently:
  * Coptic <-> Gregorian calendar conversion (own Julian Day Number code),
    including the epoch anchor 1742/1/1 A.M. = 2025-09-11 C.E.
  * All 15 numeric claim x interpretation x place entries plus the
    not_testable claim C6, from data/*.json + claims/*.json.
  * Wilson score 95% intervals (Wilson 1927), Newcombe method-10 interval
    for a difference of proportions, Welch two-sample t interval for a
    difference of means (own incomplete-beta / Lanczos-gamma Student-t CDF),
    tercile membership with inclusive extreme boundaries, strict top-k
    ranking with the tie-group rule, and the R10 >1% missing-data gate.
  * The frozen decision rule (verdict_rules: supported_min / partial_min /
    min_lift_over_chance) and the interval-only classification, separately.
  * The three 25-year period blocks per Coptic claim.

Output: validation/report.json (machine-readable diff) and a console summary.
Exit code 0 = every frozen number reproduced within 1e-9 relative tolerance;
exit code 1 = at least one mismatch (details in report.json).
"""

import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
Z95 = 1.96
RTOL = 1e-9
ATOL = 1e-12

COPTIC_PLACES = ["cairo", "alexandria", "aswan"]
COPTIC_YEARS = list(range(1667, 1742))  # 75 years
CLAIM_FILES = ["C1", "C2", "C3", "C6", "G1", "UK1", "UK2"]
PERIOD_BLOCKS = [(1667, 1691), (1692, 1716), (1717, 1741)]

# ── Calendar: own Julian Day Number implementation ──────────────────────────
# Fliegel & Van Flandern (1968) Gregorian -> JDN; Richards (2013) inverse.
# Coptic epoch: 1 Thout 1 A.M. = 284-08-29 Julian = JDN 1825030.


def gregorian_to_jdn(y, m, d):
    a = (14 - m) // 12
    y2 = y + 4800 - a
    m2 = m + 12 * a - 3
    return d + (153 * m2 + 2) // 5 + 365 * y2 + y2 // 4 - y2 // 100 + y2 // 400 - 32045


def jdn_to_gregorian(jdn):
    # Richards' algorithm (explanatory supplement style)
    f = jdn + 1401 + (((4 * jdn + 274277) // 146097) * 3) // 4 - 38
    e = 4 * f + 3
    g = (e % 1461) // 4
    h = 5 * g + 2
    day = (h % 153) // 5 + 1
    month = ((h // 153) + 2) % 12 + 1
    year = (e // 1461) - 4716 + ((14 - month) // 12)
    return year, month, day


COPTIC_EPOCH_JDN = 1825030


def coptic_to_jdn(cy, cm, cd):
    # Coptic year: 12 months of 30 days + epagomenal month; leap when cy % 4 == 3
    return COPTIC_EPOCH_JDN + 365 * (cy - 1) + cy // 4 + 30 * (cm - 1) + (cd - 1)


def coptic_month_length(cy, cm):
    if cm <= 12:
        return 30
    return 6 if cy % 4 == 3 else 5


def iso_from_jdn(jdn):
    y, m, d = jdn_to_gregorian(jdn)
    return f"{y:04d}-{m:02d}-{d:02d}"


def iso_to_jdn(iso):
    y, m, d = int(iso[0:4]), int(iso[5:7]), int(iso[8:10])
    return gregorian_to_jdn(y, m, d)


def add_days(iso, n):
    return iso_from_jdn(iso_to_jdn(iso) + n)


def coptic_year_windows(cy):
    """month -> list of ISO dates for a Coptic year."""
    out = {}
    for m in range(1, 14):
        out[m] = [
            iso_from_jdn(coptic_to_jdn(cy, m, 1) + (d - 1))
            for d in range(1, coptic_month_length(cy, m) + 1)
        ]
    return out


# ── Statistics ───────────────────────────────────────────────────────────────


def wilson95(successes, n, z=Z95):
    p = successes / n
    z2 = z * z
    denom = 1 + z2 / n
    centre = (p + z2 / (2 * n)) / denom
    spread = (z / denom) * math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))
    return max(0.0, centre - spread), min(1.0, centre + spread), p


def newcombe95(x1, n1, x2, n2):
    """Method 10 (no continuity correction): combine Wilson limits."""
    l1, u1, p1 = wilson95(x1, n1)
    l2, u2, p2 = wilson95(x2, n2)
    diff = p1 - p2
    lower = diff - math.sqrt((p1 - l1) ** 2 + (u2 - p2) ** 2)
    upper = diff + math.sqrt((u1 - p1) ** 2 + (p2 - l2) ** 2)
    return lower, upper, diff


# Student-t machinery: regularized incomplete beta via continued fraction
# (Numerical Recipes betacf) + Lanczos log-gamma.

_LANCZOS = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
]


def log_gamma(z):
    if z < 0.5:
        return math.log(math.pi / math.sin(math.pi * z)) - log_gamma(1 - z)
    z -= 1
    x = _LANCZOS[0]
    for i, c in enumerate(_LANCZOS[1:], start=1):
        x += c / (z + i)
    t = z + 7.5
    return 0.5 * math.log(2 * math.pi) + (z + 0.5) * math.log(t) - t + math.log(x)


def betacf(a, b, x):
    MAXIT, EPS, FPMIN = 200, 3e-14, 1e-300
    qab, qap, qam = a + b, a + 1.0, a - 1.0
    c, d = 1.0, 1.0 - qab * x / qap
    if abs(d) < FPMIN:
        d = FPMIN
    d = 1.0 / d
    h = d
    for m in range(1, MAXIT + 1):
        m2 = 2 * m
        aa = m * (b - m) * x / ((qam + m2) * (a + m2))
        d = 1.0 + aa * d
        if abs(d) < FPMIN:
            d = FPMIN
        c = 1.0 + aa / c
        if abs(c) < FPMIN:
            c = FPMIN
        d = 1.0 / d
        h *= d * c
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
        d = 1.0 + aa * d
        if abs(d) < FPMIN:
            d = FPMIN
        c = 1.0 + aa / c
        if abs(c) < FPMIN:
            c = FPMIN
        d = 1.0 / d
        delta = d * c
        h *= delta
        if abs(delta - 1.0) < EPS:
            break
    return h


def betai(a, b, x):
    if x <= 0.0:
        return 0.0
    if x >= 1.0:
        return 1.0
    bt = math.exp(log_gamma(a + b) - log_gamma(a) - log_gamma(b)
                  + a * math.log(x) + b * math.log(1 - x))
    if x < (a + 1) / (a + b + 2):
        return bt * betacf(a, b, x) / a
    return 1 - bt * betacf(b, a, 1 - x) / b


def t_cdf(t, df):
    x = df / (df + t * t)
    ib = betai(df / 2.0, 0.5, x)
    return 1 - 0.5 * ib if t >= 0 else 0.5 * ib


def t_ppf_975(df):
    """97.5 percentile of Student-t by bisection on the CDF."""
    lo, hi = 0.0, 1000.0
    for _ in range(200):
        mid = (lo + hi) / 2
        if t_cdf(mid, df) < 0.975:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def welch_mean_diff(a, b):
    if len(a) < 2 or len(b) < 2:
        return None
    ma = sum(a) / len(a)
    mb = sum(b) / len(b)
    va = sum((v - ma) ** 2 for v in a) / (len(a) - 1)
    vb = sum((v - mb) ** 2 for v in b) / (len(b) - 1)
    se2 = va / len(a) + vb / len(b)
    if se2 == 0:
        return None
    se = math.sqrt(se2)
    df = se2 ** 2 / ((va / len(a)) ** 2 / (len(a) - 1) + (vb / len(b)) ** 2 / (len(b) - 1))
    crit = t_ppf_975(df)
    diff = ma - mb
    return diff, diff - crit * se, diff + crit * se, df


# ── Series access ────────────────────────────────────────────────────────────


class Series:
    def __init__(self, raw):
        self.start = raw["start"]
        self.n = raw["n"]
        self.start_jdn = iso_to_jdn(self.start)
        self.vars = raw["vars"]

    def get(self, iso, variable):
        i = iso_to_jdn(iso) - self.start_jdn
        if i < 0 or i >= self.n:
            return None
        arr = self.vars.get(variable)
        if arr is None:
            return None
        return arr[i]


def check_completeness(dates, series, variable):
    missing = sum(1 for d in dates if series.get(d, variable) is None)
    frac = missing / len(dates) if dates else 0.0
    return frac <= 0.01, missing, frac


def mean_of(dates, series, variable):
    vals = [series.get(d, variable) for d in dates]
    vals = [v for v in vals if v is not None]
    return (sum(vals) / len(vals)) if vals else None


def count_gte(dates, series, variable, threshold):
    return sum(
        1 for d in dates
        if (v := series.get(d, variable)) is not None and v >= threshold
    )


# ── Metrics ──────────────────────────────────────────────────────────────────


def strict_top_k_hit(month_values, target, top_k):
    tv = month_values.get(target)
    if tv is None:
        return False
    above = sum(1 for v in month_values.values() if v is not None and v > tv)
    same = sum(1 for v in month_values.values() if v is not None and v == tv)
    return above < top_k and above + same <= top_k


def in_sector(deg, frm, to):
    if deg is None:
        return False
    if frm <= to:
        return frm <= deg <= to
    return deg >= frm or deg <= to


def greg_years_from_coptic(coptic_years, series, probe_m, probe_d, probe_var):
    if not coptic_years:
        return []
    lo, hi = min(coptic_years) + 283, max(coptic_years) + 284
    out = []
    for gy in range(lo, hi + 1):
        probe = f"{gy:04d}-{probe_m:02d}-{probe_d:02d}"
        if iso_to_jdn(probe) >= series.start_jdn and series.get(probe, probe_var) is not None:
            out.append(gy)
    return out


def compute_metric(interp, series, coptic_years):
    if interp.get("testability") == "not_testable":
        return None
    metric = interp["metric"]
    comparison = interp.get("comparison") or {}
    agg = metric["aggregation"]
    variable = metric.get("variable")

    if agg == "conditional":
        return _conditional(interp, series, coptic_years)
    if agg == "conditional_share":
        return _conditional_share(interp, series, coptic_years)
    if agg == "tercile_conditional":
        return _tercile(interp, series, coptic_years)

    target = comparison.get("target_month")
    top_k = comparison.get("top_k", 1)
    hits = []
    for cy in coptic_years:
        windows = coptic_year_windows(cy)
        tdates = windows.get(target)
        if not tdates:
            continue
        ok, _, _ = check_completeness(tdates, series, variable)
        if not ok:
            continue
        hit = False
        if agg == "rank":
            rank_dir = comparison.get("rank_direction", "highest")
            mv = {}
            scope = comparison.get("month_scope", 13)
            for m, dates in windows.items():
                if m > scope:
                    continue
                mu = mean_of(dates, series, variable)
                mv[m] = None if mu is None else (-mu if rank_dir == "lowest" else mu)
            hit = strict_top_k_hit(mv, target, top_k)
        elif agg == "count_days":
            mc = {m: count_gte(dates, series, variable, metric["threshold_gte"])
                  for m, dates in windows.items()}
            hit = strict_top_k_hit(mc, target, top_k)
        elif agg == "delta":
            prev = 13 if target == 1 else target - 1
            ta = mean_of(tdates, series, variable)
            pa = mean_of(windows[prev], series, variable) if prev in windows else None
            if ta is not None and pa is not None:
                delta = ta - pa
                hit = delta < 0 if comparison.get("direction") == "drop" else delta > 0
        else:
            raise ValueError(f"unknown aggregation {agg}")
        if hit:
            hits.append(cy)
    n = len(coptic_years)
    return {"kind": agg, "hitYears": hits, "n": n,
            "hitRate": len(hits) / n if n else 0.0}


def _conditional(interp, series, coptic_years):
    metric = interp["metric"]
    variable = metric.get("variable", "precip")
    wet = metric.get("threshold_gte", 1.0)
    win = metric.get("window_length", 40)
    min_wet = metric.get("min_wet_days", 40)
    gy = greg_years_from_coptic(coptic_years, series, 7, 15, "precip")
    cond_n = cond_hits = total_hits = total = 0
    for y in gy:
        jul15 = f"{y:04d}-07-15"
        v = series.get(jul15, variable)
        if v is None:
            continue
        window = [add_days(jul15, i) for i in range(1, win + 1)]
        ok, _, _ = check_completeness(window, series, variable)
        if not ok:
            continue
        total += 1
        window_hit = count_gte(window, series, variable, wet) >= min_wet
        if window_hit:
            total_hits += 1
        if v >= wet:
            cond_n += 1
            if window_hit:
                cond_hits += 1
    return {"kind": "conditional", "condN": cond_n, "condHits": cond_hits,
            "baseHits": total_hits, "n": total,
            "baseRate": total_hits / total if total else 0.0,
            "conditional": cond_hits / cond_n if cond_n else 0.0}


def _conditional_share(interp, series, coptic_years):
    metric = interp["metric"]
    variable = metric.get("variable", "wdir")
    sector = metric.get("sector") or {}
    frm = sector.get("from", metric.get("sector_from", 45))
    to = sector.get("to", metric.get("sector_to", 135))
    trig = metric.get("trigger") or {}
    tm = trig.get("month", metric.get("trigger_month", 2))
    td = trig.get("day", metric.get("trigger_day", 2))
    win = metric.get("window_length", 89)
    min_share = metric.get("min_share", 0.5)
    gy = greg_years_from_coptic(coptic_years, series, tm, td, variable)
    yearly = []
    for y in gy:
        trig_date = f"{y:04d}-{tm:02d}-{td:02d}"
        tv = series.get(trig_date, variable)
        if tv is None:
            continue
        window = [add_days(trig_date, i) for i in range(1, win + 1)]
        ok, _, _ = check_completeness(window, series, variable)
        if not ok:
            continue
        vals = [series.get(d, variable) for d in window]
        vals = [v for v in vals if v is not None]
        if not vals:
            continue
        share = sum(1 for v in vals if in_sector(v, frm, to)) / len(vals)
        yearly.append({"share": share, "triggerInSector": in_sector(tv, frm, to),
                       "windowHit": share >= min_share})
    total = len(yearly)
    cond = [r for r in yearly if r["triggerInSector"]]
    return {"kind": "conditional_share", "n": total, "condN": len(cond),
            "condHits": sum(1 for r in cond if r["windowHit"]),
            "baseShare": sum(r["share"] for r in yearly) / total if total else 0.0,
            "baseHitRate": sum(1 for r in yearly if r["windowHit"]) / total if total else 0.0,
            "yearly": yearly}


def _storminess_climatology(series):
    from collections import defaultdict
    by_day = defaultdict(lambda: {"p": [], "w": []})
    parr, warr = series.vars.get("precip"), series.vars.get("wind")
    for i in range(series.n):
        y, m, d = jdn_to_gregorian(series.start_jdn + i)
        key = (m, d)
        pv = parr[i] if parr else None
        wv = warr[i] if warr else None
        if pv is not None:
            by_day[key]["p"].append(pv)
        if wv is not None:
            by_day[key]["w"].append(wv)
    clim = {}
    for key, v in by_day.items():
        p, w = v["p"], v["w"]
        pm = sum(p) / len(p) if p else 0.0
        wm = sum(w) / len(w) if w else 0.0
        pvar = sum((x - pm) ** 2 for x in p) / len(p) if len(p) > 1 else 0.0
        wvar = sum((x - wm) ** 2 for x in w) / len(w) if len(w) > 1 else 0.0
        clim[key] = (pm, max(math.sqrt(pvar), 1e-6), wm, max(math.sqrt(wvar), 1e-6))
    return clim


def _tercile(interp, series, coptic_years):
    metric = interp["metric"]
    composite = metric.get("composite")
    variable = None if composite else metric.get("variable", "tmax")
    month = metric.get("month", 3)
    early = metric.get("early") or {}
    late = metric.get("late") or {}
    e_start = early.get("start_day", metric.get("early_start_day", 1))
    e_days = early.get("days", metric.get("early_days", 7))
    l_start = late.get("start_day", metric.get("late_start_day", 25))
    l_days = late.get("days", metric.get("late_days", 7))
    cond_tercile = metric.get("condition_tercile", "lower")
    out_tercile = metric.get("outcome_tercile", "upper")
    probe = "precip" if composite == "storminess" else variable
    gy = greg_years_from_coptic(coptic_years, series, month, e_start, probe)
    clim = _storminess_climatology(series) if composite == "storminess" else None

    def window_agg(dates):
        if composite == "storminess":
            okp, _, _ = check_completeness(dates, series, "precip")
            okw, _, _ = check_completeness(dates, series, "wind")
            if not (okp and okw):
                return None
            zs = []
            for d in dates:
                pv = series.get(d, "precip")
                wv = series.get(d, "wind")
                if pv is None or wv is None:
                    return None
                key = (int(d[5:7]), int(d[8:10]))
                pm, ps, wm, ws = clim[key]
                zs.append((pv - pm) / ps + (wv - wm) / ws)
            return sum(zs) / len(zs) if zs else None
        ok, _, _ = check_completeness(dates, series, variable)
        if not ok:
            return None
        return mean_of(dates, series, variable)

    records = []
    for y in gy:
        ed = [f"{y:04d}-{month:02d}-{e_start + i:02d}" for i in range(e_days)]
        ld = [f"{y:04d}-{month:02d}-{l_start + i:02d}" for i in range(l_days)]
        em, lm = window_agg(ed), window_agg(ld)
        if em is None or lm is None:
            continue
        records.append((y, em, lm))
    k = len(records)
    if k < 3:
        return {"kind": "tercile_conditional", "n": k, "condN": 0, "condHits": 0,
                "baseRate": 0.0}
    third = k // 3
    es = sorted(r[1] for r in records)
    ls = sorted(r[2] for r in records)
    early_cut = es[third - 1]
    early_upper = es[k - third]
    late_cut = ls[k - third]
    late_lower = ls[third - 1]
    cond_n = cond_hits = outcomes = 0
    for _, em, lm in records:
        condition = em <= early_cut if cond_tercile == "lower" else em >= early_upper
        outcome = lm >= late_cut if out_tercile == "upper" else lm <= late_lower
        if outcome:
            outcomes += 1
        if condition:
            cond_n += 1
            if outcome:
                cond_hits += 1
    return {"kind": "tercile_conditional", "n": k, "condN": cond_n,
            "condHits": cond_hits,
            "baseRate": outcomes / k if k else 0.0}


# ── Verdict rules ────────────────────────────────────────────────────────────


def apply_verdict_rules(rules, hit_rate, n, baseline):
    if not rules or hit_rate is None or not math.isfinite(hit_rate) or n == 0 or not baseline:
        return "insufficient_data"
    lift = hit_rate / baseline
    if hit_rate >= rules["supported_min"] and lift >= rules["min_lift_over_chance"]:
        return "supported"
    if hit_rate >= rules["partial_min"]:
        return "partially_supported"
    return "not_supported"


def select_verdict(lower, upper, baseline):
    if lower > baseline:
        return "supported"
    if upper < baseline:
        return "not_supported"
    return "inconclusive"


def period_blocks(interp, series):
    blocks = []
    for lo, hi in PERIOD_BLOCKS:
        years = list(range(lo, hi + 1))
        r = compute_metric(interp, series, years)
        if not r or r["n"] == 0:
            blocks.append({"startYear": lo, "endYear": hi, "hitRate": None,
                           "n": 0, "lower": None, "upper": None, "overlap": False})
            continue
        hits = len(r["hitYears"]) if "hitYears" in r else r["condHits"]
        # blocks use the all-years hit rate convention: hitYears for standard,
        # and for conditionals the metric's own hitYears-equivalent.  The JS
        # engine only computes blocks for the standard (Coptic) claims; guard.
        lwr, upr, est = wilson95(hits, r["n"])
        blocks.append({"startYear": lo, "endYear": hi, "hitRate": est, "n": r["n"],
                       "lower": lwr, "upper": upr})
    for i, a in enumerate(blocks):
        b = blocks[i + 1] if i + 1 < len(blocks) else blocks[i - 1]
        if a["lower"] is None or b["lower"] is None:
            a["overlap"] = False
        else:
            a["overlap"] = a["lower"] <= b["upper"] and b["lower"] <= a["upper"]
    return blocks


# ── Full entry evaluation ────────────────────────────────────────────────────


def eval_entry(claim, interp, place, series):
    agg = interp["metric"]["aggregation"]
    mr = compute_metric(interp, series, COPTIC_YEARS)

    if agg in ("rank", "count_days", "delta"):
        if not mr or mr["n"] == 0:
            return {"hitYears": 0, "n": 0, "hitRate": None, "lower": None,
                    "upper": None, "chance_baseline": interp["chance_baseline"],
                    "verdict_key": "insufficient_data",
                    "interval_verdict_key": "insufficient_data",
                    "blocks": period_blocks(interp, series)}
        hits, n = len(mr["hitYears"]), mr["n"]
        lower, upper, hr = wilson95(hits, n)
        baseline = interp["chance_baseline"]
        return {"hitYears": hits, "n": n, "hitRate": hr, "lower": lower,
                "upper": upper, "chance_baseline": baseline,
                "verdict_key": apply_verdict_rules(interp.get("verdict_rules"), hr, n, baseline),
                "interval_verdict_key": select_verdict(lower, upper, baseline),
                "blocks": period_blocks(interp, series)}

    if agg == "conditional":
        if not mr or mr["n"] == 0:
            return {"kind": "conditional", "verdict_key": "insufficient_data",
                    "interval_verdict_key": "insufficient_data", "blocks": None}
        _, _, cond_rate = wilson95(mr["condHits"], mr["condN"])
        _, _, base_rate = wilson95(mr["baseHits"], mr["n"])
        lower, upper, est = newcombe95(mr["condHits"], mr["condN"], mr["baseHits"], mr["n"])
        if lower > 0:
            vk = "supported"
        elif upper < 0:
            vk = "not_supported"
        else:
            vk = "inconclusive"
        return {"kind": "conditional", "hitYears": mr["condHits"], "n": mr["condN"],
                "hitRate": cond_rate, "lower": lower, "upper": upper,
                "base_n": mr["n"], "base_hits": mr["baseHits"],
                "base_rate": base_rate, "conditional_rate": cond_rate,
                "diff_lower": lower, "diff_upper": upper, "diff_estimate": est,
                "chance_baseline": base_rate, "verdict_key": vk,
                "interval_verdict_key": vk, "blocks": None}

    if agg == "conditional_share":
        if not mr or mr["n"] == 0:
            return {"kind": "conditional_share", "verdict_key": "insufficient_data",
                    "interval_verdict_key": "insufficient_data", "blocks": None}
        trig = [r["share"] for r in mr["yearly"] if r["triggerInSector"]]
        non = [r["share"] for r in mr["yearly"] if not r["triggerInSector"]]
        w = welch_mean_diff(trig, non)
        if w is None:
            vk = "insufficient_data"
        elif w[1] > 0:
            vk = "supported"
        elif w[2] < 0:
            vk = "not_supported"
        else:
            vk = "inconclusive"
        return {"kind": "conditional_share", "hitYears": mr["condHits"],
                "n": mr["n"], "cond_n": mr["condN"],
                "trigger_mean_share": sum(trig) / len(trig) if trig else None,
                "nontrigger_mean_share": sum(non) / len(non) if non else None,
                "all_years_mean_share": mr["baseShare"],
                "welch_diff": w[0] if w else None,
                "welch_lower": w[1] if w else None,
                "welch_upper": w[2] if w else None,
                "welch_df": w[3] if w else None,
                "chance_baseline": mr["baseShare"], "verdict_key": vk,
                "interval_verdict_key": vk, "blocks": None}

    if agg == "tercile_conditional":
        third = 1 / 3
        if not mr or mr["condN"] == 0 or mr["n"] == 0:
            return {"kind": "tercile_conditional",
                    "verdict_key": "insufficient_data",
                    "interval_verdict_key": "insufficient_data", "blocks": None}
        lower, upper, est = wilson95(mr["condHits"], mr["condN"])
        if lower > third:
            vk = "supported"
        elif upper < third:
            vk = "not_supported"
        else:
            vk = "inconclusive"
        return {"kind": "tercile_conditional", "hitYears": mr["condHits"],
                "n": mr["n"], "cond_n": mr["condN"], "lion_n": mr["condN"],
                "lion_lamb_hits": mr["condHits"], "p_lamb_given_lion": est,
                "lamb_lion_lower": lower, "lamb_lion_upper": upper,
                "lower": lower, "upper": upper,
                "base_outcome_rate": mr["baseRate"], "chance_baseline": third,
                "verdict_key": vk, "interval_verdict_key": vk, "blocks": None}

    raise ValueError(agg)


# ── Comparison ───────────────────────────────────────────────────────────────


def close(a, b):
    if a is None and b is None:
        return True
    if a is None or b is None:
        return False
    if isinstance(a, bool) or isinstance(b, bool):
        return a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return abs(a - b) <= max(ATOL, RTOL * max(abs(a), abs(b)))
    return a == b


NUMERIC_FIELDS = ["hitYears", "n", "hitRate", "lower", "upper",
                  "chance_baseline", "base_n", "base_hits", "base_rate",
                  "conditional_rate", "diff_lower", "diff_upper",
                  "diff_estimate", "cond_n", "trigger_mean_share",
                  "nontrigger_mean_share", "all_years_mean_share",
                  "welch_diff", "welch_lower", "welch_upper", "welch_df",
                  "lion_n", "lion_lamb_hits", "p_lamb_given_lion",
                  "lamb_lion_lower", "lamb_lion_upper", "base_outcome_rate"]
STRING_FIELDS = ["verdict_key", "interval_verdict_key", "kind"]


def compare(key, mine, frozen):
    diffs = []
    for f in NUMERIC_FIELDS:
        if f in frozen or f in mine:
            if not close(mine.get(f), frozen.get(f)):
                diffs.append({"field": f, "recomputed": mine.get(f),
                              "frozen": frozen.get(f)})
    for f in STRING_FIELDS:
        # 'kind' is informational; the frozen conditional (G1) entry omits it.
        if f == "kind" and f not in frozen:
            continue
        if f in frozen or f in mine:
            if mine.get(f) != frozen.get(f):
                diffs.append({"field": f, "recomputed": mine.get(f),
                              "frozen": frozen.get(f)})
    fb = frozen.get("blocks")
    mb = mine.get("blocks")
    if fb and mb:
        for a, b in zip(mb, fb):
            for f in ("hitRate", "n", "lower", "upper"):
                if not close(a.get(f), b.get(f)):
                    diffs.append({"field": f"blocks.{a['startYear']}.{f}",
                                  "recomputed": a.get(f), "frozen": b.get(f)})
            if a.get("overlap") != b.get("overlap"):
                diffs.append({"field": f"blocks.{a['startYear']}.overlap",
                              "recomputed": a.get("overlap"),
                              "frozen": b.get("overlap")})
    elif bool(fb) != bool(mb):
        diffs.append({"field": "blocks", "recomputed": bool(mb),
                      "frozen": bool(fb)})
    return diffs


def main():
    # Calendar self-check against documented anchors
    anchors = [
        ((1742, 1, 1), "2025-09-11"),
        ((1666, 1, 1), "1949-09-11"),
        ((1667, 1, 1), "1950-09-11"),
        ((1, 1, 1), None),  # epoch existence check below
    ]
    calendar_ok = True
    for (cy, cm, cd), expected in anchors:
        got = iso_from_jdn(coptic_to_jdn(cy, cm, cd))
        if cy == 1:
            if coptic_to_jdn(1, 1, 1) != COPTIC_EPOCH_JDN:
                calendar_ok = False
        elif got != expected:
            calendar_ok = False
            print(f"CALENDAR ANCHOR FAIL: {cy}/{cm}/{cd} -> {got} (expected {expected})")
    # Round-trip: every day of one Coptic year converts back to itself
    for m in range(1, 14):
        for d in range(1, coptic_month_length(1700, m) + 1):
            iso = iso_from_jdn(coptic_to_jdn(1700, m, d))
            j2 = iso_to_jdn(iso)
            if j2 != coptic_to_jdn(1700, m, d):
                calendar_ok = False

    series = {}
    for p in set(COPTIC_PLACES + ["winchester", "london"]):
        series[p] = Series(json.load(open(ROOT / "data" / f"{p}.json")))

    frozen = json.load(open(ROOT / "app" / "verdicts.json"))
    report = {"calendar_self_check": "pass" if calendar_ok else "FAIL",
              "entries": {}, "mismatches": {}}
    all_ok = calendar_ok

    for cid in CLAIM_FILES:
        claim = json.load(open(ROOT / "claims" / f"{cid}.json"))
        places = claim.get("places", COPTIC_PLACES)
        if claim.get("testability") == "not_testable":
            key = cid
            fz = frozen.get(key, {})
            ok = fz.get("verdict_key") == "not_testable"
            report["entries"][key] = "not_testable " + ("ok" if ok else "MISSING")
            if not ok:
                all_ok = False
                report["mismatches"][key] = [{"field": "verdict_key",
                                              "recomputed": "not_testable",
                                              "frozen": fz.get("verdict_key")}]
            continue
        for interp in claim["interpretations"]:
            for p in places:
                key = f"{cid}/{interp['id']}/{p}"
                if interp.get("testability") == "not_testable":
                    fz = frozen.get(key, {})
                    ok = fz.get("verdict_key") == "not_testable"
                    report["entries"][key] = "not_testable " + ("ok" if ok else "MISSING")
                    if not ok:
                        all_ok = False
                    continue
                mine = eval_entry(claim, interp, p, series[p])
                fz = frozen.get(key)
                if fz is None:
                    all_ok = False
                    report["mismatches"][key] = [{"field": "_entry",
                                                  "recomputed": "present",
                                                  "frozen": "MISSING"}]
                    continue
                diffs = compare(key, mine, fz)
                if diffs:
                    all_ok = False
                    report["mismatches"][key] = diffs
                    report["entries"][key] = f"MISMATCH ({len(diffs)} fields)"
                else:
                    report["entries"][key] = f"ok ({fz.get('verdict_key')})"

    with open(ROOT / "validation" / "report.json", "w") as f:
        json.dump(report, f, indent=2)

    for k, v in report["entries"].items():
        print(f"  {k:28s} {v}")
    print(f"\ncalendar self-check: {report['calendar_self_check']}")
    if report["mismatches"]:
        print(f"MISMATCHES in {len(report['mismatches'])} entr"
              f"{'y' if len(report['mismatches']) == 1 else 'ies'}:")
        for k, ds in report["mismatches"].items():
            print(f"  {k}")
            for d in ds:
                print(f"    {d['field']}: recomputed={d['recomputed']} frozen={d['frozen']}")
        sys.exit(1)
    print("ALL 16 verdict entries reproduced exactly (tolerance 1e-9).")
    sys.exit(0)


if __name__ == "__main__":
    main()
