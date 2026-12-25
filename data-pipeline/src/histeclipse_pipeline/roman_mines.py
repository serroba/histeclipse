"""The mines of the Roman Empire, each with what it dug and the years it worked (#2079).

One file, ``roman-mines.json``, from the [Oxford Roman Economy Project](oxrepMines2025)'s database
of Roman mines, version 3.0. Its page states no licence; it is used here with its credit.

Little is known of when most of them worked: 239 of 1,399 have a year. The database gives a mine up
to four, and they are kept as they are: the earliest and the latest it can have opened, and the
earliest and the latest it can have closed. Its own words for a period ("Roman") are not turned
into years.
"""

import json
from typing import TYPE_CHECKING, cast

from openpyxl import load_workbook

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.header import header

if TYPE_CHECKING:
    from collections.abc import Iterable
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

type Row = dict[str, object]

WORKBOOK = "oxrep_mines_3.0_-_20250408.xlsx"
URL = f"https://oxrep.web.ox.ac.uk/sites/g/files/vzsiac3281/files/{WORKBOOK}"
SHA256 = "802e35d0abef469fb7683b3b82b1638224db059f19919a2e245ce44ec757815a"
ACCESSED = "2026-12-25"
CREDIT = (
    "Wilson, A. I. (2025). Database of Roman mines, Version 3.0 (OxREP databases), Oxford Roman "
    "Economy Project, https://oxrep.site.ox.ac.uk/mines-database. Copyright University of Oxford"
)
LICENCE = "none stated"
#: The metals, in the order a mine is coloured by the first it dug, with the database's columns.
METALS = {
    "gold": "metalMinedGold",
    "silver": "metalMinedSilver",
    "lead": "metalMinedLead",
    "copper": "metalMinedCopper",
    "tin": "metalMinedTin",
    "iron": "metalMinedIron",
    "zinc": "metalMinedZinc",
    "mercury": "metalMinedMercuryCinnabar",
}
#: The years the database gives, in the order the file has them.
YEARS = (
    "notBeforeOpeningDate",
    "notAfterOpeningDate",
    "notBeforeClosingDate",
    "notAfterClosingDate",
)
#: What the file calls them.
YEARS_AS = ("openedFrom", "openedBy", "closedFrom", "closedBy")


def astronomical(value: object) -> int | None:
    """Turn a year as the database writes it, -30 for 30 BCE, into one with a year nought."""
    if not isinstance(value, int):
        return None
    return value + 1 if value < 0 else value


def metals_of(row: Row) -> list[int]:
    """List what it dug, by place in METALS. Gold's column holds words, the others true or false."""
    return [
        i for i, column in enumerate(METALS.values()) if str(row[column]).strip().upper() == "TRUE"
    ]


def _text(value: object) -> str:
    return " ".join(str(value).split()) if value is not None else ""


def mine_of(row: Row) -> list[Json] | None:
    """Build a mine's row of the file; None where the database does not say where it is."""
    latitude, longitude = row["latitude"], row["longitude"]
    if not isinstance(latitude, int | float) or not isinstance(longitude, int | float):
        return None
    return [
        round(float(latitude), 3),
        round(float(longitude), 3),
        _text(row["site"]),
        _text(row["country"]),
        cast("list[Json]", metals_of(row)),
        *(astronomical(row[column]) for column in YEARS),
    ]


def mines_file(rows: Iterable[Row]) -> dict[str, Json]:
    """Build the file from the database's rows."""
    listed = list(rows)
    mines = [mine for mine in map(mine_of, listed) if mine is not None]
    return {
        **header(
            version=1,
            sources=["oxrepMines2025"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                "Kept: name, country, place (to three decimals), metals and years, with 1 BCE as "
                f"the year 0; {len(listed) - len(mines)} mines with no place left out"
            ),
            units={"years": "astronomical: 1 BCE is 0"},
        ),
        "metals": list(METALS),
        "columns": ["latitude", "longitude", "name", "country", "metals", *YEARS_AS],
        "mines": cast("list[Json]", mines),
    }


def read_rows(workbook: Path) -> list[Row]:
    """Read the database's one sheet, a row for each mine."""
    sheet = load_workbook(workbook, read_only=True, data_only=True).worksheets[0]
    head, *rows = cast("Iterable[tuple[object, ...]]", sheet.iter_rows(values_only=True))
    names = [str(name) for name in head]
    return [dict(zip(names, row, strict=True)) for row in rows if any(row)]


def write_roman_mines(out: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Download the database, checked against its SHA-256, and write the file; count its mines."""
    made = mines_file(read_rows(cached(URL, SHA256, cache / WORKBOOK)))
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = out.write_text(body, encoding="utf-8")
    return len(cast("list[Json]", made["mines"]))
