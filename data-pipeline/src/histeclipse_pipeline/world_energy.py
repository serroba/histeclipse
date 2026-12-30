"""Publish the commercial part of the Energy Institute's world supply series.

The two OWID exports also contain earlier estimates. Only the 1965 to 2025 World
figures for the nine commercial sources and reported total are approved here.
The approximate 1800 benchmark comes independently from Erker and colleagues.
"""

import csv
import io
import json
import math
from typing import TYPE_CHECKING

from histeclipse_pipeline.energy_history import FIRST_REVIEW
from histeclipse_pipeline.energy_history import PINS as MIX_PINS
from histeclipse_pipeline.header import cited, header
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

PINS = {
    "owid/world.csv": MIX_PINS["world.csv"],
    "owid/world.metadata.json": MIX_PINS["world.metadata.json"],
    "tes/tes.csv": "b25ca84c081eec47de11cc7be7b4cb5edcbc68e3ba70f1e181b13a62780b9751",
    "tes/tes.metadata.json": "d0f81c158a039e5ffba3dd10d54960c0e085b73f3aad80e6f6452510f2d20949",
}
YEARS = range(FIRST_REVIEW, 2026)
SUPPLY = "Total energy supply"
COMMERCIAL = (
    "Other renewables",
    "Biofuels",
    "Solar",
    "Wind",
    "Hydropower",
    "Nuclear",
    "Gas",
    "Oil",
    "Coal",
)


def _value(text: str, column: str, year: int) -> float:
    value = float(text)
    if not math.isfinite(value) or value < 0 or (column == SUPPLY and value == 0):
        msg = f"Invalid {column} for {year}"
        raise ValueError(msg)
    return value


def _annual(data: bytes, columns: tuple[str, ...]) -> dict[str, list[float]]:
    """Read only the named columns and require the full reviewed run in both files."""
    rows = csv.DictReader(io.StringIO(data.decode("utf-8-sig")))
    fields = ["Entity", "Code", "Year", *columns]
    if columns == COMMERCIAL:
        fields.append("Traditional biomass")
    if rows.fieldnames != fields:
        msg = "Unexpected world energy fields"
        raise ValueError(msg)
    points: dict[int, dict[str, float]] = {}
    for row in rows:
        if (row["Entity"], row["Code"]) != ("World", "OWID_WRL"):
            continue
        year = int(row["Year"])
        if year < FIRST_REVIEW:
            continue
        if year in points:
            msg = f"Duplicate world energy year {year}"
            raise ValueError(msg)
        points[year] = {name: _value(row[name], name, year) for name in columns}
    if sorted(points) != list(YEARS):
        msg = "Expected every World year from 1965 to 2025"
        raise ValueError(msg)
    return {name: [points[y][name] for y in YEARS] for name in columns}


def world_energy(mix: bytes, totals: bytes) -> dict[str, Json]:
    """Preserve reported supply independently of any discrepancy with the components."""
    fuel = _annual(mix, COMMERCIAL)
    supply = _annual(totals, (SUPPLY,))[SUPPLY]
    return {
        **header(
            version=1,
            sources=["owidWorldEnergy", "energyInstituteReview2026", "erker2019Energy"],
            credit=(
                "Energy Institute Statistical Review of World Energy 2026, processed by "
                "Our World in Data. The separate 1800 estimate comes from "
                f"{cited('Erker et al. 2019', 'erker2019Energy')}, citing Grübler."
            ),
            licence=(
                "Energy Institute data reusable with attribution. Our World in Data processing "
                "and the 1800 estimate under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)."
            ),
            accessed="2026-12-30",
            changes=(
                "Selected World commercial primary energy supply from 1965, excluding "
                "traditional biomass. Kept the published total and nine sources separately. "
                "Their sum can differ from the total. The approximate 1800 estimate in EJ "
                "includes traditional biomass and is outside the annual series."
            ),
            units="TWh",
        ),
        "first": YEARS[0],
        "last": YEARS[-1],
        "benchmark": {"year": 1800, "approximateEJ": 20},
        "supply": list(supply),
        "fuels": {name: list(values) for name, values in fuel.items()},
    }


def write_world_energy(out: Path, archive: Path) -> int:
    """Verify the reviewed exports and their metadata before writing any public bytes."""
    files = {name: verified((archive / name).read_bytes(), pin, name) for name, pin in PINS.items()}
    result = world_energy(files["owid/world.csv"], files["tes/tes.csv"])
    out.parent.mkdir(parents=True, exist_ok=True)
    _ = out.write_text(
        json.dumps(result, separators=(",", ":"), ensure_ascii=False, allow_nan=False) + "\n",
        encoding="utf-8",
    )
    return len(YEARS)
