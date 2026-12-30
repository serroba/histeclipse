"""Historical world energy is a sparse primary series, independent of final consumption."""

from hashlib import sha256
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline.energy_history import (
    FUELS,
    PINS,
    YEARS,
    stage_world_history,
    world_history,
)
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path

HEADER = "Entity,Code,Year," + ",".join(FUELS)
VALUES = "0,0,0,0,0,0,0,0,1.125,2"
WORLD = "World,OWID_WRL,"
ROWS = "\n".join(f"{WORLD}{year},{VALUES}" for year in YEARS)
CSV = f"{HEADER}\nSample,ABC,1800,{VALUES}\n{ROWS}\n"


def test_world_benchmarks_and_breaks() -> None:
    points = world_history(CSV.encode())
    assert len(points) == 78
    assert [p["year"] for p in points[:2]] == [1800, 1810]
    assert [p["year"] for p in points[16:18]] == [1960, 1965]
    assert points[16]["supply"] == "reconstruction"
    assert points[17]["supply"] == "statisticalReview"
    assert points[-11]["biomass"] == "reconstruction"
    assert all(p["biomass"] == "heldAt2015" for p in points[-10:])
    assert points[0]["tj"] == [0] * 8 + [4050, 7200]
    assert points[0]["includingBiomassTJ"] == 11250


def test_missing_fuel_suppresses_total_only_for_that_point() -> None:
    points = world_history(CSV.replace("1810,0,", "1810,,").encode())
    assert points[1]["tj"] == [None] + [0] * 7 + [4050, 7200]
    assert points[1]["includingBiomassTJ"] is None
    assert points[0]["includingBiomassTJ"] == 11250


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        ("Coal", "Oil", "fields"),
        ("Coal", "Coal,Electricity delivered", "fields"),
        (WORLD + "1800", "Wrong,OWID_WRL,1800", "Malformed"),
        (WORLD + "1800", "World,ABC,1800", "Malformed"),
        ("1810,0,", "1810,", "Malformed"),
        ("1820,", "1810,", "Duplicate"),
        ("1820,", "1821,", "dates changed"),
        ("1820,0", "1820,-1", "non-negative"),
        ("1820,0", "1820,NaN", "finite"),
        ("1820,0", "1820,bad", "Invalid energy"),
        ("2016," + VALUES, "2016," + VALUES[:-1] + "3", "constant biomass"),
        ("2015," + VALUES, "2015," + VALUES[:-1], "constant biomass"),
    ],
)
def test_unreviewed_changes(old: str, new: str, message: str) -> None:
    with pytest.raises(ValueError, match=message):
        _ = world_history(CSV.replace(old, new).encode())


def test_private_rebuild(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    archive = tmp_path / "private"
    raw = archive / "owid"
    raw.mkdir(parents=True)
    for name, data in {
        "world.csv": CSV.encode(),
        "world.metadata.json": b'{"chart":{"originalChartUrl":"source"}}',
    }.items():
        _ = (raw / name).write_bytes(data)
        monkeypatch.setitem(PINS, name, sha256(data).hexdigest())
    out = archive / "staged" / "history.json"
    assert stage_world_history(archive, out) == 78
    first = out.read_bytes()
    record = read_json(out)
    assert isinstance(record, dict)
    assert record["url"] == "source"
    assert record["points"] == world_history(CSV.encode())
    assert stage_world_history(archive, out) == 78
    assert first == out.read_bytes()
    with pytest.raises(ValueError, match="private archive"):
        _ = stage_world_history(archive, archive / ".." / "public" / "energy.json")
    with pytest.raises(ValueError, match="private archive"):
        _ = stage_world_history(archive, raw / "world.csv")
    _ = (raw / "world.metadata.json").write_bytes(b"changed")
    with pytest.raises(ValueError, match="SHA-256"):
        _ = stage_world_history(archive, out)
    assert first == out.read_bytes()
