"""Only commercial World figures in the reviewed range can enter the public series."""

from hashlib import sha256
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline.world_energy import PINS, world_energy, write_world_energy
from tests.contracts import breaches
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path

MIX_HEAD = (
    "Entity,Code,Year,Other renewables,Biofuels,Solar,Wind,Hydropower,Nuclear,Gas,Oil,Coal,"
    "Traditional biomass\n"
    "World,OWID_WRL,1800,excluded\n"
    "Example,XXX,1965,excluded\n"
)
MIX = MIX_HEAD + "".join(
    f"World,OWID_WRL,{year},0,1.2,3,4,5,6,7,8,9,excluded\n" for year in range(1965, 2026)
)
TOTAL_HEAD = (
    "Entity,Code,Year,Total energy supply\n"
    "Example,XXX,1965,excluded\n"
    "World,OWID_WRL,1960,excluded\n"
)
TOTAL = TOTAL_HEAD + "".join(
    f"World,OWID_WRL,{year},{year - 1900}\n" for year in range(2025, 1964, -1)
)


def test_separate_benchmark_and_independent_reported_totals() -> None:
    data = world_energy(MIX.encode(), TOTAL.encode())
    assert breaches("world-energy", data) == []
    assert data["benchmark"] == {"year": 1800, "approximateEJ": 20}
    assert (data["first"], data["last"], data["units"]) == (1965, 2025, "TWh")
    assert data["supply"] == list(range(65, 126))
    fuels = data["fuels"]
    assert isinstance(fuels, dict)
    assert len(fuels) == 9
    assert "Traditional biomass" not in fuels
    assert fuels["Other renewables"] == [0] * 61
    assert fuels["Biofuels"] == [1.2] * 61
    assert fuels["Coal"] == [9] * 61
    assert world_energy(MIX.replace("excluded", "999999").encode(), TOTAL.encode()) == data


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        ("Total energy supply", "Other energy", "fields"),
        ("1965,65", "1966,65", "Duplicate"),
        ("1965,65", "1964,65", "every World year"),
        ("1965,65", "1965,0", "Invalid Total energy supply"),
        ("1965,65", "1965,inf", "Invalid Total energy supply"),
        ("1965,65", "1965,-1", "Invalid Total energy supply"),
    ],
)
def test_reject_invalid_supply(old: str, new: str, message: str) -> None:
    with pytest.raises(ValueError, match=message):
        _ = world_energy(MIX.encode(), TOTAL.replace(old, new).encode())


def test_reject_extra_sources_and_missing_years() -> None:
    for bad in ("Oil,Extra", "Traditional biomass"):
        with pytest.raises(ValueError, match="fields"):
            _ = world_energy(MIX.replace("Oil", bad).encode(), TOTAL.encode())
    with pytest.raises(ValueError, match="every World year"):
        _ = world_energy(MIX.replace("OWID_WRL,2000", "XXX,2000").encode(), TOTAL.encode())
    with pytest.raises(ValueError, match="Invalid Biofuels"):
        _ = world_energy(MIX.replace("1.2", "NaN").encode(), TOTAL.encode())


def test_pinned_public_rebuild(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    for name, data in {
        "owid/world.csv": MIX.encode(),
        "owid/world.metadata.json": b"{}",
        "tes/tes.csv": TOTAL.encode(),
        "tes/tes.metadata.json": b"{}",
    }.items():
        path = tmp_path / name
        path.parent.mkdir(exist_ok=True)
        _ = path.write_bytes(data)
        monkeypatch.setitem(PINS, name, sha256(data).hexdigest())
    out = tmp_path / "served" / "world-energy.json"
    assert write_world_energy(out, tmp_path) == 61
    before = out.read_bytes()
    assert read_json(out) == world_energy(MIX.encode(), TOTAL.encode())
    _ = (tmp_path / "tes/tes.metadata.json").write_bytes(b"changed")
    with pytest.raises(ValueError, match="SHA-256"):
        _ = write_world_energy(out, tmp_path)
    assert out.read_bytes() == before
