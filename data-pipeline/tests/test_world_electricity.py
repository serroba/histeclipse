"""Generator output stays separate from primary supply and the withheld period."""

from hashlib import sha256
from typing import TYPE_CHECKING

import duckdb
import pytest

from histeclipse_pipeline.world_electricity import PINS, write_world_electricity
from tests.contracts import breaches
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path

CSV = "Entity,Code,Year,Total electricity\nExample,ZZZ,1900,99999\n" + "".join(
    f"World,OWID_WRL,{year},{year - 1899 if year < 1960 else 'held'}\n"
    for year in range(2025, 1899, -1)
)


def _fixture(folder: Path, monkeypatch: pytest.MonkeyPatch, text: str) -> None:
    _ = (folder / "generation.csv").write_text(text)
    _ = (folder / "generation.metadata.json").write_text("{}")
    with duckdb.connect() as db:
        _ = db.execute(
            """COPY (SELECT 'World' AS country, y AS year,
               CASE WHEN y >= 1985 THEN y - 1980 END AS electricity_generation_twh
               FROM range(1965,2026) AS t(y)
               UNION ALL SELECT 'Example', 1990, 99999) TO ? (FORMAT PARQUET)""",
            [str(folder / "ei.parquet")],
        )
    for name in PINS:
        monkeypatch.setitem(PINS, name, sha256((folder / name).read_bytes()).hexdigest())


def test_source_boundaries_and_integrity(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    _fixture(tmp_path, monkeypatch, CSV)
    out = tmp_path / "public" / "world-electricity.json"
    assert write_world_electricity(out, tmp_path) == 101
    data = read_json(out)
    assert breaches("world-electricity", data) == []
    assert isinstance(data, dict)
    assert data["reconstructed"] == {"first": 1900, "last": 1959, "output": list(range(1, 61))}
    assert data["gross"] == {"first": 1985, "last": 2025, "output": list(range(5, 46))}
    before = out.read_bytes()
    _ = (tmp_path / "generation.metadata.json").write_text("revision")
    with pytest.raises(ValueError, match="SHA-256"):
        _ = write_world_electricity(out, tmp_path)
    assert out.read_bytes() == before


@pytest.mark.parametrize(
    ("original", "bad"),
    [
        ("Total electricity", "Primary energy"),
        ("1901,2", "1900,2"),
        ("1901,2", "1901,inf"),
        ("1901,2", "1901,0"),
        ("OWID_WRL,1959", "OTHER,1959"),
    ],
)
def test_reject_bad_rows(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, original: str, bad: str
) -> None:
    _fixture(tmp_path, monkeypatch, CSV.replace(original, bad))
    with pytest.raises(
        ValueError, match=r"Unexpected generation fields|Missing or duplicate|Invalid electricity"
    ):
        _ = write_world_electricity(tmp_path / "out.json", tmp_path)
