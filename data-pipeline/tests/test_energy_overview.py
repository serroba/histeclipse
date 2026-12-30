"""Check the offline overview against both UNdata formats and the viewer's contract."""

from hashlib import sha256
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline.energy_balances import FinalEnergy
from histeclipse_pipeline.energy_overview import PINS, check_csv, overview, write_overview
from tests.contracts import breaches
from tests.json_values import read_json
from tests.test_great_acceleration import wdi_zip

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.energy_balances import Balances

CSV = (
    b"REF_AREA,COMMODITY,TRANSACTION,UNIT,TIME_PERIOD,OBS_VALUE,ESTIMATE,FOOTNOTES,UNIT_MULT\n"
    b"208,B09_TE,B25_FEC,HSO,1990,5.1236,Y,Local estimate,0\n"
)
XML = b"""<DataSet>
    <Series REF_AREA="208" COMMODITY="B09_TE" TRANSACTION="B25_FEC" UNIT="HSO">
        <Obs TIME_PERIOD="1990" OBS_VALUE="5.1236" ESTIMATE="Y"
            FOOTNOTES="Local estimate" UNIT_MULT="0"/>
    </Series>
</DataSet>"""
OBS = FinalEnergy(5.1236, estimated=True, multiplier="0", footnote="Local estimate")


def _population() -> bytes:
    return wdi_zip(
        [("DNK", {1990: 10, 1991: 11}), ("WLD", {1990: 100, 1991: 102})],
        range(1990, 1992),
        {"WLD"},
        indicator="SP.POP.TOTL",
    )


def test_pinned_rebuild_and_drift(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    archive = {
        "final.xml": XML,
        "final.csv": CSV,
        "population.zip": _population(),
        "structure.xml": b"schema",
    }
    for name, data in archive.items():
        _ = (tmp_path / name).write_bytes(data)
        monkeypatch.setitem(PINS, name, sha256(data).hexdigest())
    out = tmp_path / "output" / "annual.json"
    assert write_overview(out, tmp_path) == 1
    first = out.read_bytes()
    assert breaches("energy-metabolism", read_json(out)) == []
    assert write_overview(out, tmp_path) == 1
    assert out.read_bytes() == first
    _ = (tmp_path / "population.zip").write_bytes(b"changed")
    with pytest.raises(ValueError, match=r"population\.zip: SHA-256"):
        _ = write_overview(out, tmp_path)
    assert out.read_bytes() == first


@pytest.mark.parametrize(
    "bad",
    [
        CSV.replace(b"208", b"209"),
        CSV.replace(b"B25_FEC", b"B24_NA"),
        CSV.replace(b",0\n", b",1\n"),
        CSV.replace(b"5.1236", b"5.12"),
        CSV.replace(b",Y,", b",N,"),
        CSV.replace(b"Local estimate", b""),
        CSV + CSV.splitlines(keepends=True)[1],
        CSV.splitlines(keepends=True)[0],
    ],
)
def test_compare_values_statuses_and_keys_in_both_exports(bad: bytes) -> None:
    with pytest.raises(ValueError, match="UNdata CSV"):
        check_csv(bad, {1990: {"208": OBS}})


def test_estimates_gaps_and_totals_without_a_population_are_preserved() -> None:
    zero = FinalEnergy(0, estimated=False, multiplier="0", footnote=None)
    rows: Balances = {1990: {"208": OBS, "036": OBS, "360": zero}, 1991: {"208": zero}}
    made = overview(rows, _population())
    assert breaches("energy-metabolism", made) == []
    assert made["worldPopulation"] == [100, 102]
    assert made["covered"] == {"tj": [5.124, 0], "count": [1, 1], "population": [10, 11]}
    areas = made["countries"]
    assert isinstance(areas, dict)
    assert areas["DNK"] == {
        "area": "208",
        "name": "Denmark",
        "tj": [5.124, 0],
        "population": [10, 11],
        "estimates": [1990],
        "notes": {"1990": "Local estimate"},
    }
    aus = areas["AUS"]
    assert isinstance(aus, dict)
    assert aus["tj"] == [5.124, None]
    assert aus["population"] == [None, None]
    assert aus["reason"] == "The reporting year ends in June."
    indonesia = areas["IDN"]
    assert isinstance(indonesia, dict)
    assert indonesia["notes"] == {
        "1990": "The balance includes Timor-Leste. Both population estimates are needed."
    }


def test_combined_population_preserves_the_scope_note() -> None:
    people = wdi_zip(
        [("IDN", {1990: 100}), ("TLS", {1990: 2}), ("WLD", {1990: 120})],
        range(1990, 1991),
        {"WLD"},
        indicator="SP.POP.TOTL",
    )
    made = overview({1990: {"360": OBS}}, people)
    assert made["covered"] == {"tj": [5.124], "count": [1], "population": [102]}
    countries = made["countries"]
    assert isinstance(countries, dict)
    indonesia = countries["IDN"]
    assert isinstance(indonesia, dict)
    assert indonesia["population"] == [102]
    assert indonesia["notes"] == {"1990": "Local estimate The balance includes Timor-Leste."}


def test_no_silent_zero_when_a_whole_year_is_missing() -> None:
    with pytest.raises(ValueError, match="at least one matched area"):
        _ = overview({1991: {"208": OBS}}, _population())


@pytest.mark.parametrize("world", [{}, {1990: 9}, {1990: 10.5}])
def test_world_population_must_cover_matched_people(world: dict[int, float]) -> None:
    people = wdi_zip(
        [("DNK", {1990: 10}), ("WLD", world)],
        range(1990, 1991),
        {"WLD"},
        indicator="SP.POP.TOTL",
    )
    with pytest.raises(ValueError, match="WDI world population for 1990"):
        _ = overview({1990: {"208": OBS}}, people)
