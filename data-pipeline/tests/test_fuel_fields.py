"""Today's oil and gas fields and coal mines (#2077), read from two small trackers."""

import json
from io import BytesIO
from typing import TYPE_CHECKING, cast

import pytest
from openpyxl import Workbook

from histeclipse_pipeline import fuel_fields
from histeclipse_pipeline.fuel_fields import COAL, OIL_GAS, build, read_sheets, short_name

if TYPE_CHECKING:
    from pathlib import Path

    from openpyxl.worksheet.worksheet import Worksheet

type Cell = str | float | None

PLACES = json.dumps(
    {
        "countries": [
            {"iso": "KWT", "name": "Kuwait", "at": [29, 47]},
            {"iso": "USA", "name": "USA", "at": [39, -97]},
            {"iso": "AUS", "name": "Australia", "at": [-25, 134]},
        ]
    }
)
#: Oil holds 6 petajoules a million barrels, gas 40 a billion cubic metres, and coal 20 a million
#: tonnes, or 25 in Australia, whose last year has no figure.
DUG = json.dumps(
    {
        "world": {
            "coal": {"amount": [1, 10], "energy": [1, 200]},
            "oil": {"amount": [10], "energy": [60]},
            "gas": {"amount": [1], "energy": [40]},
        },
        "countries": [
            {"code": "AUS", "coal": {"amount": [2, None], "energy": [50, None]}},
            {"code": "KWT", "oil": {"amount": [None], "energy": [None]}},
        ],
    }
)

FIELD = ("Unit ID", "Unit Name", "Fuel type", "Country/Area", "Status", "Production start year")
AT = ("Latitude", "Longitude")
MADE = ("Fuel description", "Quantity (converted)", "Units (converted)")
MINE = ("GEM Mine ID", "Mine Name", "Country / Area", "Production (Mtpa)", "Opening Year")
YEARS = tuple(f"Coal Output (Annual, Mt) {year}" for year in range(2025, 2016, -1))
NONE = (None,) * 9


def workbook(sheets: dict[str, list[tuple[Cell, ...]]]) -> bytes:
    """Write a small tracker."""
    book = Workbook()
    book.remove(book.worksheets[0])
    for title, rows in sheets.items():
        sheet = cast("Worksheet", book.create_sheet(title))
        for row in rows:
            sheet.append(row)
    out = BytesIO()
    book.save(out)
    return out.getvalue()


def oil_gas(*made: tuple[Cell, ...]) -> bytes:
    """Write fields of every sort, and two projects: one that stands for its fields, one not."""
    return workbook(
        {
            "Field-level main data": [
                (*FIELD, *AT),
                (
                    "f1",
                    "Burgan Oil and Gas Field (Kuwait)",
                    "oil and gas",
                    "Kuwait",
                    "operating",
                    1946,
                    29.123,
                    47.987,
                ),
                ("f2", "Magwa Oil Field (Kuwait)", "oil", "Kuwait", "operating", 1953, 29.1, 47.9),
                (
                    "f3",
                    "Spraberry Oil and Gas Field (Texas, United States)",
                    "oil and gas",
                    "United States",
                    "operating",
                    "",
                    32,
                    -102,
                ),
                ("f4", "Found Gas Field (Kuwait)", "gas", "Kuwait", "discovered", "", 29, 47),
                ("f5", "Plugged Oil Field (Kuwait)", "oil", "Kuwait", "abandoned", 1960, 29, 47),
                ("f6", "Said Nothing Gas Field (Kuwait)", "gas", "Kuwait", "", 1970, 28, 48),
                ("f7", "Silent Oil Field (Kuwait)", "oil", "Kuwait", None, "", 28, 48),
                ("f8", "Nowhere Oil Field (Kuwait)", "oil", "Kuwait", "operating", 1980, "", ""),
                ("f9", "Coming Oil Field (Kuwait)", "oil", "Kuwait", "operating", 2027, 28, 48),
                (
                    "p1a",
                    "North Dome 1 Gas Field (Kuwait)",
                    "gas",
                    "Kuwait",
                    "operating",
                    1991,
                    26.5,
                    52,
                ),
                (
                    "p1b",
                    "North Dome 2 Gas Field (Kuwait)",
                    "gas",
                    "Kuwait",
                    "discovered",
                    "",
                    26.6,
                    52,
                ),
            ],
            "Field-level production data": [
                ("Unit ID", "Country/Area", *MADE),
                ("f1", "Kuwait", "oil", 500, "million bbl/y"),
                ("f1", "Kuwait", "crude oil", 400, "million bbl/y"),
                ("f1", "Kuwait", "gas", 1000, "million m³/y"),
                ("f1", "Kuwait", "NGL", "", "million bbl/y"),
                ("f2", "Kuwait", "hydrocarbons", 10, "million boe/y"),
                ("f2", "Kuwait", "condensate", 9, "million bbl/y"),
                ("f3", "United States", "gas", 50000, "million m³/y"),
                ("p1a", "Kuwait", "gas", 10000, "million m³/y"),
                *made,
            ],
            "Project-level main data": [
                ("Project ID", "Project Name", *FIELD[2:], *AT, "Units (list of IDs)"),
                (
                    "p1",
                    "North Dome Gas Project (Kuwait)",
                    "gas",
                    "Kuwait",
                    "operating",
                    "",
                    "",
                    "",
                    "p1a, p1b, gone",
                ),
                (
                    "p2",
                    "Greater Burgan Oil Project (Kuwait)",
                    "oil",
                    "Kuwait",
                    "operating",
                    "",
                    29,
                    47,
                    "f1, f2",
                ),
            ],
            "Project-level production data": [
                ("Project ID", "Country/Area", *MADE),
                ("p1", "Kuwait", "gas", 20000, "million m³/y"),
                ("p2", "Kuwait", "oil", 500, "million bbl/y"),
            ],
        }
    )


def coal() -> bytes:
    """Write mines at work, idle, planned and closed; one is listed twice, one misplaced."""
    return workbook(
        {
            "Non-closed mines": [
                (*MINE, "Status", *AT),
                ("m1", "Yallourn Coal Mine", "Australia", "", 1920, "Operating", -38.2, 146.4),
                ("m1", "Yallourn Coal Mine", "Australia", "", 1960, "Operating", -38.2, 146.4),
                ("m1", "Yallourn Coal Mine", "Australia", "", 1900, "Proposed", -38.2, 146.4),
                ("m2", "Jellinbah Coal Mine", "Australia", 0, "TBD", "Mothballed", 22.285, 148.47),
            ],
            "Closed mines": [
                (*MINE, "Closing\nYear", *AT),
                ("m1", "Yallourn Coal Mine", "Australia", "", 1910, 2020, -38.2, 146.4),
                ("m3", "Hazelwood Coal Mine", "Australia", 4, 1971, 2017, -38.3, 146.4),
                ("m4", "Unknown Coal Mine", "Australia", 4, "", 2017, -38.3, 146.4),
            ],
            "Historic Production (2018-2025)": [
                ("GEM Mine ID", *YEARS),
                ("m1", None, 0, 12, 99, *NONE[4:]),
                ("m2", *NONE),
            ],
        }
    )


def made(tmp_path: Path) -> dict[str, object]:
    """Build the file from the two."""
    out = tmp_path / "fuel-fields.json"
    counted = build({OIL_GAS: oil_gas(), COAL: coal()}, PLACES, DUG, out)
    file = cast("dict[str, object]", json.loads(out.read_text(encoding="utf-8")))
    assert counted == (8, 6)
    return file


def test_places_run_from_the_most_energy(tmp_path: Path) -> None:
    """Each has a place, a kind, its years and its energy; what never worked is left out."""
    assert made(tmp_path)["places"] == [
        [29.12, 47.99, 1, 1946, None, 3040],
        [32, -102, 2, None, None, 2000],
        # The project stands for its fields: the year of the first, and where that one is.
        [26.5, 52, 2, 1991, None, 800],
        [-38.2, 146.4, 0, 1920, None, 300],
        [-38.3, 146.4, 0, 1971, 2017, 100],
        [29.1, 47.9, 1, 1953, None, 61],
        [-22.29, 148.47, 0, None, None, None],
        [28, 48, 2, 1970, None, None],
    ]


def test_what_is_said_of_them(tmp_path: Path) -> None:
    """The file says how much is dated, which countries are not, and what was left out."""
    file = made(tmp_path)
    assert (file["first"], file["last"]) == (1920, 2025)
    assert file["dated"] == {"fields": 0.661, "mines": 1.0}
    assert file["undated"] == [
        {"code": "USA", "name": "USA", "at": [39, -97], "fields": 1, "undated": 1}
    ]
    assert file["named"] == [
        [0, "Burgan", "Kuwait"],
        [2, "North Dome", "Kuwait"],
        [3, "Yallourn", "Australia"],
        [4, "Hazelwood", "Australia"],
        [5, "Magwa", "Kuwait"],
        [7, "Said Nothing", "Kuwait"],
    ]
    changes = str(file["changes"])
    assert "1 closed coal mines with no opening or closing year" in changes
    assert "1 places with no coordinates and 1 opened after 2025" in changes


def test_a_unit_never_seen_stops_the_build(tmp_path: Path) -> None:
    """An amount is never read in the wrong unit."""
    files = {OIL_GAS: oil_gas(("f2", "Kuwait", "oil", 1, "tonnes")), COAL: coal()}
    with pytest.raises(ValueError, match="unknown units: tonnes"):
        _ = build(files, PLACES, DUG, tmp_path / "out.json")


def test_names_lose_what_the_tracker_adds() -> None:
    """A name on the globe is the place's own."""
    assert short_name("Ghawar Oil and Gas Project (Saudi Arabia)") == "Ghawar"
    assert short_name("Spraberry (Trend Area) Oil Field (Texas, United States)") == "Spraberry"
    assert short_name("Baal Bone mine") == "Baal Bone"


def test_the_first_of_two_columns_alike_counts() -> None:
    """The yearly sheet repeats a column's name; a short row leaves the rest blank."""
    sheets = read_sheets(workbook({"One ": [("a", "a", "b"), (1, 2), (None, "")]}))
    assert sheets == {"One": [{"a": 1, "b": None}]}


def test_no_energy_is_no_share() -> None:
    """Nothing is claimed of places with no output."""
    assert fuel_fields._share([]) == 0  # noqa: SLF001  # pyright: ignore[reportPrivateUsage]
