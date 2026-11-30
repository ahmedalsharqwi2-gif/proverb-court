#!/usr/bin/env python3
"""Generate tests/fixtures/coptic_fixture.json.

Uses JDN-based Coptic calendar arithmetic with epoch JDN = 1825030
(= Julian 284-08-29; Rata Die 103605 = R&D epoch 1721425 + 103605).

The Coptic leap rule: year y is leap iff y % 4 == 3.

Covers 1950-01-01 .. 2025-12-31  (27,759 rows).

Confirmed anchors:
  Coptic 1742/1/1 = Gregorian 2025-09-11
  Coptic 1666/1/1 = Gregorian 1949-09-11
  Coptic 1666/4/23 = Gregorian 1950-01-01   (not /5/17 as T4 states; T4 has an error)
"""
import json
from pathlib import Path

COPTIC_EPOCH_JDN = 1825030  # Julian Day Number of Coptic 1/1/1 = Julian 284-08-29

def jdn_gregorian(y, m, d):
    a = (14 - m) // 12
    yy = y + 4800 - a
    mm = m + 12 * a - 3
    return d + (153 * mm + 2) // 5 + 365 * yy + yy // 4 - yy // 100 + yy // 400 - 32045

def to_coptic(jdn):
    elapsed = jdn - COPTIC_EPOCH_JDN
    cycles, rem = divmod(elapsed, 1461)
    cy = cycles * 4 + 1
    while True:
        ylen = 366 if cy % 4 == 3 else 365
        if rem < ylen:
            break
        rem -= ylen
        cy += 1
    cm = rem // 30 + 1
    cd = rem - 30 * (cm - 1) + 1
    return cy, cm, cd

def main():
    rows = []
    # iterate over Gregorian dates 1950-01-01 .. 2025-12-31
    jdn_start = jdn_gregorian(1950, 1, 1)
    jdn_end   = jdn_gregorian(2025, 12, 31)
    # Precompute ISO string from JDN (simple day-tick starting from known anchor)
    from datetime import date, timedelta
    g = date(1950, 1, 1)
    for jdn in range(jdn_start, jdn_end + 1):
        cy, cm, cd = to_coptic(jdn)
        rows.append([g.isoformat(), cy, cm, cd])
        g += timedelta(days=1)
    out = Path(__file__).resolve().parents[1] / "tests" / "fixtures" / "coptic_fixture.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(rows))
    print(f"{len(rows)} rows written to {out}")
    # Sanity checks
    assert len(rows) == 27759, len(rows)
    assert rows[0] == ["1950-01-01", 1666, 4, 23], f"got {rows[0]}"
    idx_anchor = jdn_gregorian(2025, 9, 11) - jdn_start
    assert rows[idx_anchor] == ["2025-09-11", 1742, 1, 1], f"got {rows[idx_anchor]}"
    print("All sanity checks passed.")

if __name__ == "__main__":
    main()
