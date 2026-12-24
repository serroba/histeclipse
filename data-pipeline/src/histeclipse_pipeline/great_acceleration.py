"""The Great Acceleration's curves (#2072, #2073), rebuilt as far as open sources reach.

Steffen and colleagues (2015, doi:10.1177/2053019614564785) drew 12 curves of human activity and
12 of the Earth system from 1750 to 2010, from the IGBP's data workbook. Most of the workbook's
series came from makers whose terms do not let them be passed on, so each curve is rebuilt here
from an open source, as far back as one goes, and on to the last year it gives. One file,
``great-acceleration.json``:

- ``curves``: each curve rebuilt here, a value for every year from its first to its last, and the
  parts of those years: which source gives them, and how (``WAYS``).
- ``elsewhere``: the curves the site already serves in another file.
- ``missing``: the curves not rebuilt yet, each with why.

The sources, each pinned by its SHA-256 and kept in the pipeline's cache:

- CO2, methane and nitrous oxide: the CMIP7 global annual means for 1750 to 2022 (input4MIPs
  CR-CMIP-1-0-0, doi:10.5281/zenodo.14892947, CC BY 4.0), then NOAA GML's global annual means
  (made freely available).
- Population: UN World Population Prospects 2024 (CC BY 3.0 IGO), estimates to 2023 and the
  medium projection after.
- City dwellers: UN World Urbanization Prospects 2025, by each country's own definition of urban
  (CC BY 3.0 IGO). Its totals are World Population Prospects 2024's, so its years after 2023 are
  projections too; the build checks that they are.
- Real GDP: the Maddison Project Database 2023 (doi:10.34894/INZBF2, CC BY 4.0), the world's at
  the years it gives one. Years between are filled along the World Bank's yearly world growth
  where it has every one of them, evenly otherwise, and carried past 2022 by that growth.
- Foreign direct investment, water use and telephones: the World Bank's World Development
  Indicators (CC BY 4.0), from the IMF, FAO's AQUASTAT and the ITU. A year the world's row lacks
  is summed from the countries that report it.
- Fertiliser, paper and farmland: FAOSTAT (CC BY 4.0).
- Marine catch and shrimp farming: FAO FishStat (CC BY 4.0).

Values are rounded to four significant figures, far finer than any of them is known.
"""

import csv
import gzip
import io
import json
import zipfile
from dataclasses import dataclass
from datetime import date, timedelta
from itertools import accumulate, pairwise
from typing import TYPE_CHECKING

import h5py
import numpy as np
from openpyxl import load_workbook

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.header import cited, header
from histeclipse_pipeline.water_cycle import text

if TYPE_CHECKING:
    from collections.abc import Callable, Mapping
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

FIRST = 1750
LAST = 2025
FIGURES = 4
#: The day the sources were fetched for the file served.
ACCESSED = "2026-12-24"

CMIP7_URL = (
    "https://esgf-node.ornl.gov/thredds/fileServer/user_pub_work/input4MIPs/CMIP7/CMIP/CR/"
    "CR-CMIP-1-0-0/atmos/yr/{gas}/gm/v20250228/"
    "{gas}_input4MIPs_GHGConcentrations_CMIP_CR-CMIP-1-0-0_gm_1750-2022.nc"
)
NOAA_URL = "https://gml.noaa.gov/webdata/ccgg/trends/{gas}/{gas}_annmean_gl.txt"
WPP_URL = (
    "https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/"
    "WPP2024_TotalPopulationBySex.csv.gz"
)
WUP_URL = (
    "https://population.un.org/wup/assets/Download/Countries%20and%20Aggregates/"
    "WUP2025-F14-National-Definitions_Pop_by_category.xlsx"
)
MADDISON_URL = "https://dataverse.nl/api/access/datafile/421302"
WDI_URL = "https://api.worldbank.org/v2/en/indicator/{code}?downloadformat=csv"
FAOSTAT_URL = "https://bulks-faostat.fao.org/production/{name}_E_All_Data_(Normalized).zip"
FISHSTAT_URL = "https://www.fao.org/fishery/static/Data/{name}_2026.1.0.zip"

#: Each file the curves are made from: where it is kept in the cache, its address and SHA-256.
PINS: dict[str, tuple[str, str]] = {
    "cmip7/co2_gm_1750-2022.nc": (
        CMIP7_URL.format(gas="co2"),
        "c3a66d88232f57abf0888f13f845679072fdf6c876cf3d26e96c382744cd3fe3",
    ),
    "cmip7/ch4_gm_1750-2022.nc": (
        CMIP7_URL.format(gas="ch4"),
        "0ae0b0071f5cf7749af39c4c30493c198e46ffc6848774923702c9c640d03be7",
    ),
    "cmip7/n2o_gm_1750-2022.nc": (
        CMIP7_URL.format(gas="n2o"),
        "49db1fbe14bdfad9c9b5a78e0b37b50007394f6fb252ff39b622b4c01ef934c4",
    ),
    "noaa/co2_annmean_gl.txt": (
        NOAA_URL.format(gas="co2"),
        "6ac1e59e25077d9a24ffa7aaa10b69e26fa6a1c979fae13fcb6b1b4421ac569f",
    ),
    "noaa/ch4_annmean_gl.txt": (
        NOAA_URL.format(gas="ch4"),
        "11742cda0d5f531e57cdfd2beb5a45b1ba6273c7968bd3041f9ead8541817496",
    ),
    "noaa/n2o_annmean_gl.txt": (
        NOAA_URL.format(gas="n2o"),
        "bf31f00ab1d4566b1307857781a899a4d95c4162c24d560d7d24a7df69479a88",
    ),
    "wpp/WPP2024_TotalPopulationBySex.csv.gz": (
        WPP_URL,
        "66b84489fd7875b62de9b40d960b803b8c8439367c98deab89c2f770970925b9",
    ),
    "wup/WUP2025-F14-National-Definitions_Pop_by_category.xlsx": (
        WUP_URL,
        "f359eb5677a9a92f6ef8b098e50320064876c131fe7585c09b956c7cf6a7011f",
    ),
    "maddison/mpd2023_web.xlsx": (
        MADDISON_URL,
        "ecc5916ca12789b983fc4be437f8a354bbf4291323605324ac3e0aea4c57cbb6",
    ),
    "wdi/NY.GDP.MKTP.KD.ZG.zip": (
        WDI_URL.format(code="NY.GDP.MKTP.KD.ZG"),
        "bb44debf30be3006cd9850e2c5068f16e5ae37cc9ef7344606cfcb7fead0d52f",
    ),
    "wdi/BX.KLT.DINV.CD.WD.zip": (
        WDI_URL.format(code="BX.KLT.DINV.CD.WD"),
        "bb7f0fa2dc9baedaa0befa0589ddbbd4376dd39743c14cdf325dcf2c08efb4a5",
    ),
    "wdi/ER.H2O.FWTL.K3.zip": (
        WDI_URL.format(code="ER.H2O.FWTL.K3"),
        "a7f65d6c40d0e0db525eada35c88b97a033e2f86fdec291a1b438a474688e3c5",
    ),
    "wdi/IT.MLT.MAIN.zip": (
        WDI_URL.format(code="IT.MLT.MAIN"),
        "e244c1a3cbd87f20a44467769294a04961f3c809cc35fe95f92d774af263a341",
    ),
    "wdi/IT.CEL.SETS.zip": (
        WDI_URL.format(code="IT.CEL.SETS"),
        "1146cff28e17f2ddb0ae2f4530953ee44eff189e1547fbcfaa0caceca36cd528",
    ),
    "faostat/Inputs_FertilizersNutrient_E_All_Data_Normalized.zip": (
        FAOSTAT_URL.format(name="Inputs_FertilizersNutrient"),
        "6cf684dd5366d96fd8554b626dd3a60d57f8ac5c8a7775394334d52ec3a498ae",
    ),
    "faostat/Forestry_E_All_Data_Normalized.zip": (
        FAOSTAT_URL.format(name="Forestry"),
        "23fa0991b25105742ca77d07bd938dac5557d0f6be805ec74d13b740163fc5c1",
    ),
    "faostat/Inputs_LandUse_E_All_Data_Normalized.zip": (
        FAOSTAT_URL.format(name="Inputs_LandUse"),
        "39b739fbfb694971207a2efa572c41e8de2386fc5cb33caaf2a188e9c9a6ca3f",
    ),
    "fishstat/Capture_2026.1.0.zip": (
        FISHSTAT_URL.format(name="Capture"),
        "f2f87586fedbd571d717bcd790b97bd36064cebda4eabac4a00fdd6d3b96f6e4",
    ),
    "fishstat/Aquaculture_2026.1.0.zip": (
        FISHSTAT_URL.format(name="Aquaculture"),
        "143cc510e6132a87aabf6f387833b9e2808e0377efb58207972483b486276271",
    ),
}

#: The last year World Population Prospects 2024 gives as an estimate; later years are projected.
WPP_ESTIMATES_TO = 2023
#: The first year the World Bank's world row of telephones changes every year; before it, the
#: fixed lines repeat one value for several years and mobile subscriptions are missing or nil.
TELEPHONES_FROM = 1975
#: The UN's code for the world.
UN_WORLD = 900
#: FAOSTAT's code for the world.
FAO_WORLD = "5000"
#: The World Bank's code for the world, and what its country table holds for a real country.
WDI_WORLD = "WLD"
#: FishStat's water areas that are the sea, its major group of fishes, and its shrimps. The 2015
#: curve counts fish caught at sea, not crustaceans, molluscs, mammals or plants.
MARINE = "Marine areas"
FISHES = "PISCES"
SHRIMPS = "Shrimps, prawns"
#: FishStat's environments, each counted once (its "all environments" code is a total).
ENVIRONMENTS = frozenset({"IN", "BW", "MA"})
TONNES = "Q_tlw"
#: The three nutrients FAOSTAT counts as fertiliser.
NUTRIENTS = frozenset(
    {
        "Nutrient nitrogen N (total)",
        "Nutrient phosphate P2O5 (total)",
        "Nutrient potash K2O (total)",
    }
)

#: How a part's years were made, in the file's own words.
WAYS: dict[str, str] = {
    "reported": "the source's own value for the year",
    "projected": "the source's projection, not a measurement",
    "summed": (
        "summed here from the countries that report the year, the source's world row lacking "
        "it, and scaled to meet that row in the years either side"
    ),
    "between": "filled here evenly between the years the source gives",
    "shifted": (
        "the later source's yearly change added to the earlier source's last value, moving it "
        "by the difference between the two in that year so the curve carries on without a step"
    ),
    "growth": "filled or carried on here by the World Bank's yearly world growth in real GDP",
}

CREDIT = (
    "CMIP7 greenhouse-gas concentrations, CR-CMIP-1-0-0 (Zenodo, doi:10.5281/zenodo.14892947), "
    "and NOAA GML's global annual means; UN DESA Population Division, World Population "
    "Prospects 2024 and World Urbanization Prospects 2025; the Maddison Project Database 2023 "
    "(doi:10.34894/INZBF2); the World Bank's World Development Indicators, from the IMF, FAO "
    "AQUASTAT and the ITU; FAO, FAOSTAT and FishStat"
)
LICENCE = (
    "CC BY 4.0 (CMIP7, Maddison Project, World Bank, FAO); CC BY 3.0 IGO (UN DESA); none "
    "stated for NOAA GML's means, which it gives freely and asks to be credited"
)
SOURCES = [
    "steffen2015",
    "cmip7Ghg",
    "noaaGmlGlobal",
    "unWpp2024",
    "unWup2025",
    "maddison2023",
    "worldBankWdi",
    "faostat",
    "fishstat",
]

#: The curves the site already serves in another file.
ELSEWHERE: list[Json] = [
    {
        "id": "temperature",
        "group": "earth-system",
        "name": "Surface temperature",
        "file": "temperature-records/index.json",
        "note": (
            "Six yearly records of the world's surface temperature, from stations and ships and "
            "from reanalyses, 1850 to 2025, against 1850-1900."
        ),
    },
    {
        "id": "ozone",
        "group": "earth-system",
        "name": "Stratospheric ozone",
        "file": "ozone/history.json",
        "note": (
            "The Antarctic ozone hole each spring from 1979 to 2025, its area and its lowest "
            "ozone (NASA Ozone Watch), and the ozone-depleting gases from 1992 (NOAA)."
        ),
    },
]

#: The curves not rebuilt yet, and why.
MISSING: list[Json] = [
    {
        "id": "energy",
        "group": "socio-economic",
        "name": "Primary energy use",
        "why": (
            "The open yearly world series is the US EIA's, from 1980, and its site refuses "
            "scripted downloads; it waits for a copy fetched by hand."
        ),
    },
    {
        "id": "dams",
        "group": "socio-economic",
        "name": "Large dams",
        "why": (
            "Global Dam Watch (CC BY 4.0) gives a building year for 15,230 of its 41,145 "
            "barriers, so a yearly count from it would be a lower bound; the full register, "
            "ICOLD's, is sold. Planned with the dams on the globe."
        ),
    },
    {
        "id": "transport",
        "group": "socio-economic",
        "name": "Transportation",
        "why": "The only world series of motor vehicles, OICA's, reserves all rights.",
    },
    {
        "id": "tourism",
        "group": "socio-economic",
        "name": "International tourism",
        "why": (
            "UN Tourism does not allow its figures to be passed on, and the World Bank's open "
            "copy of its arrivals stops in 2019."
        ),
    },
    {
        "id": "acidification",
        "group": "earth-system",
        "name": "Ocean acidification",
        "why": (
            "The long reconstruction gives the surface ocean's acidity by decade from a model; a "
            "yearly measured series has to be worked out from a 1.1 GB file whose terms are not "
            "yet checked. Planned."
        ),
    },
    {
        "id": "nitrogen",
        "group": "earth-system",
        "name": "Nitrogen to the coastal zone",
        "why": (
            "RivR2O (CC BY 4.0) models the nitrogen rivers carry to the sea each year from 1901 "
            "to 2024, on a grid that has to be summed. Planned."
        ),
    },
    {
        "id": "forest",
        "group": "earth-system",
        "name": "Tropical forest loss",
        "why": (
            "No open yearly series exists. One has to be made from FAO's forest area by country "
            "from 1990, or from the LUH3 land states, whose terms add share-alike. Planned."
        ),
    },
    {
        "id": "biosphere",
        "group": "earth-system",
        "name": "Terrestrial biosphere degradation",
        "why": (
            "The open series, the Biodiversity Intactness Index, is non-commercial, modelled "
            "and withdrawn; GLOBIO maps only 2015."
        ),
    },
]

Series = dict[int, float]


def significant(value: float, figures: int = FIGURES) -> float:
    """Round ``value`` to ``figures`` significant figures."""
    return float(f"{value:.{figures}g}")


def _number(cell: object) -> float | None:
    if isinstance(cell, bool):
        return None
    if isinstance(cell, int | float):
        return float(cell)
    if isinstance(cell, str):
        try:
            return float(cell)
        except ValueError:
            return None
    return None


def read_cmip7(data: bytes, gas: str) -> Series:
    """Read the CMIP7 global annual mean of ``gas`` (ppm or ppb), by year."""
    with h5py.File(io.BytesIO(data), "r") as opened:
        units = text(opened["time"].attrs["units"], "CMIP7 time units")
        days: list[float] = np.asarray(opened["time"][()], dtype=np.float64).tolist()  # pyright: ignore[reportAny]
        values: list[float] = np.asarray(opened[gas][()], dtype=np.float64).ravel().tolist()
    if not units.startswith("days since 1850-01-01"):
        msg = f"CMIP7 {gas}: time in {units!r}, not days since 1850-01-01"
        raise ValueError(msg)
    start = date(1850, 1, 1)
    return {
        (start + timedelta(days=day)).year: value for day, value in zip(days, values, strict=True)
    }


def read_noaa(text: str) -> Series:
    """NOAA GML's global annual means: a year and its mean on each line, notes after ``#``."""
    means: Series = {}
    for line in text.splitlines():
        fields = line.split()
        if len(fields) < 2 or fields[0].startswith("#"):  # noqa: PLR2004 - a year and its mean
            continue
        means[int(fields[0])] = float(fields[1])
    if not means:
        msg = "NOAA: no annual means"
        raise ValueError(msg)
    return means


def read_wpp(data: bytes) -> Series:
    """Read the world's population, millions, from World Population Prospects (medium variant)."""
    people: Series = {}
    with gzip.GzipFile(fileobj=io.BytesIO(data)) as raw:
        for row in csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig")):
            if row["LocID"] == str(UN_WORLD) and row["Variant"] == "Medium":
                people[int(row["Time"])] = float(row["PopTotal"]) / 1000
    if not people:
        msg = "World Population Prospects: no world row"
        raise ValueError(msg)
    return people


def _un_world(data: bytes, sheet: str) -> Series:
    """Read the world's row of a World Urbanization Prospects sheet, millions, by year."""
    book = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    rows = [list(row) for row in book[sheet].iter_rows(values_only=True)]
    heading = rows[0]
    place = heading.index("LocID")
    world = next((row for row in rows[1:] if row[place] == UN_WORLD), None)
    if world is None:
        msg = f"World Urbanization Prospects: no world row in {sheet}"
        raise ValueError(msg)
    found: Series = {}
    for name, cell in zip(heading, world, strict=False):
        value = _number(cell)
        if isinstance(name, str) and name.isdigit() and value is not None:
            found[int(name)] = value / 1000
    return found


def read_wup(data: bytes, population: Series) -> Series:
    """Read the world's city dwellers, millions, checking the totals are ``population``."""
    total = _un_world(data, "Total")
    for year, value in total.items():
        if year in population and abs(value / population[year] - 1) > 1e-6:  # noqa: PLR2004
            msg = f"World Urbanization Prospects: total for {year} is not WPP's"
            raise ValueError(msg)
    return _un_world(data, "Urban")


def read_maddison(data: bytes) -> Series:
    """Read the world's real GDP, billion 2011 international dollars, at Maddison's years."""
    book = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    rows = [list(row) for row in book["Regional data"].iter_rows(values_only=True)]
    per_head = rows[0].index("World GDP pc")
    people = rows[1].index("World Population")
    gdp: Series = {}
    for row in rows[2:]:
        year, each, count = _number(row[0]), _number(row[per_head]), _number(row[people])
        if year is not None and each is not None and count is not None:
            gdp[round(year)] = each * count * 1000 / 1e9
    if not gdp:
        msg = "Maddison: no world GDP"
        raise ValueError(msg)
    return gdp


@dataclass(frozen=True)
class Indicator:
    """A World Development Indicator: the world's values, and each country's, by year."""

    world: Series
    countries: dict[str, Series]


def read_wdi(data: bytes) -> Indicator:
    """Read a World Development Indicator's CSV download, dropping aggregates but the world."""
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        names = archive.namelist()
        table = next(name for name in names if name.startswith("API_"))
        about = next(name for name in names if name.startswith("Metadata_Country_"))
        lines = archive.read(table).decode("utf-8-sig").splitlines()
        regions = csv.DictReader(io.StringIO(archive.read(about).decode("utf-8-sig")))
        real = {row["Country Code"] for row in regions if row.get("Region")}
    start = next(i for i, line in enumerate(lines) if line.startswith('"Country Name"'))
    rows = list(csv.reader(lines[start:]))
    years = {column: int(name) for column, name in enumerate(rows[0]) if name.isdigit()}
    world: Series = {}
    countries: dict[str, Series] = {}
    for row in rows[1:]:
        if len(row) < 2:  # noqa: PLR2004 - a name and a code at least
            continue
        values = {
            year: float(row[column])
            for column, year in years.items()
            if column < len(row) and row[column]
        }
        if row[1] == WDI_WORLD:
            world = values
        elif row[1] in real:
            countries[row[1]] = values
    return Indicator(world, countries)


def read_faostat(data: bytes, items: frozenset[str], element: str) -> Series:
    """FAOSTAT's world values of ``element``, summed over ``items``, for years with all of them."""
    sums: Series = {}
    seen: dict[int, set[str]] = {}
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        table = next(name for name in archive.namelist() if "All_Data" in name)
        with archive.open(table) as raw:
            for row in csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8", errors="replace")):
                if (
                    row["Area Code"] != FAO_WORLD
                    or row["Element"] != element
                    or row["Item"] not in items
                    or not row["Value"]
                ):
                    continue
                year = int(row["Year"])
                sums[year] = sums.get(year, 0.0) + float(row["Value"])
                seen.setdefault(year, set()).add(row["Item"])
    return {year: value for year, value in sums.items() if items <= seen[year]}


def _codes(archive: zipfile.ZipFile, name: str, key: str, field: str, wanted: str) -> set[str]:
    with archive.open(name) as raw:
        rows = csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig"))
        return {row[key] for row in rows if row[field] == wanted}


def _tonnes(archive: zipfile.ZipFile, name: str, keep: Callable[[dict[str, str]], bool]) -> Series:
    sums: Series = {}
    with archive.open(name) as raw:
        for row in csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig")):
            if row["MEASURE"] == TONNES and row["VALUE"] and keep(row):
                year = int(row["PERIOD"])
                sums[year] = sums.get(year, 0.0) + float(row["VALUE"])
    return sums


def read_capture(data: bytes) -> Series:
    """Read the fish caught at sea, tonnes a year: no crustaceans, molluscs, mammals or plants."""
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        seas = _codes(
            archive, "CL_FI_WATERAREA_GROUPS.csv", "Code", "InlandMarine_Group_En", MARINE
        )
        fishes = _codes(archive, "CL_FI_SPECIES_GROUPS.csv", "3A_Code", "Major_Group", FISHES)
        return _tonnes(
            archive,
            "Capture_Quantity.csv",
            lambda row: row["AREA.CODE"] in seas and row["SPECIES.ALPHA_3_CODE"] in fishes,
        )


def read_shrimp(data: bytes) -> Series:
    """Read the shrimps and prawns farmed, tonnes a year, in fresh, brackish and sea water."""
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        shrimps = _codes(
            archive, "CL_FI_SPECIES_GROUPS.csv", "3A_Code", "ISSCAAP_Group_En", SHRIMPS
        )
        return _tonnes(
            archive,
            "Aquaculture_Quantity.csv",
            lambda row: (
                row["SPECIES.ALPHA_3_CODE"] in shrimps
                and row["ENVIRONMENT.ALPHA_2_CODE"] in ENVIRONMENTS
            ),
        )


def spliced(first: Series, then: Series) -> tuple[Series, float]:
    """``first``'s years, carried on by ``then``'s changes from the last of them; and the offset.

    ``then`` is moved by the difference between the two in ``first``'s last year, so a curve
    made of the two carries on without a step where one source's scale differs from the other's.
    """
    end = max(first)
    if end not in then:
        msg = f"the later source has no value for {end}, where the earlier one ends"
        raise ValueError(msg)
    offset = first[end] - then[end]
    return {**first, **{year: value + offset for year, value in then.items() if year > end}}, offset


def filled(reported: Series, growth: Series) -> tuple[Series, set[int], set[int]]:
    """Every year from the first reported to the last, and which were filled along growth or evenly.

    Between two reported years, a filled year follows ``growth`` (percent a year) when it gives
    every year of the gap, scaled so the fill meets the next reported year; otherwise the values
    grow evenly (by the same factor each year).
    """
    years = sorted(reported)
    values = dict(reported)
    by_growth: set[int] = set()
    evenly: set[int] = set()
    for start, end in pairwise(years):
        if end == start + 1:
            continue
        gap = range(start + 1, end)
        ratio = reported[end] / reported[start]
        if all(year in growth for year in range(start + 1, end + 1)):
            index = {start: 1.0}
            for year in range(start + 1, end + 1):
                index[year] = index[year - 1] * (1 + growth[year] / 100)
            rest = ratio / index[end]
            for year in gap:
                share = (year - start) / (end - start)
                values[year] = reported[start] * index[year] * rest**share
            by_growth.update(gap)
        else:
            for year in gap:
                values[year] = reported[start] * ratio ** ((year - start) / (end - start))
            evenly.update(gap)
    return values, by_growth, evenly


def carried(series: Series, growth: Series, last: int) -> tuple[Series, set[int]]:
    """``series`` carried past its last year by ``growth`` (percent a year), up to ``last``."""
    values = dict(series)
    made: set[int] = set()
    for year in range(max(series) + 1, last + 1):
        if year not in growth:
            break
        values[year] = values[year - 1] * (1 + growth[year] / 100)
        made.add(year)
    return values, made


def _countries(indicator: Indicator, year: int) -> float:
    return sum(values[year] for values in indicator.countries.values() if year in values)


def summed(indicator: Indicator, since: int) -> tuple[Series, set[int]]:
    """Give the world's values from ``since``, a year its row lacks summed from the countries.

    Countries that report miss some that do not, so each sum is scaled to meet the world's row:
    by the ratio of the world's value to the countries' sum in the years either side, moving
    evenly from one to the other across the gap.
    """
    reported = {year: value for year, value in indicator.world.items() if year >= since}
    world = dict(reported)
    made: set[int] = set()
    for year in range(min(reported), max(reported) + 1):
        if year in reported:
            continue
        before = max(known for known in reported if known < year)
        after = min(known for known in reported if known > year)
        sums = (
            _countries(indicator, before),
            _countries(indicator, year),
            _countries(indicator, after),
        )
        if not all(sums):
            msg = f"no countries to sum for {year}, or either side of it"
            raise ValueError(msg)
        start = indicator.world[before] / sums[0]
        end = indicator.world[after] / sums[2]
        ratio = start + (end - start) * (year - before) / (after - before)
        world[year] = sums[1] * ratio
        made.add(year)
    return world, made


@dataclass(frozen=True)
class Part:
    """A run of a curve's years, all from the same sources, made the same way."""

    first: int
    last: int
    sources: tuple[str, ...]
    how: str


@dataclass(frozen=True)
class Curve:
    """One curve: a value for every year from its first to its last, and how each was made."""

    id: str
    group: str
    name: str
    unit: str
    values: Series
    parts: tuple[Part, ...]
    flow: bool = False


def runs(made: Mapping[int, tuple[tuple[str, ...], str]]) -> tuple[Part, ...]:
    """Group consecutive years with the same sources and way into parts."""
    parts: list[Part] = []
    for year in sorted(made):
        sources, how = made[year]
        if (
            parts
            and parts[-1].last == year - 1
            and (parts[-1].sources, parts[-1].how) == (sources, how)
        ):
            parts[-1] = Part(parts[-1].first, year, sources, how)
        else:
            parts.append(Part(year, year, sources, how))
    return tuple(parts)


def kept(series: Series, first: int = FIRST, last: int = LAST) -> Series:
    """Keep the years of ``series`` from ``first`` to ``last``, which must leave none missing."""
    years = {year: value for year, value in series.items() if first <= year <= last}
    if not years or len(years) != max(years) - min(years) + 1:
        msg = f"a curve's years are not continuous: {sorted(years)[:3]}..."
        raise ValueError(msg)
    return years


@dataclass(frozen=True)
class Names:
    """What a curve is: its id, which of Steffen's two groups it is in, its name and unit."""

    id: str
    group: str
    name: str
    unit: str


def curve(
    names: Names,
    values: Series,
    sources: tuple[str, ...],
    ways: Mapping[int, str] | None = None,
    *,
    flow: bool = False,
) -> Curve:
    """Make a curve of one source's values, each year ``reported`` unless ``ways`` says not."""
    years = kept(values)
    how = ways or {}
    made = {year: (sources, how.get(year, "reported")) for year in years}
    return Curve(names.id, names.group, names.name, names.unit, years, runs(made), flow)


@dataclass(frozen=True)
class Sources:
    """The files the curves are made from, read."""

    gases: dict[str, tuple[Series, Series]]
    population: Series
    urban: Series
    gdp: Series
    growth: Indicator
    investment: Indicator
    water: Indicator
    fixed: Indicator
    mobile: Indicator
    fertiliser: Series
    paper: Series
    farmland: Series
    catch: Series
    shrimp: Series


def read_sources(files: Mapping[str, bytes]) -> Sources:
    """Read every pinned file (by its place in the cache)."""
    gases = {
        gas: (
            read_cmip7(files[f"cmip7/{gas}_gm_1750-2022.nc"], gas),
            read_noaa(files[f"noaa/{gas}_annmean_gl.txt"].decode()),
        )
        for gas in ("co2", "ch4", "n2o")
    }
    population = read_wpp(files["wpp/WPP2024_TotalPopulationBySex.csv.gz"])
    return Sources(
        gases=gases,
        population=population,
        urban=read_wup(
            files["wup/WUP2025-F14-National-Definitions_Pop_by_category.xlsx"], population
        ),
        gdp=read_maddison(files["maddison/mpd2023_web.xlsx"]),
        growth=read_wdi(files["wdi/NY.GDP.MKTP.KD.ZG.zip"]),
        investment=read_wdi(files["wdi/BX.KLT.DINV.CD.WD.zip"]),
        water=read_wdi(files["wdi/ER.H2O.FWTL.K3.zip"]),
        fixed=read_wdi(files["wdi/IT.MLT.MAIN.zip"]),
        mobile=read_wdi(files["wdi/IT.CEL.SETS.zip"]),
        fertiliser=read_faostat(
            files["faostat/Inputs_FertilizersNutrient_E_All_Data_Normalized.zip"],
            NUTRIENTS,
            "Agricultural Use",
        ),
        paper=read_faostat(
            files["faostat/Forestry_E_All_Data_Normalized.zip"],
            frozenset({"Paper and paperboard"}),
            "Production",
        ),
        farmland=read_faostat(
            files["faostat/Inputs_LandUse_E_All_Data_Normalized.zip"],
            frozenset({"Agricultural land"}),
            "Share in Land area",
        ),
        catch=read_capture(files["fishstat/Capture_2026.1.0.zip"]),
        shrimp=read_shrimp(files["fishstat/Aquaculture_2026.1.0.zip"]),
    )


GASES = {
    "co2": ("Carbon dioxide", "ppm"),
    "n2o": ("Nitrous oxide", "ppb"),
    "ch4": ("Methane", "ppb"),
}


def gas_curve(gas: str, cmip: Series, noaa: Series) -> tuple[Curve, str]:
    """Make a gas from CMIP7's means, carried on by NOAA's; and how far NOAA's sat from CMIP7's."""
    name, unit = GASES[gas]
    joined, offset = spliced(cmip, noaa)
    values = kept(joined)
    end = max(cmip)
    made: dict[int, tuple[tuple[str, ...], str]] = {
        year: (("cmip7Ghg",), "reported")
        if year <= end
        else (("cmip7Ghg", "noaaGmlGlobal"), "shifted")
        for year in values
    }
    note = f"{name.lower()} {-offset:+.2f} {unit}"
    return Curve(gas, "earth-system", name, unit, values, runs(made)), note


def gdp_curve(sources: Sources) -> Curve:
    """Make real GDP: Maddison's years, filled and carried on by the World Bank's growth."""
    growth = sources.growth.world
    values, by_growth, evenly = filled(sources.gdp, growth)
    values, onward = carried(values, growth, LAST)
    made: dict[int, tuple[tuple[str, ...], str]] = {}
    for year in kept(values):
        if year in by_growth or year in onward:
            made[year] = (("maddison2023", "worldBankWdi"), "growth")
        else:
            made[year] = (("maddison2023",), "between" if year in evenly else "reported")
    return Curve(
        "gdp",
        "socio-economic",
        "Real GDP",
        "billion international dollars a year, at 2011 prices",
        kept(values),
        runs(made),
    )


def wdi_curve(
    names: Names, indicators: tuple[Indicator, ...], scale: float, since: int = FIRST
) -> tuple[Curve, set[int]]:
    """Add World Development Indicators from ``since``, scaled; and give the years summed."""
    made: list[Series] = []
    filled_in: set[int] = set()
    for indicator in indicators:
        world, summed_years = summed(indicator, since)
        made.append(world)
        filled_in |= summed_years
    years = set(made[0]).intersection(*made[1:])
    total = {year: sum(series[year] for series in made) * scale for year in years}
    ways = dict.fromkeys(filled_in, "summed")
    return curve(names, total, ("worldBankWdi",), ways), filled_in


def _millions(series: Series) -> Series:
    return {year: value / 1e6 for year, value in series.items()}


def curves(sources: Sources) -> tuple[list[Curve], list[str]]:
    """Make every curve rebuilt here, in Steffen's order; and notes on where sources meet."""
    gas = {name: gas_curve(name, *pair) for name, pair in sources.gases.items()}
    people_ways = dict.fromkeys(
        (year for year in sources.population if year > WPP_ESTIMATES_TO), "projected"
    )
    human, earth = "socio-economic", "earth-system"
    investment, investment_summed = wdi_curve(
        Names(
            "fdi",
            human,
            "Foreign direct investment",
            "billion US dollars a year, at the day's prices",
        ),
        (sources.investment,),
        1e-9,
    )
    water, _ = wdi_curve(
        Names("water", human, "Water use", "cubic kilometres a year"), (sources.water,), 1.0
    )
    phones, phones_summed = wdi_curve(
        Names("telecoms", human, "Telecommunications", "million fixed and mobile subscriptions"),
        (sources.fixed, sources.mobile),
        1e-6,
        TELEPHONES_FROM,
    )
    made = [
        curve(
            Names("population", human, "Population", "million people"),
            sources.population,
            ("unWpp2024",),
            people_ways,
        ),
        gdp_curve(sources),
        investment,
        curve(
            Names("urban", human, "Urban population", "million people"),
            sources.urban,
            ("unWup2025",),
            people_ways,
        ),
        curve(
            Names(
                "fertiliser", human, "Fertiliser consumption", "million tonnes of nutrients a year"
            ),
            _millions(sources.fertiliser),
            ("faostat",),
            flow=True,
        ),
        water,
        curve(
            Names("paper", human, "Paper production", "million tonnes a year"),
            _millions(sources.paper),
            ("faostat",),
            flow=True,
        ),
        phones,
        gas["co2"][0],
        gas["n2o"][0],
        gas["ch4"][0],
        curve(
            Names("fish", earth, "Marine fish capture", "million tonnes a year, live weight"),
            _millions(sources.catch),
            ("fishstat",),
            flow=True,
        ),
        curve(
            Names("shrimp", earth, "Shrimp aquaculture", "million tonnes a year, live weight"),
            _millions(sources.shrimp),
            ("fishstat",),
            flow=True,
        ),
        curve(
            Names("land", earth, "Domesticated land", "% of land area"),
            sources.farmland,
            ("faostat",),
        ),
    ]
    notes = [gas[name][1] for name in ("co2", "n2o", "ch4")]
    for label, years in (("investment", investment_summed), ("telephones", phones_summed)):
        if years:
            notes.append(f"{label} summed from countries in {_years(years)}")
    return made, notes


def _years(years: set[int]) -> str:
    ordered = sorted(years)
    return f"{ordered[0]}" if len(ordered) == 1 else f"{ordered[0]}-{ordered[-1]}"


def flow_of(values: list[float]) -> tuple[int, list[float]]:
    """Find when a yearly flow reached half its total (an index), and its running share (%)."""
    total = sum(values)
    if total <= 0:
        msg = "a flow with no total"
        raise ValueError(msg)
    running = list(accumulate(values))
    half = next(index for index, value in enumerate(running) if value >= total / 2)
    return half, [round(100 * value / total, 1) for value in running]


def curve_json(made: Curve) -> dict[str, Json]:
    """Write one curve as the file holds it."""
    first, last = min(made.values), max(made.values)
    values = [made.values[year] for year in range(first, last + 1)]
    out: dict[str, Json] = {
        "id": made.id,
        "group": made.group,
        "name": made.name,
        "unit": made.unit,
        "first": first,
        "last": last,
        "values": [significant(value) for value in values],
        "parts": [
            {"first": part.first, "last": part.last, "sources": list(part.sources), "how": part.how}
            for part in made.parts
        ],
    }
    if made.flow:
        half, shares = flow_of(values)
        out["flow"] = {"halfBy": first + half, "share": list(shares)}
    return out


def great_acceleration_file(made: list[Curve], notes: list[str]) -> dict[str, Json]:
    """Make the file: its header, the ways a year can be made, and the curves."""
    summed_notes = "".join(f"; {note}" for note in notes[3:])
    changes = " ".join(
        [
            "Each curve rebuilt from an open source, after",
            f"{cited('Steffen and colleagues 2015', 'steffen2015')}, as yearly world values",
            "rounded to four significant figures, each run of years with its sources and how it",
            "was made (ways). The gases are CMIP7's means to 2022, carried on after by NOAA GML's",
            f"yearly changes; in 2022 NOAA's means differ from CMIP7's by {', '.join(notes[:3])}.",
            f"Population and city dwellers are projections after {WPP_ESTIMATES_TO}.",
            "Real GDP is Maddison's at its own years, filled between and carried past 2022 by the",
            "World Bank's yearly world growth, and evenly before 1961. Telephones add fixed and",
            f"mobile subscriptions from {TELEPHONES_FROM}{summed_notes}. Marine catch is FAO's",
            "fishes caught in marine areas, without crustaceans or molluscs; shrimp farming, its",
            "shrimps and prawns in fresh, brackish and sea water; fertiliser, the nitrogen (N),",
            "phosphate (P2O5) and potash (K2O) used in farming, whose FAOSTAT method changes in",
            "2002. For flows, each year's running share of the curve's own total, and the year",
            "half of it was reached. The IGBP's 2014 workbook is kept in the archive to check",
            "against, not served.",
        ]
    )
    return {
        **header(
            version=1,
            sources=SOURCES,
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=changes,
        ),
        "first": FIRST,
        "last": LAST,
        "ways": dict(WAYS),
        "curves": [curve_json(each) for each in made],
        "elsewhere": list(ELSEWHERE),
        "missing": list(MISSING),
    }


def build(files: Mapping[str, bytes], path: Path) -> int:
    """Write the file from the pinned files' bytes; return how many curves it holds."""
    made, notes = curves(read_sources(files))
    written = json.dumps(
        great_acceleration_file(made, notes), separators=(",", ":"), ensure_ascii=False
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(written + "\n", encoding="utf-8")
    return len(made)


def fetch_great_acceleration(path: Path, cache: Path) -> int:  # pragma: no cover - needs network
    """Bring each pinned file into ``cache`` (checked against its SHA-256) and write the file."""
    files = {
        name: cached(url, sha256, cache / name).read_bytes() for name, (url, sha256) in PINS.items()
    }
    return build(files, path)
