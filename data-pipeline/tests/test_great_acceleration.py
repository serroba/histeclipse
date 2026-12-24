"""Tests for the Great Acceleration's curves, rebuilt from open sources (#2073)."""

import gzip
import io
import math
import zipfile
from datetime import date
from typing import TYPE_CHECKING, cast

import h5py
import numpy as np
import pytest
from openpyxl import Workbook

from histeclipse_pipeline.great_acceleration import (
    ELSEWHERE,
    MISSING,
    PINS,
    Indicator,
    Names,
    _number,  # pyright: ignore[reportPrivateUsage]
    _years,  # pyright: ignore[reportPrivateUsage]
    build,
    carried,
    curve,
    filled,
    flow_of,
    gas_curve,
    great_acceleration_file,
    kept,
    read_capture,
    read_cmip7,
    read_faostat,
    read_maddison,
    read_noaa,
    read_shrimp,
    read_wdi,
    read_wpp,
    read_wup,
    runs,
    significant,
    spliced,
    summed,
)
from tests.json_values import JsonValue, read_json

if TYPE_CHECKING:
    from pathlib import Path

    from openpyxl.worksheet.worksheet import Worksheet

#: The 24 curves of the 2015 update, each of which the file accounts for once.
STEFFEN = {
    "population",
    "gdp",
    "fdi",
    "urban",
    "energy",
    "fertiliser",
    "dams",
    "water",
    "paper",
    "transport",
    "telecoms",
    "tourism",
    "co2",
    "n2o",
    "ch4",
    "ozone",
    "temperature",
    "acidification",
    "fish",
    "shrimp",
    "nitrogen",
    "forest",
    "land",
    "biosphere",
}


def cmip7_file(gas: str, values: dict[int, float], units: str = "days since 1850-01-01") -> bytes:
    """A CMIP7 global-mean file: a value at the middle of each year."""
    start = date(1850, 1, 1)
    days = [(date(year, 7, 2) - start).days + 0.5 for year in values]
    out = io.BytesIO()
    with h5py.File(out, "w") as opened:
        time = opened.create_dataset("time", data=np.asarray(days))
        time.attrs["units"] = units
        _ = opened.create_dataset(gas, data=np.asarray([list(values.values())]).T)
    return out.getvalue()


def noaa_file(values: dict[int, float]) -> bytes:
    """NOAA GML's annual means: notes, then a year, its mean and uncertainty a line."""
    lines = ["# USE OF NOAA GML DATA", "# year mean unc", ""]
    lines += [f"  {year}  {value:.2f}  0.10" for year, value in values.items()]
    return ("\n".join(lines) + "\n").encode()


def wpp_file(rows: list[tuple[int, str, int, float]]) -> bytes:
    """World Population Prospects: (place, variant, year, thousands) rows, with a BOM."""
    lines = ["\ufeffSortOrder,LocID,Location,Variant,Time,PopMale,PopFemale,PopTotal"]
    lines += [
        f"1,{place},Somewhere,{variant},{year},0,0,{total}" for place, variant, year, total in rows
    ]
    return gzip.compress(("\n".join(lines) + "\n").encode())


def _sheet(book: Workbook, name: str, rows: list[list[object]]) -> None:
    sheet = cast("Worksheet", book.create_sheet(name))
    for row in rows:
        sheet.append(row)


def _bytes(book: Workbook) -> bytes:
    out = io.BytesIO()
    book.save(out)
    return out.getvalue()


def _book() -> Workbook:
    book = Workbook()
    book.remove(cast("Worksheet", book.active))
    return book


def wup_file(
    total: dict[int, float | None], urban: dict[int, float | None], *, world: int = 900
) -> bytes:
    """World Urbanization Prospects: the world's total and urban rows, thousands."""
    book = _book()
    for name, values in (("Total", total), ("Urban", urban)):
        heading: list[object] = ["Index", "Location", "LocID", "ParentID", "Notes"]
        heading += [str(year) for year in values]
        _sheet(
            book,
            name,
            [
                heading,
                [1, "WORLD", world, None, "a note", *values.values()],
                [2, "Africa", 903, world, None, *(1.0 for _ in values)],
            ],
        )
    return _bytes(book)


def maddison_file(rows: list[list[object]]) -> bytes:
    """The Maddison Project's regional sheet: world GDP per head and population (thousands)."""
    book = _book()
    _sheet(
        book, "Regional data", [["Year", "World GDP pc", None], [None, None, "World Population"]]
    )
    sheet = book["Regional data"]
    for row in rows:
        sheet.append(row)
    return _bytes(book)


def wdi_zip(rows: list[tuple[str, dict[int, float]]], years: range, aggregates: set[str]) -> bytes:
    """A World Development Indicator's CSV download: the table and the countries' regions."""
    columns = ",".join(f'"{year}"' for year in years)
    lines = [
        '"Data Source","World Development Indicators",',
        "",
        '"Last Updated Date","2026-12-16",',
        "",
        f'"Country Name","Country Code","Indicator Name","Indicator Code",{columns},',
        "",
    ]
    for code, values in rows:
        cells = ",".join(f'"{values[year]}"' if year in values else '""' for year in years)
        lines.append(f'"{code} land","{code}","Something","X.Y.Z",{cells},')
    lines.append("")
    regions = ['"Country Code","Region","IncomeGroup",']
    regions += [f'"{code}","{"" if code in aggregates else "Somewhere"}","",' for code, _ in rows]
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as archive:
        archive.writestr("API_X.Y.Z_DS2_en_csv_v2_1.csv", "\ufeff" + "\n".join(lines))
        archive.writestr("Metadata_Indicator_API_X.Y.Z_DS2_en_csv_v2_1.csv", '"x"\n')
        archive.writestr("Metadata_Country_API_X.Y.Z_DS2_en_csv_v2_1.csv", "\n".join(regions))
    return out.getvalue()


FAO_HEAD = (
    "Area Code,Area Code (M49),Area,Item Code,Item,Element Code,Element,"
    "Year Code,Year,Unit,Value,Flag,Note"
)


def faostat_zip(rows: list[tuple[str, str, str, int, str]]) -> bytes:
    """A FAOSTAT bulk download: (area code, item, element, year, value) rows."""
    lines = [FAO_HEAD]
    lines += [
        f'{area},"\'001","Place",1,"{item}",1,"{element}",{year},{year},t,{value},A,'
        for area, item, element, year, value in rows
    ]
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as archive:
        archive.writestr("Something_E_All_Data_(Normalized).csv", "\n".join(lines) + "\n")
        archive.writestr("Something_E_Flags.csv", "Flag,Description\n")
    return out.getvalue()


#: FishStat's species groups, quoted as its file quotes them: the group names hold commas.
SPECIES = """"3A_Code","Major_Group","ISSCAAP_Group_En"
"COD","PISCES","Cods, hakes, haddocks"
"SAL","PISCES","Salmons, trouts, smelts"
"LBS","CRUSTACEA","Lobsters, spiny-rock lobsters"
"SHR","CRUSTACEA","Shrimps, prawns"
"KLP","PLANTAE AQUATICAE","Brown seaweeds"
"""


def capture_zip(rows: list[str]) -> bytes:
    """FishStat's capture download: its code lists and quantities."""
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as archive:
        archive.writestr(
            "CL_FI_WATERAREA_GROUPS.csv",
            "Code,InlandMarine_Group_En\n27,Marine areas\n5,Inland waters\n",
        )
        archive.writestr("CL_FI_SPECIES_GROUPS.csv", SPECIES)
        archive.writestr(
            "Capture_Quantity.csv",
            "COUNTRY.UN_CODE,SPECIES.ALPHA_3_CODE,AREA.CODE,MEASURE,PERIOD,VALUE,STATUS\n"
            + "\n".join(rows)
            + "\n",
        )
    return out.getvalue()


AQUACULTURE_HEAD = "COUNTRY.UN_CODE,SPECIES.ALPHA_3_CODE,AREA.CODE,ENVIRONMENT.ALPHA_2_CODE,MEASURE,PERIOD,VALUE,STATUS"  # noqa: E501


def aquaculture_zip(rows: list[str]) -> bytes:
    """FishStat's aquaculture download: its species groups and quantities by environment."""
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as archive:
        archive.writestr("CL_FI_SPECIES_GROUPS.csv", SPECIES)
        archive.writestr(
            "Aquaculture_Quantity.csv",
            "\n".join([AQUACULTURE_HEAD, *rows, ""]),
        )
    return out.getvalue()


def test_rounds_to_four_significant_figures_and_reads_cells() -> None:
    assert significant(123456.0) == 123500.0
    assert significant(0.0013254) == 0.001325
    assert _number(3) == 3.0
    assert _number(2.5) == 2.5
    assert _number("7.25") == 7.25
    assert _number("n/a") is None
    assert _number(None) is None
    assert _number(cell=True) is None


def test_reads_cmip7_means_by_year() -> None:
    data = cmip7_file("co2", {1750: 278.3, 1751: 278.4})
    assert read_cmip7(data, "co2") == {1750: 278.3, 1751: 278.4}
    with pytest.raises(ValueError, match="not days since 1850"):
        _ = read_cmip7(cmip7_file("co2", {1750: 278.3}, "hours since 1850-01-01"), "co2")


def test_reads_noaa_means_past_its_notes() -> None:
    assert read_noaa(noaa_file({2023: 419.31, 2024: 422.8}).decode()) == {
        2023: 419.31,
        2024: 422.8,
    }
    with pytest.raises(ValueError, match="no annual means"):
        _ = read_noaa("# only notes\n")


def test_reads_the_worlds_medium_variant_in_millions() -> None:
    data = wpp_file(
        [
            (900, "Medium", 2023, 8_000_000.0),
            (900, "High", 2023, 9_000_000.0),
            (4, "Medium", 2023, 1.0),
        ]
    )
    assert read_wpp(data) == {2023: 8000.0}
    with pytest.raises(ValueError, match="no world row"):
        _ = read_wpp(wpp_file([(4, "Medium", 2023, 1.0)]))


def test_reads_city_dwellers_once_the_totals_match_population() -> None:
    data = wup_file({2023: 8_000_000.0, 2024: None}, {2023: 4_600_000.0, 2024: 4_650_000.0})
    assert read_wup(data, {2023: 8000.0}) == {2023: 4600.0, 2024: 4650.0}
    with pytest.raises(ValueError, match="total for 2023 is not WPP's"):
        _ = read_wup(data, {2023: 7000.0})
    with pytest.raises(ValueError, match="no world row in Total"):
        _ = read_wup(wup_file({2023: 1.0}, {2023: 1.0}, world=901), {})


def test_reads_maddisons_world_gdp_at_its_own_years() -> None:
    # 1,000 dollars a head for a billion people (a million thousand) is 1,000 billion.
    data = maddison_file([[1820, 1000, 1_000_000], [1830, None, 1_100_000], [None, 1, 1]])
    assert read_maddison(data) == {1820: 1000.0}
    with pytest.raises(ValueError, match="no world GDP"):
        _ = read_maddison(maddison_file([[1830, None, 1]]))


def test_reads_the_world_and_real_countries_from_a_wdi_download() -> None:
    data = wdi_zip(
        [("WLD", {2020: 10.0, 2022: 12.0}), ("EUU", {2020: 5.0}), ("FRA", {2021: 1.5})],
        range(2020, 2023),
        {"WLD", "EUU"},
    )
    read = read_wdi(data)
    assert read.world == {2020: 10.0, 2022: 12.0}
    assert read.countries == {"FRA": {2021: 1.5}}


def test_sums_faostat_items_only_for_years_with_all_of_them() -> None:
    items = frozenset({"Nutrient nitrogen N (total)", "Nutrient potash K2O (total)"})
    data = faostat_zip(
        [
            ("5000", "Nutrient nitrogen N (total)", "Agricultural Use", 2022, "100"),
            ("5000", "Nutrient potash K2O (total)", "Agricultural Use", 2022, "20"),
            ("5000", "Nutrient nitrogen N (total)", "Agricultural Use", 2023, "110"),
            ("5000", "Nutrient nitrogen N (total)", "Import quantity", 2022, "7"),
            ("5000", "Nutrient phosphate P2O5 (total)", "Agricultural Use", 2022, "7"),
            ("5000", "Nutrient potash K2O (total)", "Agricultural Use", 2023, ""),
            ("4", "Nutrient nitrogen N (total)", "Agricultural Use", 2022, "7"),
        ]
    )
    assert read_faostat(data, items, "Agricultural Use") == {2022: 120.0}


def test_counts_fish_caught_at_sea_and_shrimps_farmed() -> None:
    # Cod and salmon at sea count; lobster at sea, cod inland, kelp and head counts do not.
    caught = capture_zip(
        [
            "4,COD,27,Q_tlw,2022,100,A",
            "4,SAL,27,Q_tlw,2022,10,A",
            "4,LBS,27,Q_tlw,2022,7,A",
            "4,COD,5,Q_tlw,2022,7,A",
            "4,KLP,27,Q_tlw,2022,7,A",
            "4,COD,27,Q_no_1,2022,7,A",
            "4,COD,27,Q_tlw,2023,,A",
        ]
    )
    assert read_capture(caught) == {2022: 110.0}
    farmed = aquaculture_zip(
        [
            "4,SHR,27,MA,Q_tlw,2022,5,A",
            "4,SHR,27,BW,Q_tlw,2022,3,A",
            "4,SHR,5,IN,Q_tlw,2022,2,A",
            "4,SHR,27,AL,Q_tlw,2022,10,A",
            "4,COD,27,MA,Q_tlw,2022,7,A",
        ]
    )
    assert read_shrimp(farmed) == {2022: 10.0}


def test_carries_a_later_source_on_from_where_the_earlier_ends() -> None:
    joined, offset = spliced({2021: 410.0, 2022: 412.0}, {2022: 411.5, 2023: 414.0})
    assert offset == 0.5
    assert joined == {2021: 410.0, 2022: 412.0, 2023: 414.5}
    with pytest.raises(ValueError, match="no value for 2022"):
        _ = spliced({2022: 1.0}, {2023: 2.0})


def test_a_gas_curve_names_its_sources_and_how_far_they_sat_apart() -> None:
    made, note = gas_curve("ch4", {2021: 1900.0, 2022: 1910.0}, {2022: 1900.0, 2023: 1915.0})
    assert made.values == {2021: 1900.0, 2022: 1910.0, 2023: 1925.0}
    assert [(part.first, part.last, part.sources, part.how) for part in made.parts] == [
        (2021, 2022, ("cmip7Ghg",), "reported"),
        (2023, 2023, ("cmip7Ghg", "noaaGmlGlobal"), "shifted"),
    ]
    assert note == "methane -10.00 ppb"


def test_fills_gaps_along_growth_where_it_has_every_year_and_evenly_otherwise() -> None:
    # 100 to 121 over two years: growth of 5% then 15% gives 105 then 120.75, so the fill is
    # scaled to meet 121; from 121 to 484 in two years with no growth, evenly: 242.
    values, by_growth, evenly = filled(
        {2000: 100.0, 2002: 121.0, 2004: 484.0, 2005: 500.0}, {2001: 5.0, 2002: 15.0}
    )
    assert by_growth == {2001}
    assert evenly == {2003}
    assert values[2001] == pytest.approx(105 * math.sqrt(121 / 120.75))
    assert values[2003] == pytest.approx(242.0)
    assert values[2005] == 500.0


def test_carries_a_series_on_by_growth_until_growth_runs_out() -> None:
    values, made = carried({2020: 100.0}, {2021: 10.0, 2022: -50.0, 2024: 1.0}, 2025)
    assert values == pytest.approx({2020: 100.0, 2021: 110.0, 2022: 55.0})
    assert made == {2021, 2022}


def test_sums_a_missing_world_year_from_countries_scaled_to_the_world_row() -> None:
    indicator = Indicator(
        {1974: 90.0, 1976: 110.0, 1978: 130.0},
        {"AAA": {1976: 50.0, 1977: 55.0, 1978: 60.0}, "BBB": {1976: 50.0, 1977: 55.0, 1978: 60.0}},
    )
    world, made = summed(indicator, 1975)
    assert made == {1977}
    # The world is 1.1 times the countries in 1976 and 130/120 in 1978: halfway in 1977.
    assert world[1977] == pytest.approx(110 * (1.1 + 130 / 120) / 2)
    assert 1974 not in world
    with pytest.raises(ValueError, match="no countries to sum for 1977"):
        _ = summed(Indicator({1976: 1.0, 1978: 1.0}, {}), 1975)


def test_groups_years_into_parts_and_keeps_only_continuous_runs() -> None:
    sources = ("a",)
    parts = runs(
        {2000: (sources, "reported"), 2001: (sources, "reported"), 2002: (sources, "summed")}
    )
    assert [(part.first, part.last, part.how) for part in parts] == [
        (2000, 2001, "reported"),
        (2002, 2002, "summed"),
    ]
    assert kept({1700: 1.0, 1750: 2.0, 1751: 3.0}) == {1750: 2.0, 1751: 3.0}
    with pytest.raises(ValueError, match="not continuous"):
        _ = kept({1800: 1.0, 1802: 1.0})
    with pytest.raises(ValueError, match="not continuous"):
        _ = kept({1700: 1.0})
    made = curve(
        Names("x", "earth-system", "X", "t"), {2000: 1.0, 2001: 2.0}, sources, {2001: "projected"}
    )
    assert [part.how for part in made.parts] == ["reported", "projected"]


def test_a_flows_share_runs_to_a_hundred_and_names_when_half_was_reached() -> None:
    assert flow_of([1.0, 1.0, 2.0]) == (1, [25.0, 50.0, 100.0])
    with pytest.raises(ValueError, match="no total"):
        _ = flow_of([0.0, 0.0])
    assert _years({2001}) == "2001"
    assert _years({2003, 2001, 2002}) == "2001-2003"


def _sources() -> dict[str, bytes]:
    """Every pinned file, tiny: each curve's years continuous, as the real ones are."""
    years = range(2010, 2026)
    nutrients = (
        "Nutrient nitrogen N (total)",
        "Nutrient phosphate P2O5 (total)",
        "Nutrient potash K2O (total)",
    )
    files = {
        f"cmip7/{gas}_gm_1750-2022.nc": cmip7_file(gas, {2021: 400.0, 2022: 402.0})
        for gas in ("co2", "ch4", "n2o")
    } | {
        f"noaa/{gas}_annmean_gl.txt": noaa_file({2022: 401.5, 2023: 404.0})
        for gas in ("co2", "ch4", "n2o")
    }
    files["wpp/WPP2024_TotalPopulationBySex.csv.gz"] = wpp_file(
        [(900, "Medium", year, 8_000_000.0 + year) for year in range(2022, 2026)]
    )
    files["wup/WUP2025-F14-National-Definitions_Pop_by_category.xlsx"] = wup_file(
        {year: 8_000_000.0 + year for year in range(2022, 2026)},
        dict.fromkeys(range(2022, 2026), 4000000.0),
    )
    files["maddison/mpd2023_web.xlsx"] = maddison_file(
        [
            [2010, 10000, 7_000_000],
            [2018, 12000, 7_500_000],
            [2020, 12500, 7_800_000],
            [2022, 13000, 8_000_000],
        ]
    )
    files["wdi/NY.GDP.MKTP.KD.ZG.zip"] = wdi_zip(
        [("WLD", dict.fromkeys(range(2015, 2026), 3.0))], years, {"WLD"}
    )
    files["wdi/BX.KLT.DINV.CD.WD.zip"] = wdi_zip(
        [("WLD", dict.fromkeys(range(2020, 2023), 1000000000000.0))], years, {"WLD"}
    )
    files["wdi/ER.H2O.FWTL.K3.zip"] = wdi_zip(
        [("WLD", dict.fromkeys(range(2014, 2023), 4000.0))], years, {"WLD"}
    )
    phones = range(1970, 1981)
    files["wdi/IT.MLT.MAIN.zip"] = wdi_zip(
        [
            ("WLD", {year: 2e8 for year in phones if year != 1977}),
            ("AAA", {1976: 1e8, 1977: 1e8, 1978: 1e8}),
        ],
        phones,
        {"WLD"},
    )
    files["wdi/IT.CEL.SETS.zip"] = wdi_zip([("WLD", dict.fromkeys(phones, 0.0))], phones, {"WLD"})
    files["faostat/Inputs_FertilizersNutrient_E_All_Data_Normalized.zip"] = faostat_zip(
        [
            ("5000", item, "Agricultural Use", year, "1e6")
            for item in nutrients
            for year in (2022, 2023)
        ]
    )
    files["faostat/Forestry_E_All_Data_Normalized.zip"] = faostat_zip(
        [("5000", "Paper and paperboard", "Production", year, "4e8") for year in (2022, 2023)]
    )
    files["faostat/Inputs_LandUse_E_All_Data_Normalized.zip"] = faostat_zip(
        [("5000", "Agricultural land", "Share in Land area", year, "36") for year in (2022, 2023)]
    )
    files["fishstat/Capture_2026.1.0.zip"] = capture_zip(
        [f"4,COD,27,Q_tlw,{year},8e7,A" for year in (2022, 2023)]
    )
    files["fishstat/Aquaculture_2026.1.0.zip"] = aquaculture_zip(
        [f"4,SHR,27,MA,Q_tlw,{year},{year - 2021}e6,A" for year in (2022, 2023)]
    )
    return files


def _object(value: JsonValue) -> dict[str, JsonValue]:
    assert isinstance(value, dict)
    return value


def _list(value: JsonValue) -> list[JsonValue]:
    assert isinstance(value, list)
    return value


def test_builds_the_file_accounting_for_each_of_the_24_curves_once(tmp_path: Path) -> None:
    files = _sources()
    assert set(files) == set(PINS)
    path = tmp_path / "data" / "great-acceleration.json"
    assert build(files, path) == 14
    written = _object(read_json(path))
    assert written["schemaVersion"] == 1
    assert written["first"] == 1750
    assert written["last"] == 2025
    curves = [_object(each) for each in _list(written["curves"])]
    ids = [each["id"] for each in curves]
    ids += [_object(each)["id"] for each in _list(written["elsewhere"])]
    ids += [_object(each)["id"] for each in _list(written["missing"])]
    assert sorted(cast("list[str]", ids)) == sorted(STEFFEN)
    by_id = {each["id"]: each for each in curves}
    ways = _object(written["ways"])
    for each in curves:
        values = _list(each["values"])
        first, last = cast("int", each["first"]), cast("int", each["last"])
        assert len(values) == last - first + 1
        parts = [_object(part) for part in _list(each["parts"])]
        assert parts[0]["first"] == first
        assert parts[-1]["last"] == last
        assert all(part["how"] in ways for part in parts)

    population = by_id["population"]
    assert [_object(part)["how"] for part in _list(population["parts"])] == [
        "reported",
        "projected",
    ]
    gdp = by_id["gdp"]
    assert (gdp["first"], gdp["last"]) == (2010, 2025)
    assert [(_object(part)["first"], _object(part)["how"]) for part in _list(gdp["parts"])] == [
        (2010, "reported"),
        (2011, "between"),
        (2018, "reported"),
        (2019, "growth"),
        (2020, "reported"),
        (2021, "growth"),
        (2022, "reported"),
        (2023, "growth"),
    ]
    telecoms = by_id["telecoms"]
    assert (telecoms["first"], telecoms["last"]) == (1975, 1980)
    assert [_object(part)["how"] for part in _list(telecoms["parts"])] == [
        "reported",
        "summed",
        "reported",
    ]
    shrimp = _object(by_id["shrimp"]["flow"])
    assert shrimp == {"halfBy": 2023, "share": [33.3, 100.0]}
    assert "flow" not in by_id["co2"]
    assert by_id["co2"]["values"] == [400.0, 402.0, 404.5]
    changes = cast("str", written["changes"])
    assert "[Steffen and colleagues 2015](steffen2015)" in changes
    assert "carbon dioxide -0.50 ppm" in changes
    assert "telephones summed from countries in 1977" in changes


def test_the_header_leaves_out_sums_where_none_were_needed() -> None:
    written = great_acceleration_file([], ["a", "b", "c"])
    changes = cast("str", written["changes"])
    assert "from 1975. Marine" in changes
    assert written["elsewhere"] == ELSEWHERE
    assert written["missing"] == MISSING
