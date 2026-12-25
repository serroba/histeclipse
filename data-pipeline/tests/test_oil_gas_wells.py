"""Oil and gas wells by the decade they were drilled (#2077)."""

import sqlite3
from contextlib import closing
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline.oil_gas_wells import (
    Well,
    read_wells,
    tally,
    year_drilled,
    year_in,
)

if TYPE_CHECKING:
    from pathlib import Path


def well(
    spud: str | None = None,
    completed: str | None = None,
    *,
    at: tuple[float, float] = (31.9, -102.1),
    country: str = "UNITED STATES",
) -> Well:
    """Make a well of the Permian basin."""
    return Well(country, spud, completed, *at)


@pytest.mark.parametrize(
    ("day", "year"),
    [
        ("1953-04-02", 1953),
        ("1900-06-01", 1900),
        ("1900-01-01", None),
        (None, None),
        ("", None),
        ("N/A", None),
        ("0201-05-01", None),
        ("2201-05-01", None),
    ],
)
def test_a_day_that_is_unknown_or_impossible_has_no_year(day: str | None, year: int | None) -> None:
    assert year_in(day) == year


def test_a_well_is_dated_by_its_start_or_else_by_its_completion() -> None:
    assert year_drilled(well("1953-04-02", "1954-01-10")) == 1953
    assert year_drilled(well("1900-01-01", "1954-01-10")) == 1954
    assert year_drilled(well("1900-01-01", "1900-01-01")) is None


def test_wells_are_counted_by_cell_and_decade_and_the_undated_apart() -> None:
    near = [well("1953-04-02", at=(31.9, -102.1)), well("1959-12-31", at=(31.8, -102.2))]
    made = tally([*near, well(at=(31.76, -102.15)), well("2011-01-05", at=(-38.5, -69.1))])
    assert len(made.cells) == 2
    cell = made.cells[487, 311]
    assert (cell.decades, cell.undated, cell.wells) == ({1950: 2}, 1, 3)
    assert cell.middle == (31.82, -102.15)


def test_wells_are_counted_by_country() -> None:
    made = tally([well("1953-04-02"), well(), well("1910-02-02", country="ROMANIA")])
    assert {name: (each.wells, each.undated) for name, each in made.countries.items()} == {
        "UNITED STATES": (2, 1),
        "ROMANIA": (1, 0),
    }


def test_wells_are_read_from_the_geopackage(tmp_path: Path) -> None:
    path = tmp_path / "ogim.gpkg"
    with closing(sqlite3.connect(path)) as db:
        db.execute(
            "CREATE TABLE Oil_and_Natural_Gas_Wells"
            "(COUNTRY TEXT, SPUD_DATE TEXT, COMP_DATE TEXT, LATITUDE REAL, LONGITUDE REAL)"
        )
        db.execute(
            "INSERT INTO Oil_and_Natural_Gas_Wells VALUES"
            "('ROMANIA', '1910-02-02', '1900-01-01', 45.0, 25.9)"
        )
        db.commit()
    assert list(read_wells(path)) == [Well("ROMANIA", "1910-02-02", "1900-01-01", 45.0, 25.9)]
