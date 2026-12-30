"""Synthetic UNdata commodity rows for electricity and heat generation (#2570)."""

import pytest

from histeclipse_pipeline.energy_generation import read_generation

HEADER = (
    b"DATAFLOW,FREQ,REF_AREA,COMMODITY,TRANSACTION,TIME_PERIOD,OBS_VALUE,"
    b"UNIT_MULT,UNIT_MEASURE,OBS_STATUS,CONVERSION_FACTOR\r\n"
)
ELECTRICITY = b"UNSD:DF_UNDATA_ENERGY(1.2),A,208,7000,01,2023,10,0,GWHR,E,3.6000000\r\n"
HEAT = b"UNSD:DF_UNDATA_ENERGY(1.2),A,208,8000,019,2023,42,0,TJ,A,1.0000000\r\n"


def test_electricity_and_heat_keep_their_own_units_and_estimate_flags() -> None:
    data = HEADER + ELECTRICITY + HEAT + ELECTRICITY.replace(b",01,", b",99,")
    rows = read_generation(data, allowed={("208", "2023")})
    power = rows["grossElectricity"][2023]["208"]
    heat = rows["netHeat"][2023]["208"]
    assert power.tj == 36
    assert power.estimated
    assert heat.tj == 42
    assert not heat.estimated


def test_keep_a_reported_zero_and_skip_pairs_outside_the_balance() -> None:
    thermal = ELECTRICITY.replace(b"7000", b"7000T")
    solar = ELECTRICITY.replace(b"7000", b"7000S").replace(b",10,", b",0,")
    data = (
        HEADER + thermal + solar + solar.replace(b"208", b"036") + solar.replace(b"2023", b"2022")
    )
    rows = read_generation(data, allowed={("208", "2023"), ("036", "2022")})
    assert rows["thermalElectricity"][2023]["208"].tj == 36
    generation = rows["solarElectricity"]
    assert generation[2023]["208"].tj == 0
    assert "036" not in generation[2023]
    assert 2022 not in generation


@pytest.mark.parametrize(
    "bad",
    [
        ELECTRICITY.replace(b"1.2", b"1.3"),
        ELECTRICITY.replace(b"GWHR", b"TJ"),
        ELECTRICITY.replace(b"3.6000000", b"1.0000000"),
        ELECTRICITY.replace(b",0,", b",1,"),
        ELECTRICITY.replace(b",A,", b",M,"),
        ELECTRICITY.replace(b",E,", b",X,"),
    ],
)
def test_reject_changed_metadata(bad: bytes) -> None:
    with pytest.raises(ValueError, match="Unexpected generation metadata"):
        _ = read_generation(HEADER + HEAT + bad, allowed={("208", "2023")})


@pytest.mark.parametrize("value", [b"-1", b"NaN", b"inf"])
def test_reject_invalid_generation(value: bytes) -> None:
    with pytest.raises(ValueError, match="Invalid production"):
        _ = read_generation(
            HEADER + ELECTRICITY.replace(b"10,", value + b","), allowed={("208", "2023")}
        )


def test_reject_duplicate_generation() -> None:
    with pytest.raises(ValueError, match="Duplicate grossElectricity for 208 in 2023"):
        _ = read_generation(HEADER + ELECTRICITY + ELECTRICITY, allowed={("208", "2023")})
