"""The Great Acceleration's curves carried on to 2100, on each of the five paths (#2184).

``great-acceleration.json`` holds what was measured. This file holds what each of the IPCC's five
paths gives after 2015 for the six curves that have an open projection on every one of them:

- Methane and nitrous oxide in the air: RCMIP protocol v4.0.0 (doi:10.5281/zenodo.4589727, CC BY
  4.0), the CMIP6 concentrations of Meinshausen et al. 2020, yearly. The same file the site takes
  the paths' CO2 from.
- Ocean acidification: the surface pH of IPCC AR6 WGI Figure SPM.8
  (doi:10.5285/98af2184e13e4b91893ab72f301790db, CC BY 4.0), yearly to 2099 with its range, as the
  site already keeps it for Climate futures. Turned into hydrogen ions, 10 to the power of minus
  the pH, and moved by one amount for all paths to meet the measured curve in 2015.
- Population and real GDP: the SSPs as first published (KC & Lutz 2017; Dellink et al. 2017), which
  the CO2 paths were built on, from the world rows of Koch & Leimbach 2023's table
  (doi:10.5281/zenodo.8116099, CC BY 4.0), every five years.
- Urban population: the share of each country's people in towns and cities by Chen, Huang et al.
  2022 (doi:10.6084/m9.figshare.17113307, CC0), weighted by the same table's people.

**Growth, not level.** The SSPs start from 2010 as it was counted when they were made: 1.8% fewer
people than are counted for that year now, and GDP in 2005 dollars. So people, GDP and city dwellers
carry on from the measured curve's own 2010 by the growth each SSP gives since. Left as published
they would start below the measured years, and every path would look too low for that alone.

**Four lines, not five.** SSP1-1.9 and SSP1-2.6 are the same society, SSP1, with different climate
policy: they share people, GDP and cities. Each line names the paths it stands for.

Primary energy is left out: its projections on each path are only in IIASA's explorer, whose terms
do not let a substantial part of it be passed on.
"""

import csv
import io
import json
import math
import zipfile
from dataclasses import dataclass
from typing import TYPE_CHECKING, cast

import xlrd
from openpyxl import load_workbook

from histeclipse_pipeline.earth_tiles import cached
from histeclipse_pipeline.great_acceleration import Series, significant
from histeclipse_pipeline.sky import Json
from histeclipse_pipeline.ssp_pathways import (
    CONCENTRATION_ORIGIN,
    RCMIP_CONCENTRATIONS,
    RCMIP_CREDIT,
    SCENARIOS,
    Row,
    rcmip_rows,
)

if TYPE_CHECKING:
    from collections.abc import Mapping
    from pathlib import Path


FIRST = 2015
LAST = 2100
#: The year the SSPs start from, where people, GDP and cities meet the measured curves.
BASE = 2010
#: The years the SSPs are given for.
STEPS = tuple(range(FIRST, LAST + 1, 5))
#: Koch & Leimbach's code for the world. Their table holds regions among its countries, so the
#: world is this row, never the sum of the others.
WORLD = "GLO"
#: The urban tables' own name for one country, and its code in the people's table.
RENAMED = {"TAIWAN, CHN": "TWN"}
#: The least share of the world's people the urban tables may cover.
LEAST_COVERED = 0.99

SSP_TABLE = "SSP_scenarios.csv"
URBAN_ZIP = "urbanization.zip"
CONCENTRATIONS = "rcmip-concentrations.csv"
#: Each file, where it is and the SHA-256 it must have.
PINS: dict[str, tuple[str, str]] = {
    SSP_TABLE: (
        "https://zenodo.org/records/8116099/files/SSP_scenarios.csv",
        "59900bf1c4856e2803d2c644c1e4203622e24115615062979319f10f36c83f76",
    ),
    URBAN_ZIP: (
        "https://ndownloader.figshare.com/files/31643738",
        "63da493508d357bb7d498b26195bbdf4392ea911e6cfaac7b0c45029cb0f34a5",
    ),
    CONCENTRATIONS: (RCMIP_CONCENTRATIONS.url, RCMIP_CONCENTRATIONS.sha256),
}
_URBAN_FOLDER = "figshare/WUP2018"
_ALL_URBAN = f"{_URBAN_FOLDER}/the 100% urbanization level countries and areas_WUP 2018.xlsx"

#: The SSP each of the five paths is built on, and the paths that share it, in the site's order.
SOCIETIES: dict[str, tuple[str, ...]] = {
    "SSP1": ("SSP1-1.9", "SSP1-2.6"),
    "SSP2": ("SSP2-4.5",),
    "SSP3": ("SSP3-7.0",),
    "SSP5": ("SSP5-8.5",),
}

CREDIT = (
    "Koch, J. & Leimbach, M. 2023, Updated SSP scenarios (doi:10.5281/zenodo.8116099), CC BY 4.0, "
    "for the SSPs' population (KC & Lutz 2017, doi:10.1016/j.gloenvcha.2014.06.004) and GDP "
    "(Dellink et al. 2017, doi:10.1016/j.gloenvcha.2015.06.004) as first published, hosted by "
    "IIASA; Chen, S., Huang, Q. et al. 2022, Updating global urbanization projections under the "
    "Shared Socioeconomic Pathways (doi:10.6084/m9.figshare.17113307), CC0; "
    f"{RCMIP_CREDIT}; {CONCENTRATION_ORIGIN}; IPCC AR6 WGI Figure SPM.8 data "
    "(doi:10.5285/98af2184e13e4b91893ab72f301790db), CC BY 4.0"
)
#: The tables' own terms, and those of the papers the first-published SSPs come from.
LICENCE = (
    "CC BY 4.0 (RCMIP; IPCC AR6; Koch & Leimbach 2023, doi:10.5281/zenodo.8116099, whose table "
    "carries the SSPs' people and GDP); CC0 (Chen et al. 2022, doi:10.6084/m9.figshare.17113307); "
    "CC BY-NC-SA 3.0 (KC & Lutz 2017, doi:10.1016/j.gloenvcha.2014.06.004, the paper behind the "
    "people); none stated (Dellink et al. 2017, doi:10.1016/j.gloenvcha.2015.06.004, the paper "
    "behind the GDP)"
)
CHANGES = (
    "People, GDP and city dwellers carried on from the measured curves' 2010 by each SSP's growth "
    "since; city dwellers summed here from each country's urban share and people; surface pH "
    "turned into hydrogen ions and moved by one amount to meet the measured curve in 2015; methane "
    "and nitrous oxide as published; rounded to four significant figures"
)

#: A line's range: its low and high values by year.
type Range = tuple[Series, Series]


@dataclass(frozen=True)
class Line:
    """What one or more paths give, by year, with its range where the source has one."""

    paths: tuple[str, ...]
    values: Series
    band: Range | None = None


@dataclass(frozen=True)
class CurvePaths:
    """One curve on every path."""

    id: str
    unit: str
    sources: tuple[str, ...]
    note: str
    lines: tuple[Line, ...]


@dataclass(frozen=True)
class Measured:
    """A measured curve, as the site serves it."""

    unit: str
    values: Series


def read_measured(text: str) -> dict[str, Measured]:
    """Read the curves of ``great-acceleration.json``, by id."""
    body = cast("dict[str, list[dict[str, object]]]", json.loads(text))
    return {
        str(each["id"]): Measured(
            str(each["unit"]),
            dict(enumerate(cast("list[float]", each["values"]), cast("int", each["first"]))),
        )
        for each in body["curves"]
    }


@dataclass(frozen=True)
class Societies:
    """The SSPs as first published: millions of people by country, and the world's totals."""

    people: dict[tuple[str, str], Series]
    gdp: dict[str, Series]


def read_societies(text: str) -> Societies:
    """Read Koch & Leimbach's table: the ``original`` figures, people and GDP."""
    reader = csv.DictReader(io.StringIO(text))
    years = [name for name in reader.fieldnames or () if name.isdigit()]
    people: dict[tuple[str, str], Series] = {}
    gdp: dict[str, Series] = {}
    for row in reader:
        if row["version"] != "original":
            continue
        values = {int(year): float(row[year]) for year in years if row[year] not in ("", "NA")}
        if row["x"] == "pop":
            people[row["SSP"], row["iso3c"]] = values
        elif row["x"] == "gdp" and row["iso3c"] == WORLD:
            gdp[row["SSP"]] = values
    return Societies(people, gdp)


def read_urban(data: bytes) -> dict[str, dict[str, Series]]:
    """Read each SSP's urban share of each country, %, from the WUP 2018 set of tables."""
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        book = load_workbook(io.BytesIO(archive.read(_ALL_URBAN)), read_only=True)
        rows = book.worksheets[0].iter_rows(min_row=2, max_col=1, values_only=True)
        cities = {str(name): dict.fromkeys((BASE, *STEPS), 100.0) for (name,) in rows if name}
        shares: dict[str, dict[str, Series]] = {}
        for ssp in SOCIETIES:
            sheet = xlrd.open_workbook(
                file_contents=archive.read(f"{_URBAN_FOLDER}/{ssp}_WUP2018.xls")
            ).sheet_by_index(0)
            head = [int(cast("float", cell)) for cell in sheet.row_values(0)[1:]]
            table = dict(cities)
            for at in range(1, sheet.nrows):
                name, *cells = sheet.row_values(at)
                table[RENAMED.get(str(name), str(name))] = {
                    year: cell
                    for year, cell in zip(head, cells, strict=True)
                    if isinstance(cell, float)
                }
            shares[ssp] = table
    return shares


def urban_share(shares: Mapping[str, Series], societies: Societies, ssp: str, year: int) -> float:
    """Return the share of the world's people in towns and cities, 0 to 1, on ``ssp``."""
    counted = [
        (share[year] / 100, societies.people[ssp, code][year])
        for code, share in shares.items()
        if year in share and year in societies.people.get((ssp, code), {})
    ]
    people = sum(each for _, each in counted)
    world = societies.people[ssp, WORLD][year]
    if people < LEAST_COVERED * world:
        msg = f"{ssp} {year}: the urban tables cover {people / world:.1%} of the world's people"
        raise ValueError(msg)
    return sum(share * each for share, each in counted) / people


def grown(series: Series, measured: Series) -> Series:
    """Carry ``measured`` on from the base year by the growth ``series`` gives since."""
    by = measured[BASE] / series[BASE]
    return {year: series[year] * by for year in STEPS}


def ions(ph: float) -> float:
    """Hydrogen ions, nmol/kg, at a surface ``ph``."""
    return math.pow(10, 9 - ph)


def read_ph(text: str) -> dict[str, tuple[Series, Series, Series]]:
    """Read each path's surface pH: its mean, and the low and high ends of its range, by year."""
    body = cast("dict[str, object]", json.loads(text))
    start = cast("int", body["start"])
    paths = cast("dict[str, dict[str, list[list[float]]]]", body["paths"])
    return {
        name: cast(
            "tuple[Series, Series, Series]",
            tuple(dict(enumerate((row[at] for row in table["ph"]), start)) for at in range(3)),
        )
        for name, table in paths.items()
    }


def acid_lines(
    ph: Mapping[str, tuple[Series, Series, Series]], measured: Series
) -> tuple[tuple[Line, ...], float]:
    """Each path's hydrogen ions, moved by one amount to meet ``measured``, and that amount."""
    starts = [ions(ph[each.name][0][FIRST]) for each in SCENARIOS]
    by = measured[FIRST] - sum(starts) / len(starts)
    made: list[Line] = []
    for each in SCENARIOS:
        mean, low, high = (
            {year: ions(value) + by for year, value in series.items()} for series in ph[each.name]
        )
        # The higher the pH the fewer the ions, so the range's ends change places.
        made.append(Line((each.name,), mean, (high, low)))
    return tuple(made), by


def gas_lines(rows: Mapping[str, Row]) -> tuple[Line, ...]:
    """Each path's concentration, yearly."""
    return tuple(
        Line((each.name,), {year: rows[each.id].values[year] for year in range(FIRST, LAST + 1)})
        for each in SCENARIOS
    )


@dataclass(frozen=True)
class Inputs:
    """What the files hold, read."""

    measured: dict[str, Measured]
    societies: Societies
    urban: dict[str, dict[str, Series]]
    ph: dict[str, tuple[Series, Series, Series]]
    methane: dict[str, Row]
    nitrous_oxide: dict[str, Row]


_GASES_NOTE = (
    "The yearly concentrations climate models were given for CMIP6, as published. They leave the "
    "measured record in 2015."
)
_SHARED = "SSP1-1.9 and SSP1-2.6 are one society with two climate policies, so they share a line."


def _societies(measured: Series, by_ssp: Mapping[str, Series]) -> tuple[Line, ...]:
    return tuple(Line(paths, grown(by_ssp[ssp], measured)) for ssp, paths in SOCIETIES.items())


def curve_paths(inputs: Inputs) -> list[CurvePaths]:
    """Return the six curves on every path."""
    measured, societies = inputs.measured, inputs.societies
    people = {ssp: societies.people[ssp, WORLD] for ssp in SOCIETIES}
    urban = {
        ssp: {
            year: people[ssp][year] * urban_share(inputs.urban[ssp], societies, ssp, year)
            for year in (BASE, *STEPS)
        }
        for ssp in SOCIETIES
    }
    more = measured["population"].values[BASE] / people["SSP2"][BASE] - 1
    acid, moved = acid_lines(inputs.ph, measured["acidification"].values)
    return [
        CurvePaths(
            "population",
            measured["population"].unit,
            ("kcLutz2017", "kochLeimbach2023"),
            (
                "The SSPs' people as first published, which the CO₂ paths were built on, carried "
                "on from the measured 2010 by their growth since: that year is now counted "
                f"{more:.1%} higher than when they were made. {_SHARED}"
            ),
            _societies(measured["population"].values, people),
        ),
        CurvePaths(
            "gdp",
            measured["gdp"].unit,
            ("dellink2017", "kochLeimbach2023"),
            (
                "The SSPs' GDP as first published, which the CO₂ paths were built on, carried on "
                "from the measured 2010 by its growth since. It was worked out in 2005 "
                "purchasing-power dollars, which weigh countries a little differently from the "
                f"measured curve's 2011 ones. {_SHARED}"
            ),
            _societies(measured["gdp"].values, societies.gdp),
        ),
        CurvePaths(
            "urban",
            measured["urban"].unit,
            ("chen2022Urban", "kcLutz2017", "kochLeimbach2023"),
            (
                "Worked out here: each country's urban share on each SSP, a 2022 update built on "
                "the UN's 2018 figures, times its people on the same SSP; then carried on from the "
                f"measured 2010 by its growth since. {_SHARED}"
            ),
            _societies(measured["urban"].values, urban),
        ),
        CurvePaths(
            "ch4",
            measured["ch4"].unit,
            ("rcmip", "meinshausen2020"),
            _GASES_NOTE,
            gas_lines(inputs.methane),
        ),
        CurvePaths(
            "n2o",
            measured["n2o"].unit,
            ("rcmip", "meinshausen2020"),
            _GASES_NOTE,
            gas_lines(inputs.nitrous_oxide),
        ),
        CurvePaths(
            "acidification",
            measured["acidification"].unit,
            ("ar6Spm8",),
            (
                "The surface ocean's pH in the IPCC's Figure SPM.8, turned into hydrogen ions and "
                f"moved by {moved:+.2f} nmol/kg on every path to meet the measured curve in 2015. "
                "The range is the figure's own. It ends in 2099."
            ),
            acid,
        ),
    ]


def _values(series: Series, years: list[int]) -> list[Json]:
    return [significant(series[year]) for year in years]


def curve_json(made: CurvePaths) -> dict[str, Json]:
    """One curve as the file holds it: its years once, then each line's values."""
    years = sorted(made.lines[0].values)
    step = years[1] - years[0]
    lines: list[Json] = []
    for each in made.lines:
        line: dict[str, Json] = {
            "paths": list[Json](each.paths),
            "values": _values(each.values, years),
        }
        if each.band is not None:
            low, high = each.band
            line |= {"low": _values(low, years), "high": _values(high, years)}
        lines.append(line)
    return {
        "id": made.id,
        "unit": made.unit,
        "first": years[0],
        "last": years[-1],
        "step": step,
        "sources": list[Json](made.sources),
        "note": made.note,
        "lines": lines,
    }


def curve_paths_file(made: list[CurvePaths]) -> dict[str, Json]:
    """Return the file the web app reads."""
    ids = dict.fromkeys(source for each in made for source in each.sources)
    return {
        "schemaVersion": 1,
        "sources": list[Json](ids),
        "credit": CREDIT,
        "licence": LICENCE,
        "accessed": "2026-12-24",
        "changes": CHANGES,
        "curves": [curve_json(each) for each in made],
    }


def write_curve_paths(inputs: Inputs, path: Path) -> int:
    """Write the file; return how many curves it holds."""
    made = curve_paths(inputs)
    text = json.dumps(curve_paths_file(made), ensure_ascii=False, separators=(",", ":"))
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(text + "\n", encoding="utf-8")
    return len(made)


def fetch_curve_paths(
    path: Path, cache: Path, measured: Path, ocean: Path
) -> int:  # pragma: no cover - needs network access
    """Bring each pinned file into ``cache``, read the site's own two, and write the file."""
    files = {
        name: cached(url, sha256, cache / name).read_bytes() for name, (url, sha256) in PINS.items()
    }
    concentrations = files[CONCENTRATIONS].decode()
    inputs = Inputs(
        measured=read_measured(measured.read_text(encoding="utf-8")),
        societies=read_societies(files[SSP_TABLE].decode()),
        urban=read_urban(files[URBAN_ZIP]),
        ph=read_ph(ocean.read_text(encoding="utf-8")),
        methane=rcmip_rows(concentrations, "Atmospheric Concentrations|CH4"),
        nitrous_oxide=rcmip_rows(concentrations, "Atmospheric Concentrations|N2O"),
    )
    return write_curve_paths(inputs, path)
