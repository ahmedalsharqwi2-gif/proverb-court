#!/usr/bin/env python3
"""
Sensitivity analyses and alternative-methodology checks (Phase 2.2 / 2.3).

These are SEPARATELY VERSIONED from the frozen verdicts: nothing here alters
app/verdicts.json.  Each analysis probes one declared weakness of the frozen
methodology and reports whether the conclusion is stable.

  S1. G1 (St Swithin's) disjoint-groups comparison.
      Frozen method compares wet-Jul-15 years against ALL years (the
      conditional sample overlaps the baseline).  Here we compare wet-Jul-15
      years against DRY-Jul-15 years (disjoint), Newcombe method 10.

  S2. Block-bootstrap uncertainty for the nine Coptic standard entries.
      The frozen Wilson interval assumes independent years; annual hit
      series can be autocorrelated.  Circular block bootstrap (block = 5
      years, 20,000 resamples, fixed seed 20261201) gives a dependence-
      tolerant percentile interval for the hit rate.

  S3. UK2 (lion/lamb) window-shift robustness.
      Recompute with early/late windows shifted by -2..+2 days; report how
      often the verdict class changes.

  S4. St Swithin's LITERAL interpretation (Phase 2.3).
      Literal reading: rain on Jul 15 is followed by rain on EACH of the
      next 40 days.  Report the literal hit rate vs the frozen relaxed
      operational test (>=20 of 40).

Output: validation/sensitivity.json + console table.  Exit 0 always.
"""

import json
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from validate import (Series, compute_metric, wilson95, newcombe95,
                      check_completeness, count_gte, add_days,
                      greg_years_from_coptic, COPTIC_YEARS, COPTIC_PLACES,
                      ROOT)

SEED = 20261201
BOOT_REPS = 20000
BLOCK = 5


def s1_g1_disjoint(series):
    gy = greg_years_from_coptic(COPTIC_YEARS, series, 7, 15, "precip")
    wet_hits = wet_n = dry_hits = dry_n = 0
    for y in gy:
        jul15 = f"{y:04d}-07-15"
        v = series.get(jul15, "precip")
        if v is None:
            continue
        window = [add_days(jul15, i) for i in range(1, 41)]
        ok, _, _ = check_completeness(window, series, "precip")
        if not ok:
            continue
        hit = count_gte(window, series, "precip", 1.0) >= 20
        if v >= 1.0:
            wet_n += 1
            wet_hits += hit
        else:
            dry_n += 1
            dry_hits += hit
    lower, upper, est = newcombe95(wet_hits, wet_n, dry_hits, dry_n)
    return {
        "wet_jul15": {"n": wet_n, "hits": wet_hits,
                      "rate": wet_hits / wet_n if wet_n else None},
        "dry_jul15": {"n": dry_n, "hits": dry_hits,
                      "rate": dry_hits / dry_n if dry_n else None},
        "diff_newcombe95": {"lower": lower, "upper": upper, "estimate": est},
        "reading": ("supported" if lower > 0 else
                    "not_supported" if upper < 0 else "inconclusive"),
    }


def s4_g1_literal(series):
    gy = greg_years_from_coptic(COPTIC_YEARS, series, 7, 15, "precip")
    wet_n = lit_hits = relaxed_hits = 0
    base_lit = base_relaxed = base_n = 0
    for y in gy:
        jul15 = f"{y:04d}-07-15"
        v = series.get(jul15, "precip")
        if v is None:
            continue
        window = [add_days(jul15, i) for i in range(1, 41)]
        ok, _, _ = check_completeness(window, series, "precip")
        if not ok:
            continue
        wet_days = count_gte(window, series, "precip", 1.0)
        base_n += 1
        base_lit += wet_days == 40
        base_relaxed += wet_days >= 20
        if v >= 1.0:
            wet_n += 1
            lit_hits += wet_days == 40
            relaxed_hits += wet_days >= 20
    return {
        "literal_test": "Jul 15 wet -> ALL of the next 40 days wet",
        "relaxed_test": "Jul 15 wet -> >= 20 of the next 40 days wet (frozen)",
        "conditional": {
            "n_wet_jul15": wet_n,
            "literal_hits": lit_hits,
            "relaxed_hits": relaxed_hits,
        },
        "unconditional": {
            "n": base_n,
            "literal_hits": base_lit,
            "relaxed_hits": base_relaxed,
        },
    }


def s2_block_bootstrap(claims, series_by_place):
    rng = random.Random(SEED)
    out = {}
    for cid in ("C1", "C2", "C3"):
        claim = claims[cid]
        for interp in claim["interpretations"]:
            for place in COPTIC_PLACES:
                mr = compute_metric(interp, series_by_place[place], COPTIC_YEARS)
                hit_set = set(mr["hitYears"])
                hits = [1 if y in hit_set else 0 for y in COPTIC_YEARS]
                n = len(hits)
                rates = []
                for _ in range(BOOT_REPS):
                    total = 0
                    pos = rng.randrange(n)
                    for _i in range(n):
                        total += hits[pos]
                        # advance with probability 1/BLOCK, else new block
                        if rng.random() < 1.0 / BLOCK:
                            pos = rng.randrange(n)
                        else:
                            pos = (pos + 1) % n
                    rates.append(total / n)
                rates.sort()
                lo = rates[int(0.025 * BOOT_REPS)]
                hi = rates[int(0.975 * BOOT_REPS) - 1]
                wl, wu, est = wilson95(sum(hits), n)
                out[f"{cid}/{interp['id']}/{place}"] = {
                    "hit_rate": est,
                    "wilson95": [wl, wu],
                    "block_boot95": [lo, hi],
                    "width_wilson": wu - wl,
                    "width_boot": hi - lo,
                }
    return out


def s3_uk2_window_shift(claim, series):
    # Shifts can push the early window across the March 1 boundary, so build
    # windows with true date arithmetic and run the tercile logic inline
    # (same definitions as validate._tercile, storminess composite).
    from validate import _storminess_climatology, greg_years_from_coptic
    interp = claim["interpretations"][0]
    clim = _storminess_climatology(series)
    gy = greg_years_from_coptic(COPTIC_YEARS, series, 3, 1, "precip")

    def z_of(d):
        pv, wv = series.get(d, "precip"), series.get(d, "wind")
        if pv is None or wv is None:
            return None
        pm, ps, wm, ws = clim[(int(d[5:7]), int(d[8:10]))]
        return (pv - pm) / ps + (wv - wm) / ws

    def window_mean(start_iso, days):
        vals = [z_of(add_days(start_iso, i)) for i in range(days)]
        return None if any(v is None for v in vals) else sum(vals) / len(vals)

    results = {}
    for shift in (-2, -1, 0, 1, 2):
        records = []
        for y in gy:
            em = window_mean(add_days(f"{y:04d}-03-01", shift), 7)
            lm = window_mean(add_days(f"{y:04d}-03-25", shift), 7)
            if em is None or lm is None:
                continue
            records.append((em, lm))
        k = len(records)
        third = k // 3
        es = sorted(r[0] for r in records)
        ls = sorted(r[1] for r in records)
        early_cut, late_cut = es[k - third], ls[third - 1]
        cond_n = cond_hits = 0
        for em, lm in records:
            if em >= early_cut:  # condition_tercile = 'upper' (stormy = lion)
                cond_n += 1
                if lm <= late_cut:  # outcome_tercile = 'lower' (calm = lamb)
                    cond_hits += 1
        lower, upper, est = wilson95(cond_hits, cond_n)
        vk = ("supported" if lower > 1 / 3 else
              "not_supported" if upper < 1 / 3 else "inconclusive")
        results[f"shift_{shift:+d}"] = {
            "cond_n": cond_n, "cond_hits": cond_hits,
            "p_lamb_given_lion": est, "wilson95": [lower, upper],
            "verdict_class": vk,
        }
    return results


def main():
    series = {p: Series(json.load(open(ROOT / "data" / f"{p}.json")))
              for p in ["winchester", "london"] + COPTIC_PLACES}
    claims = {cid: json.load(open(ROOT / "claims" / f"{cid}.json"))
              for cid in ("C1", "C2", "C3", "G1", "UK2")}

    report = {"seed": SEED, "boot_reps": BOOT_REPS, "block_years": BLOCK}
    print("S1  G1 disjoint wet-vs-dry comparison ...")
    report["S1_g1_disjoint"] = s1_g1_disjoint(series["winchester"])
    print("S4  G1 literal (40/40) vs relaxed (>=20/40) ...")
    report["S4_g1_literal"] = s4_g1_literal(series["winchester"])
    print("S2  block bootstrap, 9 Coptic entries (20,000 reps) ...")
    report["S2_block_bootstrap"] = s2_block_bootstrap(claims, series)
    print("S3  UK2 window-shift robustness ...")
    report["S3_uk2_window_shift"] = s3_uk2_window_shift(claims["UK2"], series["london"])

    with open(ROOT / "validation" / "sensitivity.json", "w") as f:
        json.dump(report, f, indent=2)

    s1 = report["S1_g1_disjoint"]
    print(f"\nS1 G1 disjoint: wet {s1['wet_jul15']['hits']}/{s1['wet_jul15']['n']} "
          f"vs dry {s1['dry_jul15']['hits']}/{s1['dry_jul15']['n']}  "
          f"diff CI [{s1['diff_newcombe95']['lower']:.3f}, "
          f"{s1['diff_newcombe95']['upper']:.3f}] -> {s1['reading']}")
    s4 = report["S4_g1_literal"]
    print(f"S4 G1 literal: conditional {s4['conditional']['literal_hits']}/"
          f"{s4['conditional']['n_wet_jul15']} literal hits "
          f"(relaxed {s4['conditional']['relaxed_hits']}); "
          f"unconditional literal {s4['unconditional']['literal_hits']}/"
          f"{s4['unconditional']['n']}")
    print("\nS2 block bootstrap vs Wilson (widths):")
    for k, v in report["S2_block_bootstrap"].items():
        print(f"  {k:28s} rate {v['hit_rate']:.3f}  "
              f"Wilson [{v['wilson95'][0]:.3f},{v['wilson95'][1]:.3f}]  "
              f"boot [{v['block_boot95'][0]:.3f},{v['block_boot95'][1]:.3f}]")
    print("\nS3 UK2 window shifts:")
    for k, v in report["S3_uk2_window_shift"].items():
        print(f"  {k}: p={v['p_lamb_given_lion']:.3f} "
              f"CI [{v['wilson95'][0]:.3f},{v['wilson95'][1]:.3f}] "
              f"{v['verdict_class']}")


if __name__ == "__main__":
    main()
