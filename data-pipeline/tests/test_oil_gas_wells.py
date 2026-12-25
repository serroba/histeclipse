"""Oil and gas wells by the decade they were drilled (#2077)."""

import json
import sqlite3
from contextlib import closing
from typing import TYPE_CHECKING, cast

import pytest

from histeclipse_pipeline.oil_gas_wells import (
    DECADES,
    Well,
    build,
    only_planned,
    read_diggers,
    read_wells,
    tally,
    year_drilled,
    year_in,
)
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path

USA = "UNITED STATES OF AMERICA"
TABLE = """CREATE TABLE Oil_and_Natural_Gas_Wells
    (COUNTRY TEXT, SPUD_DATE TEXT, COMP_DATE TEXT, LATITUDE REAL, LONGITUDE REAL,
     OGIM_STATUS TEXT, FAC_STATUS TEXT)"""
INSERT = "INSERT INTO Oil_and_Natural_Gas_Wells VALUES (?, ?, ?, ?, ?, ?, ?)"
PLACES = json.dumps(
    {
        "countries": [
            {"iso": "USA", "name": "USA", "at": [39.5, -97.5]},
            {"iso": "PER", "name": "Peru", "at": [-9.2, -75.0]},
        ]
    }
)


def _fuel(energy: list[float], first: int = 2023) -> dict[str, object]:
    return {"from": first, "amount": energy, "energy": energy}


DUG = json.dumps(
    {
        "last": 2025,
        "world": {"oil": _fuel([90, 90, 100]), "gas": _fuel([90, 90, 100])},
        "countries": [
            {"code": "USA", "name": "USA", "at": [39.5, -97.5], "oil": _fuel([9, 9, 100])},
            {"code": "OMN", "name": "Oman", "at": [22.1, 57.3], "oil": _fuel([2, 2, 2])},
            {
                "code": "RUS",
                "name": "Russia",
                "at": [58.3, 44.7],
                "oil": _fuel([40], 2025),
                "gas": _fuel([56], 2025),
            },
            {"code": "SUN", "name": "Soviet Union", "at": [58.3, 44.7], "oil": _fuel([80])},
            {"code": "CUB", "name": "Cuba", "at": [21.6, -79.0], "gas": _fuel([0, 0, 1])},
        ],
    }
)


def well(
    spud: str | None = None,
    completed: str | None = None,
    *,
    at: tuple[float, float] = (31.9, -102.1),
    country: str = USA,
    said: tuple[str | None, str | None] = (None, None),
) -> Well:
    """Make a well of the Permian basin."""
    return Well(country, spud, completed, *at, *said)


@pytest.mark.parametrize(
    ("day", "year"),
    [
        ("1953-04-02", 1953),
        ("1900-06-01", 1900),
        ("1900-01-01", None),
        ("1899-12-30", None),
        (None, None),
        ("", None),
        ("N/A", None),
        ("0201-05-01", None),
        ("2070-05-01", None),
    ],
)
def test_a_day_that_is_unknown_or_impossible_has_no_year(day: str | None, year: int | None) -> None:
    assert year_in(day, USA) == year


def test_a_day_stands_for_an_unknown_one_only_in_the_country_that_writes_it_so() -> None:
    assert year_in("1910-01-01", "ARGENTINA") is None
    assert year_in("1910-01-01", "PERU") == 1910


def test_a_well_is_dated_by_its_start_or_else_by_its_completion() -> None:
    assert year_drilled(well("1953-04-02", "1954-01-10")) == 1953
    assert year_drilled(well("1900-01-01", "1954-01-10")) == 1954
    assert year_drilled(well("1900-01-01", "1900-01-01")) is None


@pytest.mark.parametrize(
    ("status", "said", "planned"),
    [
        ("PROPOSED", "PERMITTED", True),
        ("PROPOSED", None, True),
        ("OTHER", "Expired permit", True),
        ("OTHER", "PLANNED (CANCELLED)", True),
        ("OTHER", "DRY HOLE", False),
        ("OTHER", None, False),
        ("INACTIVE", "TEMPORARY ABANDONMENT (EXPIRED)", False),
        (None, None, False),
    ],
)
def test_a_permit_never_used_is_told_from_a_well(
    status: str | None, said: str | None, *, planned: bool
) -> None:
    assert only_planned(well(said=(status, said))) is planned


def test_wells_are_counted_by_cell_and_decade_and_the_undated_apart() -> None:
    near = [well("1953-04-02", at=(31.9, -102.1)), well("1959-12-31", at=(31.8, -102.2))]
    made = tally([*near, well(at=(31.76, -102.15)), well("2011-01-05", at=(-38.5, -69.1))])
    assert len(made.cells) == 2
    cell = made.cells[487, 311]
    assert (cell.decades, cell.undated, cell.wells) == ({1950: 2}, 1, 3)
    assert cell.middle == (31.82, -102.15)


def test_a_permit_is_counted_as_a_well_only_if_drilling_has_a_date() -> None:
    permit = ("PROPOSED", "PERMITTED")
    made = tally([well(said=permit), well("1984-05-01", said=permit)])
    assert made.planned == 1
    assert made.countries[USA].wells == 1


def test_a_country_that_is_no_more_digs_nothing_now() -> None:
    shares = {each.code: each.share for each in read_diggers(DUG)}
    assert shares == {"USA": 0.5, "OMN": 0.01, "RUS": 0.48, "SUN": 0, "CUB": 0.005}


def test_the_file_holds_the_cells_and_names_the_diggers_with_no_well(tmp_path: Path) -> None:
    source = tmp_path / "ogim.gpkg"
    wells = [
        well("1953-04-02", "1900-01-01"),
        well("1978-04-02"),
        well(),
        well(said=("OTHER", "EXPIRED PERMIT")),
        well("1910-02-02", at=(-4.5, -81.2), country="PERU"),
        well(at=(-9.0, -75.0), country="PERU"),
    ]
    with closing(sqlite3.connect(source)) as db:
        _ = db.execute(TABLE)
        for each in wells:
            row = (each.country, each.spud, each.completed, each.latitude, each.longitude)
            _ = db.execute(INSERT, (*row, each.status, each.said))
        db.commit()
    assert list(read_wells(source)) == wells
    assert build(source, PLACES, DUG, tmp_path / "out") == 3
    made = cast("dict[str, object]", read_json(tmp_path / "out" / "wells.json"))
    assert made["cells"] == [
        [31.9, -102.1, 1, DECADES.index(1950), 1, 0, 1],
        [-9.0, -75.0, 1],
        [-4.5, -81.2, 0, DECADES.index(1910), 1],
    ]
    assert made["countries"] == [
        {"code": "USA", "name": "USA", "at": [39.5, -97.5], "wells": 3, "undated": 1},
        {"code": "PER", "name": "Peru", "at": [-9.2, -75.0], "wells": 2, "undated": 1},
    ]
    # Cuba's part is under a hundredth: in the total, and not named.
    assert made["unlistedShare"] == 0.495
    assert made["unlisted"] == [
        {"code": "RUS", "name": "Russia", "at": [58.3, 44.7], "share": 0.48},
        {"code": "OMN", "name": "Oman", "at": [22.1, 57.3], "share": 0.01},
    ]
    assert made["planned"] == 1
    assert "1 permits with no date" in str(made["changes"])
