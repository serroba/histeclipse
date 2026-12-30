"""World generator output (#2593). Never extend the reconstruction into IEA-backed years."""

import csv
import io
import json
import math
from typing import TYPE_CHECKING, cast

from histeclipse_pipeline.header import cited, header
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

PINS = {
    "generation.csv": "50d5d8eb0b22c6ede1553f190705dd911f5aba5c4227bc4bc7cdf04b10ea6d53",
    "generation.metadata.json": "14af4e61396d6ae8088d584e2b241b900399cd82862af62265ed8157a61e5c45",
    "ei.parquet": "aa2a06996636078d66b8a86873e844d321c7d1aac77bd80d2f470957455ae7e2",
}
EARLY = range(1900, 1960)
MODERN = range(1985, 2026)


def _series(rows: list[tuple[int, str]], years: range) -> list[Json]:
    """Require each selected year exactly once, without filling missing values."""
    if sorted(y for y, _ in rows) != list(years):
        msg = "Missing or duplicate World generation year"
        raise ValueError(msg)
    values = [float(value) for _, value in sorted(rows)]
    if not all(math.isfinite(v) and v > 0 for v in values):
        msg = "Invalid electricity production"
        raise ValueError(msg)
    return list(values)


def _reconstruction(data: bytes) -> list[Json]:
    reader = csv.DictReader(io.StringIO(data.decode("utf-8-sig")))
    if reader.fieldnames != ["Entity", "Code", "Year", "Total electricity"]:
        msg = "Unexpected generation fields"
        raise ValueError(msg)
    return _series(
        [
            (int(row["Year"]), row["Total electricity"])
            for row in reader
            if row["Entity"] == "World" and row["Code"] == "OWID_WRL" and int(row["Year"]) in EARLY
        ],
        EARLY,
    )


def _modern(path: Path) -> list[Json]:
    """Use only the review's gross World output. Its first non-null value is in 1985."""
    import duckdb  # noqa: PLC0415 - loaded only by this command

    with duckdb.connect() as db:
        rows = cast(
            "list[tuple[int, str]]",
            db.execute(
                """SELECT year, CAST(electricity_generation_twh AS VARCHAR)
                   FROM read_parquet(?) WHERE country = 'World'
                   AND electricity_generation_twh IS NOT NULL""",
                [str(path)],
            ).fetchall(),
        )
    return _series(rows, MODERN)


def write_world_electricity(out: Path, archive: Path) -> int:
    """Verify every input before replacing the two separately dated blocks."""
    blobs = {name: verified((archive / name).read_bytes(), pin, name) for name, pin in PINS.items()}
    result: dict[str, Json] = {
        **header(
            version=1,
            sources=["pinto2023Electricity", "owidElectricity", "energyInstituteReview2026"],
            credit=(
                f"© 2023 The Authors, {cited('Pinto et al. 2023', 'pinto2023Electricity')}, "
                "supplementary table B10, via Our World in Data. Energy Institute Statistical "
                "Review of World Energy 2026, processed by Our World in Data."
            ),
            licence=(
                "Reconstruction and Our World in Data processing under CC BY 4.0 "
                "(https://creativecommons.org/licenses/by/4.0/). Energy Institute data reusable "
                "with attribution and edition year."
            ),
            accessed="2026-12-30",
            changes=(
                "Selected annual World electricity production in TWh. The 1900 to 1959 "
                "reconstruction includes interpolation and mixed historical reporting bases. "
                "We omit 1960 to 1984 because reuse of some inputs is unconfirmed. "
                "1985 to 2025 is gross generation from the Statistical Review alone. "
                "Never add generated electricity to primary supply."
            ),
            units="TWh",
        ),
        "reconstructed": {
            "first": EARLY[0],
            "last": EARLY[-1],
            "output": _reconstruction(blobs["generation.csv"]),
        },
        "gross": {
            "first": MODERN[0],
            "last": MODERN[-1],
            "output": _modern(archive / "ei.parquet"),
        },
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    _ = out.write_text(
        json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    return len(EARLY) + len(MODERN)
