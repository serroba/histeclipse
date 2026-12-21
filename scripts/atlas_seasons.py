"""Build on-demand regional summaries with data-pipeline/.venv/bin/python scripts/atlas_seasons.py.

Use the installed local pipeline package (uv sync --locked in data-pipeline).
The Atlas provides one member per model and experiment. Always pair model AND run.
"""

import csv
import hashlib
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from atlas_regions import CACHE, COMMIT, HEADER, OUTPUT, RAW, regions, write
from histeclipse_pipeline.seasonal_changes import BASELINE, PERIODS, SEASONS, changes

MANIFEST = "41409417dfcec12503dc98f92e3c8535f67844bb0336be9003c1b67e65447b2f"
CONTENT = "74db20b2f4b963e2f0053b9f68712cb022fb368902633fb1de770cf9e5916c12"
PATHS = {
    "ssp126": "SSP1-2.6",
    "ssp245": "SSP2-4.5",
    "ssp370": "SSP3-7.0",
    "ssp585": "SSP5-8.5",
}
SOURCE = "datasets-aggregated-regionally/data/CMIP6/"


def fetch(path: str) -> None:
    local = CACHE / path.removeprefix(SOURCE)
    if not local.exists():
        with urllib.request.urlopen(RAW + path, timeout=90) as response:
            data = response.read()
        local.parent.mkdir(parents=True, exist_ok=True)
        local.write_bytes(data)


def inputs() -> list[str]:
    CACHE.mkdir(parents=True, exist_ok=True)
    tree = CACHE / "tree.json"
    if not tree.exists():
        url = f"https://api.github.com/repos/IPCC-WG1/Atlas/git/trees/{COMMIT}?recursive=1"
        with urllib.request.urlopen(url, timeout=60) as response:
            tree.write_bytes(response.read())
    manifest = {
        item["path"]: item["sha"]
        for item in json.loads(tree.read_bytes())["tree"]
        if item["path"].endswith(".csv")
        and any(f"/CMIP6_{var}_landsea/" in item["path"] for var in ("tas", "pr"))
    }
    if (
        hashlib.sha256(json.dumps(manifest, sort_keys=True).encode()).hexdigest()
        != MANIFEST
    ):
        raise ValueError("Atlas file list does not match the selected release")
    with ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(fetch, manifest))
    files = sorted(path.removeprefix(SOURCE) for path in manifest)
    digest = hashlib.sha256()
    for name in files:
        digest.update(name.encode() + b"\0" + (CACHE / name).read_bytes())
    if digest.hexdigest() != CONTENT:
        raise ValueError("Atlas monthly CSV content changed or is incomplete")
    return files


def members(files: list[str], variable: str, ids: list[str]) -> dict:
    """Read the land-and-sea fields without substituting a land or ocean mask."""
    runs = {}
    for name in files:
        if not name.startswith(f"CMIP6_{variable}_landsea/"):
            continue
        _, model, experiment, run = (CACHE / name).stem.split("_")
        lines = (CACHE / name).read_text(encoding="utf-8").splitlines()
        required = {
            "#Area: land and sea",
            "#Time_frequency: month",
            "#Regions: IPCC-WGI-reference-regions-v4",
            f"#Experiment: {experiment}",
            f"#Model: {model}_{run}",
            f"#Variable: {variable}",
            "#Units: degC" if variable == "tas" else "#Units: mm/day",
        }
        if not required.issubset(lines):
            raise ValueError(f"Unexpected units, member or mask in {name}")
        rows = csv.reader(line for line in lines if not line.startswith("#"))
        columns = next(rows)
        if columns != ["date", *ids, "world"]:
            raise ValueError(f"Unexpected region order in {name}")
        series = {}
        for date, *values in rows:
            year, month = map(int, date.split("-"))
            if year < BASELINE:
                continue
            if (year, month) in series or len(values) != len(ids) + 1:
                raise ValueError(f"Invalid row at {date} in {name}")
            series[year, month] = list(map(float, values[:-1]))
        runs.setdefault(experiment, {})[(model, run)] = series
    return runs


def summarize(files: list[str], ids: list[str], variable: str) -> dict:
    monthly = members(files, variable, ids)
    field = "temperature" if variable == "tas" else "precipitation"
    result = {}
    for i, code in enumerate(ids):
        data = {
            exp: {
                member: {date: values[i] for date, values in series.items()}
                for member, series in runs.items()
            }
            for exp, runs in monthly.items()
        }
        rows = result[code] = []
        for exp in PATHS:
            for start in PERIODS:
                for season in SEASONS:
                    stats = changes(data["historical"], data[exp], start, season, field)
                    rows.append(
                        None
                        if stats is None
                        else [
                            round(stats.median, 1),
                            round(stats.p10, 1),
                            round(stats.p90, 1),
                            stats.rising,
                            stats.falling,
                            stats.models,
                        ]
                    )
    return result


def main() -> None:
    files = inputs()
    ids = [area["id"] for area in regions()]
    temperatures = summarize(files, ids, "tas")
    rain = summarize(files, ids, "pr")
    keys = [
        (scenario, start, season.replace("-", "–"))
        for scenario in PATHS.values()
        for start in PERIODS
        for season in SEASONS
    ]
    for code in ids:
        rows = [
            {
                "scenario": scenario,
                "start": start,
                "season": season,
                "temperature": temperatures[code][i],
                "precipitation": rain[code][i],
            }
            for i, (scenario, start, season) in enumerate(keys)
        ]
        write(
            OUTPUT / "series" / f"{code}.json",
            {
                **HEADER,
                "region": code,
                "credit": HEADER["credit"]
                + " Thanks to WCRP, WGCM, CMIP6 modelling groups, ESGF and their funders.",
                "changes": (
                    "Site calculation from land and sea regional means. Paired complete runs only. "
                    "20 years of each named month, weighted using a 365-day year. "
                    "Temperature mean and precipitation total changes. Median, P10 and P90 to "
                    "one decimal, then counts increasing, decreasing and total before rounding."
                ),
                "baseline": "1995–2014",
                "units": {"temperature": "°C", "precipitation": "mm"},
                "rows": rows,
            },
        )


if __name__ == "__main__":
    main()
