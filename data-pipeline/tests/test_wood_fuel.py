"""The pinned forestry extract retains estimates without combining independent units."""

import csv
import io
from hashlib import sha256
from typing import TYPE_CHECKING
from zipfile import ZipFile

import pytest

from histeclipse_pipeline import wood_fuel

if TYPE_CHECKING:
    from pathlib import Path


def _snapshot(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, change: str) -> Path:
    fields = [""] * 8 + [f"Y{y}{s}" for y in range(1961, 2026) for s in ("", "F", "N")]
    world = ["5000", "'001", "World"]
    wood = [*world, *wood_fuel.WOOD, *(["11.000000", "E", ""] * 65)]
    charcoal = [*world, *wood_fuel.CHARCOAL, *(["3.000000", "E", ""] * 65)]
    rows = [fields, ["1", "'002", "Elsewhere", *wood_fuel.WOOD], charcoal, wood]
    if change == "duplicate":
        rows.append(wood)
    elif change == "flag":
        charcoal[9] = "A"
    elif change == "missing":
        wood[8] = ""
    elif change == "units":
        charcoal[7] = "m3"
    elif change == "year":
        fields[8] = "Y1960"
    body = io.StringIO()
    csv.writer(body).writerows(rows)
    path = tmp_path / "Forestry_E_All_Data.zip"
    with ZipFile(path, "w") as output:
        output.writestr("Forestry_E_All_Data.csv", body.getvalue())
    monkeypatch.setattr(wood_fuel, "PIN", sha256(path.read_bytes()).hexdigest())
    return path


def test_world_selection(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    archive = _snapshot(tmp_path, monkeypatch, "")
    out = tmp_path / "out/world.csv"
    assert wood_fuel.write_wood_fuel(out, tmp_path) == 65
    content = out.read_text()
    assert content.splitlines()[1:] == [
        f"{year},11.000000,E,,3.000000,E," for year in range(1961, 2026)
    ]
    _ = archive.write_bytes(b"new edition")
    with pytest.raises(ValueError, match="SHA-256"):
        _ = wood_fuel.write_wood_fuel(out, tmp_path)
    assert out.read_text() == content


@pytest.mark.parametrize("change", ["duplicate", "flag", "missing", "units", "year"])
def test_review_changes(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, change: str) -> None:
    _ = _snapshot(tmp_path, monkeypatch, change)
    out = tmp_path / "world.csv"
    with pytest.raises(ValueError, match="FAO"):
        _ = wood_fuel.write_wood_fuel(out, tmp_path)
    assert not out.exists()
