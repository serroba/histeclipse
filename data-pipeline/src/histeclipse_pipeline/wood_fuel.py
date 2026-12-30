"""Two distinct FAO world forestry estimates (#2606). Never add charcoal to its feedstock."""

from __future__ import annotations

import csv
import io
import re
from typing import TYPE_CHECKING
from zipfile import ZipFile

from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from pathlib import Path

PIN = "e2e9c4106136055fb389b293cf99fbbacd55c711e5f7ac7d649357d23bf0bb9c"
YEARS = range(1961, 2026)
WOOD = ["1864", "Wood fuel", "5127", "Removals quantity", "m3"]
CHARCOAL = ["1630", "Wood charcoal", "5510", "Production", "t"]
HEADER = (
    "year,wood_fuel_removals_m3,fuel_flag,fuel_note,"
    "wood_charcoal_production_t,charcoal_flag,charcoal_note"
)


def _extract(lines: io.TextIOWrapper) -> str:
    reader = csv.reader(lines)
    fields = next(reader, list[str]())
    if fields[8:] != [f"Y{year}{suffix}" for year in YEARS for suffix in ("", "F", "N")]:
        msg = "Review FAO year and flag columns"
        raise ValueError(msg)
    selected: dict[str, list[str]] = {}
    for row in reader:
        if row[:3] != ["5000", "'001", "World"] or row[3:8] not in (WOOD, CHARCOAL):
            continue
        if len(row) != len(fields) or row[3] in selected:
            msg = "Duplicate or incomplete FAO World row"
            raise ValueError(msg)
        selected[row[3]] = row[8:]
    if selected.keys() != {WOOD[0], CHARCOAL[0]}:
        msg = "Missing World series or changed FAO unit"
        raise ValueError(msg)
    result = [HEADER]
    for i, year in enumerate(YEARS):
        columns = [str(year)]
        for product in (WOOD, CHARCOAL):
            quantity, flag, note = selected[product[0]][3 * i : 3 * i + 3]
            if not re.fullmatch(r"[1-9][0-9]*\.000000", quantity) or flag != "E" or note:
                msg = f"Review FAO estimate for {product[1]} in {year}"
                raise ValueError(msg)
            columns.extend((quantity, flag, note))
        result.append(",".join(columns))
    return "\n".join(result) + "\n"


def write_wood_fuel(out: Path, archive: Path) -> int:
    """Rebuild the two series from the reviewed forestry snapshot."""
    path = archive / "Forestry_E_All_Data.zip"
    snapshot = verified(path.read_bytes(), PIN, path.name)
    with (
        ZipFile(io.BytesIO(snapshot)) as source,
        source.open("Forestry_E_All_Data.csv") as raw,
        io.TextIOWrapper(raw, encoding="utf-8-sig", newline="") as lines,
    ):
        text = _extract(lines)
    out.parent.mkdir(parents=True, exist_ok=True)
    _ = out.write_bytes(text.encode("utf-8"))
    return len(YEARS)
