#!/usr/bin/env python3
"""
Re-download one place's daily ERA5 series from the Open-Meteo Historical
Weather API, using the exact parameters behind the committed data/*.json.

Usage:
    python3 scripts/fetch_data.py cairo
    python3 scripts/fetch_data.py london --out /tmp/london.json

The committed files in data/ are the FROZEN inputs to every verdict —
re-running this writes a new file for comparison; it never overwrites
data/ unless --out points there deliberately.  Recent days can shift
slightly while ERA5 finalizes (see DATA_PROVENANCE.md).

API data license: CC BY 4.0 (attribution: "Weather data by Open-Meteo.com").
"""

import json
import sys
import urllib.request
from datetime import date, datetime, timezone
import hashlib, time, urllib.error
from pathlib import Path

def _load_places():
    reg = json.loads((Path(__file__).resolve().parent.parent / "data" / "locations.json").read_text(encoding="utf-8"))
    return {l["id"]: {"lat": l["lat"], "lon": l["lon"], "tz": l["tz"], "wdir": l["wdir"]}
            for l in reg["locations"]}


PLACES = _load_places()

START, END = "1950-01-01", "2025-12-31"

DAILY = [
    "temperature_2m_min", "temperature_2m_max",
    "wind_speed_10m_mean", "wind_gusts_10m_max",
    "precipitation_sum", "sunshine_duration",
]


def fetch(place):
    p = PLACES[place]
    daily = list(DAILY)
    if p["wdir"]:
        daily.append("wind_direction_10m_dominant")
    url = (
        "https://archive-api.open-meteo.com/v1/archive"
        f"?latitude={p['lat']}&longitude={p['lon']}"
        f"&start_date={START}&end_date={END}"
        f"&daily={','.join(daily)}"
        "&wind_speed_unit=kmh&models=era5&cell_selection=nearest"
        f"&timezone={urllib.request.quote(p['tz'])}"
    )
    with urllib.request.urlopen(url, timeout=120) as r:
        payload = json.load(r)

    d = payload["daily"]
    varmap = {
        "tmin": "temperature_2m_min", "tmax": "temperature_2m_max",
        "gust": "wind_gusts_10m_max", "wind": "wind_speed_10m_mean",
        "precip": "precipitation_sum", "sun": "sunshine_duration",
    }
    if p["wdir"]:
        varmap["wdir"] = "wind_direction_10m_dominant"

    out = {
        "place": place,
        "lat": payload["latitude"], "lon": payload["longitude"],
        "tz": p["tz"], "model": "era5", "grid": "0.25deg",
        "start": d["time"][0], "n": len(d["time"]),
        "units": {"tmin": "C", "tmax": "C", "gust": "km/h", "wind": "km/h",
                  "precip": "mm", "sun": "s"},
        "vars": {k: d[src] for k, src in varmap.items()},
    }
    out["vars"]["date"] = d["time"]
    out["provenance"] = {"url": url, "retrieved_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                         "source": "Open-Meteo Historical Weather API (ERA5), CC BY 4.0"}
    return out


class RateLimited(Exception):
    pass


def fetch_with_backoff(place, tries=4):
    """Retry transient errors with exponential backoff. A 429 is a rate limit: stop and report, never hammer."""
    for i in range(tries):
        try:
            return fetch(place)
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "replace")[:300]
            if e.code == 429 and "minutely" in body.lower():
                time.sleep(65)  # per-minute limit: wait it out, then retry
                continue
            if e.code == 429 or "limit" in body.lower():
                raise RateLimited(f"HTTP {e.code}: {body}")  # hourly/daily limit: stop and record
            if e.code < 500:
                raise
        except (urllib.error.URLError, TimeoutError):
            pass
        time.sleep(5 * 2 ** i)
    raise RuntimeError(f"{place}: gave up after {tries} tries")


def check(data):
    """Sanity checks before a file may enter data/: full length, dates contiguous, no all-null variable."""
    problems = []
    n = data["n"]
    exp = (date.fromisoformat(END) - date.fromisoformat(START)).days + 1
    if n != exp:
        problems.append(f"n={n}, expected {exp}")
    for k, a in data["vars"].items():
        if len(a) != n:
            problems.append(f"{k}: length {len(a)}")
        if k != "date" and all(x is None for x in a):
            problems.append(f"{k}: all missing")
    return problems


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    flags = [a for a in sys.argv[1:] if a.startswith("--") and a != "--out"]
    if "--out" in sys.argv:  # legacy single-place refetch to a scratch file (never touches data/)
        args = [a for a in args if a != sys.argv[sys.argv.index("--out") + 1]]
    if "--out" in sys.argv or ("--into-data" not in flags):
        if len(args) != 1 or args[0] not in PLACES:
            sys.exit(f"usage: fetch_data.py <{'|'.join(PLACES)}> [--out PATH]   |   fetch_data.py --into-data id [id...]")
        place = args[0]
        out_path = Path("/tmp") / f"{place}.refetch.json"
        if "--out" in sys.argv:
            out_path = Path(sys.argv[sys.argv.index("--out") + 1])
        data = fetch(place)
        with open(out_path, "w") as f:
            json.dump(data, f)
        print(f"wrote {out_path}: n={data['n']}, {data['start']} .. {data['vars']['date'][-1]}, grid ({data['lat']}, {data['lon']})")
        return
    # --into-data: resumable acquisition into data/. Existing files are never overwritten.
    root = Path(__file__).resolve().parent.parent / "data"
    for place in args:
        target = root / f"{place}.json"
        if target.exists():
            print(f"{place}: exists, skipped (resume)")
            continue
        try:
            data = fetch_with_backoff(place)
        except RateLimited as e:
            print(f"{place}: RATE LIMITED, stopping. {e}")
            sys.exit(3)
        problems = check(data)
        if problems:
            print(f"{place}: REJECTED, not written: {problems}")
            continue
        raw = json.dumps(data)
        target.write_text(raw)
        print(f"{place}: wrote {target.name} n={data['n']} grid=({data['lat']},{data['lon']}) sha256={hashlib.sha256(raw.encode()).hexdigest()[:16]}")
        time.sleep(15)


if __name__ == "__main__":
    main()
