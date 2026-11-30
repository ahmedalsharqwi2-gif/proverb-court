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
from datetime import date
from pathlib import Path

PLACES = {
    "cairo":      {"lat": 30.00, "lon": 31.25, "tz": "Africa/Cairo", "wdir": False},
    "alexandria": {"lat": 31.00, "lon": 30.00, "tz": "Africa/Cairo", "wdir": False},
    "aswan":      {"lat": 24.00, "lon": 33.00, "tz": "Africa/Cairo", "wdir": False},
    "winchester": {"lat": 51.00, "lon": -1.25, "tz": "Europe/London", "wdir": False},
    "london":     {"lat": 51.50, "lon": -0.25, "tz": "UTC",          "wdir": True},
}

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
    return out


def main():
    if len(sys.argv) < 2 or sys.argv[1] not in PLACES:
        sys.exit(f"usage: fetch_data.py [{'|'.join(PLACES)}] [--out PATH]")
    place = sys.argv[1]
    out_path = Path("/tmp") / f"{place}.refetch.json"
    if "--out" in sys.argv:
        out_path = Path(sys.argv[sys.argv.index("--out") + 1])
    data = fetch(place)
    with open(out_path, "w") as f:
        json.dump(data, f)
    print(f"wrote {out_path}: n={data['n']}, {data['start']} .. "
          f"{data['vars']['date'][-1]}, grid ({data['lat']}, {data['lon']})")


if __name__ == "__main__":
    main()
