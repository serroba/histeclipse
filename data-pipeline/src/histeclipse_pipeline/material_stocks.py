"""What the world has built and still uses, by weight, and all living things beside it (#2080).

Three files:

- ``extraction/material-stocks.json``: the world's buildings, roads, machines and goods in use
  each year from 1900 to 2016, by what they are for and what they are made of, what was added and
  what was retired, and the sand and gravel in them. From [MAT_STOCKS](matStocks), the output of
  [Wiedenhofer et al. 2024](doi:10.1111/jiec.13575)'s model, and [its authors' figures for sand and
  gravel](sandGravelStocks), both CC BY 4.0.

- ``extraction/material-stocks-by-country.json``: the same model's stock in each country.

- ``extraction/human-made-mass.json``: the human-made mass of
  [Elhacham et al. 2020](doi:10.1038/s41586-020-3010-5), which passes the dry mass of all living
  things around 2020, from the authors' own published data (MIT licence, so it is a file of its
  own).

The two studies count much the same things and do not agree: each file's ``note`` says by how
much. Neither is a count of buildings. Both add up what went into them and take away what is
thought to have worn out, so the first has values for today's countries back to 1900, whoever
ruled them then.

The sand and gravel workbook also gives what was dug. That column is left out: its makers say it
leans on UNEP's Global Material Flows Database, which states no terms. What was put to use each
year, which is the model's own, is here.
"""

import csv
import io
import json
from typing import TYPE_CHECKING, cast

from openpyxl import load_workbook

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.extraction import significant
from histeclipse_pipeline.fuel_dug import read_places
from histeclipse_pipeline.header import cited, cited_doi, header
from histeclipse_pipeline.sky import Json

if TYPE_CHECKING:
    from collections.abc import Iterable, Mapping
    from pathlib import Path

    from histeclipse_pipeline.fuel_dug import Place

ACCESSED = "2026-12-26"
FIRST, LAST = 1900, 2016
YEARS = range(FIRST, LAST + 1)

ZENODO = "https://zenodo.org/api/records/"
ELHACHAM = (
    "https://raw.githubusercontent.com/milo-lab/anthropogenic_mass/"
    "5a0170a51d164c1cc98b232452e86feb1e4ee334/"
)
STOCKS = "mat-stocks/miso2_global_data_v1.csv"
FIGURES = "mat-stocks/MISO2_supp_data_v1.xlsx"
SAND = "sand-gravel/MISO2_aggregates.xlsx"
MASS = "human-made-mass/anthropogenic_mass_2015.xlsx"
MASS_AHEAD = "human-made-mass/anthropogenic_mass_2037.xlsx"
LICENCE = "human-made-mass/LICENSE"
LIVING = {
    "dry": ("human-made-mass/biomass_dry.xlsx", "human-made-mass/biomass_dry_uc.xlsx"),
    "wet": ("human-made-mass/biomass_wet.xlsx", "human-made-mass/biomass_wet_uc.xlsx"),
}
#: Each file, where it comes from and its SHA-256.
PINS: dict[str, tuple[str, str]] = {
    STOCKS: (
        ZENODO + "12794253/files/miso2_global_data_v1.csv/content",
        "8db4677d62d22dbc55e7eb891c1af8a03cd563dc1bf79d32544baeacf000de89",
    ),
    FIGURES: (
        ZENODO + "12794253/files/MISO2_supp_data_v1.xlsx/content",
        "387890e00e13225933b781b119cc51e26fce6d430346176f354b849a5ac285b7",
    ),
    SAND: (
        ZENODO + "14779622/files/MISO2_aggregates.xlsx/content",
        "e07d102eb8cf78551f4abdeab8f11d4d28a53406605684780f89311b9bdaa752",
    ),
    MASS: (
        ELHACHAM + "data/anthropogenic_mass_2015.xlsx",
        "22fbcabbc6e8b1443b357c0bec5125819b1e835386bd89c763342a93df99ba1a",
    ),
    MASS_AHEAD: (
        ELHACHAM + "data/anthropogenic_mass_2037.xlsx",
        "98cb622b72d2298781414a31fc7c82871d8dc1a316b0e11eacff9d5fd15a1ad3",
    ),
    LICENCE: (
        ELHACHAM + "LICENSE",
        "e44dd589a21c5ff95e4b110c5dff24bec291edc0c4c7ce94bf20579c7e498b88",
    ),
    LIVING["dry"][0]: (
        ELHACHAM + "data/biomass_dry.xlsx",
        "5e2a1703793d2f859b4fc9c2bfe30d6ded99b0e98aa587c080331fcd6684f500",
    ),
    LIVING["dry"][1]: (
        ELHACHAM + "data/biomass_dry_uc.xlsx",
        "cffaf4bc9067748b88c2090d3a0515375213a38979bb8829f23c1fac2564659b",
    ),
    LIVING["wet"][0]: (
        ELHACHAM + "data/biomass_wet.xlsx",
        "39d87fe768704f349f5b6d81124376128e1eb135bc32833a196bd58f956224b4",
    ),
    LIVING["wet"][1]: (
        ELHACHAM + "data/biomass_wet_uc.xlsx",
        "717fa905006a73bc9cb2b620209cce71daf652e3355925116b3e6428f1b9de04",
    ),
}

#: MAT_STOCKS's four uses and four materials, and the names this site gives them.
USES = {
    "Buildings": "buildings",
    "Infrastructure": "infrastructure",
    "Machinery": "machines",
    "Short lived products": "goods",
}
MATERIALS = {
    "Non-metallics": "minerals",
    "Metals": "metals",
    "Biomass": "biomass",
    "Fossil-fuels derived": "fossil",
}
STOCK, ADDED, RETIRED = (
    "S10_stock_enduse",
    "F_9_10_GAS_enduse",
    "F_10_11_supply_EoL_waste_enduse",
)
#: Figure 3a's finer uses. Its fifth, machines and goods together, is in the table by country.
FINER = {
    "Residential buildings": "homes",
    "Non-residential buildings": "otherBuildings",
    "Roads": "roads",
    "Civil engineering": "otherWorks",
}
FINER_REST = "Machinery / short lived products"
#: The sand and gravel that is in something, by what it is in.
SAND_IN = {
    "Aggregates_in_concrete": "concrete",
    "Aggregates_in_asphalt": "asphalt",
    "Aggregates_virgin": "loose",
    "Aggregates_downcycled": "rubble",
}
#: The sand still to be put into something, which has no stock.
SAND_FOR = frozenset({"Aggregates_for_aphalt", "Aggregates_for_concrete"})

#: Elhacham and colleagues' classes, by their columns' heads.
CLASSES = {
    "concrete": "concrete",
    "aggregates (gravel etc.)": "aggregates",
    "bricks": "bricks",
    "asphalt": "asphalt",
    "metals": "metals",
    "other (plastic etc.)": "other",
}
WASTE = "waste"
#: One standard deviation of the year the lines cross, in years, from the authors' own simulation
#: (``intersection_year_uncertainty.ipynb``, beside the data). The paper's abstract gives the first.
WITHIN = {("dry", False): 6, ("dry", True): 5, ("wet", False): 10, ("wet", True): 9}

#: Significant figures: four for the world, so that lines that cross do so in the right year.
WORLD_FIGURES = 4
#: How far two tables of one total may differ: they are one model's, so by rounding alone.
TOLERANCE = 1e-6
#: Figure 6's comparisons, by what they compare, as the site's notes name them.
COMPARED = {
    "total cement": "cement",
    "total steel": "steel",
    "buildings": "buildings",
    "roads": "roads",
}

type Yearly = dict[int, float]
type Rows = list[tuple[object, ...]]


def _rows(data: bytes, sheet: str | None = None) -> Rows:
    book = load_workbook(io.BytesIO(data), data_only=True, read_only=True)
    chosen = book.worksheets[0] if sheet is None else book[sheet]
    return [tuple(row) for row in chosen.iter_rows(values_only=True)]


def _table(rows: Rows, head: str) -> tuple[tuple[object, ...], Rows]:
    """Find the row that starts with ``head``: it, and the filled rows under it."""
    top = next((at for at, row in enumerate(rows) if row and row[0] == head), None)
    if top is None:
        msg = f"no row headed {head}"
        raise ValueError(msg)
    return rows[top], [row for row in rows[top + 1 :] if row and row[0] is not None]


def _number(cell: object) -> float:
    if not isinstance(cell, int | float):
        msg = f"{cell!r} is not a number"
        raise TypeError(msg)
    return float(cell)


def _list(years: Yearly, span: Iterable[int], figures: int = 3) -> list[Json]:
    return [significant(years[year], figures) for year in span]


def _megatonnes(kilotonnes: float) -> float | int:
    """Turn kilotonnes into megatonnes: three significant figures, and no finer than 10,000 t."""
    rounded = round(significant(kilotonnes / 1000), 2)
    return int(rounded) if float(rounded).is_integer() else rounded


class Stocks:
    """MAT_STOCKS's table: kilotonnes by country, use and material, each year."""

    def __init__(self, text: str) -> None:
        """Read the table; refuse one with a name, use or material this does not know."""
        self.names: dict[str, str] = {}
        #: By flow, country, use and material.
        self.cells: dict[tuple[str, str, str, str], list[float]] = {}
        for row in csv.DictReader(io.StringIO(text)):
            flow, code = row["name"], row["ISO3166-1-Alpha-3"]
            if flow not in {STOCK, ADDED, RETIRED}:
                msg = f"MAT_STOCKS: {flow} is neither a stock nor a flow it is known to give"
                raise ValueError(msg)
            self.names[code] = row["region"]
            key = (flow, code, USES[row["sector"]], MATERIALS[row["material"]])
            self.cells[key] = [float(row[str(year)]) for year in YEARS]
        whole = len(self.names) * 3 * len(USES) * len(MATERIALS)
        if len(self.cells) != whole:
            msg = f"MAT_STOCKS: {len(self.cells)} rows, not {whole}"
            raise ValueError(msg)

    def total(
        self,
        flow: str,
        *,
        code: str | None = None,
        use: str | None = None,
        material: str | None = None,
    ) -> Yearly:
        """Sum the rows of a flow that match, each year, in kilotonnes."""
        found = [
            values
            for (a_flow, a_code, a_use, a_material), values in self.cells.items()
            if a_flow == flow
            and code in {None, a_code}
            and use in {None, a_use}
            and material in {None, a_material}
        ]
        return {year: sum(row[at] for row in found) for at, year in enumerate(YEARS)}


def _scaled(years: Yearly, by: float) -> Yearly:
    return {year: value * by for year, value in years.items()}


def read_finer(data: bytes) -> dict[str, Yearly]:
    """Read Figure 3a: the world's stock by finer uses, in gigatonnes; the fifth as ``rest``."""
    head, rows = _table(_rows(data, "data_from_fig_3a_in_manuscript"), "sector")
    years = [int(_number(cell)) for cell in head[1:] if cell is not None]
    found = {
        str(row[0]): {year: _number(cell) for year, cell in zip(years, row[1:], strict=False)}
        for row in rows
    }
    if set(found) != {*FINER, FINER_REST}:
        msg = f"Figure 3a: its uses are {', '.join(sorted(found))}"
        raise ValueError(msg)
    return {**{name: found[given] for given, name in FINER.items()}, "rest": found[FINER_REST]}


def agree(what: str, one: Yearly, other: Yearly) -> None:
    """Refuse two tables of one total that differ in some year."""
    for year in YEARS:
        if abs(one[year] / other[year] - 1) > TOLERANCE:
            msg = f"{what} in {year}: {one[year]} Gt and {other[year]} Gt"
            raise ValueError(msg)


def read_each_person(data: bytes) -> dict[str, float]:
    """Read Figure 5a: the tonnes for each person in 2016, by the table's country names."""
    _, rows = _table(_rows(data, "data_from_fig_5a_in_manuscript"), "MISO2_country")
    return {str(row[0]): _number(row[1]) for row in rows}


def read_agreement(data: bytes) -> dict[str, tuple[int, int]]:
    """Read Figure 6: how many of the model's comparisons with other studies are within twofold.

    By what is compared, the count within a factor of two and the count of all: a country may be
    compared with more than one study.
    """
    head, rows = _table(_rows(data, "data_from_fig_6_in_manuscript"), "Region_Name")
    theirs, ours, what = (
        head.index(name) for name in ("Comparison_Value", "MISO2_output", "End_use")
    )
    found: dict[str, tuple[int, int]] = dict.fromkeys(COMPARED.values(), (0, 0))
    for row in rows:
        name, other, own = COMPARED.get(str(row[what])), row[theirs], row[ours]
        if name is None or not other or not own:
            continue
        close, every = found[name]
        near = 1 / 2 <= _number(own) / _number(other) <= 2  # noqa: PLR2004 - a factor of two
        found[name] = (close + near, every + 1)
    return found


def read_sand(data: bytes) -> dict[str, dict[str, Yearly]]:
    """Read sand and gravel in use, by what it is in, and what was added and retired, in Gt."""
    head, rows = _table(_rows(data, "Stocks_flows_1900_2016_mat"), "Year")
    columns = {
        "stock": head.index("Stocks"),
        "added": head.index("GAS"),
        "retired": head.index("Demolition"),
    }
    found: dict[str, dict[str, Yearly]] = {
        name: {within: {} for within in SAND_IN.values()} for name in columns
    }
    for row in rows:
        year, material = int(_number(row[0])), str(row[1])
        if material in SAND_FOR:
            continue
        for name, column in columns.items():
            found[name][SAND_IN[material]][year] = _number(row[column]) / 1e6
    return found


def world_file(stocks: Stocks, finer: dict[str, Yearly], sand: bytes, note: str) -> dict[str, Json]:
    """Build the world's file: its header, and each list in gigatonnes."""
    total = _scaled(stocks.total(STOCK), 1e-6)
    agree("the stock", total, {year: sum(each[year] for each in finer.values()) for year in YEARS})
    uses = {
        **{name: finer[name] for name in FINER.values()},
        **{name: _scaled(stocks.total(STOCK, use=name), 1e-6) for name in ("machines", "goods")},
    }
    flows: dict[str, Json] = {
        name: {
            material: _list(_scaled(stocks.total(flow, material=material), 1e-6), YEARS)
            for material in MATERIALS.values()
        }
        for name, flow in (("madeOf", STOCK), ("added", ADDED), ("retired", RETIRED))
    }
    grains = read_sand(sand)
    return {
        **header(
            version=1,
            sources=["matStocks", "sandGravelStocks"],
            credit=(
                f"{cited('Wiedenhofer et al. 2024', 'matStocks')}, MAT_STOCKS v1.0.0 (Zenodo, "
                "doi:10.5281/zenodo.12794253), CC BY 4.0, with their paper's "
                f"{cited_doi('account of the model', '10.1111/jiec.13575')}; "
                f"{cited('Baumgart & Wiedenhofer 2025', 'sandGravelStocks')}, Global sand and "
                "gravel stocks and flows (Zenodo, doi:10.5281/zenodo.14779622), CC BY 4.0, which "
                f"goes with {cited_doi('Watari et al. 2025', '10.1016/j.oneear.2025.101197')}"
            ),
            licence="CC BY 4.0",
            accessed=ACCESSED,
            changes=(
                "The 177 countries summed; the stock by six uses, homes, other buildings, roads "
                "and other works from the paper's Figure 3a and machines and goods from the "
                "table by country; the stock, what was added and what was retired by four "
                "materials; sand and gravel by what it is in, with the column of what was dug, "
                "which leans on a UNEP database that states no terms, left out; kilotonnes turned "
                "into gigatonnes, the total to four significant figures and the rest to three"
            ),
            units={"stock": "Gt", "added": "Gt/yr", "retired": "Gt/yr"},
        ),
        "note": note,
        "first": FIRST,
        "last": LAST,
        "total": _list(total, YEARS, WORLD_FIGURES),
        "uses": {name: _list(uses[name], YEARS) for name in uses},
        **flows,
        "sand": {
            name: {within: _list(years, YEARS) for within, years in lists.items()}
            for name, lists in grains.items()
        },
    }


def countries_file(
    stocks: Stocks,
    places: Mapping[str, Place],
    each_person: dict[str, float],
    note: str,
) -> dict[str, Json]:
    """Build the file by country: each one's stock by use, and the metal in it, in megatonnes."""
    made: list[tuple[float, dict[str, Json]]] = []
    placeless: list[str] = []
    unplaced = 0.0
    world = stocks.total(STOCK)[LAST]
    for code, given in stocks.names.items():
        whole = stocks.total(STOCK, code=code)[LAST]
        place = places.get(code)
        if place is None:
            placeless.append(given)
            unplaced += whole
            continue
        country: dict[str, Json] = {
            "code": code,
            "name": place.name,
            "at": [place.at[0], place.at[1]],
        }
        if given in each_person:
            country["eachPerson"] = significant(each_person[given])
        of = {name: stocks.total(STOCK, code=code, use=name) for name in USES.values()}
        lists = {
            "buildings": of["buildings"],
            "infrastructure": of["infrastructure"],
            "machinesAndGoods": {year: of["machines"][year] + of["goods"][year] for year in YEARS},
            "metals": stocks.total(STOCK, code=code, material="metals"),
        }
        for name, stock in lists.items():
            country[name] = [_megatonnes(stock[year]) for year in YEARS]
        made.append((whole, country))
    made.sort(key=lambda each: -each[0])
    return {
        **header(
            version=1,
            sources=["matStocks", "naturalEarth"],
            credit=(
                f"{cited('Wiedenhofer et al. 2024', 'matStocks')}, MAT_STOCKS v1.0.0 (Zenodo, "
                "doi:10.5281/zenodo.12794253), CC BY 4.0; country places from Natural Earth "
                "(public domain)"
            ),
            licence="CC BY 4.0",
            accessed=ACCESSED,
            changes=(
                "Each country's stock by use, all materials summed, with machines and goods put "
                "together, and the metal in all of it; kilotonnes turned into megatonnes, to three "
                "significant figures and no finer than 10,000 tonnes; the "
                "tonnes for each person in 2016 from the paper's Figure 5a, where it gives them; "
                "what was added and retired left out; names and places as in "
                "extraction/fossil-co2.json; left out, as they have no place there, "
                f"{', '.join(sorted(placeless))} ({100 * unplaced / world:.2f}% of 2016's stock)"
            ),
            units={"stock": "Mt", "eachPerson": "t"},
        ),
        "note": note,
        "first": FIRST,
        "last": LAST,
        "countries": [country for _, country in made],
    }


def read_mass(*tables: bytes) -> dict[str, Yearly]:
    """Read human-made mass by class, and its waste, from tables that meet; in gigatonnes."""
    found: dict[str, Yearly] = {name: {} for name in (*CLASSES.values(), WASTE)}
    names = {**CLASSES, WASTE: WASTE}
    for data in tables:
        head, rows = _table(_rows(data), "Year")
        columns = {names[str(cell)]: at for at, cell in enumerate(head) if str(cell) in names}
        if set(columns) != set(found):
            msg = f"human-made mass: its columns are {', '.join(str(cell) for cell in head)}"
            raise ValueError(msg)
        for row in rows:
            for name, column in columns.items():
                _ = found[name].setdefault(int(_number(row[0])), _number(row[column]) * 1000)
    return found


def read_living(mass: bytes, spread: bytes) -> tuple[Yearly, Yearly]:
    """Read the mass of all living things, and one standard deviation of it, in gigatonnes.

    The years are not all there: after 1990 the authors give 2000, 2010, 2012 and 2017, and then
    each year of their projection, which has no spread.
    """
    alive = {
        int(_number(row[1])): _number(row[0]) * 1000
        for row in _table(_rows(mass), "biomass (Tt)")[1]
    }
    give = {
        int(_number(row[1])): alive[int(_number(row[1]))] * _number(row[0]) / 100
        for row in _table(_rows(spread), "biomass std (%)")[1]
    }
    return alive, give


def _between(years: Yearly, year: int) -> float:
    """Read a list with gaps at a year inside it, on the line between its neighbours."""
    before = max(each for each in years if each <= year)
    after = min(each for each in years if each >= year)
    if before == after:
        return years[before]
    along = (year - before) / (after - before)
    return years[before] + along * (years[after] - years[before])


def crossing(made: Yearly, alive: Yearly) -> int:
    """Find the first year by whose end human-made mass is more than the living."""
    for year in sorted(made):
        if made[year] > _between(alive, year):
            return year
    msg = "human-made mass never passes the living"
    raise ValueError(msg)


def mass_file(files: Mapping[str, bytes], note: str) -> dict[str, Json]:
    """Build the file of human-made mass and living things, in gigatonnes."""
    mass = read_mass(files[MASS], files[MASS_AHEAD])
    measured = max(read_mass(files[MASS])["concrete"])
    in_use = {year: sum(mass[name][year] for name in CLASSES.values()) for year in mass[WASTE]}
    every = {year: value + mass[WASTE][year] for year, value in in_use.items()}
    living = {name: read_living(files[one], files[two]) for name, (one, two) in LIVING.items()}
    years = sorted(living["dry"][0])
    known = sorted(living["dry"][1])
    if sorted(living["wet"][0]) != years or sorted(living["wet"][1]) != known:
        msg = "the dry and the wet mass of living things are not of the same years"
        raise ValueError(msg)
    span = sorted(in_use)
    crossings: list[Json] = [
        {
            "living": name,
            "withWaste": with_waste,
            "year": crossing(every if with_waste else in_use, living[name][0]),
            "within": within,
        }
        for (name, with_waste), within in WITHIN.items()
    ]
    alive: dict[str, Json] = {
        "years": list[Json](years),
        "projectedFrom": max(known) + 1,
        **{
            name: {
                "mass": _list(values, years, WORLD_FIGURES),
                "within": _list(spread, known),
            }
            for name, (values, spread) in living.items()
        },
    }
    return {
        **header(
            version=1,
            sources=["anthropogenicMass"],
            credit=(
                f"{cited_doi('Elhacham et al. 2020', '10.1038/s41586-020-3010-5')}, Global "
                "human-made mass exceeds all living biomass, Nature 588, 442-444; its "
                f"{cited('data and code', 'anthropogenicMass')}, "
                "github.com/milo-lab/anthropogenic_mass, MIT licence"
            ),
            licence="MIT",
            accessed=ACCESSED,
            changes=(
                "The authors' table to 2015 and their projection from 2016 joined, teratonnes "
                "turned into gigatonnes, the total in use and the living to four significant "
                "figures and the rest to three; the living's standard deviation turned from a "
                "percentage into gigatonnes; the year each pair of lines crosses read from these "
                "lists, and its standard deviation taken from the authors' published simulation"
            ),
            units="Gt",
        ),
        "notice": files[LICENCE].decode("utf-8").strip(),
        "note": note,
        "first": span[0],
        "last": span[-1],
        "projectedFrom": measured + 1,
        "inUse": _list(in_use, span, WORLD_FIGURES),
        "madeOf": {name: _list(mass[name], span) for name in CLASSES.values()},
        "waste": _list(mass[WASTE], span),
        "living": alive,
        "crossings": crossings,
    }


def two_counts(stocks: Stocks, mass: dict[str, Yearly]) -> str:
    """Say how far the two studies are apart, in the last year both measure."""
    year = max(mass[WASTE])
    ours = stocks.total(STOCK)[year] / 1e6
    theirs = sum(mass[name][year] for name in CLASSES.values())
    more = f"{100 * (ours / theirs - 1):.0f}% more"
    return (
        "material-stocks.json and human-made-mass.json weigh much the same things, all that people "
        f"have made and still use, and do not agree. At the end of {year}, the last year both "
        f"estimate, the first has {significant(ours, WORLD_FIGURES):,} Gt and the second "
        f"{significant(theirs, WORLD_FIGURES):,} Gt, so the first is {more}. "
        "Both add up what was built and take away what is thought to have worn out."
    )


def by_country(agreement: dict[str, tuple[int, int]]) -> str:
    """Say what a country's figures are worth, by how the model compares with other studies."""
    shares = ", ".join(
        f"{name} {100 * close / every:.0f}%" for name, (close, every) in agreement.items() if every
    )
    return (
        "A model's estimates, not counts. The countries are today's, worked back to 1900, so the "
        "Soviet Union and other states that are no more are not in it. The model's makers compare "
        "it, country by country, with other studies; the share of comparisons within a factor of "
        f"two of each other: {shares}. They warn most of poorer countries, and of the sand and "
        "gravel under roads."
    )


def build(files: Mapping[str, bytes], places: str, folder: Path) -> tuple[int, int]:
    """Write the three files into ``folder``; return how many countries, and the crossing year."""
    stocks = Stocks(files[STOCKS].decode("utf-8-sig"))
    figures = files[FIGURES]
    apart = two_counts(stocks, read_mass(files[MASS]))
    countries = countries_file(
        stocks, read_places(places), read_each_person(figures), by_country(read_agreement(figures))
    )
    mass = mass_file(files, apart)
    folder.mkdir(parents=True, exist_ok=True)
    for name, made in (
        ("material-stocks.json", world_file(stocks, read_finer(figures), files[SAND], apart)),
        ("material-stocks-by-country.json", countries),
        ("human-made-mass.json", mass),
    ):
        text = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
        _ = (folder / name).write_text(text, encoding="utf-8")
    first = cast("list[dict[str, int]]", mass["crossings"])[0]
    return len(cast("list[Json]", countries["countries"])), first["year"]


def fetch_material_stocks(
    folder: Path, cache: Path
) -> tuple[int, int]:  # pragma: no cover - needs network
    """Bring each pinned file into ``cache`` (checked against its SHA-256) and write the files."""
    files = {
        name: cached(url, sha256, cache / name).read_bytes() for name, (url, sha256) in PINS.items()
    }
    return build(files, (folder / "fossil-co2.json").read_text(encoding="utf-8"), folder)
