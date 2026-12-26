"""Groundwater (#2081): wells lined up by the square, aquifers matched to their trend."""

import io
import struct
import zipfile
from typing import TYPE_CHECKING, cast

import numpy as np
import pytest
from openpyxl import Workbook

from histeclipse_pipeline.groundwater import (
    FIRST,
    LAST,
    OUTLINES,
    TABLES,
    WELLS,
    Trend,
    aquifers,
    groundwater_file,
    lined_up,
    outline,
    read_trends,
    read_wells,
    squares,
)

if TYPE_CHECKING:
    from pathlib import Path

HEAD = "StnID,Lat,Lon,IntegerYear,"
SPAN = LAST - FIRST + 1


def wells_archive(folder: Path, depths: list[str], heights: list[str]) -> Path:
    """Write the wells' archive with the rows given in each of its two tables."""
    path = folder / WELLS
    with zipfile.ZipFile(path, "w") as files:
        files.writestr("AnnualDepthToGroundwater.csv", "\n".join([f"{HEAD}Depth", *depths]))
        files.writestr("AnnualGroundwaterElevation.csv", "\n".join([f"{HEAD}Height", *heights]))
    return path


def tables_archive(
    folder: Path, rows: list[tuple[str | float, ...]], head: str = "Study area"
) -> Path:
    """Write the makers' tables with the trends given."""
    book, sheet = Workbook(), io.BytesIO()
    page = book.active
    assert page is not None
    for row in [
        (head, "Area (km2)", "Number of monitoring wells ", "Density", "Median slope"),
        *rows,
        (None, None),
    ]:
        page.append(row)
    book.save(sheet)
    path = folder / TABLES
    with zipfile.ZipFile(path, "w") as files:
        files.writestr("Supplementary_Table_16.xlsx", sheet.getvalue())
    return path


def shapes_archive(folder: Path, shapes: list[tuple[str, str, float, float, float]]) -> Path:
    """Write a square aquifer for each name, larger one, west, south and width given."""
    shp, dbf = bytearray(100), bytearray()
    for number, (name, broader, west, south, wide) in enumerate(shapes, 1):
        corners = [(0, 0), (0, 1), (1, 1), (1, 0), (0, 0)]
        ring = [(west + x * wide, south + y * wide) for x, y in corners]
        body = struct.pack("<i4d2i", 5, west, south, west + wide, south + wide, 1, len(ring))
        body += struct.pack("<i", 0) + b"".join(struct.pack("<2d", *each) for each in ring)
        shp += struct.pack(">2i", number, len(body) // 2) + body
        dbf += b" " + name.encode().ljust(60) + broader.encode().ljust(60)
    fields = b"".join(
        name.ljust(11, b"\0") + b"C" + bytes(4) + bytes([60]) + bytes(15)
        for name in (b"Aquifer", b"Broader")
    )
    head = struct.pack("<4B I H H", 3, 124, 1, 1, len(shapes), 32 + len(fields) + 1, 121)
    path = folder / OUTLINES
    with zipfile.ZipFile(path, "w") as files:
        files.writestr("jasechko_et_al_2024_aquifers.shp", bytes(shp))
        files.writestr(
            "jasechko_et_al_2024_aquifers.dbf", head.ljust(32, b"\0") + fields + b"\r" + bytes(dbf)
        )
    return path


def test_given_both_tables_then_deeper_is_more_in_each(tmp_path: Path) -> None:
    """A height above the sea is turned round; years before 1950 are left out."""
    archive = wells_archive(
        tmp_path, ["a,10.5,20.5,1949,3", "a,10.5,20.5,1950,4"], ["a,-1,-2,2022,120.5"]
    )
    well, year, depth, lat, lon = read_wells(archive)
    # The same number in the other table is another well.
    assert well.tolist() == [0, 1]
    assert year.tolist() == [1950, 2022]
    assert depth.tolist() == [4, -120.5]
    assert (lat.tolist(), lon.tolist()) == ([10.5, -1], [20.5, -2])


def test_given_other_columns_then_the_wells_are_refused(tmp_path: Path) -> None:
    """A changed table is not read as the one we know."""
    path = tmp_path / WELLS
    with zipfile.ZipFile(path, "w") as files:
        files.writestr("AnnualDepthToGroundwater.csv", "Well,Year\n")
    with pytest.raises(ValueError, match="unexpected columns in AnnualDepth"):
        _ = read_wells(path)


def square_of(spells: list[tuple[int, int, float]]) -> tuple[list[int], list[int], list[float]]:
    """Give wells that each drop by a tenth of a metre a year: from, to, and depth in 2000."""
    wells: list[int] = []
    years: list[int] = []
    depths: list[float] = []
    for well, (start, stop, deep) in enumerate(spells):
        for year in range(start, stop + 1):
            wells.append(well)
            years.append(year)
            depths.append(deep + (year - 2000) / 10)
    return wells, years, depths


def test_given_wells_that_come_and_go_then_the_square_keeps_its_own_change() -> None:
    """Shallow wells give way to deep ones: the change is the wells', not of who is measured."""
    spells = [(1960, 2005, 5.0 + i) for i in range(6)] + [(1995, 2022, 90.0 + i) for i in range(6)]
    wells, years, depths = square_of(spells)
    found = lined_up(np.array(wells), np.array(years), np.array(depths))
    assert found is not None
    assert len(found) == SPAN
    # No wells before 1960; then a tenth of a metre a year, in tenths of a metre.
    assert found[:10] == [None] * 10
    assert found[10:] == [year - 2000 for year in range(1960, 2023)]


def test_given_spells_no_well_links_then_the_earlier_is_left_out() -> None:
    """Without a shared well, how far apart two spells are is anyone's guess."""
    spells = [(1950, 1975, 5.0 + i) for i in range(6)] + [(1980, 2022, 90.0 + i) for i in range(6)]
    wells, years, depths = square_of(spells)
    found = lined_up(np.array(wells), np.array(years), np.array(depths))
    assert found is not None
    assert set(found[:30]) == {None}
    assert found[30:] == [year - 2000 for year in range(1980, 2023)]


def test_given_too_few_wells_or_years_then_no_square() -> None:
    """Four wells, or nothing in 2000, or a short record, say too little."""
    for spells in (
        [(1960, 2022, 5.0)] * 4,
        [(1960, 1999, 5.0)] * 6,
        [(1995, 2010, 5.0)] * 6,
        [(1950, 1975, 5.0)] * 6 + [(1995, 2010, 90.0)] * 6,
    ):
        wells, years, depths = square_of(spells)
        assert lined_up(np.array(wells), np.array(years), np.array(depths)) is None


def test_given_wells_then_they_are_put_together_by_the_degree(tmp_path: Path) -> None:
    """Squares go south to north, named by their south-west corner; short wells do not count."""
    rows = [
        f"{place}{well},{lat},{lon},{year},{year / 10}"
        for place, lat, lon in (("n", 40.2, -100.7), ("s", -3.5, 12.5))
        for well in range(6)
        for year in range(1980, 2023)
    ]
    short = [f"x,40.2,-100.7,{year},900" for year in range(2000, 2005)]
    made = squares(read_wells(wells_archive(tmp_path, [*rows, *short], [])))
    assert [cast("list[object]", row)[:3] for row in made] == [[-4, 12, 6], [40, -101, 6]]


def test_given_aquifers_then_each_has_its_trend_the_largest_first(tmp_path: Path) -> None:
    """A part of a larger aquifer is named with it; a small one keeps its shape."""
    trends = read_trends(
        tables_archive(
            tmp_path, [("Small (Big one)", 9, 2, "x", 0.456), ("Wide  one", 900, 40, "x", -0.1)]
        )
    )
    assert trends["Wide one"] == Trend(slope=-0.1, wells=40, area=900)
    shapes = shapes_archive(
        tmp_path, [("Small", "Big one", 10, 50, 0.1), ("Wide one", "-", 0, 0, 2)]
    )
    assert aquifers(shapes, trends) == [
        ["Wide one", -0.1, 40, [[0, 0, 200, 0, 0, 200, -200, 0]]],
        ["Small (Big one)", 0.46, 2, [[5000, 1000, 10, 0, 0, 10, -10, 0]]],
    ]


def test_given_names_that_do_not_match_or_a_speck_then_it_stops(tmp_path: Path) -> None:
    """No aquifer is dropped, or given another's trend, without a word."""
    trend = Trend(slope=0.1, wells=3, area=5)
    shapes = shapes_archive(tmp_path, [("One", "-", 0, 0, 2), ("Dot", "", 5, 5, 0.001)])
    with pytest.raises(ValueError, match="do not match"):
        _ = aquifers(shapes, {"One": trend})
    with pytest.raises(ValueError, match="nothing left of Dot"):
        _ = aquifers(shapes, {"One": trend, "Dot": trend})
    with pytest.raises(ValueError, match="unexpected columns"):
        _ = read_trends(tables_archive(tmp_path, [], head="Aquifer"))


def test_given_a_ring_then_corners_near_the_line_go() -> None:
    """Its first corner, then each step on, in hundredths of a degree."""
    ring = [(0.0, 0.0), (0.5, 0.01), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0), (0.0, 0.0)]
    assert outline(ring, 0.05) == [0, 0, 0, 100, 100, 0, 0, -100]


def test_given_the_parts_then_the_file_says_whose_they_are_and_what_changed() -> None:
    """The credit, the licence and the changes go with the figures."""
    made = groundwater_file([], [])
    assert made["licence"] == "CC BY 4.0"
    assert "10.5281/zenodo.10003697" in str(made["credit"])
    assert (made["first"], made["last"], made["against"]) == (1950, 2022, 2000)
