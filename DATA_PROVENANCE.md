# Data Provenance & Licensing

**Date:** 2026-12-01

## Source

All weather data is **ERA5 reanalysis** served by the **Open-Meteo
Historical Weather API** (`archive-api.open-meteo.com/v1/archive`).

- Model: ERA5 (Copernicus Climate Change Service, C3S), 0.25° grid
  (~25 km) — **reanalysis, not direct weather-station measurements**.
- Coverage per file: 1950-01-01 → 2025-12-31, daily, 27,759 values per
  variable.
- The 75 complete Coptic years 1667–1741 A.M. map onto Gregorian
  1950–2025; the app always distinguishes "76 dataset years" from
  "75 complete Coptic years".

| File | Place | Lat | Lon | Timezone | Variables |
|---|---|---|---|---|---|
| data/cairo.json | Cairo | 30.00 | 31.25 | Africa/Cairo | tmin, tmax, gust, wind, precip, sun |
| data/alexandria.json | Alexandria | 31.00 | 30.00 | Africa/Cairo | same |
| data/aswan.json | Aswan | 24.00 | 33.00 | Africa/Cairo | same |
| data/winchester.json | Winchester | 51.00 | −1.25 | Europe/London | same |
| data/london.json | London | 51.50 | −0.25 | UTC | same + wdir |

Units: temperatures °C; wind/gust km/h (daily max gust, daily mean wind);
precipitation mm/day; wind direction degrees; sunshine hours (London's
`sun` is seconds — that variable is unused in every verdict).

## Reproducing the pulls

`scripts/fetch_data.py` re-downloads any place with the documented API
parameters (daily `temperature_2m_min`, `temperature_2m_max`,
`wind_speed_10m_mean`, `wind_gusts_10m_max`, `precipitation_sum`,
`wind_direction_10m_dominant` where present, `sunshine_duration`;
`wind_speed_unit=kmh`, model `era5`, cell selection `nearest`).

**Known provenance gap (documented, disclosed 2026-12-01):** a refetch of
Aswan reproduced `gust` and `precip` exactly (27,759/27,759 identical
values) but `tmin`/`tmax` came back ~0.77 °C lower on every day and the
mean wind differed systematically. The original pull therefore used a
slightly different configuration (likely a different wind aggregation
and/or model/elevation variant) that could not be reconstructed from the
files alone, and the API rate limit stopped further probing on the same
day. Consequences, honestly stated: the committed files are the frozen
source of truth for every verdict; the exact original pull parameters are
not fully recoverable; the independent validator and the test suite pin
the frozen files, so any future regenerated dataset would be a new,
separately versioned dataset — never a silent swap.

What depends on the non-reproducible Aswan series: only the C2-b verdict at
Aswan (2/75, not_supported) uses the mean-wind input that could not be
re-derived; the verdict was computed from the frozen data. C2-a (gust) and the
precipitation series reproduce exactly; C1 and C3 (tmin) reproduce
within 0.1 C only when elevation 95 m is passed.

## Licensing (verified 2026-12-01 against open-meteo.com/en/license)

- Open-Meteo API data: **CC BY 4.0**. Obligations: appropriate credit,
  link to the license, changes indicated; a link next to where the data is
  displayed.
- Upstream ERA5: the Copernicus catalogue entry lists CC-BY-4.0 (DOI 10.24381/cds.adbb2d47; checked 2026-12-03 at cds.climate.copernicus.eu). Open-Meteo's Historical Weather API page describes its data as ERA5 at 0.25 degrees, and the project used model `era5` at a 0.25 degree grid (`data/*.json`: grid 0.25deg). That matches the Copernicus product "ERA5 hourly data on single levels from 1940 to present" (DOI 10.24381/cds.adbb2d47) by model name and resolution. Open-Meteo's page does not name the exact CDS product and applies its own processing, so the match is by description, not confirmed by Open-Meteo. Suggested credit: Hersbach et al. 2023, "ERA5 hourly data on single levels from 1940 to present", Copernicus Climate Change Service (C3S) Climate Data Store.
- Modification notice: the stored files are daily series retrieved through Open-Meteo; the app computes percentiles, confidence intervals and verdicts from them. Those results are derived, not original ERA5 or Open-Meteo output.

## Two separate things (added 2026-12-03)

1. **The data licence** (CC BY 4.0, above) covers reuse of the data with attribution.
2. **The API terms of use** (https://open-meteo.com/en/terms) are a separate matter: they state the free API may only be used for non-commercial purposes and list "commercial products or promotional activities" as commercial. They do not mention contests or prizes.
   The data was retrieved from the free API without a key. The retrieval dates, 2026-11-30 to 2026-12-01, are **inferred from git history** (the dates the files were first committed); they are not confirmed retrieval timestamps, and none was stored. The app never calls the API at runtime. Whether that retrieval is covered is **undecided**; written confirmation has been requested from Open-Meteo (see IP_AND_LICENSE_AUDIT.md). The CC BY data licence is not assumed to cure any service-terms question.
- Data attribution: the site footer on every page links "Open-Meteo" to
  open-meteo.com and "CC BY 4.0" to the license deed, in both English and
  Arabic; the README carries the same attribution.
- Recommended citation (from Open-Meteo): Zippenfenig, P. (2023).
  Open-Meteo.com Weather API. Zenodo. https://doi.org/10.5281/ZENODO.7970649

## Attribution line (approved by Ahmed, 2026-12-03 21:47)

Weather data: ERA5 reanalysis (ECMWF/Copernicus Climate Change Service), accessed via the Open-Meteo Historical Weather API.

Shown in the app footer (EN and AR), README and the Devpost text, with links to the Open-Meteo API page, the CC BY 4.0 deed, the ERA5 dataset DOI and the Copernicus licence. Added per the Copernicus licence (rev. 12, clause 5.1.2 and 5.1.3): Contains modified Copernicus Climate Change Service information 2026. Neither the European Commission nor ECMWF is responsible for any use that may be made of the Copernicus information or data it contains.

Open-Meteo free-tier terms (https://open-meteo.com/en/terms): free API is for non-commercial use only (no ads, no subscriptions; "commercial products or promotional activities" count as commercial). The project is free, MIT, no ads. Whether a cash-prize contest entry counts is not stated in the terms; written confirmation was requested from info@open-meteo.com on 2026-12-03. On 2026-12-04 Open-Meteo's maintainer replied in the public discussion https://github.com/open-meteo/open-meteo/discussions/2391 that this is non-commercial use and the free API can be used. The reply did not mention the contest prize explicitly, and no commercial permission is claimed. The app reads saved files and makes no live API calls.

## Geographic limitations (stated in-app)

ERA5 grid cells are ~25 km: values represent grid-cell averages, not a
point station. Alexandria's cell includes marine influence; Aswan's
precipitation is near zero year-round, which the C2 verdicts reflect.

## Checksums and manifest (added 2026-12-01)

`data/MANIFEST.json` (written by `scripts/make_manifest.py`) lists the SHA-256, size, metadata and missing-value counts of every frozen data file. `tests/phase1_integrity.test.js` fails if any data file changes. All 13 files in the manifest (the five places in the table above plus Tanta, Paris, Tokyo, New Delhi, New York, Sydney, Casablanca and Cape Town) have 27,759 daily values per variable and zero missing values (re-checked in `docs/AUDIT_V2.md`). The eight later files use the same source and grid; their pull parameters are recorded in `data/locations.json` and `scripts/fetch_data.py`, not in the table above. The manifest identifies what the verdicts were computed from. It does not close the Aswan refetch gap above: the original pull parameters are still not fully recoverable.

## Aswan re-derivation findings (added 2026-12-01)

Aswan (24.00N 33.00E, models=era5): frozen files are canonical. 2026-12-01 re-derivation findings: temperature (tmin/tmax) reproduces within 0.1°C of frozen values when elevation=95 is passed to Open-Meteo (the current default DEM resolves to ~220m for this cell; the ~0.8°C offset is consistent with the lapse rate). Gusts and precipitation are bit-identical with models=era5. Daily mean wind is NOT reproducible: frozen values are systematically higher than any current retrieval (no constant offset or ratio), consistent with an upstream provider-side data revision. Frozen values remain the canonical dataset; any future replacement must be separately versioned, never silently swapped.

## Plain statement of the Aswan limitation (added 2026-12-02, audit v2)

The Aswan daily mean wind series (`data/aswan.json`, variable `wind`) cannot be re-downloaded with the same values. It is used by exactly one published result: the Amshir mean-wind interpretation (C2-b) at Aswan, 2/75 years, not supported. The app shows this limitation next to that result (Evidence Explorer) and under the verdict table on the home page.

What this does and does not change:

- Rankings are unchanged by a constant added to, or a constant factor applied to, every day. The refetch differences for `tmin`/`tmax` (about 0.77 C, near-constant) therefore cannot change any C1 or C3 verdict at Aswan. That is an argument from the ranking rule; the refetch itself was not repeated in audit v2 (no network access to the provider was used).
- The mean-wind difference is not a constant offset or ratio, so no bound on the C2-b Aswan result can be given. The result is published as computed from the frozen file and should be read as unverified against the provider.
- Gust (C2-a) and precipitation at Aswan reproduced exactly in the earlier refetch, so those results do not carry this limitation.
