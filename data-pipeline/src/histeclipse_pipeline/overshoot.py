"""Too warm, then back: warming and the sea on two paths to 2300 (#2061).

One path warms well past 2 °C, then takes CO₂ back out of the air; the other stays lower. From
about 2150 they are equally warm, but the sea still stands higher on the first. The file holds
both every five years from 2010 to 2300:

- **Warming**, from the 600 runs of the climate model MAGICC 7.5.3 made for the Sea Level Emulator
  Intercomparison Project (Möller and Nauels 2026): the median and the 5-95% range, above
  1850-1900.
- **The sea's rise** since 1995-2014, from the project's ten models that reach 2300, all driven by
  those same temperatures (Nauels et al. 2026): the mean of their medians, from the lowest of their
  17th percentiles to the highest of their 83rd. That is how the project's paper combines them.
- **How much higher the sea is** on the path that goes too far: the smallest and the largest
  difference of any model's medians. It is given twice, as the models are driven by MAGICC's
  temperatures and by those of their own climate models, as the choice changes the answer.
- **CO₂ in the air**, from RCMIP's inputs.

Some models give a year in ten. Each model's gaps are filled along straight lines before the
models are averaged, so a year never rests on the few that happen to have it.

The paper is still in review. These models were made and tested on a warming world, and only one
pair of paths was run, so what they say of a cooling one is a first estimate.
"""

import csv
import io
import json
import zipfile
from dataclasses import dataclass
from typing import TYPE_CHECKING, cast

import numpy as np

from histeclipse_pipeline.earth_tiles import cached
from histeclipse_pipeline.header import header
from histeclipse_pipeline.ssp_pathways import (
    CONCENTRATION_CREDIT,
    CONCENTRATION_VARIABLE,
    RCMIP_CONCENTRATIONS,
    Download,
    rcmip_rows,
)

if TYPE_CHECKING:
    from collections.abc import Callable, Iterable, Mapping
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

FIRST = 2010
LAST = 2300
STEP = 5
YEARS = range(FIRST, LAST + 1, STEP)
#: The years a warming is measured from.
BEFORE = range(1850, 1901)

SEA = Download(
    "https://zenodo.org/records/25384416/files/SLEIP_GMSLR_CMIP6_ScenarioMIP.csv",
    "6fe7ba670c9e70ba2ac48c4c4d6e544bc2e7e06a187e011aa7ceb0243b9c0ad7",
)
WARMTH = Download(
    "https://zenodo.org/records/25335066/files/MAGICC7.5.3_SLEIP_CMIP6_ScenarioMIP.zip",
    "49ec5480d12ed75efec8f9f43b038f215b97e54fe2317e4359bc7a96876306ea",
)
WARMTH_FILE = "MAGICC7.5.3_SLEIP_CMIP6_ScenarioMIP.csv"
WARMTH_VARIABLE = "Surface Air Temperature Change"

CREDIT = (
    "Sea level: SLEIP ScenarioMIP-CMIP6 global mean sea-level projections (Nauels, Möller, "
    "Couplet, Kopp, Kumar, Mengel, Munday, Nicholls, Ramme, Slangen, Smith, Weeks & Wong 2026, "
    "doi:10.5281/zenodo.25384416), with the paper in review, doi:10.5194/egusphere-2026-3874; "
    "warming: SLEIP MAGICC forcing and global mean sea-level projections (Möller & Nauels 2026, "
    f"doi:10.5281/zenodo.25335066); CO₂: {CONCENTRATION_CREDIT}"
)
CHANGES = (
    "Two paths and every fifth year kept. Warming: each run set against its own mean of "
    "1850-1900, then the median and the 5th and 95th percentiles over the runs. Sea level: each "
    "model's missing years filled in along straight lines, then the mean of the ten models' "
    "medians, the lowest of their 17th percentiles and the highest of their 83rd; and the "
    "smallest and largest difference between the paths in any model's medians. Rounded to "
    "0.01 °C, 1 mm and 1 ppm"
)


@dataclass(frozen=True)
class Route:
    """One of the two paths, by its id in the files and the IPCC's name."""

    id: str
    name: str


FAR = Route("ssp534-over", "SSP5-3.4-OS")
LOWER = Route("ssp126", "SSP1-2.6")

#: Each model's name when driven by MAGICC's temperatures, and by its own climate model's.
#: MP25 has none of its own.
MODELS: dict[str, str | None] = {
    "BRICK_MAGICC": "BRICK_SNEASY",
    "FACTS_1f_MAGICC": "FACTS_1f",
    "FACTS_2f_MAGICC": "FACTS_2f",
    "FACTS_3f_MAGICC": "FACTS_3f",
    "FACTS_4_MAGICC": "FACTS_4",
    "FRISIA_MAGICC": "FRISIA",
    "MAGICC": "MAGICC",
    "MP25_MAGICC": None,
    "ProFSea_MAGICC": "ProFSea",
    "SURFER_MAGICC": "SURFER",
}

#: A value for each of ``YEARS``.
type Steps = list[float]
#: A model's percentile on a path: (model, percentile, path).
type Key = tuple[str, str, str]


def _years(head: list[str]) -> list[tuple[int, int]]:
    """Find the columns that hold a year, and the year each holds."""
    return [(at, int(name[:4])) for at, name in enumerate(head) if name[:4].isdigit()]


def read_warming(lines: Iterable[str], paths: Iterable[str]) -> dict[str, list[Steps]]:
    """Read each run's warming above its own 1850-1900, by path."""
    rows = csv.reader(lines)
    head = next(rows)
    columns = _years(head)
    scenario, variable = head.index("scenario"), head.index("variable")
    runs: dict[str, list[Steps]] = {path: [] for path in paths}
    for row in rows:
        if row[variable] != WARMTH_VARIABLE or row[scenario] not in runs:
            continue
        values = {year: float(row[at]) for at, year in columns if row[at]}
        start = sum(values[year] for year in BEFORE) / len(BEFORE)
        runs[row[scenario]].append([values[year] - start for year in YEARS])
    return runs


def read_sea(lines: Iterable[str]) -> dict[Key, Steps]:
    """Read each model's rise of the sea, its missing years filled in; those cut short left out."""
    rows = csv.reader(lines)
    head = next(rows)
    columns = _years(head)
    model, percentile, scenario, variable, unit = (
        head.index(name) for name in ("model", "percentile", "scenario", "variable", "unit")
    )
    found: dict[Key, Steps] = {}
    for row in rows:
        if row[variable] != "total" or row[scenario] not in (FAR.id, LOWER.id):
            continue
        if row[unit] != "m":
            msg = f"{row[model]} is in {row[unit]}, not m"
            raise ValueError(msg)
        given = [(year, float(row[at])) for at, year in columns if row[at] not in ("", "nan")]
        if given and given[0][0] <= FIRST and given[-1][0] >= LAST:
            at, values = zip(*given, strict=True)
            steps = [float(value) for value in np.interp(list(YEARS), at, values)]
            found[row[model], row[percentile], row[scenario]] = steps
    return found


def _across(rows: list[Steps], pick: Callable[[tuple[float, ...]], float]) -> Steps:
    """Boil several rows down to one, year by year, to the millimetre, with no minus zero."""
    return [round(pick(values), 3) + 0.0 for values in zip(*rows, strict=True)]


def _mean(values: tuple[float, ...]) -> float:
    return sum(values) / len(values)


def _sea(sea: Mapping[Key, Steps], path: Route) -> dict[str, Json]:
    """Combine the ten models on one path."""

    def rows(percentile: str) -> list[Steps]:
        return [sea[model, percentile, path.id] for model in MODELS]

    return {
        "low": [*_across(rows("17"), min)],
        "best": [*_across(rows("50"), _mean)],
        "high": [*_across(rows("83"), max)],
    }


def _gap(sea: Mapping[Key, Steps], models: Iterable[str]) -> dict[str, Json]:
    """Find how much higher the sea stands on the path that goes too far, over ``models``."""
    gaps = [
        [
            far - lower
            for far, lower in zip(sea[model, "50", FAR.id], sea[model, "50", LOWER.id], strict=True)
        ]
        for model in models
    ]
    return {"low": [*_across(gaps, min)], "high": [*_across(gaps, max)]}


def _warming(runs: list[Steps]) -> dict[str, Json]:
    """Work out the median and the range over the runs."""
    return {
        end: [
            round(value, 2)
            for value in cast("list[float]", np.percentile(np.array(runs), at, axis=0).tolist())
        ]
        for end, at in (("low", 5), ("best", 50), ("high", 95))
    }


def overshoot(
    warming: Mapping[str, list[Steps]], sea: Mapping[Key, Steps], co2: Mapping[str, Steps]
) -> dict[str, Json]:
    """Return the file the web app reads."""
    return {
        **header(
            version=1,
            sources=["sleipSea", "sleipMagicc", "nauels2026", "rcmip"],
            credit=CREDIT,
            licence="CC BY 4.0",
            accessed="2026-12-26",
            changes=CHANGES,
            units={
                "warming": "°C above 1850\u20131900",
                "sea": "m above 1995\u20132014",
                "co2": "ppm",
            },
        ),
        "first": FIRST,
        "last": LAST,
        "step": STEP,
        "runs": len(warming[FAR.id]),
        "models": len(MODELS),
        "paths": {
            key: {
                "id": path.name,
                "warming": _warming(warming[path.id]),
                "sea": _sea(sea, path),
                "co2": [round(value) for value in co2[path.id]],
            }
            for key, path in (("far", FAR), ("lower", LOWER))
        },
        "gap": {
            "shared": _gap(sea, MODELS),
            "own": _gap(sea, [own for own in MODELS.values() if own is not None]),
        },
    }


def write_overshoot(sea: Path, warmth: Path, concentrations: str, path: Path) -> int:
    """Write the file from the three sources; return its size in bytes."""
    with zipfile.ZipFile(warmth) as archive, archive.open(WARMTH_FILE) as file:
        runs = read_warming(
            io.TextIOWrapper(file, encoding="utf-8", newline=""), (FAR.id, LOWER.id)
        )
    with sea.open(encoding="utf-8", newline="") as lines:
        models = read_sea(lines)
    rows = rcmip_rows(concentrations, CONCENTRATION_VARIABLE)
    co2 = {each.id: [rows[each.id].values[year] for year in YEARS] for each in (FAR, LOWER)}
    text = json.dumps(overshoot(runs, models, co2), ensure_ascii=False, separators=(",", ":"))
    path.parent.mkdir(parents=True, exist_ok=True)
    return path.write_bytes(f"{text}\n".encode())


def fetch_overshoot(path: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Bring the pinned files into ``cache`` and write the file from them."""

    def pinned(source: Download) -> Path:
        return cached(source.url, source.sha256, cache)

    concentrations = pinned(RCMIP_CONCENTRATIONS).read_text(encoding="utf-8-sig")
    return write_overshoot(pinned(SEA), pinned(WARMTH), concentrations, path)
