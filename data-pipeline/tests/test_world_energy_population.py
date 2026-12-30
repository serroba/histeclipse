"""Keep the annual series on the WDI world aggregate and the commercial time axis."""

from hashlib import sha256
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline.energy_overview import PINS
from histeclipse_pipeline.world_energy_population import world_population, write_world_population
from tests.contracts import breaches
from tests.json_values import read_json
from tests.test_great_acceleration import wdi_zip

if TYPE_CHECKING:
    from pathlib import Path

YEARS = range(1964, 2027)
PEOPLE = {year: float(5_000_000_000 + year) for year in YEARS}


def _archive(world: dict[int, float], indicator: str = "SP.POP.TOTL") -> bytes:
    return wdi_zip(
        [("WLD", world), ("USA", PEOPLE), ("HIC", PEOPLE)],
        YEARS,
        {"WLD", "HIC"},
        indicator=indicator,
    )


def test_world_population_has_only_the_commercial_years() -> None:
    data = world_population(_archive(PEOPLE))
    assert breaches("world-energy-population", data) == []
    assert data["sources"] == ["worldBankWdi"]
    assert (data["first"], data["last"], data["units"]) == (1965, 2025, "people")
    counts = data["worldPopulation"]
    assert isinstance(counts, list)
    assert counts == list(range(5_000_001_965, 5_000_002_026))
    assert all(type(n) is int for n in counts)


@pytest.mark.parametrize("bad", [None, -1, 0, 12.5, float("nan"), float("inf")])
def test_no_substitution_or_interpolation_for_a_bad_world_year(bad: float | None) -> None:
    world = PEOPLE.copy()
    if bad is None:
        del world[2000]
    else:
        world[2000] = bad
    with pytest.raises(ValueError, match="world population for 2000"):
        _ = world_population(_archive(world))


def test_no_alternative_indicator() -> None:
    with pytest.raises(ValueError, match="Expected WDI indicator"):
        _ = world_population(_archive(PEOPLE, "SP.URB.TOTL"))


def test_rebuild_and_refuse_changed_zip(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    data = _archive(PEOPLE)
    src = tmp_path / "population.zip"
    _ = src.write_bytes(data)
    monkeypatch.setitem(PINS, src.name, sha256(data).hexdigest())
    out = tmp_path / "data" / "world-energy-population.json"
    assert write_world_population(out, tmp_path) == 61
    assert read_json(out) == world_population(data)
    first = out.read_bytes()
    assert write_world_population(out, tmp_path) == 61
    assert out.read_bytes() == first
    _ = src.write_bytes(b"changed")
    with pytest.raises(ValueError, match="SHA-256"):
        _ = write_world_population(out, tmp_path)
    assert out.read_bytes() == first
