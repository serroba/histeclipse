"""How much CO₂ four groups of the IPCC's mitigation pathways add by 2100 (#2062).

From the AR6 Scenarios Database hosted by IIASA, version 1.1, the runs behind chapter 3 of the
IPCC's sixth assessment, Working Group III. Each run that passed the IPCC's checks was put in one
of eight categories by the warming it leads to. This file holds **statistics worked out here**
from four of them, never the runs: for each year from 2020, the median and the 5-95% range over
the group's runs of all CO₂ added since the start of 2020, and the median of their warming; and
the year half of the runs have reached net zero CO₂.

**The database is not to be republished.** IIASA's terms allow statistics and a few time series,
with the citation in full, the copyright notice, a link to the licence and a note of what was
changed. Its files come by e-mail on request, through a link of one's own, so no script fetches
them: the archive is read from the cache, checked against its checksum, and kept on the NAS.

How much CO₂ is left for an even chance of staying below a warming comes from two tables: the
IPCC's of 2021, from the start of 2020 (Working Group I, Table SPM.2), and the yearly update's,
from the start of 2026 (Forster et al. 2026, Table 8), which is lower.

- **Emissions** are the ones the IPCC sorted the runs by: harmonised to one history and filled in
  for missing gases (``AR6 climate diagnostics|Infilled``), summed here year by year.
- **Warming** is each run's median from the climate model MAGICC 7.5.3, above 1850-1900.
- **How many runs a group has** says nothing of how likely it is.
"""

import csv
import io
import json
import math
import statistics
import zipfile
from dataclasses import dataclass
from typing import TYPE_CHECKING, cast

import numpy as np
from openpyxl import load_workbook

from histeclipse_pipeline.header import header
from histeclipse_pipeline.planet_maps import checked

if TYPE_CHECKING:
    from collections.abc import Iterable
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

FIRST = 2020
LAST = 2100
YEARS = range(FIRST, LAST + 1)

#: The World file as IIASA sends it, and its checksum.
ARCHIVE = "1668008312256-AR6_Scenarios_Database_World_v1.1.csv.zip"
ARCHIVE_SHA256 = "ec09aee07a6ae4c8c175d933a2365a0fe7e4a5f8a6ebf9aa49875ec4063f5b6b"
RUNS_FILE = "AR6_Scenarios_Database_World_v1.1.csv"
GROUPS_FILE = "AR6_Scenarios_Database_metadata_indicators_v1.1.xlsx"
#: The sheet of the runs that passed the IPCC's checks and have a warming.
GROUPS_SHEET = "meta_Ch3vetted_withclimate"
CATEGORY = "Category"
NET_ZERO = "Year of netzero CO2 emissions (Harm-Infilled) Table SPM2"

CO2 = "AR6 climate diagnostics|Infilled|Emissions|CO2"
WARMING = "AR6 climate diagnostics|Surface Temperature (GSAT)|MAGICCv7.5.3|50.0th Percentile"
UNITS = {CO2: "Mt CO2/yr", WARMING: "K"}
#: Megatonnes in a gigatonne.
MT = 1000.0
#: The percentiles kept, by the names the file gives them.
ENDS = {"low": 5.0, "best": 50.0, "high": 95.0}

#: Every name, in the order and spelling of IIASA's licence page, as it asks.
AUTHORS = (
    "Edward Byers, Volker Krey, Elmar Kriegler, Keywan Riahi, Roberto Schaeffer, Jarmo Kikstra, "
    "Robin Lamboll, Zebedee Nicholls, Marit Sanstad, Chris Smith, Kaj-Ivar van der Wijst, "
    "Alaa Al Khourdajie, Franck Lecocq, Joana Portugal-Pereira, Yamina Saheb, Anders Strømann, "
    "Harald Winkler, Cornelia Auer, Elina Brutschin, Matthew Gidden, Philip Hackstock, "
    "Mathijs Harmsen, Daniel Huppmann, Peter Kolp, Claire Lepault, Jared Lewis, "
    "Giacomo Marangoni, Eduardo Müller-Casseres, Ragnhild Skeie, Michaela Werning, "
    "Katherine Calvin, Piers Forster, Celine Guivarch, Tomoko Hasegawa, Malte Meinshausen, "
    "Glen Peters, Joeri Rogelj, Bjorn Samset, Julia Steinberger, Massimo Tavoni, "
    "Detlef van Vuuren"
)
CREDIT = (
    f"{AUTHORS}. AR6 Scenarios Database hosted by IIASA. International Institute for Applied "
    "Systems Analysis, 2022. doi:10.5281/zenodo.5886911, url: data.ece.iiasa.ac.at/ar6, "
    "version 1.1, © IIASA 2022; the runs assessed in IPCC AR6 WGIII chapter 3 (Riahi, Schaeffer "
    "et al. 2022, Mitigation pathways compatible with long-term goals, "
    "doi:10.1017/9781009157926.005); CO₂ left, from 2020: IPCC AR6 WGI Table SPM.2 "
    "(doi:10.1017/9781009157896.001); from 2026: Indicators of Global Climate Change 2025, "
    "Table 8 (Forster, Walsh, Smith et al. 2026, doi:10.5194/essd-18-3889-2026)"
)
LICENCE = (
    "IIASA's own terms, data.ece.iiasa.ac.at/ar6/#/license: statistics may be shown with the "
    "citation, the database is not for republishing; © IPCC; CC BY 4.0"
)
CHANGES = (
    "Statistics worked out here from four of the database's eight categories, not its data: over "
    "each group's runs, the median and the 5th and 95th percentiles of CO₂ added up from the "
    "start of 2020, and the median of the runs' median warming, for each year on its own, with "
    "values between the years a run gives filled in along straight lines; and the median year of "
    "net zero CO₂. Rounded to 1 Gt CO₂ and 0.01 °C"
)


@dataclass(frozen=True)
class Group:
    """One of the IPCC's categories, by its name there and here."""

    id: str
    name: str
    #: The IPCC's rule, in plain words.
    rule: str


GROUPS = (
    Group("C1", "Near 1.5 °C", "Below 1.5 °C in 2100, having passed it by little or not at all."),
    Group("C2", "Past 1.5 °C and back", "Below 1.5 °C in 2100, after passing it by more."),
    Group("C3", "Under 2 °C", "At least two chances in three of never passing 2 °C."),
    Group("C6", "Under 3 °C", "An even chance or better of staying below 3 °C, but not 2.5 °C."),
)

#: CO₂ left, Gt, for an even chance of staying below each warming, from the start of a year.
LEFT: tuple[tuple[str, int, dict[str, int]], ...] = (
    ("ar6Spm", 2020, {"1.5": 500, "2": 1350}),
    ("igcc2025", 2026, {"1.5": 130, "2": 1050}),
)

#: A run: the model that made it, and its scenario.
type Run = tuple[str, str]
#: Values by year.
type Yearly = list[float]


@dataclass(frozen=True)
class Sorted:
    """Where the IPCC put a run, and the year it reaches net zero CO₂; infinite if it does not."""

    category: str
    net_zero: float


def read_groups(data: bytes) -> dict[Run, Sorted]:
    """Read each run's category and year of net zero."""
    book = load_workbook(io.BytesIO(data), read_only=True)
    rows = book[GROUPS_SHEET].iter_rows(values_only=True)
    names = list(next(rows))
    category, net_zero = names.index(CATEGORY), names.index(NET_ZERO)
    return {
        (str(row[0]), str(row[1])): Sorted(str(row[category]), _year(row[net_zero])) for row in rows
    }


def _year(cell: object) -> float:
    """Read a year; a run that never gets there has none."""
    return float(cell) if isinstance(cell, int | float) else math.inf


def yearly(years: list[int], cells: list[str]) -> Yearly | None:
    """Read a run's values, filled in between its years; None unless they span the century."""
    given = [(year, float(cell)) for year, cell in zip(years, cells, strict=True) if cell]
    if not given or given[0][0] > FIRST or given[-1][0] < LAST:
        return None
    at, values = zip(*given, strict=True)
    return [float(value) for value in np.interp(list(YEARS), at, values)]


def read_runs(lines: Iterable[str], runs: set[Run]) -> dict[str, dict[Run, Yearly]]:
    """Read the CO₂ and the warming of each of ``runs``."""
    rows = csv.reader(lines)
    years = [int(name) for name in next(rows)[5:]]
    found: dict[str, dict[Run, Yearly]] = {CO2: {}, WARMING: {}}
    for model, scenario, _, variable, unit, *cells in rows:
        if variable not in found or (model, scenario) not in runs:
            continue
        if unit != UNITS[variable]:
            msg = f"{variable} is in {unit}, not {UNITS[variable]}"
            raise ValueError(msg)
        values = yearly(years, cells)
        if values is not None:
            found[variable][model, scenario] = values
    return found


def _group(group: Group, sorting: dict[Run, Sorted], runs: dict[str, dict[Run, Yearly]]) -> Json:
    """Work out one group's statistics."""
    members = [run for run, each in sorting.items() if each.category == group.id]
    missing = [run for run in members if run not in runs[CO2] or run not in runs[WARMING]]
    if missing or not members:
        msg = f"{group.id}: {len(missing)} of {len(members)} runs lack their CO₂ or warming"
        raise ValueError(msg)
    totals = np.cumsum(np.array([runs[CO2][run] for run in members]) / MT, axis=1)
    warming = np.median(np.array([runs[WARMING][run] for run in members]), axis=0)
    ends = {
        end: cast("list[float]", np.percentile(totals, at, axis=0).tolist())
        for end, at in ENDS.items()
    }
    net_zero = statistics.median(sorting[run].net_zero for run in members)
    reach = sum(math.isfinite(sorting[run].net_zero) for run in members)
    return {
        "id": group.id,
        "name": group.name,
        "rule": group.rule,
        "runs": len(members),
        "netZero": {"year": round(net_zero) if math.isfinite(net_zero) else None, "runs": reach},
        "added": {end: [round(value) for value in values] for end, values in ends.items()},
        "warming": [round(value, 2) for value in cast("list[float]", warming.tolist())],
    }


def emission_pathways(
    sorting: dict[Run, Sorted], runs: dict[str, dict[Run, Yearly]]
) -> dict[str, Json]:
    """Return the file the web app reads."""
    return {
        **header(
            version=1,
            sources=["ar6Scenarios", "ar6Mitigation", "ar6Spm", "igcc2025"],
            credit=CREDIT,
            licence=LICENCE,
            accessed="2026-12-26",
            changes=CHANGES,
            units={"added": "Gt CO₂ since the start of 2020", "warming": "°C above 1850\u20131900"},
        ),
        "range": "5\u201395% of the group's runs",
        "first": FIRST,
        "last": LAST,
        "left": [
            {"source": source, "from": year, "unit": "Gt CO₂", "below": dict[str, "Json"](below)}
            for source, year, below in LEFT
        ],
        "groups": [_group(group, sorting, runs) for group in GROUPS],
    }


def write_emission_pathways(path: Path, cache: Path) -> int:
    """Read the archive from ``cache`` and write the file; return its size in bytes."""
    return write_from(checked(cache / ARCHIVE, ARCHIVE_SHA256), path)


def write_from(source: Path, path: Path) -> int:
    """Write the file from the database's archive; return its size in bytes."""
    with zipfile.ZipFile(source) as archive:
        sorting = read_groups(archive.read(GROUPS_FILE))
        kept = {group.id for group in GROUPS}
        wanted = {run for run, each in sorting.items() if each.category in kept}
        with archive.open(RUNS_FILE) as file:
            runs = read_runs(io.TextIOWrapper(file, encoding="utf-8", newline=""), wanted)
    text = json.dumps(emission_pathways(sorting, runs), ensure_ascii=False, separators=(",", ":"))
    path.parent.mkdir(parents=True, exist_ok=True)
    return path.write_bytes(f"{text}\n".encode())
