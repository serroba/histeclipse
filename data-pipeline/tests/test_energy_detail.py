"""Synthetic balance releases for optional country files."""

from hashlib import sha256
from typing import TYPE_CHECKING

import pytest

from histeclipse_pipeline.energy_denmark import PINS as DANISH_PINS
from histeclipse_pipeline.energy_detail import PINS, stage_energy_detail
from histeclipse_pipeline.energy_generation import PINS as GENERATION_PINS
from histeclipse_pipeline.energy_supply import PINS as SUPPLY_PINS
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path

# Industry, transport and other sum to 90. Households are already in "other".
# The carriers add up to 89, leaving a 1 TJ discrepancy that must stay visible.
VALUES = {
    "final": 90,
    "industry": 25,
    "transport": 15,
    "other": 50,
    "households": 34,
    "electricity": 35,
    "heat": 45,
    "gas": 9,
    "electricityImports": 7,
    "electricityLosses": -2,
    "electricityExports": -1,
    "plantElectricity": 30,
    "plantHeat": 50,
    "chpElectricity": 30,
    "chpHeat": 50,
    "chpGas": -8,
    "electricityToHeat": -3,
    "chpNuclear": -30,
    "heatExports": -1,
    "heatOnly": -4,
    "heatOwnUse": 1,
    "statisticalDifference": -3,
}


def _release(
    archive: Path,
    monkeypatch: pytest.MonkeyPatch,
    *,
    denmark: bool = False,
    unmatched: bool = False,
) -> None:
    (archive / "detail").mkdir()
    (archive / "supply").mkdir()
    folder = archive / "generation"
    folder.mkdir()
    for name in GENERATION_PINS:
        body = ""
        if name == "output.csv":
            body = (
                "DATAFLOW,FREQ,REF_AREA,COMMODITY,TRANSACTION,TIME_PERIOD,OBS_VALUE,"
                "UNIT_MULT,UNIT_MEASURE,OBS_STATUS,CONVERSION_FACTOR\n"
                "UNSD:DF_UNDATA_ENERGY(1.2),A,004,7000,01,1990,10,0,GWHR,A,3.6\n"
            )
        _ = (folder / name).write_text(body)
        monkeypatch.setitem(GENERATION_PINS, name, sha256(body.encode()).hexdigest())
    for name, (key, _, _) in PINS.items():
        _, commodity, transaction, unit = key.split(".")
        xml = "<Message><Header><Test>true</Test></Header>"
        csv = (
            "REF_AREA,COMMODITY,TRANSACTION,UNIT,"
            "TIME_PERIOD,OBS_VALUE,ESTIMATE,FOOTNOTES,UNIT_MULT\n"
        )
        observations = [
            ("004", 1990, VALUES.get(name, 0)),
            ("004", 1992, 0),
            ("008", 1992, 3),
        ]
        if denmark and name in {"final", "chpGas", "electricityToHeat"}:
            observations.append(("208", 1990, VALUES[name]))
        if unmatched and name == "heatOnly":
            observations.append(("004", 1991, 2))
        for area, year, tj in observations:
            if (area == "008" and name != "final") or (year == 1992 and name == "heat"):
                continue
            status, note = ("Y", "Updated") if year == 1990 else ("N", "")
            xml += (
                f'<Series REF_AREA="{area}" COMMODITY="{commodity}" TRANSACTION="{transaction}" '
                f'UNIT="{unit}"><Obs TIME_PERIOD="{year}" OBS_VALUE="{tj}" ESTIMATE="{status}" '
                f'UNIT_MULT="0" FOOTNOTES="{note}"/></Series>'
            )
            csv += f"{area},{commodity},{transaction},{unit},{year},{tj},{status},{note},0\n"
        xml += "</Message>"
        folder = archive if name == "final" else archive / "detail"
        if name in SUPPLY_PINS:
            folder = archive / "supply"
        _ = (folder / f"{name}.xml").write_text(xml)
        _ = (folder / f"{name}.csv").write_text(csv)
        monkeypatch.setitem(
            PINS, name, (key, sha256(xml.encode()).hexdigest(), sha256(csv.encode()).hexdigest())
        )


def test_staged_files_distinguish_missing_estimated_zero_and_signed(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    _release(tmp_path, monkeypatch)
    stage_energy_detail(tmp_path, tmp_path / "staged")
    out = tmp_path / "staged"
    country = read_json(out / "004.json")
    assert isinstance(country, dict)
    assert country["sdmxTest"] is True
    series = country["series"]
    assert isinstance(series, dict)
    assert series["grossElectricity"] == {"tj": [36, None, None], "estimates": [], "notes": {}}
    assert series["electricityExports"] == {
        "tj": [-1, None, 0],
        "estimates": [1990],
        "notes": {"1990": "Updated"},
    }
    assert series["heat"] == {
        "tj": [45, None, None],
        "estimates": [1990],
        "notes": {"1990": "Updated"},
    }
    partial = read_json(out / "008.json")
    assert isinstance(partial, dict)
    assert partial["series"] == {"final": {"tj": [None, None, 3], "estimates": [], "notes": {}}}
    manifest = read_json(out / "manifest.json")
    assert isinstance(manifest, dict)
    carriers = manifest["carriers"]
    assert isinstance(carriers, dict)
    assert carriers["complete"] == 1
    assert carriers["residualsTJ"] == {"004/1990": 1}
    sectors = manifest["sectors"]
    assert isinstance(sectors, dict)
    assert sectors["complete"] == 2
    assert sectors["residualsTJ"] == {}
    stage_energy_detail(tmp_path, tmp_path / "staged")
    assert read_json(out / "manifest.json") == manifest


def test_signed_chp_stays_separate_from_plant_balance_and_final_use(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # Electricity used by other plants can bring the balance below CHP output.
    monkeypatch.setitem(VALUES, "plantElectricity", 24)
    monkeypatch.setitem(VALUES, "chpHeat", -4)
    _release(tmp_path, monkeypatch)
    out = tmp_path / "staged"
    stage_energy_detail(tmp_path, out)
    country = read_json(out / "004.json")
    assert isinstance(country, dict)
    series = country["series"]
    assert isinstance(series, dict)
    for name, expected in {
        "chpElectricity": 30,
        "plantElectricity": 24,
        "chpHeat": -4,
        "plantHeat": 50,
        "grossElectricity": 36,
        "final": 90,
    }.items():
        row = series[name]
        assert isinstance(row, dict)
        tj = row["tj"]
        assert isinstance(tj, list)
        assert tj[0] == expected


def test_changed_archive_fails_before_writing(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    _release(tmp_path, monkeypatch)
    _ = (tmp_path / "detail" / "heat.csv").write_text("different")
    with pytest.raises(ValueError, match="SHA-256"):
        stage_energy_detail(tmp_path, tmp_path / "staged")
    assert not (tmp_path / "staged").exists()


def test_private_detail_stays_outside_public(tmp_path: Path) -> None:
    with pytest.raises(ValueError, match="outside public"):
        stage_energy_detail(tmp_path, tmp_path / "public" / "data")


def _danish_release(archive: Path, monkeypatch: pytest.MonkeyPatch, fault: str = "") -> None:
    _release(archive, monkeypatch, denmark=True)
    folder = archive / "review"
    folder.mkdir()
    xml = "<Message><Header><Test>true</Test></Header>"
    csv = (
        "DATAFLOW,REF_AREA,COMMODITY,TRANSACTION,UNIT,"
        "TIME_PERIOD,OBS_VALUE,ESTIMATE,FOOTNOTES,UNIT_MULT\n"
    )
    keys = {k: PINS[k][0] for k in ("final", "chpGas", "electricityToHeat")}
    # An unselected row must still be verified.
    keys["memo"] = ".B10_RE.B25_FEC.HSO"
    for name, key in keys.items():
        _, commodity, transaction, unit = key.split(".")
        tj = {"final": 90, "chpGas": -8, "electricityToHeat": -3}.get(name, 0)
        if fault == "drift" and name == "final":
            tj = 91
        year = 1992 if fault == "year" and name == "chpGas" else 1990
        row = (
            f'<Series REF_AREA="208" COMMODITY="{commodity}" TRANSACTION="{transaction}" '
            f'UNIT="{unit}"><Obs TIME_PERIOD="{year}" OBS_VALUE="{tj}" ESTIMATE="Y" '
            'UNIT_MULT="0" FOOTNOTES="Updated"/></Series>'
        )
        xml += row
        if fault == "duplicate" and name == "memo":
            xml += row
        if fault == "missing" and name == "memo":
            continue
        flag = "N" if fault == "estimate" and name == "memo" else "Y"
        csv += (
            f"UNSD:DF_UNData_EnergyBalance(1.0),208,{commodity},{transaction},"
            f"{unit},{year},{tj},{flag},Updated,0\n"
        )
    for name, text in [("dk-audit.csv", csv), ("dk-audit.xml", xml + "</Message>")]:
        _ = (folder / name).write_text(text)
        monkeypatch.setitem(DANISH_PINS, name, sha256(text.encode()).hexdigest())


def test_global_balances_preserve_danish_observations_and_extend_signed_flows(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    _danish_release(tmp_path, monkeypatch)
    out = tmp_path / "staged"
    stage_energy_detail(tmp_path, out)
    country = read_json(out / "208.json")
    assert isinstance(country, dict)
    series = country["series"]
    assert isinstance(series, dict)
    assert set(series) == {"final", "chpGas", "electricityToHeat"}
    assert series["chpGas"] == {
        "tj": [-8, None, None],
        "estimates": [1990],
        "notes": {"1990": "Updated"},
    }
    assert series["electricityToHeat"] == {
        "tj": [-3, None, None],
        "estimates": [1990],
        "notes": {"1990": "Updated"},
    }
    other = read_json(out / "004.json")
    assert isinstance(other, dict)
    assert isinstance(other["series"], dict)
    columns = other["series"]
    assert SUPPLY_PINS.keys() <= columns.keys()
    for key in ("chpNuclear", "heatExports", "heatOnly", "heatOwnUse", "statisticalDifference"):
        assert columns[key] == {
            "tj": [VALUES[key], None, 0],
            "estimates": [1990],
            "notes": {"1990": "Updated"},
        }
    manifest = read_json(out / "manifest.json")
    assert isinstance(manifest, dict)
    inputs = manifest["inputs"]
    assert isinstance(inputs, dict)
    assert inputs.keys() == PINS.keys()
    for key in SUPPLY_PINS:
        source = inputs[key]
        assert isinstance(source, dict)
        series_key, xml_pin, csv_pin = PINS[key]
        assert source["observations"] == (3 if key in {"chpGas", "electricityToHeat"} else 2)
        assert source["xmlSha256"] == xml_pin
        assert source["csvSha256"] == csv_pin
        assert str(source["url"]).endswith(series_key + "?startPeriod=1990")


def test_global_supply_rejects_missing_final_energy_year(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    _release(tmp_path, monkeypatch, unmatched=True)
    with pytest.raises(ValueError, match="Unmatched area or year in energy balance heatOnly"):
        stage_energy_detail(tmp_path, tmp_path / "staged")
    assert not (tmp_path / "staged").exists()


@pytest.mark.parametrize(
    ("fault", "message"),
    [
        ("duplicate", "repeated Danish series"),
        ("missing", "Missing 1 Danish CSV"),
        ("estimate", "CSV disagrees"),
        ("drift", "differs from archived final"),
        ("year", "differs from archived chpGas"),
    ],
)
def test_danish_source_must_agree_in_both_formats_and_with_prior_release(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, fault: str, message: str
) -> None:
    _danish_release(tmp_path, monkeypatch, fault)
    with pytest.raises(ValueError, match=message):
        stage_energy_detail(tmp_path, tmp_path / "staged")
    assert not (tmp_path / "staged").exists()
