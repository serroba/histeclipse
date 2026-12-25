"""Tests for the coal, oil and gas each country dug (#2074)."""

import io
import json
import zipfile
from typing import TYPE_CHECKING, cast

import pytest

from histeclipse_pipeline.fuel_dug import (
    COLUMNS,
    QUAD_PJ,
    build,
    nearest,
    overlapping,
    read_eia,
    read_shift,
    run,
    since_1980,
    standing_out,
)
from tests.json_values import JsonValue, read_json

if TYPE_CHECKING:
    from pathlib import Path

type Given = dict[tuple[str, str], list[tuple[str, object]]]

PLACES = json.dumps(
    {
        "countries": [
            {"iso": "RUS", "name": "Russia", "at": [61.98, 96.69]},
            {"iso": "DEU", "name": "Germany", "at": [50.96, 9.68]},
            {"iso": "CZE", "name": "Czechia", "at": [49.88, 15.38]},
            {"iso": "IND", "name": "India", "at": [22.69, 79.36]},
            {"iso": "KSV", "name": "Kosovo", "at": [42.59, 20.86]},
            {"iso": "GBR", "name": "United Kingdom", "at": [54.4, -2.12]},
        ]
    }
)


def eia_zip(given: Given, units: dict[str, str] | None = None) -> bytes:
    """EIA's bulk download: the series given, by column and place, and others it also holds."""
    records: list[dict[str, object]] = [
        {"category_id": "1", "name": "Production", "childseries": ["INTL.7-1-WORL-MT.A"]},
        {"category_id": "2", "name": "Energy", "childseries": []},
        {"series_id": "INTL.7-1-WORL-MT.M", "units": "1000 metric tons", "data": []},
        {"series_id": "INTL.7-2-WORL-MT.A", "units": "1000 metric tons", "data": [["1980", 9]]},
        {"series_id": "INTL.99-1-WORL-MT.A", "units": "1000 metric tons", "data": [["1980", 9]]},
    ]
    for (column, place), data in given.items():
        product, unit, name = COLUMNS[column]
        records.append(
            {
                "series_id": f"INTL.{product}-1-{place}-{unit}.A",
                "units": (units or {}).get(column, name),
                "data": data,
            }
        )
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        archive.writestr("INTL.txt", "\n".join(json.dumps(record) for record in records))
    return buffer.getvalue()


def given() -> Given:
    """Two years: the Soviets, the two Germanies, Kosovo and Britain, and the world."""
    return {
        ("coal", "WORL"): [("1979", 1), ("1980", 5000), ("1981", 5000)],
        ("coal", "DDR"): [("1980", 1000), ("1981", 1000)],
        ("coal", "DEUW"): [("1980", 2000), ("1981", 2000)],
        ("coal", "DEU"): [("1980", "--"), ("1981", "--")],
        ("coal", "SUN"): [("1980", 1500), ("1981", 1500)],
        ("coal", "XKS"): [("1980", 500), ("1981", 500)],
        ("coalEnergy", "WORL"): [("1980", 0.1), ("1981", 0.1)],
        ("coalEnergy", "DDR"): [("1980", 0.01), ("1981", 0.01)],
        ("coalEnergy", "DEUW"): [("1980", 0.04), ("1981", 0.04)],
        ("coalEnergy", "SUN"): [("1980", 0.04), ("1981", 0.04)],
        ("coalEnergy", "XKS"): [("1980", 0.01), ("1981", 0.01)],
        ("gas", "WORL"): [("1980", 10), ("1981", 10)],
        ("gas", "SUN"): [("1980", 10), ("1981", 10)],
        ("gas", "GBR"): [("1980", 0), ("1981", 0)],
        ("gas", "FJI"): [("1980", 0), ("1981", 0)],
        ("gasEnergy", "WORL"): [("1980", 0.4), ("1981", 0.4)],
        ("gasEnergy", "SUN"): [("1980", 0.4), ("1981", 0.4)],
        ("barrels", "WORL"): [("1980", 100), ("1981", 100)],
        ("barrels", "SUN"): [("1980", 60), ("1981", 60)],
        ("barrels", "GBR"): [("1981", 30)],
        ("tonnes", "WORL"): [("1980", 5000), ("1981", 5000)],
        ("tonnes", "SUN"): [("1980", 3000), ("1981", 3000)],
        ("tonnes", "GBR"): [("1980", 1500), ("1981", 1500)],
        ("tonnes", "DEUW"): [("1980", 500), ("1981", 500)],
        ("tonnes", "XKS"): [("1980", 0), ("1981", 0)],
        ("oilEnergy", "WORL"): [("1980", 0.2), ("1981", 0.2)],
        ("oilEnergy", "GBR"): [("1981", 0.066)],
    }


SHIFT = (
    "country,year,coal,gas,oil\n"
    "World,1900,10,0,2\nWorld,1978,20,5,4\nWorld,1979,22,5,4\nWorld,1980,99,99,99\n"
    "Europe,1900,9,0,0\n"
    "India,1900,1,0,\nIndia,1978,2,0,\nIndia,1979,3,0,\n"
    "Inde,1979,0.5,0,\n"
    "Czechoslovakia,1900,4,0,\nCzechoslovakia,1901,0,0,\nCzechoslovakia,1902,5,0,\n"
    "Czech republic,1979,0,5,\n"
    "Russian Federation & USSR,1900,5,0,2\nRussian Federation & USSR,1979,18,0,4\n"
    "Russian Federation & USSR,1980,99,0,99\n"
    "Fiji,1979,0,0,\nGreenland,1979,0,0,\n"
)


def written(tmp_path: Path) -> tuple[dict[str, JsonValue], dict[str, JsonValue]]:
    """Build both files from the fixtures and read them back."""
    assert build(eia_zip(given()), SHIFT, PLACES, tmp_path / "out") == (4, 3)
    recent = read_json(tmp_path / "out" / "fuel-dug.json")
    older = read_json(tmp_path / "out" / "fuel-dug-before-1980.json")
    assert isinstance(recent, dict)
    assert isinstance(older, dict)
    return recent, older


def countries(file: dict[str, JsonValue]) -> dict[str, dict[str, JsonValue]]:
    """A file's countries, by code."""
    listed = cast("list[dict[str, JsonValue]]", file["countries"])
    return {str(country["code"]): country for country in listed}


def test_reads_the_columns_from_1980_and_sums_the_two_germanies() -> None:
    columns = read_eia(eia_zip(given()))
    assert columns["coal"]["DEU"] == {1980: 3000, 1981: 3000}
    assert columns["coal"]["WORL"] == {1980: 5000, 1981: 5000}
    assert "KSV" in columns["coal"]
    assert "XKS" not in columns["coal"]


def test_refuses_a_column_in_another_unit_or_with_no_world() -> None:
    with pytest.raises(ValueError, match="in thousand short tons, not 1000 metric tons"):
        _ = read_eia(eia_zip(given(), {"coal": "thousand short tons"}))
    without = {key: data for key, data in given().items() if key != ("gas", "WORL")}
    with pytest.raises(ValueError, match="no world for gas"):
        _ = read_eia(eia_zip(without))


def test_works_out_barrels_from_tonnes_where_there_are_none() -> None:
    oil = since_1980(read_eia(eia_zip(given())))["oil"]
    # Thousand barrels a day, over 1980's 366 days and 1981's 365.
    assert oil.amount["SUN"] == pytest.approx({1980: 21.96, 1981: 21.9})
    # Britain's own barrels to the tonne in 1981; Germany has none, so the world's.
    assert oil.amount["GBR"][1980] == pytest.approx(30 * 0.365)
    assert oil.amount["DEU"] == pytest.approx({1980: 3.66, 1981: 3.65})
    assert oil.from_tonnes == {"GBR": [1980], "DEU": [1980, 1981]}


def test_works_out_oils_energy_by_the_nearest_heat_content() -> None:
    oil = since_1980(read_eia(eia_zip(given())))["oil"]
    assert oil.energy["GBR"][1981] == pytest.approx(0.066 * QUAD_PJ)
    assert oil.energy["GBR"][1980] == pytest.approx(0.066 * QUAD_PJ)
    assert oil.energy["SUN"] == pytest.approx({1980: 0.12 * QUAD_PJ, 1981: 0.12 * QUAD_PJ})


def test_divides_in_the_nearest_year_the_earlier_first() -> None:
    assert nearest({1980: 10, 1984: 40}, {1980: 1, 1984: 2}, 1982) == pytest.approx(10)
    assert nearest({1980: 10, 1984: 40}, {1980: 1, 1984: 2}, 1983) == pytest.approx(20)
    assert nearest({1980: 0}, {1980: 1}, 1980) is None


def test_refuses_oil_no_ratio_can_turn_into_barrels() -> None:
    lacking: Given = {**given(), ("tonnes", "WORL"): [("1990", 5000)]}
    with pytest.raises(ValueError, match="both barrels and tonnes for DEU"):
        _ = since_1980(read_eia(eia_zip(lacking)))


def test_refuses_countries_that_do_not_sum_to_the_world() -> None:
    short: Given = {**given(), ("coal", "SUN"): [("1980", 1000), ("1981", 1500)]}
    with pytest.raises(ValueError, match="coal in 1980: the countries sum to 4, the world 5"):
        _ = since_1980(read_eia(eia_zip(short)))


def test_sums_two_names_of_one_country_and_drops_groups_and_later_years() -> None:
    fuels = read_shift(SHIFT)
    assert fuels["coal"]["IND"] == pytest.approx({1900: 3.6, 1978: 7.2, 1979: 12.6})
    assert fuels["gas"]["CSK"][1979] == pytest.approx(18)
    assert set(fuels["coal"]) == {"WORL", "IND", "CSK", "SUN", "GRL"}
    assert 1980 not in fuels["coal"]["SUN"]


def test_refuses_a_name_it_does_not_know_that_dug_some() -> None:
    with pytest.raises(ValueError, match="no code for Atlantis, which dug coal in 1950"):
        _ = read_shift("country,year,coal,gas,oil\nAtlantis,1950,1,0,\n")


def test_runs_from_the_first_year_with_some_to_the_last() -> None:
    years = {1900: 0.0, 1901: 2.0, 1902: 0.0, 1903: 1.0, 1904: 0.0}
    assert run(dict(years), noughts=True) == (1901, 1903)
    unsure = dict(years)
    assert run(unsure, noughts=False) == (1901, 1903)
    assert unsure == {1901: 2.0, 1903: 1.0}
    assert run({1900: 0.0}, noughts=True) is None


def test_writes_who_dug_it_since_1980(tmp_path: Path) -> None:
    recent, _ = written(tmp_path)
    by_code = countries(recent)
    assert list(by_code) == ["SUN", "DEU", "GBR", "KSV"]
    assert (recent["first"], recent["last"]) == (1980, 1981)
    assert by_code["SUN"]["name"] == "Soviet Union"
    assert by_code["SUN"]["placedAt"] == "RUS"
    assert by_code["SUN"]["at"] == [61.98, 96.69]
    assert by_code["DEU"]["coal"] == {"from": 1980, "amount": [3, 3], "energy": [52.8, 52.8]}
    assert by_code["GBR"]["oil"] == {
        "from": 1980,
        "amount": [10.9, 10.9],
        "energy": [69.6, 69.6],
        "fromTonnes": [1980],
    }
    # Britain's gas is nought throughout, so it has no list.
    assert "gas" not in by_code["GBR"]


def test_writes_who_dug_it_before_1980_apart_with_its_own_licence(tmp_path: Path) -> None:
    recent, older = written(tmp_path)
    by_code = countries(older)
    assert older["licence"] == "CC BY-SA 3.0"
    assert recent["licence"] == "Public domain (US government work)"
    assert by_code["SUN"]["name"] == "Russian Empire and Soviet Union"
    # The table's nought of 1901, and the years it leaves out, are not known.
    assert by_code["CSK"]["coal"] == {"from": 1900, "energy": [14.4, None, 18]}
    assert by_code["CSK"]["gas"] == {"from": 1979, "energy": [18]}


def test_says_how_the_two_files_meet(tmp_path: Path) -> None:
    recent, older = written(tmp_path)
    assert str(older["note"]).startswith(str(recent["note"]))
    assert "coal 79.2 to 106 PJ, oil 14.4 to 211 PJ, gas 18 to 422 PJ" in str(recent["note"])


def test_says_how_much_coal_the_old_borders_may_count_twice() -> None:
    world, both = {1900: 200.0, 1916: 100.0, 1920: 100.0}, {1900: 2.0, 1916: 3.0, 1920: 50.0}
    said = overlapping({"coal": {"WORL": world, "CSK": both}})
    assert "Czechoslovakia's is 1.0% to 3.0% of the world's" in said


def test_names_the_single_years_that_may_be_slips() -> None:
    years = {1917: 1310.0, 1918: 1100.0, 1919: 1.9, 1920: 739.0, 1921: 710.0}
    small = {1917: 10.0, 1918: 1.0, 1919: 10.0}
    assert standing_out({"coal": {"POL": years, "AUT": small}}).endswith(": POL coal 1919.")
    assert not standing_out({"coal": {"AUT": small}})


def test_refuses_a_place_the_site_does_not_name(tmp_path: Path) -> None:
    without = json.dumps({"countries": json.loads(PLACES)["countries"][:5]})
    with pytest.raises(ValueError, match="GBR: no name or place"):
        _ = build(eia_zip(given()), SHIFT, without, tmp_path)
