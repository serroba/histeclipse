"""Tests for how much people take from the land and the ground each year (#2080)."""

from typing import TYPE_CHECKING, cast

import pytest
from openpyxl import Workbook

from histeclipse_pipeline.materials_taken import (
    FIRST,
    LAST,
    MATERIALS,
    SHEET,
    Row,
    read_sheet,
    taken_file,
)

if TYPE_CHECKING:
    from pathlib import Path

    from openpyxl.worksheet.worksheet import Worksheet

HEAD = [None, "Population", "GDP", None, *MATERIALS.values(), "Total "]


def _rows() -> list[Row]:
    """Make the sheet: two of each a year, and one more of minerals each year, for a billion."""
    return [
        ["Global material extraction", *[None] * 8],
        ["Year", "[1000]", *[None] * 7],
        HEAD,
        *(
            [year, 1_000_000, 5, None, 2, 2, 2, 2.0 + year - FIRST, 8.0 + year - FIRST]
            for year in range(FIRST, LAST + 1)
        ),
    ]


def test_it_keeps_what_was_taken_and_what_that_is_for_each_person() -> None:
    """The four and their total, a value a year, with no licence claimed for them."""
    made = taken_file(_rows())
    of = cast("dict[str, list[float]]", made["of"])
    assert list(of) == ["biomass", "fossil", "ores", "minerals"]
    assert (of["minerals"][0], of["minerals"][-1]) == (2, 117)
    assert made["total"] == [8 + i for i in range(LAST - FIRST + 1)]
    assert made["eachPerson"] == made["total"]
    assert made["licence"] == "none stated"
    assert made["within"] == {"first": 23, "last": 16}


def test_the_sheet_is_found_though_its_name_starts_with_a_space(tmp_path: Path) -> None:
    """The workbook's other sheets are left alone."""
    book = Workbook()
    book.worksheets[0].title = "Introduction"
    sheet = cast("Worksheet", book.create_sheet(f" {SHEET}"))
    for row in _rows():
        sheet.append(list(row))
    book.save(tmp_path / "data.xlsx")
    assert taken_file(read_sheet(tmp_path / "data.xlsx")) == taken_file(_rows())
    del book[f" {SHEET}"]
    book.save(tmp_path / "other.xlsx")
    with pytest.raises(ValueError, match="no sheet called"):
        _ = read_sheet(tmp_path / "other.xlsx")


def test_it_refuses_a_sheet_it_does_not_know() -> None:
    """Other columns, a year missing, parts that do not add up, or words where a number goes."""
    rows = _rows()
    with pytest.raises(ValueError, match="columns are not"):
        _ = taken_file([[None, "Population", "GDP", None, "Ores", *[None] * 4], *rows[3:]])
    with pytest.raises(ValueError, match="columns are not"):
        _ = taken_file(rows[3:])
    with pytest.raises(ValueError, match="a row a year"):
        _ = taken_file(rows[:-1])
    with pytest.raises(ValueError, match="do not add up to the total in 1900"):
        _ = taken_file([*rows[:3], [FIRST, 1, 1, None, 1, 1, 1, 1, 9], *rows[4:]])
    with pytest.raises(TypeError, match="not a number"):
        _ = taken_file([*rows[:3], [FIRST, 1, 1, None, "much", 1, 1, 1, 9], *rows[4:]])
