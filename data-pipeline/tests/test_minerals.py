"""Tests for the metals and minerals the world digs, and who dug them (#2075)."""

import csv
import io
import json
import zipfile
from typing import TYPE_CHECKING, cast

import pytest
from openpyxl import Workbook

from histeclipse_pipeline.fuel_dug import read_places
from histeclipse_pipeline.minerals import (
    HISTORY,
    MATERIALS,
    NEWEST,
    Figure,
    Material,
    build,
    countries_file,
    join,
    read_history,
    read_summary,
    world_since,
)
from tests.json_values import JsonValue, read_json

if TYPE_CHECKING:
    from collections.abc import Mapping, Sequence
    from pathlib import Path

    from openpyxl.worksheet.worksheet import Worksheet

BY_CODE = {material.code: material for material in MATERIALS}
COPPER, CHROMIUM, PLATINUM = BY_CODE["copper"], BY_CODE["chromium"], BY_CODE["platinum-metals"]
METRIC = "[All values are in metric tons (t) copper content unless otherwise noted]"
PLACES = json.dumps(
    {
        "countries": [
            {"iso": "CHL", "name": "Chile", "at": [-35.7, -71.4]},
            {"iso": "PER", "name": "Peru", "at": [-9.2, -74.4]},
            {"iso": "USA", "name": "USA", "at": [39.5, -98.4]},
            {"iso": "COD", "name": "Democratic Republic of the Congo", "at": [-2.9, 23.6]},
        ]
    }
)


def table(rows: Sequence[Mapping[str, object]]) -> str:
    """Write rows as a CSV table."""
    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=list(rows[0]))
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue()


def zipped(files: dict[str, str | bytes]) -> bytes:
    """Zip files, by name."""
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as archive:
        for name, data in files.items():
            archive.writestr(name, data)
    return out.getvalue()


def workbook(
    sheets: dict[str, tuple[str, dict[int, object]]], above: str = METRIC, year: str = "Year"
) -> bytes:
    """Make a workbook as USGS lays one out: titles, a heading, a row a year, notes after."""
    book = Workbook()
    for name, (column, values) in sheets.items():
        sheet = cast("Worksheet", book.create_sheet(name))
        sheet.append(["STATISTICS"])
        sheet.append([above])
        sheet.append([year, "Primary production", column])
        for when, value in values.items():
            sheet.append([when, 1, value])
        sheet.append(["1See the notes."])
    out = io.BytesIO()
    book.save(out)
    return out.getvalue()


def history(values: dict[int, object]) -> bytes:
    """Data Series 140: every material's workbook, each with the same values."""
    books: dict[str, dict[str, tuple[str, dict[int, object]]]] = {}
    for material in MATERIALS:
        book, sheet, column = material.sheet
        books.setdefault(book, {})[f"{sheet} data"] = (column or "World  production", values)
    return zipped({f"supply_demand/{name}.xlsx": workbook(book) for name, book in books.items()})


def kinds(material: Material) -> list[str]:
    """Name the figures that make a material up, as the summaries do."""
    return list(material.types) if material.parts > 1 else [material.types[0]]


def yearly(first: int, world: float) -> bytes:
    """Make a summary of 2022 to 2024: a table a commodity, for ``first`` and the year after."""
    files: dict[str, str | bytes] = {"world/mcs2022-garne_world.csv": b"Country\rUnited\xcaStates"}
    for stem in {material.stem for material in MATERIALS}:
        rows: list[dict[str, object]] = [
            {
                "Country": "World total (rounded)",
                "Type": kind.title(),
                f"Prod_t_{first}": f"{world:,.0f}",
                f"Prod_t_est_{first + 1}": world,
                "Reserves_t": 5,
            }
            for material in MATERIALS
            if material.stem == stem
            for kind in kinds(material)
        ]
        files[f"world/mcs2022-{stem}_world.csv"] = table(rows)
    return zipped(files)


def in_one(world: float) -> bytes:
    """Make the 2025 summary: one table, with a commodity in carats besides."""
    row: dict[str, object] = {
        "COUNTRY": "World total (rounded)",
        "PROD_2023": world,
        "PROD_EST_ 2024": world,
    }
    rows: list[dict[str, object]] = [
        {"COMMODITY": f"{material.commodities[0]} ", "TYPE": kind, "UNIT_MEAS": "metric tons"} | row
        for material in MATERIALS
        for kind in kinds(material)
    ]
    rows.append({"COMMODITY": "Diamond", "TYPE": "Mine", "UNIT_MEAS": "million carats"} | row)
    return zipped({"MCS2025_World_Data.csv": table(rows)})


def in_rows(given: dict[str, tuple[object, object]]) -> bytes:
    """Make the 2026 summary: a row a figure, the same countries for every material."""
    rows: list[dict[str, object]] = [
        {
            "Section": "World Mine Production",
            "Commodity": material.commodities[-1] if material.parts == 1 else kind,
            "Country": country,
            "Statistics": "Production",
            "Statistics_detail": kind,
            "Unit": "metric tons",
            "Year": year,
            "Value": value,
            "Notes": "Estimated." if year == 2025 else "",
        }
        for material in MATERIALS
        for kind in kinds(material)
        for country, values in given.items()
        for year, value in zip((2024, 2025), values, strict=True)
    ]
    rows.append(rows[0] | {"Section": "Salient Statistics", "Value": 7})
    return table(rows).encode("cp1252")


DUG: dict[str, tuple[object, object]] = {
    "Chile": ("1,000", 1200),
    "Peru": ("NA", 300),
    "Congo (Kinshasa)": ("\u2014", "\u2014"),
    "United States": ("W", "W"),
    "Other countries": (590, 100),
    "World total": ("1,600", "1,600"),
}


def files(**changed: bytes) -> dict[str, bytes]:
    """Give the six sources: 1,000 tonnes to 2021, then 1,000 and 1,600 in the summaries."""
    return {
        HISTORY: history({1900: 100, 1901: "NA", 1902: 300, 2020: 990, 2021: 1000}),
        "mcs2022-world.zip": yearly(2020, 1000),
        "mcs2023-world.zip": yearly(2021, 1000),
        "mcs2024-world.zip": yearly(2022, 1100),
        "mcs2025-world.zip": in_one(1500),
        NEWEST: in_rows(DUG),
    } | {name.replace("_", "-", 1) + ".zip": data for name, data in changed.items()}


def made(folder: Path) -> tuple[dict[str, JsonValue], dict[str, JsonValue]]:
    """Build both files and read them back."""
    assert build(files(), PLACES, folder) == (30, 3)
    world, countries = folder / "minerals.json", folder / "minerals-by-country.json"
    return (
        cast("dict[str, JsonValue]", read_json(world)),
        cast("dict[str, JsonValue]", read_json(countries)),
    )


def entry(file: dict[str, JsonValue], code: str) -> dict[str, JsonValue]:
    """Find a material in a file."""
    materials = cast("list[dict[str, JsonValue]]", file["materials"])
    return next(material for material in materials if material["code"] == code)


def test_joins_each_workbook_to_the_newest_summary_of_each_year(tmp_path: Path) -> None:
    """A gap is null, the summaries carry on after the workbook, and estimates are marked."""
    world, _ = made(tmp_path / "new")
    copper = entry(world, "copper")
    tonnes = cast("list[JsonValue]", copper["tonnes"])
    assert copper["from"] == 1900
    assert tonnes[:3] == [100, None, 300]
    assert len(tonnes) == 126
    assert tonnes[-6:] == [990, 1000, 1100, 1500, 1600, 1600]
    assert copper["summariesFrom"] == 2022
    assert copper["estimated"] == [2025]
    assert "scaledFrom" not in copper
    assert "note" not in copper
    assert world["sources"] == ["usgsDs140", *(f"usgsMcs{year}" for year in range(2022, 2027))]
    assert "at most 0% apart (copper)" in str(world["note"])


def test_scales_what_the_summaries_count_otherwise(tmp_path: Path) -> None:
    """Platinum and palladium, 2,000 t against the six metals' 1,000, are halved, and say so."""
    world, _ = made(tmp_path)
    platinum = entry(world, "platinum-metals")
    assert cast("list[JsonValue]", platinum["tonnes"])[-4:] == [1100, 1500, 1600, 1600]
    assert platinum["scaledFrom"] == 2022
    assert "from 2022 their sum" in str(platinum["note"])
    assert "in 2021, 50%" in str(platinum["note"])


def test_lists_who_dug_it_and_who_does_not_say(tmp_path: Path) -> None:
    """The most first; a dash is nought, and W and NA are not."""
    _, countries = made(tmp_path)
    copper = entry(countries, "copper")
    assert copper["world"] == [1600, 1600]
    assert copper["countries"] == [
        {"code": "CHL", "tonnes": [1000, 1200]},
        {"code": "PER", "tonnes": [None, 300]},
    ]
    assert copper["others"] == [590, 100]
    assert copper["withheld"] == ["USA"]
    assert "unknown" not in copper
    assert "note" not in copper
    assert "production quota" in str(entry(countries, "rare-earths")["note"])
    platinum = entry(countries, "platinum-metals")
    assert platinum["world"] == [3200, 3200]
    assert platinum["counts"] == "platinum and palladium in the ore mined"
    where = cast("list[dict[str, JsonValue]]", countries["countries"])
    assert [country["code"] for country in where] == ["CHL", "PER", "USA"]


def test_lists_a_country_nobody_has_a_figure_for() -> None:
    """NA in both years puts a country under unknown; no others, no field."""
    given: dict[str, tuple[object, object]] = {
        "Chile": (10, 10),
        "Peru": ("NA", "NA"),
        "World total": (10, 10),
    }
    file = countries_file(read_summary(in_rows(given)), read_places(PLACES))
    copper = entry(file, "copper")
    assert copper["unknown"] == ["PER"]
    assert "others" not in copper


def test_refuses_countries_that_do_not_sum_and_names_it_does_not_know() -> None:
    """A table misread would not sum to the world."""
    places = read_places(PLACES)
    short = read_summary(in_rows({"Chile": (10, 10), "World total": (20, 20)}))
    with pytest.raises(ValueError, match="copper: countries sum to 10 of 20 in 2024"):
        _ = countries_file(short, places)
    strange = read_summary(in_rows({"Atlantis": (10, 10), "World total": (10, 10)}))
    with pytest.raises(ValueError, match="Atlantis: no such country"):
        _ = countries_file(strange, places)


def test_reads_thousands_that_only_a_note_tells() -> None:
    """The 2023 summary heads chromium's columns in tonnes and says thousands in a note."""
    rows: list[dict[str, object]] = [
        {
            "Country": "World\u00a0total (rounded)",
            "Type": "Mine production, marketable chromite ore",
            "Prod_t_2021": "42200",
            "Prod_notes": "Units are thousand metric tons, gross weight.",
        }
    ]
    summary = read_summary(zipped({"mcs2023-chrom_world.csv": table(rows)}))
    assert world_since(CHROMIUM, [summary]) == {2021: (42_200_000, False)}


def test_refuses_a_world_total_it_cannot_tell() -> None:
    """Two totals for one figure, or one of platinum and palladium missing."""
    total = Figure("World total", "mine production", 2024, "5", 1.0, estimated=False)
    with pytest.raises(ValueError, match="copper: 2 world totals for 2024"):
        _ = world_since(COPPER, [{"copper": [total, total]}])
    platinum = Figure("World total", "platinum", 2024, "5", 1.0, estimated=False)
    with pytest.raises(ValueError, match="platinum-metals: 1 world totals for 2024"):
        _ = world_since(PLATINUM, [{"platinum": [platinum]}])


def test_refuses_sources_that_do_not_meet() -> None:
    """A missing year, a wide gap, or nothing to scale by."""
    later = dict.fromkeys(range(2021, 2026), (100.0, False))
    assert join(COPPER, {2020: 90.0}, later).common is None
    with pytest.raises(ValueError, match=r"copper: no figure for \[2020\]"):
        _ = join(COPPER, {2019: 90.0}, later)
    with pytest.raises(ValueError, match=r"copper: the sources differ by 1\.25 in 2021"):
        _ = join(COPPER, {2021: 80.0}, later)
    with pytest.raises(ValueError, match="chromium: no year in both sources"):
        _ = join(CHROMIUM, {2020: 90.0}, later)


@pytest.mark.parametrize(
    ("book", "message"),
    [
        (workbook({"Zinc": ("World production", {})}), "no sheet Copper in copper"),
        (workbook({"Copper": ("World use", {})}), "no column world production"),
        (workbook({"Copper": ("World production", {})}, year="When"), "not a table by year"),
        (
            workbook({"Copper": ("World production", {})}, above="[In short tons]"),
            "not a table by year in metric tons",
        ),
    ],
)
def test_refuses_a_workbook_laid_out_otherwise(book: bytes, message: str) -> None:
    """A sheet, a column or a unit that is not there."""
    with pytest.raises(ValueError, match=message):
        _ = read_history(zipped({"supply_demand/copper.xlsx": book}), COPPER)
