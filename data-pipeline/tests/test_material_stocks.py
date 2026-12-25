"""Tests for the weight of all that is built and in use, and of all living things (#2080)."""

import io
import json
from typing import TYPE_CHECKING, cast

import pytest
from openpyxl import Workbook

from histeclipse_pipeline.fuel_dug import read_places
from histeclipse_pipeline.material_stocks import (
    ADDED,
    CLASSES,
    FIGURES,
    FINER,
    FINER_REST,
    LICENCE,
    LIVING,
    MASS,
    MASS_AHEAD,
    MATERIALS,
    RETIRED,
    SAND,
    SAND_IN,
    STOCK,
    STOCKS,
    USES,
    WASTE,
    YEARS,
    Stocks,
    agree,
    build,
    by_country,
    crossing,
    mass_file,
    read_agreement,
    read_finer,
    read_mass,
)
from tests.json_values import JsonValue, read_json

if TYPE_CHECKING:
    from collections.abc import Sequence
    from pathlib import Path

    from openpyxl.worksheet.worksheet import Worksheet

PLACES = json.dumps(
    {
        "countries": [
            {"iso": "CHN", "name": "China", "at": [32.5, 106.34]},
            {"iso": "FRA", "name": "France", "at": [46.7, 2.55]},
        ]
    }
)
#: Kilotonnes of each material in each use, a country's share of which is by its weight below.
COUNTRIES = {("China", "CHN"): 3.0, ("France", "FRA"): 2.0, ("Réunion", "REU"): 0.01}
PART = {"Non-metallics": 900_000, "Metals": 60_000, "Biomass": 30_000, "Fossil-fuels derived": 10}


def stocks_csv(*, drop: int = 0, flow: str = STOCK) -> str:
    """Write a table like MAT_STOCKS's: each stock grows by a hundredth of its first a year."""
    head = ["region", "ISO3166-1-Alpha-3", "name", "sector", "material", *map(str, YEARS)]
    lines = [",".join(head)]
    for (name, code), weight in COUNTRIES.items():
        for a_flow, share in ((flow, 1.0), (ADDED, 0.05), (RETIRED, 0.01)):
            for use in USES:
                for material, part in PART.items():
                    whole = weight * share * part
                    values = [str(whole * (1 + (year - 1900) / 100)) for year in YEARS]
                    lines.append(",".join([name, code, a_flow, use, material, *values]))
    return "\n".join(lines[: len(lines) - drop]) + "\n"


def workbook(sheets: dict[str, Sequence[Sequence[object]]]) -> bytes:
    """Make a workbook of the sheets, each from its rows."""
    book = Workbook()
    book.remove(cast("Worksheet", book.active))
    for name, rows in sheets.items():
        sheet = cast("Worksheet", book.create_sheet(name))
        for row in rows:
            sheet.append(list(row))
    out = io.BytesIO()
    book.save(out)
    return out.getvalue()


def finer_rows(*, first: str = "Roads") -> list[list[object]]:
    """Lay out Figure 3a: titles, a row of years, and a row a use, in gigatonnes."""
    total = Stocks(stocks_csv()).total(STOCK)
    shares = {first: 0.3, "Residential buildings": 0.1, "Non-residential buildings": 0.1}
    shares |= {"Civil engineering": 0.25, FINER_REST: 0.25}
    rows: list[list[object]] = [["Figure 3a"], ["Unit"], [None], ["sector", *YEARS]]
    for name, share in shares.items():
        rows.append([name, *(total[year] / 1e6 * share for year in YEARS)])
    return rows


FIGURE_6: list[list[object]] = [
    ["Figure 6"],
    ["Region_Name", "Comparison_Value", "MISO2_output", "End_use"],
    ["China", 100, 150, "total cement"],
    ["France", 100, 90, "total cement"],
    ["China", 100, 10, "roads"],
    ["France", 100, 60, "roads"],
    ["Réunion", None, 60, "roads"],
    ["China", 100, 100, "total aluminum"],
]


def figures(finer: list[list[object]] | None = None) -> bytes:
    """Make the workbook of the paper's figures."""
    return workbook(
        {
            "data_from_fig_3a_in_manuscript": finer or finer_rows(),
            "data_from_fig_5a_in_manuscript": [
                ["Figure 5a"],
                ["MISO2_country", "value"],
                ["China", 222.21],
            ],
            "data_from_fig_6_in_manuscript": FIGURE_6,
        }
    )


def sand() -> bytes:
    """Make the sand and gravel workbook: what is in something, and what is still to be."""
    rows: list[list[object]] = [
        ["Main indicators"],
        ["Year", "Material", "Domestic_extraction", "GAS", "Stocks", "Demolition"],
    ]
    for year in YEARS:
        rows.append([year, "Aggregates_for_aphalt", 5e6, 0, 0, 0])
        for at, name in enumerate(SAND_IN, 1):
            rows.append([year, name, 7e6, 2e6, 1e6 * at, 5e5])
    return workbook({"Stocks_flows_1900_2016_mat": rows})


def mass_table(years: Sequence[int], *, start: float = 0.1, waste: str = WASTE) -> bytes:
    """Make a table of human-made mass, each class growing by ``start`` teratonnes a year."""
    heads = ["Year", *CLASSES, waste, None, "The values refer to the end of the year"]
    return workbook(
        {
            "Sheet1": [
                heads,
                *([year, *[start * (year - 1999)] * len(CLASSES), 0.6] for year in years),
            ]
        }
    )


def living(unit: str, values: dict[int, float]) -> bytes:
    """Make a table of living things' mass, or of its spread."""
    return workbook(
        {"Sheet1": [[unit, "year"], *([value, year] for year, value in values.items())]}
    )


def files(**changed: bytes) -> dict[str, bytes]:
    """Every file the step reads, small, with any of them changed."""
    made = {
        STOCKS: ("\ufeff" + stocks_csv()).encode(),
        FIGURES: figures(),
        SAND: sand(),
        MASS: mass_table([2000, 2001]),
        MASS_AHEAD: mass_table([2001, 2002, 2003, 2004]),
        LICENCE: b"MIT License\n\nCopyright (c) 2020 someone\n",
        LIVING["dry"][0]: living("biomass (Tt)", {2000: 1.0, 2004: 1.2}),
        LIVING["dry"][1]: living("biomass std (%)", {2000: 10}),
        LIVING["wet"][0]: living("biomass (Tt)", {2000: 2.0, 2004: 2.4}),
        LIVING["wet"][1]: living("biomass std (%)", {2000: 20}),
    }
    return {**made, **changed}


@pytest.fixture(name="built")
def _built(tmp_path: Path) -> dict[str, dict[str, JsonValue]]:
    countries, year = build(files(), PLACES, tmp_path)
    assert (countries, year) == (2, 2001)
    return {
        name: cast("dict[str, JsonValue]", read_json(tmp_path / f"{name}.json"))
        for name in ("material-stocks", "material-stocks-by-country", "human-made-mass")
    }


def test_world_sums_its_countries_by_use_and_material(
    built: dict[str, dict[str, JsonValue]],
) -> None:
    """The world is every country's, in gigatonnes, however it is split."""
    world = built["material-stocks"]
    whole = 4 * sum(PART.values()) * sum(COUNTRIES.values()) / 1e6
    total = cast("list[float]", world["total"])
    assert total[0] == pytest.approx(whole, rel=1e-3)
    assert len(total) == len(YEARS)
    uses = cast("dict[str, list[float]]", world["uses"])
    assert list(uses) == [*FINER.values(), "machines", "goods"]
    assert uses["roads"][0] == pytest.approx(whole * 0.3, rel=5e-3)
    for name, share in (("madeOf", 1), ("added", 0.05), ("retired", 0.01)):
        lists = cast("dict[str, list[float]]", world[name])
        assert list(lists) == list(MATERIALS.values())
        assert sum(each[0] for each in lists.values()) == pytest.approx(whole * share, rel=5e-3)


def test_sand_is_what_is_in_use_and_not_what_was_dug(
    built: dict[str, dict[str, JsonValue]],
) -> None:
    """The column of what was dug, whose source states no terms, is nowhere in the file."""
    grains = cast("dict[str, dict[str, list[float]]]", built["material-stocks"]["sand"])
    assert list(grains) == ["stock", "added", "retired"]
    assert [each[0] for each in grains["stock"].values()] == [1, 2, 3, 4]
    assert {value for each in grains["added"].values() for value in each} == {2}
    assert {value for each in grains["retired"].values() for value in each} == {0.5}


def test_countries_are_placed_and_the_placeless_named(
    built: dict[str, dict[str, JsonValue]],
) -> None:
    """The most in the last year comes first; a place the site does not know is said to be out."""
    by = built["material-stocks-by-country"]
    china, france = cast("list[dict[str, JsonValue]]", by["countries"])
    assert (china["code"], china["at"], china["eachPerson"]) == ("CHN", [32.5, 106.34], 222)
    assert (france["name"], "eachPerson" in france) == ("France", False)
    each_use = 3 * sum(PART.values()) / 1000
    assert cast("list[float]", china["buildings"])[0] == pytest.approx(each_use, rel=5e-3)
    assert cast("list[float]", china["machinesAndGoods"])[0] == pytest.approx(
        2 * each_use, rel=5e-3
    )
    assert cast("list[float]", china["metals"])[0] == 4 * 3 * 60
    assert "Réunion (0.20% of 2016's stock)" in str(by["changes"])


def test_a_small_weight_is_no_finer_than_ten_thousand_tonnes(tmp_path: Path) -> None:
    """A country with next to nothing gets a nought, not a long fraction."""
    small = stocks_csv().replace("180000.0,", "4.0,")
    changed = files(**{STOCKS: small.encode(), FIGURES: figures(_finer_for(small))})
    _ = build(changed, PLACES, tmp_path)
    by = cast("dict[str, JsonValue]", read_json(tmp_path / "material-stocks-by-country.json"))
    china = cast("list[dict[str, list[float]]]", by["countries"])[0]
    assert china["metals"][0] == 0.02


def _finer_for(table: str) -> list[list[object]]:
    total = Stocks(table).total(STOCK)
    names = [*FINER, FINER_REST]
    return [["sector", *YEARS], *([name, *(total[y] / 5e6 for y in YEARS)] for name in names)]


def test_human_made_mass_crosses_the_living(built: dict[str, dict[str, JsonValue]]) -> None:
    """The year is the first by whose end one outweighs the other, on a line between known years."""
    mass = built["human-made-mass"]
    assert (mass["first"], mass["last"], mass["projectedFrom"]) == (2000, 2004, 2002)
    assert mass["inUse"] == [600, 1200, 1800, 2400, 3000]
    assert mass["waste"] == [600] * 5
    assert mass["licence"] == "MIT"
    assert str(mass["notice"]).startswith("MIT License\n\nCopyright (c) 2020")
    alive = cast("dict[str, JsonValue]", mass["living"])
    assert (alive["years"], alive["projectedFrom"]) == ([2000, 2004], 2001)
    assert alive["dry"] == {"mass": [1000, 1200], "within": [100]}
    assert alive["wet"] == {"mass": [2000, 2400], "within": [400]}
    years = [each["year"] for each in cast("list[dict[str, int]]", mass["crossings"])]
    # 600, 1200… passes a dry 1000 to 1200 in 2001, or with 600 of waste at once.
    assert years == [2001, 2000, 2003, 2002]


def test_both_studies_say_how_far_apart_they_are(
    built: dict[str, dict[str, JsonValue]],
) -> None:
    """The same note is in both, from the last year both measure."""
    note = str(built["material-stocks"]["note"])
    assert note == built["human-made-mass"]["note"]
    assert "At the end of 2001" in note
    assert "Gt and the second 1,200 Gt, so the first is" in note


def test_the_countries_note_counts_who_agrees() -> None:
    """Comparisons within a factor of two are counted by what is compared; the rest are skipped."""
    counted = read_agreement(figures())
    assert counted == {"cement": (2, 2), "steel": (0, 0), "buildings": (0, 0), "roads": (1, 2)}
    assert "cement 100%, roads 50%." in by_country(counted)


def test_refuses_a_table_it_does_not_know() -> None:
    """A flow by another name, a row short, or uses by other names stop the build."""
    with pytest.raises(ValueError, match="F_new is neither"):
        _ = Stocks(stocks_csv(flow="F_new"))
    with pytest.raises(ValueError, match="143 rows, not 144"):
        _ = Stocks(stocks_csv(drop=1))
    with pytest.raises(ValueError, match=r"its uses are Civil engineering, .*Streets"):
        _ = read_finer(figures(finer_rows(first="Streets")))
    with pytest.raises(ValueError, match="no row headed sector"):
        _ = read_finer(workbook({"data_from_fig_3a_in_manuscript": [["Figure 3a"]]}))
    with pytest.raises(TypeError, match="'much' is not a number"):
        _ = read_mass(workbook({"Sheet1": [["Year", *CLASSES, WASTE], ["much"] * 8]}))
    with pytest.raises(ValueError, match="human-made mass: its columns are"):
        _ = read_mass(mass_table([2000], waste="rubbish"))


def test_refuses_totals_that_differ() -> None:
    """The table by country and the paper's figure are one model's, so they must agree."""
    total = Stocks(stocks_csv()).total(STOCK)
    with pytest.raises(ValueError, match="the stock in 1900"):
        agree("the stock", total, {year: value * 1.01 for year, value in total.items()})


def test_refuses_living_things_of_unlike_years() -> None:
    """The dry and the wet lists share one list of years."""
    odd = {LIVING["wet"][0]: living("biomass (Tt)", {2000: 2.0, 2003: 2.4})}
    with pytest.raises(ValueError, match="not of the same years"):
        _ = mass_file(files(**odd), "note")


def test_refuses_lines_that_never_cross() -> None:
    """A crossing is a year in the lists, never past them."""
    with pytest.raises(ValueError, match="never passes"):
        _ = crossing({2000: 1.0, 2001: 2.0}, {2000: 5.0, 2001: 5.0})


def test_places_come_from_the_site() -> None:
    """The names are the site's, not the table's."""
    assert read_places(PLACES)["FRA"].name == "France"
