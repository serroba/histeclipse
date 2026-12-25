"""Oil and gas wells over the world, by the decade they were drilled (#2077).

From the Oil and Gas Infrastructure Mapping database, OGIM v3.1 (Environmental Defense Fund and
MethaneSAT, CC BY 4.0): one GeoPackage, an SQLite file, whose table of wells gives each one's
place, its country and, where the source it was gathered from says, the day drilling began and the
day the well was completed.

OGIM writes an unknown day as 1 January 1900, so that day is never read as a date. A well is
dated by the year drilling began, or else by the year it was completed. One with neither is
counted apart, as undated: it says where wells are, not when they came.

The wells are counted in cells of latitude and longitude, each cell set at the middle of its own
wells, so that a field near a cell's edge is not moved to its centre.
"""

import sqlite3
from collections import Counter
from contextlib import closing
from dataclasses import dataclass, field
from typing import TYPE_CHECKING, cast

if TYPE_CHECKING:
    from collections.abc import Iterable, Iterator
    from pathlib import Path

#: How OGIM writes a day it does not know.
UNKNOWN = "1900-01-01"
#: Years a well may have been drilled in: Drake's well was in 1859, and the file is of late 2026.
FIRST_YEAR = 1859
LAST_YEAR = 2026
#: Degrees of latitude and longitude to a cell.
CELL = 0.25

WELLS = "SELECT COUNTRY, SPUD_DATE, COMP_DATE, LATITUDE, LONGITUDE FROM Oil_and_Natural_Gas_Wells"


@dataclass(frozen=True)
class Well:
    """One well as OGIM lists it."""

    country: str
    #: The day drilling began, and the day the well was completed, as written.
    spud: str | None
    completed: str | None
    latitude: float
    longitude: float


def year_in(day: str | None) -> int | None:
    """Give the year of a day as OGIM writes it: none where it is unknown or cannot be right."""
    if day is None or day.startswith(UNKNOWN) or not day[:4].isdigit():
        return None
    year = int(day[:4])
    return year if FIRST_YEAR <= year <= LAST_YEAR else None


def year_drilled(well: Well) -> int | None:
    """Give the year drilling began, or else the year the well was completed."""
    began = year_in(well.spud)
    return year_in(well.completed) if began is None else began


def decade_of(year: int) -> int:
    """Give the first year of a year's decade."""
    return year - year % 10


@dataclass
class Cell:
    """The wells of one cell: how many by decade, how many undated, and their middle."""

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
            self.decades[decade_of(year)] += 1

    @property
    def wells(self) -> int:
        """Every well of the cell, dated or not."""
        return self.decades.total() + self.undated

    @property
    def middle(self) -> tuple[float, float]:
        """The mean place of its wells, to a hundredth of a degree: about a kilometre."""
        return round(self.latitudes / self.wells, 2), round(self.longitudes / self.wells, 2)


@dataclass
class Tally:
    """Every well counted, by cell and by country."""

    cells: dict[tuple[int, int], Cell] = field(default_factory=dict[tuple[int, int], Cell])
    countries: dict[str, Cell] = field(default_factory=dict[str, Cell])


def tally(wells: Iterable[Well]) -> Tally:
    """Count the wells by cell and by country."""
    made = Tally()
    for well in wells:
        year = year_drilled(well)
        place = int((well.latitude + 90) // CELL), int((well.longitude + 180) // CELL)
        made.cells.setdefault(place, Cell()).add(well, year)
        made.countries.setdefault(well.country, Cell()).add(well, year)
    return made


def read_wells(path: Path) -> Iterator[Well]:
    """Read the wells one by one: the table holds four and a half million."""
    with closing(sqlite3.connect(f"{path.resolve().as_uri()}?mode=ro&immutable=1", uri=True)) as db:
        rows = cast("Iterator[tuple[str, str | None, str | None, float, float]]", db.execute(WELLS))
        for row in rows:
            yield Well(*row)
