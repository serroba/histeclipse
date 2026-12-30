"""Stage world primary energy from 1800 for private review (#2581).

OWID's world row combines two source regimes. Keep its actual dates and the
biomass assumption. A world supply series cannot extend the UN final-use map.
"""

import csv
import io
import json
from decimal import Decimal, InvalidOperation
from typing import TYPE_CHECKING, cast

from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

PINS = {
    "world.csv": "70195ae8c0376f0ce2175117b524339a2242f8d15f95c43ab6eb6b35b58b8a48",
    "world.metadata.json": "c2be1c064de7ec3a5ea2dad4edcc2ec4ed68e73b20cfc1f058486fd48b41d529",
}
FUELS = (
    "Other renewables",
    "Biofuels",
    "Solar",
    "Wind",
    "Hydropower",
    "Nuclear",
    "Gas",
    "Oil",
    "Coal",
    "Traditional biomass",
)
FIRST_REVIEW = 1965
LAST_BIOMASS = 2015
YEARS = (*range(1800, 1961, 10), *range(FIRST_REVIEW, 2026))
TJ_PER_TWH = 3600


def _tj(value: str) -> Decimal | None:
    if not value:
        return None
    try:
        number = Decimal(value)
    except InvalidOperation as exc:
        msg = f"Invalid energy value {value!r}"
        raise ValueError(msg) from exc
    if not number.is_finite() or number < 0:
        msg = f"Expected finite non-negative primary energy, got {number}"
        raise ValueError(msg)
    return number * TJ_PER_TWH


def _point(year: int, values: list[Decimal | None]) -> dict[str, Json]:
    known = [v for v in values if v is not None]
    return {
        "year": year,
        "supply": "reconstruction" if year < FIRST_REVIEW else "statisticalReview",
        "biomass": "heldAt2015" if year > LAST_BIOMASS else "reconstruction",
        "tj": [None if v is None else float(v) for v in values],
        "includingBiomassTJ": float(sum(known)) if len(known) == len(FUELS) else None,
    }


def world_history(data: bytes) -> list[dict[str, Json]]:
    """Select the world series only and retain zero, missing and held values separately."""
    rows = csv.reader(io.StringIO(data.decode("utf-8-sig")))
    if next(rows, None) != ["Entity", "Code", "Year", *FUELS]:
        msg = "Unexpected primary energy fields"
        raise ValueError(msg)
    points: dict[int, list[Decimal | None]] = {}
    for entity, code, label, *fields in rows:
        if entity != "World" and code != "OWID_WRL":
            continue
        if (entity, code) != ("World", "OWID_WRL") or len(fields) != len(FUELS):
            msg = f"Malformed world row for {label}"
            raise ValueError(msg)
        year = int(label)
        if year in points:
            msg = f"Duplicate world year {year}"
            raise ValueError(msg)
        points[year] = [_tj(v) for v in fields]
    if sorted(points) != list(YEARS):
        msg = "World dates changed, review the benchmark years and source break"
        raise ValueError(msg)
    baseline = points[LAST_BIOMASS][-1]
    if baseline is None or any(points[y][-1] != baseline for y in YEARS if y > LAST_BIOMASS):
        msg = "Recheck the constant biomass assumption after 2015"
        raise ValueError(msg)
    return [_point(year, points[year]) for year in YEARS]


def stage_world_history(archive: Path, out: Path) -> int:
    """Verify both files and keep the combined edition in the private archive."""
    if archive.resolve() / "staged" not in out.resolve().parents:
        msg = "Stage world energy inside the private archive under staged/"
        raise ValueError(msg)
    files = {
        name: verified((archive / "owid" / name).read_bytes(), pin, name)
        for name, pin in PINS.items()
    }
    points = world_history(files["world.csv"])
    chart = cast("dict[str, dict[str, str]]", json.loads(files["world.metadata.json"]))["chart"]
    record = {
        "schemaVersion": 1,
        "credit": (
            "Our World in Data, after Energy Transitions by Vaclav Smil, Appendix A, 2017, and "
            "Energy Institute Statistical Review of World Energy 2026"
        ),
        "url": chart["originalChartUrl"],
        "accessed": "2026-12-30",
        "sha256": PINS,
        "licence": "Private review only. Redistribution of the combined edition is on hold.",
        "measure": "World primary energy by source, including traditional biomass",
        "units": "TJ",
        "changes": "World rows only. Multiply TWh by 3600. Sum only complete rows. No gap filling.",
        "fuels": FUELS,
        "points": points,
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    _ = out.write_text(json.dumps(record, separators=(",", ":"), allow_nan=False) + "\n")
    return len(points)
