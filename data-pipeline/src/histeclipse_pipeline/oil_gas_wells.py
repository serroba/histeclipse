"""Oil and gas wells over the world, by the decade they were drilled (#2077).

One file, ``wells.json``, for Histeclipse Earth, from the Oil and Gas Infrastructure Mapping
database, [OGIM v3.1](obrien2026Ogim) (Environmental Defense Fund and MethaneSAT, CC BY 4.0),
which [Omara et al. 2023](omara2023Ogim) describe. It is one GeoPackage, an SQLite file, whose
table of wells gives each one's place, its country and, where the source it was gathered from
says, the day drilling began and the day the well was completed.

**Dates.** A well is dated by the year drilling began, or else by the year it was completed. OGIM
writes an unknown day as 1 January 1900, and some of its sources have a day of their own for one:
those are never read as dates. A well with no date is counted apart: it says where wells are, not
when they came.

**Wells never drilled.** Permits that were refused, cancelled, ran out or are still waiting are
among OGIM's wells. One with no date of drilling is left out.

**Places.** The wells are counted in cells of latitude and longitude, each cell set at the middle
of its own wells, so that a field near a cell's edge is not moved to its centre.

**Gaps.** OGIM can list only what is published. The countries that dig oil and gas but have no
well in it are named, those with at least a hundredth of the world's, by the energy in what they
dug in the last year of the site's own record ([US EIA](eiaInternational)).
"""

import json
import re
import sqlite3
from collections import Counter
from contextlib import closing
from dataclasses import dataclass, field
from typing import TYPE_CHECKING, cast

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.fuel_dug import Place, read_places
from histeclipse_pipeline.header import header

if TYPE_CHECKING:
    from collections.abc import Iterable, Iterator, Mapping
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

#: The file read, and its SHA-256. It is 3.8 GB, and Zenodo often breaks off: a copy brought into
#: the cache some other way is used as it is, if its digest is this one.
SOURCE = "https://zenodo.org/api/records/24505991/files/OGIM_v3.1.gpkg/content"
SHA256 = "c782abe323389ad98e7eb168deea1e618a32f7d944ba0d977af90df0240538d6"
ACCESSED = "2026-12-25"
CREDIT = (
    "O'Brien et al., Oil and Gas Infrastructure Mapping (OGIM) database v3.1, Environmental "
    "Defense Fund and MethaneSAT (Zenodo, doi:10.5281/zenodo.24505991), CC BY 4.0; countries' oil "
    "and gas from the US Energy Information Administration, public domain"
)
LICENCE = "CC BY 4.0"

#: How OGIM writes a day it does not know.
UNKNOWN = "1900-01-01"
#: Days that stand for an unknown one in a country's own records. Utah's 14,421 wells of 30
#: December 1899 are a spreadsheet's nought. Argentina's hundreds on two New Year's Days have no
#: other well of their province within three years.
STAND_INS = {
    "UNITED STATES OF AMERICA": ("1899-12-30",),
    "ARGENTINA": ("1902-01-01", "1910-01-01"),
}
#: Years a well may have been drilled in: the oldest dated ones are of the 1850s, and OGIM v3.1
#: is of lists published in 2025 or before.
FIRST_YEAR, LAST_YEAR = 1850, 2025
DECADES = range(FIRST_YEAR, LAST_YEAR + 1, 10)
#: Degrees of latitude and longitude to a cell.
CELL = 0.25
#: The least part of the world's oil and gas a country with no well listed digs, to be named.
LEAST_SHARE = 0.01

#: What a source says of a well that was only planned, under OGIM's status "other".
ONLY_PLANNED = re.compile("PERMIT|CANCELLED|EXPIRED|PLANNED")

#: The site's code for each country OGIM lists wells in.
CODES = {
    "ARGENTINA": "ARG",
    "AUSTRALIA": "AUS",
    "BOLIVIA": "BOL",
    "BRAZIL": "BRA",
    "CANADA": "CAN",
    "COLOMBIA": "COL",
    "DENMARK": "DNK",
    "ETHIOPIA": "ETH",
    "GERMANY": "DEU",
    "IRELAND": "IRL",
    "ITALY": "ITA",
    "LIBYA": "LBY",
    "MEXICO": "MEX",
    "MOZAMBIQUE": "MOZ",
    "NETHERLANDS": "NLD",
    "NEW ZEALAND": "NZL",
    "NIGERIA": "NGA",
    "NORWAY": "NOR",
    "PAPUA NEW GUINEA": "PNG",
    "PARAGUAY": "PRY",
    "PERU": "PER",
    "SAUDI ARABIA": "SAU",
    "SUDAN": "SDN",
    "UNITED ARAB EMIRATES": "ARE",
    "UNITED KINGDOM": "GBR",
    "UNITED STATES OF AMERICA": "USA",
    "VENEZUELA": "VEN",
}

WELLS = """SELECT COUNTRY, SPUD_DATE, COMP_DATE, LATITUDE, LONGITUDE, OGIM_STATUS, FAC_STATUS
    FROM Oil_and_Natural_Gas_Wells"""


@dataclass(frozen=True)
class Well:
    """One well as OGIM lists it."""

    country: str
    #: The day drilling began, and the day the well was completed, as written.
    spud: str | None
    completed: str | None
    latitude: float
    longitude: float
    #: OGIM's word for its state, and the source's own.
    status: str | None = None
    said: str | None = None


def year_in(day: str | None, country: str = "") -> int | None:
    """Give the year of a day as OGIM writes it: none where it is unknown or cannot be right."""
    if day is None or not day[:4].isdigit():
        return None
    if day[:10] in (UNKNOWN, *STAND_INS.get(country, ())):
        return None
    year = int(day[:4])
    return year if FIRST_YEAR <= year <= LAST_YEAR else None


def year_drilled(well: Well) -> int | None:
    """Give the year drilling began, or else the year the well was completed."""
    began = year_in(well.spud, well.country)
    return year_in(well.completed, well.country) if began is None else began


def only_planned(well: Well) -> bool:
    """Tell whether the source says no more of a well with no date than that it was planned."""
    if well.status == "PROPOSED":
        return True
    return well.status == "OTHER" and ONLY_PLANNED.search((well.said or "").upper()) is not None


@dataclass
class Count:
    """Wells counted together: how many by decade, how many undated, and their middle."""

    decades: Counter[int] = field(default_factory=Counter[int])
    undated: int = 0
    latitudes: float = 0
    longitudes: float = 0

    def add(self, well: Well, year: int | None) -> None:
        """Count one more well."""
        self.latitudes += well.latitude
        self.longitudes += well.longitude
        if year is None:
            self.undated += 1
        else:
            self.decades[year - year % 10] += 1

    @property
    def wells(self) -> int:
        """Every well, dated or not."""
        return self.decades.total() + self.undated

    @property
    def middle(self) -> tuple[float, float]:
        """The mean place of the wells, to a hundredth of a degree: about a kilometre."""
        return round(self.latitudes / self.wells, 2), round(self.longitudes / self.wells, 2)


@dataclass
class Tally:
    """Every well counted, by cell and by country, and those left out as never drilled."""

    cells: dict[tuple[int, int], Count] = field(default_factory=dict[tuple[int, int], Count])
    countries: dict[str, Count] = field(default_factory=dict[str, Count])
    planned: int = 0


def tally(wells: Iterable[Well]) -> Tally:
    """Count the wells by cell and by country."""
    made = Tally()
    for well in wells:
        year = year_drilled(well)
        if year is None and only_planned(well):
            made.planned += 1
            continue
        place = int((well.latitude + 90) // CELL), int((well.longitude + 180) // CELL)
        made.cells.setdefault(place, Count()).add(well, year)
        made.countries.setdefault(well.country, Count()).add(well, year)
    return made


def read_wells(path: Path) -> Iterator[Well]:
    """Read the wells one by one: the table holds four and a half million."""
    with closing(sqlite3.connect(f"{path.resolve().as_uri()}?mode=ro&immutable=1", uri=True)) as db:
        rows = cast(
            "Iterator[tuple[str, str | None, str | None, float, float, str | None, str | None]]",
            db.execute(WELLS),
        )
        for row in rows:
            yield Well(*row)


@dataclass(frozen=True)
class Digger:
    """A country that digs oil and gas, and its part of the world's energy from the two."""

    code: str
    name: str
    at: tuple[float, float]
    share: float


def read_diggers(text: str) -> list[Digger]:
    """Read each country's part of the oil and gas dug in the last year of the site's record."""
    record = cast("dict[str, object]", json.loads(text))
    last = cast("int", record["last"])

    def dug(of: Mapping[str, object]) -> float:
        total = 0.0
        for fuel in ("oil", "gas"):
            held = cast("dict[str, object] | None", of.get(fuel))
            if held is None:
                continue
            energy = cast("list[float | None]", held["energy"])
            since = last - cast("int", held["from"]) if "from" in held else len(energy) - 1
            total += (energy[since] or 0) if since < len(energy) else 0
        return total

    world = dug(cast("dict[str, object]", record["world"]))
    return [
        Digger(
            str(country["code"]),
            str(country["name"]),
            cast("tuple[float, float]", tuple(cast("list[float]", country["at"]))),
            dug(country) / world,
        )
        for country in cast("list[dict[str, object]]", record["countries"])
    ]


def _row(cell: Count) -> list[Json]:
    """Write a cell: its place, its undated wells, its first decade's place in the list, then on."""
    row: list[Json] = [*cell.middle, cell.undated]
    if cell.decades:
        first, last = min(cell.decades), max(cell.decades)
        row.append(DECADES.index(first))
        row.extend(cell.decades[decade] for decade in range(first, last + 1, 10))
    return row


def _country(name: str, count: Count, places: Mapping[str, Place]) -> Json:
    code = CODES[name]
    place = places[code]
    return {
        "code": code,
        "name": place.name,
        "at": list(place.at),
        "wells": count.wells,
        "undated": count.undated,
    }


def wells_file(
    counted: Tally, places: Mapping[str, Place], diggers: Iterable[Digger]
) -> dict[str, Json]:
    """Build the file: the cells with the most wells first."""
    listed = {CODES[name] for name in counted.countries}
    unlisted = sorted(
        (each for each in diggers if each.code not in listed and each.share > 0),
        key=lambda each: -each.share,
    )
    countries = sorted(counted.countries.items(), key=lambda each: (-each[1].wells, each[0]))
    cells = sorted(counted.cells.items(), key=lambda each: (-each[1].wells, each[0]))
    return {
        **header(
            version=1,
            sources=["obrien2026Ogim", "omara2023Ogim", "eiaInternational", "naturalEarth"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                f"Wells counted by the decade they were drilled in cells of {CELL} degrees, each "
                f"at its own wells' middle, rounded to 0.01 degrees; days that stand for an "
                f"unknown one read as no date; {counted.planned:,} permits with no date of "
                f"drilling left out; countries under this site's names"
            ),
            units="wells",
        ),
        "note": (
            "A well is dated by the year drilling began, or else the year it was completed. "
            "Undated wells are counted apart. The countries in unlisted dig at least a hundredth "
            "of the world's oil and gas and have no well in the database; unlistedShare is the "
            "part of all the countries with none."
        ),
        "last": LAST_YEAR,
        "decades": list(DECADES),
        "cell": CELL,
        "planned": counted.planned,
        "unlistedShare": round(sum(each.share for each in unlisted), 3),
        "unlisted": [
            {
                "code": each.code,
                "name": each.name,
                "at": list(each.at),
                "share": round(each.share, 3),
            }
            for each in unlisted
            if each.share >= LEAST_SHARE
        ],
        "countries": [_country(name, count, places) for name, count in countries],
        "columns": ["latitude", "longitude", "undated", "firstDecade", "wells from then on"],
        "cells": [_row(count) for _, count in cells],
    }


def build(source: Path, places: str, dug: str, folder: Path) -> int:
    """Write ``wells.json`` into ``folder``; return how many cells it holds."""
    counted = tally(read_wells(source))
    made = wells_file(counted, read_places(places), read_diggers(dug))
    folder.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = (folder / "wells.json").write_text(body, encoding="utf-8")
    return len(counted.cells)


def fetch_wells(folder: Path, cache: Path, site: Path) -> int:  # pragma: no cover - needs network
    """Bring the database into ``cache`` (checked against its SHA-256) and write the file.

    ``site`` is the site's extraction data: the countries' names and places, and what they dig.
    """
    return build(
        cached(SOURCE, SHA256, cache / "OGIM_v3.1.gpkg"),
        (site / "fossil-co2.json").read_text(encoding="utf-8"),
        (site / "fuel-dug.json").read_text(encoding="utf-8"),
        folder,
    )
