"""How much people take from the land and the ground each year (#2080).

One file, ``extraction/materials-taken.json``: the world's biomass, fossil fuels, ores and other
minerals taken each year from 1900 to 2015, by weight, from the workbook that goes with
[Krausmann et al. 2018](doi:10.1016/j.gloenvcha.2018.07.003). The workbook and its page state no
licence; the figures are used here with their credit, rounded, as Oxford's Roman mines are
(#2079). Its other sheets, of what is in use and what is thrown away, are left out.

The weights are what the paper calls used extraction: all that was cut, grazed, mined and
quarried for use, without water or air. An ore counts with the rock its metal is in. The authors
reckon the world's total good to within 23% in 1900 and 16% in 2015 (the technical notes in the
workbook, section S2).
"""

import json
from typing import TYPE_CHECKING, cast

from openpyxl import load_workbook

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.extraction import significant
from histeclipse_pipeline.header import cited, cited_doi, header

if TYPE_CHECKING:
    from collections.abc import Iterable, Sequence
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

type Row = Sequence[object]

WORKBOOK = "Online_data_Krausmann_et_al_2018.xlsx"
URL = (
    "https://boku.ac.at/fileadmin/data/H03000/H73000/H73700/Data_Download/Data/"
    "Online_data_Krausmann_et_al_2018.xlsx"
)
SHA256 = "8b6dff61c4bab8c28f98c881a326cf6fc2e915aef6fbb76fa6119be9252cf930"
SHEET = "Material extraction & use"
ACCESSED = "2026-12-26"
LICENCE = "none stated"
FIRST, LAST = 1900, 2015
#: The file's names for the materials, with the sheet's: its columns E to H.
MATERIALS = {
    "biomass": "Biomass",
    "fossil": "Fossil energy carriers",
    "ores": "Ores",
    "minerals": "Non-metallic minerals",
}
YEAR, PEOPLE, TOTAL = 0, 1, 8
COLUMNS = {name: 4 + i for i, name in enumerate(MATERIALS)}
#: How far the four may be from their total, gigatonnes: the rounding of the sheet's own sums.
ROUNDING = 1e-6
#: How far off the total may be, per cent either way: the authors' outer bounds.
WITHIN: dict[str, Json] = {"first": 23, "last": 16}


def _number(cell: object) -> float:
    if isinstance(cell, bool) or not isinstance(cell, int | float):
        msg = f"{cell!r} is not a number"
        raise TypeError(msg)
    return float(cell)


def read_years(rows: Iterable[Row]) -> list[Row]:
    """Find the sheet's row for each year, once its headings are the ones expected."""
    listed = list(rows)
    head = next((row for row in listed if str(row[PEOPLE]).strip() == "Population"), None)
    expected = [*MATERIALS.values(), "Total"]
    if head is None or [str(cell).strip() for cell in head[4 : TOTAL + 1]] != expected:
        msg = f"the sheet's columns are not {', '.join(expected)}"
        raise ValueError(msg)
    years = [row for row in listed if isinstance(row[YEAR], int)]
    if [row[YEAR] for row in years] != list(range(FIRST, LAST + 1)):
        msg = f"the sheet does not run from {FIRST} to {LAST}, a row a year"
        raise ValueError(msg)
    return years


def taken_file(rows: Iterable[Row]) -> dict[str, Json]:
    """Build the file from the sheet's rows."""
    years = read_years(rows)
    for row in years:
        parts = sum(_number(row[column]) for column in COLUMNS.values())
        if abs(parts - _number(row[TOTAL])) > ROUNDING:
            msg = f"the four do not add up to the total in {row[YEAR]}"
            raise ValueError(msg)
    return {
        **header(
            version=1,
            sources=["krausmannFlows"],
            credit=(
                f"{cited_doi('Krausmann et al. 2018', '10.1016/j.gloenvcha.2018.07.003')}, From "
                "resource extraction to outflows of wastes and emissions: The socioeconomic "
                "metabolism of the global economy, 1900-2015, Global Environmental Change 52, "
                f"131-140; its {cited('online data', 'krausmannFlows')}, version 1.1, Institute "
                "of Social Ecology, BOKU University, Vienna"
            ),
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                "Only what was taken is kept, of the workbook's four tables, to three significant "
                "figures; the tonnes for each person worked out from the population it gives"
            ),
            units={"taken": "Gt/yr", "eachPerson": "t/yr", "within": "%"},
        ),
        "note": (
            "Estimates, not counts, of all that was cut, grazed, mined and quarried for use, ores "
            "with the rock their metal is in. Water, air and what was moved but not used are not "
            "in it. No licence is stated for these figures: ask their authors before you use them "
            "elsewhere."
        ),
        "first": FIRST,
        "last": LAST,
        "within": WITHIN,
        "total": [significant(_number(row[TOTAL]), 3) for row in years],
        "of": {
            name: [significant(_number(row[column]), 3) for row in years]
            for name, column in COLUMNS.items()
        },
        # Gigatonnes over thousands of people.
        "eachPerson": [
            significant(_number(row[TOTAL]) * 1e6 / _number(row[PEOPLE]), 3) for row in years
        ],
    }


def read_sheet(workbook: Path) -> list[Row]:
    """Read the sheet of what was taken, whose name has a space before it in the workbook."""
    book = load_workbook(workbook, read_only=True, data_only=True)
    found = next((sheet for sheet in book.worksheets if sheet.title.strip() == SHEET), None)
    if found is None:
        msg = f"{workbook.name} has no sheet called {SHEET}"
        raise ValueError(msg)
    return [
        row
        for row in cast("Iterable[Row]", found.iter_rows(max_col=TOTAL + 1, values_only=True))
        if len(row) > TOTAL
    ]


def write_materials_taken(out: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Download the workbook, checked against its SHA-256, and write the file; count its years."""
    made = taken_file(read_sheet(cached(URL, SHA256, cache / WORKBOOK)))
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = out.write_text(body, encoding="utf-8")
    return len(cast("list[Json]", made["total"]))
