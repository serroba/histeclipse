"""Tests for the mines of the Roman Empire (#2079)."""

from typing import TYPE_CHECKING, cast

from openpyxl import Workbook

from histeclipse_pipeline.roman_mines import (
    METALS,
    YEARS,
    Row,
    astronomical,
    metals_of,
    mines_file,
    read_rows,
)

if TYPE_CHECKING:
    from pathlib import Path


def _mine(**given: object) -> Row:
    return {
        "site": "Riotinto",
        "country": "Spain",
        "latitude": 37.70395454,
        "longitude": -6.58569922,
        **dict.fromkeys(METALS.values(), False),
        **dict.fromkeys(YEARS),
        **given,
    }


def test_years_gain_a_year_nought_and_words_are_not_years() -> None:
    """30 BCE is -29 to an astronomer; a cell with words, or nothing, gives no year."""
    assert [astronomical(year) for year in (-30, -1, 1, 106)] == [-29, 0, 1, 106]
    assert astronomical("Roman") is None
    assert astronomical(None) is None


def test_golds_words_and_the_other_metals_ticks_are_both_read() -> None:
    """Gold's column holds the words TRUE, FALSE and ?, the others true or false."""
    assert metals_of(_mine(metalMinedGold="TRUE", metalMinedCopper=True)) == [0, 3]
    assert metals_of(_mine(metalMinedGold="FALSE")) == []
    assert metals_of(_mine(metalMinedGold="?", metalMinedTin=None)) == []


def test_a_mine_keeps_its_years_as_given_and_one_with_no_place_is_left_out() -> None:
    """The unknown years stay unknown, and the file says how many mines were left out."""
    made = mines_file(
        [
            _mine(site=" Las  Médulas ", notBeforeOpeningDate=-30, notAfterClosingDate=250),
            _mine(latitude=None),
        ]
    )
    assert made["mines"] == [[37.704, -6.586, "Las Médulas", "Spain", [], -29, None, None, 250]]
    assert "1 mines with no place left out" in cast("str", made["changes"])
    assert made["licence"] == "none stated"


def test_the_sheet_is_read_by_its_headings_without_its_empty_rows(tmp_path: Path) -> None:
    """Each row becomes a mine under the names in the first."""
    book = Workbook()
    sheet = book.worksheets[0]
    for row in (["mineID", "site"], [1, "Aljustrel"], [None, None]):
        sheet.append(row)
    book.save(tmp_path / "mines.xlsx")
    assert read_rows(tmp_path / "mines.xlsx") == [{"mineID": 1, "site": "Aljustrel"}]
