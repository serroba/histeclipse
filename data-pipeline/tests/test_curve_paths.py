import io
import json
import zipfile
from typing import TYPE_CHECKING
from unittest.mock import patch

import pytest
from openpyxl import Workbook

from histeclipse_pipeline.curve_paths import (
    BASE,
    FIRST,
    LAST,
    SOCIETIES,
    STEPS,
    WORLD,
    Inputs,
    Measured,
    Societies,
    acid_lines,
    curve_paths,
    curve_paths_file,
    grown,
    ions,
    read_measured,
    read_ph,
    read_societies,
    read_urban,
    urban_share,
    write_curve_paths,
)
from histeclipse_pipeline.ssp_pathways import SCENARIOS, Row
from tests.contracts import breaches
from tests.json_values import read_json

if TYPE_CHECKING:
    from pathlib import Path

YEARS = (BASE, *STEPS)
YEARLY = range(FIRST, LAST + 1)

SSP_TEXT = (
    "iso3c,SSP,x,version,unit,2010,2015\n"
    "GLO,SSP1,pop,original,million,6000,6300\n"
    "GLO,SSP1,pop,update,million,7000,7400\n"
    "FRA,SSP1,pop,original,million,60,NA\n"
    "GLO,SSP1,gdp,original,billion,50000,60000\n"
    "FRA,SSP1,gdp,original,billion,2000,2100\n"
    "GLO,SSP1,gdppc,original,dollars,8000,9000\n"
)


def flat(value: float) -> dict[int, float]:
    return dict.fromkeys(YEARS, value)


def inputs() -> Inputs:
    """Two countries, one all city, and a world 1% bigger than both."""
    people = {
        (ssp, code): {year: size * (1 + (year - BASE) / 100) for year in YEARS}
        for ssp in SOCIETIES
        for code, size in (("AAA", 60.0), ("BBB", 40.0), (WORLD, 100.5))
    }
    gdp = {ssp: {year: 10.0 + (year - BASE) for year in YEARS} for ssp in SOCIETIES}
    ph = {
        each.name: (
            {year: 8.05 - (year - FIRST) / 1000 for year in range(FIRST, LAST)},
            {year: 8.04 - (year - FIRST) / 1000 for year in range(FIRST, LAST)},
            {year: 8.06 - (year - FIRST) / 1000 for year in range(FIRST, LAST)},
        )
        for each in SCENARIOS
    }
    gas = {each.id: Row("model", dict.fromkeys(YEARLY, 1800.0)) for each in SCENARIOS}
    measured = {
        "population": Measured("million people", {BASE: 102.0}),
        "gdp": Measured("dollars", {BASE: 20.0}),
        "urban": Measured("million people", {BASE: 71.0}),
        "ch4": Measured("ppb", {BASE: 1800.0}),
        "n2o": Measured("ppb", {BASE: 320.0}),
        "acidification": Measured("nmol", {FIRST: 8.65}),
    }
    urban = {ssp: {"AAA": flat(50.0), "BBB": flat(100.0), "ZZZ": flat(1.0)} for ssp in SOCIETIES}
    return Inputs(measured, Societies(people, gdp), urban, ph, gas, gas)


def test_reads_the_measured_curves_by_year() -> None:
    text = json.dumps({"curves": [{"id": "ch4", "unit": "ppb", "first": 1750, "values": [1, 2]}]})
    assert read_measured(text) == {"ch4": Measured("ppb", {1750: 1, 1751: 2})}


def test_takes_the_first_published_figures_and_the_worlds_own_row() -> None:
    societies = read_societies(SSP_TEXT)
    assert societies.people == {
        ("SSP1", WORLD): {2010: 6000.0, 2015: 6300.0},
        ("SSP1", "FRA"): {2010: 60.0},
    }
    assert societies.gdp == {"SSP1": {2010: 50000.0, 2015: 60000.0}}


class Sheet:
    """What the step reads of an old Excel sheet."""

    rows: tuple[list[object], ...] = (
        ["country or area", 2010.0, 2015.0],
        ["AAA", 40.0, 45.5],
        ["TAIWAN, CHN", 70.0, ""],
    )
    nrows: int = 3

    def row_values(self, at: int) -> list[object]:
        return self.rows[at]


class Book:
    """What the step reads of an old Excel file."""

    def sheet_by_index(self, _: int) -> Sheet:
        return Sheet()


def test_reads_the_urban_shares_with_the_places_that_are_all_city() -> None:
    book = Workbook()
    for name in ("country or area", "SGP", None):
        book.worksheets[0].append([name])
    cities = io.BytesIO()
    book.save(cities)
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as archive:
        folder = "figshare/WUP2018"
        archive.writestr(
            f"{folder}/the 100% urbanization level countries and areas_WUP 2018.xlsx",
            cities.getvalue(),
        )
        for ssp in SOCIETIES:
            archive.writestr(f"{folder}/{ssp}_WUP2018.xls", ssp)
    with patch("histeclipse_pipeline.curve_paths.xlrd.open_workbook", return_value=Book()):
        shares = read_urban(out.getvalue())
    assert list(shares) == list(SOCIETIES)
    assert shares["SSP2"] == {
        "SGP": flat(100.0),
        "AAA": {2010: 40.0, 2015: 45.5},
        "TWN": {2010: 70.0},
    }


def test_weighs_each_countrys_urban_share_by_its_people() -> None:
    given = inputs()
    share = urban_share(given.urban["SSP1"], given.societies, "SSP1", 2050)
    assert share == pytest.approx(0.7)


def test_refuses_urban_tables_that_leave_too_many_people_out() -> None:
    given = inputs()
    with pytest.raises(ValueError, match=r"SSP1 2050: the urban tables cover 59\.7%"):
        _ = urban_share({"AAA": flat(50.0)}, given.societies, "SSP1", 2050)


def test_carries_the_measured_curve_on_by_growth_alone() -> None:
    path = grown({year: 50.0 + (year - BASE) for year in YEARS}, {BASE: 100.0})
    assert path[2015] == pytest.approx(110.0)
    assert path[2100] == pytest.approx(280.0)
    assert BASE not in path


def test_turns_ph_into_hydrogen_ions() -> None:
    assert ions(8.0) == pytest.approx(10.0)
    assert ions(7.7) == pytest.approx(19.95, abs=0.01)


def test_moves_every_path_of_the_sea_by_one_amount_and_turns_its_range_round() -> None:
    lines, moved = acid_lines(inputs().ph, {FIRST: 8.65})
    assert moved == pytest.approx(8.65 - ions(8.05))
    assert len(lines) == len(SCENARIOS)
    for line in lines:
        assert line.values[FIRST] == pytest.approx(8.65)
        assert line.band is not None
        low, high = line.band
        assert low[2050] < line.values[2050] < high[2050]


def test_reads_the_seas_ph_with_its_range() -> None:
    text = json.dumps({"start": 2015, "paths": {"SSP1-1.9": {"ice": [], "ph": [[8.05, 8.0, 8.1]]}}})
    assert read_ph(text) == {"SSP1-1.9": ({2015: 8.05}, {2015: 8.0}, {2015: 8.1})}


def test_the_two_lowest_paths_share_one_society() -> None:
    made = {each.id: each for each in curve_paths(inputs())}
    assert [line.paths for line in made["population"].lines] == list(SOCIETIES.values())
    assert [len(made[name].lines) for name in ("gdp", "urban", "ch4", "n2o")] == [4, 4, 5, 5]
    assert "counted 1.5% higher" in made["population"].note
    assert made["population"].lines[0].values[2060] == pytest.approx(153.0)
    assert made["urban"].lines[0].values[2060] == pytest.approx(106.5)


def test_writes_what_the_published_contract_allows(tmp_path: Path) -> None:
    path = tmp_path / "made" / "paths.json"
    assert write_curve_paths(inputs(), path) == 6
    written = read_json(path)
    assert breaches("great-acceleration-paths", written) == []
    assert written == curve_paths_file(curve_paths(inputs()))
    assert isinstance(written, dict)
    assert written["sources"] == [
        "kcLutz2017",
        "kochLeimbach2023",
        "dellink2017",
        "chen2022Urban",
        "rcmip",
        "meinshausen2020",
        "ar6Spm8",
    ]
