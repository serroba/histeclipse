"""Land cleared for mines over the world, in steps of five years since 1985 (#2078).

One file, ``mined-land.json``, for Histeclipse Earth, from [Xu et al. 2026](xu2026MinedLand),
which [their paper](xu2026MinedLandPaper) describes: 74,726 outlines of mines of every kind, each
with the land that turned from plants or crops to mine, and back, in 1985-1990, 1991-1995,
1996-2000 and every year from 2001 to 2022, as 30 m land-cover maps from satellite pictures show
it.

**Steps.** The years are added up by fives. The authors' check against pictures found the year of
change right to within five years for 67% of the places tested, so a single year is not given.

**Land with no year.** An outline is all the land a mine is thought to have taken by about 2020.
What of it was never seen to change is counted apart: it was mined before 1985, or had no plants
to lose, as in the Atacama. It says where mines are, not when they came.

**Counted more than once.** Land cleared, grown over and cleared again is counted each time.

**Licence.** The data set is marked CC BY 4.0. Its outlines were made from two others:
[Tang and Werner's](tangWerner2023) (CC BY 4.0) and [Maus et al.'s](maus2022Polygons), which are
CC BY-SA 4.0. The file made here is therefore CC BY-SA 4.0.
"""

import csv
import io
import json
import zipfile
from dataclasses import dataclass, field
from typing import TYPE_CHECKING

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.fuel_dug import Place, read_places
from histeclipse_pipeline.header import header

if TYPE_CHECKING:
    from collections.abc import Iterable, Iterator, Mapping
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

#: The archive read, 89 MB, and its SHA-256. Version 3 is the first with the areas by year.
ARCHIVE = "Global_mine_polygons_74726_version3.zip"
SOURCE = f"https://zenodo.org/api/records/22922125/files/{ARCHIVE}/content"
SHA256 = "eb919989ea4c0f6f6a7f54733c2279fb2ce61e9a700eb8fe452753273e147dec"
TABLE = "polygon_year_damage_reclamation_74726.csv"
ACCESSED = "2026-12-25"
CREDIT = (
    "Xu et al., Global Surface Mining and Land Reclamation of Time Series from 1985-2022, "
    "version 3 (Zenodo, doi:10.5281/zenodo.22922125), CC BY 4.0, its outlines made from those of "
    "Tang and Werner (doi:10.5281/zenodo.6806817), CC BY 4.0, and of Maus et al. "
    "(doi:10.1594/PANGAEA.942325), CC BY-SA 4.0"
)
LICENCE = "CC BY-SA 4.0"
SOURCES = [
    "xu2026MinedLand",
    "xu2026MinedLandPaper",
    "tangWerner2023",
    "maus2022Polygons",
    "naturalEarth",
]

FIRST_YEAR = 1985
#: The last year of each step. The first three are the table's own; the last has two years.
ENDS = (1990, 1995, 2000, 2005, 2010, 2015, 2020, 2022)
#: The table's names for its periods, each with the year it ends in.
PERIODS = {
    "1985_1990": 1990,
    "1991_1995": 1995,
    "1996_2000": 2000,
    **{str(year): year for year in range(2001, ENDS[-1] + 1)},
}
#: Degrees of latitude and longitude to a cell.
CELL = 0.25
#: Hectares in a square kilometre: the file counts whole hectares.
HECTARES = 100
#: The least part of all the outlines' land a country has, to be listed.
LEAST_SHARE = 0.01

#: The site's code for each country listed, under the table's name for it.
CODES = {
    "Argentina": "ARG",
    "Australia": "AUS",
    "Brazil": "BRA",
    "Burma": "MMR",
    "Canada": "CAN",
    "Chile": "CHL",
    "China": "CHN",
    "Ghana": "GHA",
    "India": "IND",
    "Indonesia": "IDN",
    "Kazakhstan": "KAZ",
    "Peru": "PER",
    "Russia": "RUS",
    "South Africa": "ZAF",
    "Ukraine": "UKR",
    "United States": "USA",
}


@dataclass(frozen=True)
class Mine:
    """One outline: its place, its land, and what of it was cleared and grew back by step."""

    country: str
    latitude: float
    longitude: float
    #: Square kilometres, all of them.
    area: float
    cleared: tuple[float, ...]
    regrown: tuple[float, ...]

    @property
    def undated(self) -> float:
        """The land never seen to change."""
        return max(0.0, self.area - sum(self.cleared))


def _by_step(row: Mapping[str, str], measure: str) -> tuple[float, ...]:
    """Add up a measure's periods by the step each ends in."""
    steps = [0.0] * len(ENDS)
    for period, year in PERIODS.items():
        step = next(i for i, end in enumerate(ENDS) if year <= end)
        steps[step] += float(row[f"{measure}_area_km2_{period}"] or 0)
    return tuple(steps)


def read_mines(lines: Iterable[str]) -> Iterator[Mine]:
    """Read the table's outlines one by one."""
    for row in csv.DictReader(lines):
        yield Mine(
            country=row["country_name"],
            latitude=float(row["centroid_latitude_deg"]),
            longitude=float(row["centroid_longitude_deg"]),
            area=float(row["area_km2_source"]),
            cleared=_by_step(row, "damage"),
            regrown=_by_step(row, "reclamation"),
        )


@dataclass
class Land:
    """Mines' land added up, and its middle."""

    area: float = 0
    undated: float = 0
    cleared: list[float] = field(default_factory=lambda: [0.0] * len(ENDS))
    regrown: list[float] = field(default_factory=lambda: [0.0] * len(ENDS))
    latitudes: float = 0
    longitudes: float = 0

    def add(self, mine: Mine) -> None:
        """Add one more mine."""
        self.area += mine.area
        self.undated += mine.undated
        self.latitudes += mine.latitude * mine.area
        self.longitudes += mine.longitude * mine.area
        for i in range(len(ENDS)):
            self.cleared[i] += mine.cleared[i]
            self.regrown[i] += mine.regrown[i]

    @property
    def middle(self) -> tuple[float, float]:
        """The middle of the land, to a hundredth of a degree: about a kilometre."""
        return round(self.latitudes / self.area, 2), round(self.longitudes / self.area, 2)


@dataclass
class Tally:
    """The land by cell, by country, and all of it."""

    world: Land = field(default_factory=Land)
    cells: dict[tuple[int, int], Land] = field(default_factory=dict[tuple[int, int], Land])
    countries: dict[str, Land] = field(default_factory=dict[str, Land])


def tally(mines: Iterable[Mine]) -> Tally:
    """Add up the mines' land by cell and by country."""
    made = Tally()
    for mine in mines:
        if mine.area <= 0:
            continue
        place = int((mine.latitude + 90) // CELL), int((mine.longitude + 180) // CELL)
        made.world.add(mine)
        made.cells.setdefault(place, Land()).add(mine)
        made.countries.setdefault(mine.country, Land()).add(mine)
    return made


def _hectares(areas: Iterable[float]) -> list[Json]:
    return [round(area * HECTARES) for area in areas]


#: Where a row has its undated land; what comes after it is dated.
UNDATED = 2


def _steps(areas: Iterable[float]) -> list[Json]:
    """Write the steps that have land: the first one's place in the list, then each to the last."""
    counted = [round(area * HECTARES) for area in areas]
    seen = [i for i, area in enumerate(counted) if area > 0]
    return [seen[0], *counted[seen[0] : seen[-1] + 1]] if seen else []


def _row(land: Land) -> list[Json]:
    """Write a cell: its place, its undated land, then the steps it was cleared in."""
    return [*land.middle, round(land.undated * HECTARES), *_steps(land.cleared)]


def _country(name: str, land: Land, places: Mapping[str, Place]) -> Json:
    code = CODES[name]
    place = places[code]
    return {
        "code": code,
        "name": place.name,
        "at": list(place.at),
        "undated": round(land.undated * HECTARES),
        "cleared": _hectares(land.cleared),
    }


def mined_land_file(counted: Tally, places: Mapping[str, Place]) -> dict[str, Json]:
    """Build the file: the cells with the most land first."""
    world = counted.world
    countries = sorted(counted.countries.items(), key=lambda each: (-each[1].area, each[0]))
    rows = [
        (_row(land), _steps(land.regrown))
        for _, land in sorted(counted.cells.items(), key=lambda each: (-each[1].area, each[0]))
    ]
    # A cell whose land rounds to nothing says nothing.
    rows = [(row, back) for row, back in rows if len(row) > UNDATED + 1 or row[UNDATED]]
    return {
        **header(
            version=2,
            sources=SOURCES,
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                f"Areas added up by steps of five years in cells of {CELL} degrees, each at its "
                f"own mines' middle, rounded to 0.01 degrees and to whole hectares; the land of "
                f"each outline never seen to change counted apart; countries under this site's "
                f"names"
            ),
            units="hectares",
        ),
        "note": (
            "Land seen to turn from plants or crops to mine in each step, mines of every kind. "
            "Land cleared, grown over and cleared again is counted each time. Undated is the "
            "land in the outlines never seen to change: mined before 1985, or bare already. "
            "Regrown is land seen to turn from mine to plants or crops, each time it does: what "
            "covers the ground, not a mine put right, and far less sure than the clearing."
        ),
        "first": FIRST_YEAR,
        "ends": list(ENDS),
        "cell": CELL,
        "outlines": round(world.area * HECTARES),
        "undated": round(world.undated * HECTARES),
        "cleared": _hectares(world.cleared),
        "regrown": _hectares(world.regrown),
        "countries": [
            _country(name, land, places)
            for name, land in countries
            if land.area >= LEAST_SHARE * world.area
        ],
        "columns": ["latitude", "longitude", "undated", "firstStep", "cleared from then on"],
        "cells": [row for row, _ in rows],
        # In the cells' order: the first step's place in the list, then what grew back from then on.
        "cellsRegrown": [back for _, back in rows],
    }


def build(archive: Path, places: str, folder: Path) -> int:
    """Write ``mined-land.json`` into ``folder``; return how many cells it holds."""
    with zipfile.ZipFile(archive) as zipped, zipped.open(TABLE) as table:
        counted = tally(read_mines(io.TextIOWrapper(table, encoding="utf-8-sig", newline="")))
    made = mined_land_file(counted, read_places(places))
    folder.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = (folder / "mined-land.json").write_text(body, encoding="utf-8")
    return len(counted.cells)


def fetch_archive(cache: Path) -> Path:  # pragma: no cover - network
    """Bring the archive into ``cache``, checked against its SHA-256."""
    return cached(SOURCE, SHA256, cache / ARCHIVE)


def fetch_mined_land(folder: Path, cache: Path, site: Path) -> int:  # pragma: no cover - network
    """Bring the archive into ``cache`` and write the file.

    ``site`` is the site's extraction data: the countries' names and places.
    """
    return build(
        fetch_archive(cache),
        (site / "fossil-co2.json").read_text(encoding="utf-8"),
        folder,
    )
