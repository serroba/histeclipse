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
- Population, city dwellers and farmland before the UN's and FAO's records: HYDE 3.5
  (doi:10.24416/UU01-F45D44, CC BY 4.0), its tables by country, every ten years to 1950. Its
  site keeps scripts out with a check, so the pins are for the archive's copies, fetched in a
  browser. Its readme gives people in thousands; the tables hold people. ``popd_c.txt`` beside
  them is people per square kilometre, not a count.
- Fertiliser, paper and farmland: FAOSTAT (CC BY 4.0).
- Marine catch and shrimp farming: FAO FishStat (CC BY 4.0).
- Primary energy: the US Energy Information Administration's International Energy Statistics
  (public domain), its world total from 1980. EIA refuses scripted downloads and updates the
  file in place, so the pin holds only for the archive's copy, fetched in a browser.
- Large dams: Global Dam Watch v1.0 (doi:10.6084/m9.figshare.25988293, CC BY 4.0), counting
  the dams 15 m or taller that have a building year: a lower bound.
- Nitrogen to the coast: RivR2O (doi:10.5281/zenodo.14889524, CC BY 4.0), its rivers' dissolved
  inorganic nitrogen summed over its grid. The zip also holds a ``backup`` folder of the same
  years in other units; only the grids at its top are read.
- Ocean acidification: the surface ocean's hydrogen ions, averaged over its area, from NOAA
  NCEI's global surface ocean acidification indicators (Jiang and colleagues, by decade to
  2010) and OceanSODA-ETHZ v2025 (monthly from 1982). Neither states a licence; both are given
  freely and ask to be cited.
- Tropical forest: FAO's Global Forest Resources Assessment 2025 (CC BY 4.0), primary forest in
  its tropical climatic domain, by country. FRA names the files inside its download after the
  day it was made, so the pin holds only for the archive's copy.

Values are rounded to four significant figures, far finer than any of them is known.
"""

import csv
import gzip
import io
import json
import math
import re
import zipfile
from dataclasses import dataclass
from datetime import date, timedelta
from itertools import accumulate, pairwise
from typing import TYPE_CHECKING, cast

import h5py
import numpy as np
from openpyxl import load_workbook

from histeclipse_pipeline.arrays import FloatArray, as_floats, as_ints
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
#: HYDE 3.5's baseline tables, by country.
HYDE_URL = (
    "https://geo.public.data.uu.nl/vault-hyde/hyde35_c9_apr2025%5B1749214444%5D/original/"
    "gbc2025_7apr_base/txt/"
)
EIA_URL = "https://www.eia.gov/opendata/bulk/INTL.zip"
GDW_URL = "https://ndownloader.figshare.com/files/47913754"
RIVR2O_URL = "https://zenodo.org/records/14889524/files/{name}?download=1"
NCEI_URL = "https://www.ncei.noaa.gov/data/oceans/ncei/ocads/data/{path}"
FRA_URL = (
    "https://fra-data.fao.org/api/file/bulk-download"
    "?assessmentName=fra&cycleName=2025&countryIso=WO"
)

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
    #: EIA answers scripts with 403, and updates this file in place: use the archive's copy.
    "eia/INTL.zip": (
        EIA_URL,
        "cad34382f994e332b1d9ee49c0a64c014ddf794ed43b9ff78260e7267095595a",
    ),
    #: HYDE's site checks that a person is asking, so these too come from the archive's copies.
    "hyde/popc_c.txt": (
        HYDE_URL + "popc_c.txt",
        "9f53a55ea8ba9966153fe7e5a0ddebf80c8b010fe3c56450b7a2bf86c12a02b6",
    ),
    "hyde/urbc_c.txt": (
        HYDE_URL + "urbc_c.txt",
        "bee8b704a7a4dc624f895a9f657f34b1056572939e8e35673a6ddbdeb37318c3",
    ),
    "hyde/cropland_c.txt": (
        HYDE_URL + "cropland_c.txt",
        "d3ddee4c611af206f5324243c6676c2c9648306970e8c7e108d3cf5d418099bb",
    ),
    "hyde/grazing_c.txt": (
        HYDE_URL + "grazing_c.txt",
        "0db579bb89e1361877aa95672c7f950bb0ef35c818cd0dcd16084c9cf0487049",
    ),
    "gdw/GDW_v1_0_shp.zip": (
        GDW_URL,
        "2fe0b367ed3fcfb299160cd9652b16a8a19338951026ee2ac91edfebf1f3b7ae",
    ),
    "rivr2o/r2o_river_inputs_1901_2024.zip": (
        RIVR2O_URL.format(name="r2o_river_inputs_1901_2024.zip"),
        "2f06190a4e45cfe58e5cb41956c78e480efd76ec5c64d2e1b9dae78860db6779",
    ),
    "rivr2o/rivr2o_riverinputs_preindustrial.nc": (
        RIVR2O_URL.format(name="rivr2o_riverinputs_preindustrial.nc"),
        "4c9e9c98cf6f54a298aa30d62ba5e225b67885a0329d8beb1148142942a7abca",
    ),
    "jiang/H_median_historical.nc": (
        NCEI_URL.format(path="0259391/nc/median/H_median_historical.nc"),
        "c6043989a2551aa814c36802438448a70b18ce7ee6f55654893a17d32ce5af49",
    ),
    "oceansoda/OceanSODA_ETHZ-v2025.OCADS.01-1982-2024.nc": (
        NCEI_URL.format(path="0220059/OceanSODA_ETHZ-v2025.OCADS.01-1982-2024.nc"),
        "2dbba395da13386c2c59eb6259b3777dd6de002a214e6a36330d662a0f341455",
    ),
    #: FRA names the files inside after the day of the download, so a new download never matches
    #: this pin: rebuild from the archive's copy.
    "fra/fra-2025-WO.zip": (
        FRA_URL,
        "530ddd881bb5256275040d98335f9eccc0e7909af3307e94e3317ca3247717c3",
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
    "derived": (
        "worked out here from the source's own records or grid, counted, summed or averaged as "
        "the curve's note says, not a world value the source gives"
    ),
}

CREDIT = (
    "CMIP7 greenhouse-gas concentrations, CR-CMIP-1-0-0 (Zenodo, doi:10.5281/zenodo.14892947), "
    "and NOAA GML's global annual means; UN DESA Population Division, World Population "
    "Prospects 2024 and World Urbanization Prospects 2025; HYDE 3.5, Utrecht University "
    "(doi:10.24416/UU01-F45D44); the Maddison Project Database 2023 "
    "(doi:10.34894/INZBF2); the U.S. Energy Information Administration, International Energy "
    "Statistics (March 2026); the World Bank's World Development Indicators, from the IMF, FAO "
    "AQUASTAT and the ITU; FAO, FAOSTAT, FishStat and the Global Forest Resources Assessment "
    "2025; Global Dam Watch v1.0 (doi:10.6084/m9.figshare.25988293); RivR2O "
    "(doi:10.5281/zenodo.14889524); NOAA NCEI, the global surface ocean acidification indicators "
    "(doi:10.25921/9ker-bc48) and OceanSODA-ETHZ v2025 (doi:10.25921/m5wx-ja34)"
)
LICENCE = (
    "CC BY 4.0 (CMIP7, HYDE, Maddison Project, World Bank, FAO, Global Dam Watch, RivR2O); CC BY "
    "3.0 IGO (UN DESA); public domain (US EIA); none stated for NOAA GML's means and NOAA NCEI's "
    "two ocean acidification sets, which are given freely and ask to be cited"
)
SOURCES = [
    "steffen2015",
    "cmip7Ghg",
    "noaaGmlGlobal",
    "unWpp2024",
    "unWup2025",
    "hyde35",
    "maddison2023",
    "eiaInternational",
    "worldBankWdi",
    "faostat",
    "fishstat",
    "globalDamWatch",
    "rivr2o",
    "jiangOceanAcidification",
    "oceanSodaEthz",
    "fra2025",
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


def read_wdi(data: bytes, *, expected_indicator: str | None = None) -> Indicator:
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
        if expected_indicator is not None and row[3:4] != [expected_indicator]:
            msg = f"Expected WDI indicator {expected_indicator} for {row[1]}"
            raise ValueError(msg)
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


def read_hyde(table: str) -> Series:
    """Read the world's total from one of HYDE's tables by country, in the table's own unit.

    The total must be the countries' sum: in a table of densities, such as ``popd_c.txt``, the
    row called Total is not one.
    """
    head, *rows = (line.split() for line in table.splitlines() if line.strip())
    years = [int(year) for year in head[1:]]
    by_name = {name: [float(cell) for cell in cells] for name, *cells in rows}
    if "Total" not in by_name:
        msg = "HYDE: no row of totals"
        raise ValueError(msg)
    total = by_name.pop("Total")
    summed_up = [math.fsum(column) for column in zip(*by_name.values(), strict=True)]
    for year, value, countries in zip(years, total, summed_up, strict=True):
        if not math.isclose(value, countries, rel_tol=1e-6):
            msg = f"HYDE: the total for {year} is not its countries' sum"
            raise ValueError(msg)
    return dict(zip(years, total, strict=True))


#: EIA's "Total energy consumption, World, Annual", in terajoules.
EIA_WORLD = "INTL.44-2-WORL-TJ.A"


def read_eia(data: bytes) -> Series:
    """Read EIA's world primary energy use, in exajoules a year, by year.

    The download holds one JSON record a line. A category's record names the series under it but
    holds no values, so the record is found by its own id.
    """
    with zipfile.ZipFile(io.BytesIO(data)) as archive, archive.open("INTL.txt") as lines:
        for line in lines:
            if EIA_WORLD.encode() not in line:
                continue
            record = cast("dict[str, object]", json.loads(line))
            if record.get("series_id") != EIA_WORLD:
                continue
            if record["units"] != "terajoules":
                msg = f"EIA: {EIA_WORLD} in {record['units']}, not terajoules"
                raise ValueError(msg)
            given = {
                int(year): _number(value)
                for year, value in cast("list[tuple[str, object]]", record["data"])
            }
            return {year: value / 1e6 for year, value in given.items() if value is not None}
    msg = f"EIA: no series {EIA_WORLD}"
    raise ValueError(msg)


#: ICOLD's large dam: 15 m or more from its lowest foundation to its crest.
LARGE_DAM_M = 15.0
#: RivR2O's nitrogen: dissolved inorganic nitrogen, in 10^6 g (tonnes) a year from each cell.
NITROGEN = "DIN"
#: The value RivR2O's grids hold where there is no river mouth.
RIVR2O_FILL = -999.0
#: The year Jiang and colleagues' decades hand over to OceanSODA's yearly changes.
OCEAN_JOIN = 1990
#: The months a year's mean needs, so that no season counts for more than another.
MONTHS = 12
#: FRA's primary forest in its tropical climatic domain, thousand hectares, by country.
TROPICAL_PRIMARY = "1b_primaryForestTropical"


def read_dams(data: bytes) -> Series:
    """Count Global Dam Watch's large dams standing at the end of each year, in thousands.

    A dam counts from the year it was built until the year it was removed, if it was. Only dams
    with both a building year and a height of 15 m or more, ICOLD's large dams, are counted, so
    the count is a lower bound.
    """
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        name = next(
            (entry for entry in archive.namelist() if entry.endswith("_barriers_v1_0.txt")), None
        )
        if name is None:
            msg = "Global Dam Watch: no table of barriers"
            raise ValueError(msg)
        rows = list(csv.DictReader(io.TextIOWrapper(archive.open(name), encoding="utf-8")))
    spans: list[tuple[int, float]] = []
    for row in rows:
        built = _number(row.get("YEAR_DAM"))
        height = _number(row.get("DAM_HGT_M"))
        removed = _number(row.get("REM_YEAR"))
        if built is None or built <= 0 or height is None or height < LARGE_DAM_M:
            continue
        spans.append((int(built), removed if removed is not None and removed > 0 else math.inf))
    if not spans:
        msg = "Global Dam Watch: no large dam with a building year"
        raise ValueError(msg)
    last = max(built for built, _ in spans)
    return {
        year: sum(built <= year < removed for built, removed in spans) / 1000
        for year in range(FIRST, last + 1)
    }


def _grid_total(data: bytes, variable: str) -> float:
    """Sum the cells of one of RivR2O's grids, leaving out its fill."""
    with h5py.File(io.BytesIO(data), "r") as opened:
        cells = np.asarray(opened[variable][()], dtype=np.float64)
    return sum(as_floats(cells[np.isfinite(cells) & (cells != RIVR2O_FILL)]))


def read_rivr2o(data: bytes) -> Series:
    """Read RivR2O's yearly nitrogen carried by rivers to the sea, in Tg a year, by year."""
    flows: Series = {}
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        for entry in archive.namelist():
            found = re.fullmatch(r"[^/]+/rivr2o_riverinputs_(\d{4})\.nc", entry)
            if found:
                flows[int(found.group(1))] = _grid_total(archive.read(entry), NITROGEN) / 1e6
    if not flows:
        msg = "RivR2O: no yearly grids"
        raise ValueError(msg)
    return flows


def read_rivr2o_before(data: bytes) -> float:
    """Read RivR2O's pre-industrial nitrogen carried by rivers to the sea, in Tg a year."""
    return _grid_total(data, NITROGEN) / 1e6


def ocean_means(grids: FloatArray, latitude: FloatArray) -> list[float]:
    """Give each grid's mean over the sea, weighted by area.

    Only the cells with a value in every grid count, so the mean is over the same sea each time.
    ``latitude`` is each row's, or each cell's, in degrees.
    """
    sea = np.asarray(np.isfinite(grids).all(axis=0), dtype=np.bool_)
    if not bool(sea.any()):
        msg = "no cell has a value in every grid"
        raise ValueError(msg)
    rows = latitude if latitude.ndim == sea.ndim else latitude[:, None]
    weights = np.asarray(
        np.broadcast_to(np.cos(np.radians(rows)), sea.shape)[sea], dtype=np.float64
    )
    total = sum(as_floats(weights))
    cells = np.asarray(grids[:, sea], dtype=np.float64)
    return [value / total for value in as_floats(np.asarray(cells @ weights, dtype=np.float64))]


def read_jiang(data: bytes) -> Series:
    """Read Jiang and colleagues' surface ocean's hydrogen ions (nmol/kg), its mean by decade."""
    with h5py.File(io.BytesIO(data), "r") as opened:
        ions = np.asarray(opened["hydrogen"][()], dtype=np.float64)
        latitude = np.asarray(opened["latitude"][()], dtype=np.float64)
        years: list[float] = np.asarray(opened["time"][()], dtype=np.float64).tolist()  # pyright: ignore[reportAny]
    return {int(year): mean for year, mean in zip(years, ocean_means(ions, latitude), strict=True)}


def read_oceansoda(data: bytes) -> Series:
    """Read OceanSODA-ETHZ's surface ocean's hydrogen ions (nmol/kg), its mean by year.

    Each month's pH becomes hydrogen ions (10^-pH mol/kg) cell by cell and is averaged over the
    sea by area; each year's months are then averaged. The file's first month, January 1982, is
    empty. A year short of a month would lean towards the seasons it has, so it is left out.
    """
    with h5py.File(io.BytesIO(data), "r") as opened:
        units = text(opened["time"].attrs["units"], "OceanSODA time units")
        days: list[float] = np.asarray(opened["time"][()], dtype=np.float64).tolist()  # pyright: ignore[reportAny]
        acidity = np.asarray(opened["ph_total"][()], dtype=np.float64)
        latitude = np.asarray(opened["lat"][()], dtype=np.float64)
    found = re.fullmatch(r"days since (\d{4})-(\d{2})-(\d{2}).*", units)
    if found is None:
        msg = f"OceanSODA: time in {units!r}, not days since a date"
        raise ValueError(msg)
    start = date(int(found[1]), int(found[2]), int(found[3]))
    given = as_ints(np.flatnonzero(np.isfinite(acidity).any(axis=(1, 2))))
    months = ocean_means(np.asarray(10 ** (9 - acidity[given]), dtype=np.float64), latitude)
    by_year: dict[int, list[float]] = {}
    for index, mean in zip(given, months, strict=True):
        by_year.setdefault((start + timedelta(days=days[index])).year, []).append(mean)
    return {year: sum(means) / MONTHS for year, means in by_year.items() if len(means) == MONTHS}


def read_fra(data: bytes, field: str) -> tuple[Series, int]:
    """Sum FRA's ``field`` over the countries that give it in all its years; and how many have any.

    A country that reports only some years would make a step in the sum, so it is left out. Many
    countries report zero in every year; they are not counted.
    """
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        name = next(
            (
                entry
                for entry in archive.namelist()
                if entry.startswith("FRA_Years_") and entry.endswith(".csv") and "/" not in entry
            ),
            None,
        )
        if name is None:
            msg = "FRA: no table of its reporting years"
            raise ValueError(msg)
        rows = list(csv.DictReader(io.TextIOWrapper(archive.open(name), encoding="utf-8-sig")))
    years = {int(row["year"]) for row in rows}
    countries: dict[str, Series] = {}
    for row in rows:
        value = _number(row.get(field))
        if value is not None:
            countries.setdefault(row["iso3"], {})[int(row["year"])] = value
    full = [values for values in countries.values() if set(values) == years]
    if not full:
        msg = f"FRA: no country gives {field} in every year"
        raise ValueError(msg)
    having = sum(any(value > 0 for value in values.values()) for values in full)
    return {year: sum(values[year] for values in full) for year in sorted(years)}, having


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
    #: What a reader must know to read it rightly: how it was worked out, what it leaves out.
    note: str = ""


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
    hyde_population: Series
    hyde_urban: Series
    hyde_farmland: Series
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
    energy: Series
    dams: Series
    nitrogen: Series
    nitrogen_before: float
    ocean: Series
    ocean_years: Series
    forest: Series
    forest_countries: int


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
    forest, forest_countries = read_fra(files["fra/fra-2025-WO.zip"], TROPICAL_PRIMARY)
    hyde = {
        name: read_hyde(files[f"hyde/{name}_c.txt"].decode())
        for name in ("popc", "urbc", "cropland", "grazing")
    }
    return Sources(
        gases=gases,
        population=population,
        urban=read_wup(
            files["wup/WUP2025-F14-National-Definitions_Pop_by_category.xlsx"], population
        ),
        hyde_population=_millions(hyde["popc"]),
        hyde_urban=_millions(hyde["urbc"]),
        hyde_farmland={
            year: cropland + hyde["grazing"][year] for year, cropland in hyde["cropland"].items()
        },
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
        energy=read_eia(files["eia/INTL.zip"]),
        dams=read_dams(files["gdw/GDW_v1_0_shp.zip"]),
        nitrogen=read_rivr2o(files["rivr2o/r2o_river_inputs_1901_2024.zip"]),
        nitrogen_before=read_rivr2o_before(files["rivr2o/rivr2o_riverinputs_preindustrial.nc"]),
        ocean=read_jiang(files["jiang/H_median_historical.nc"]),
        ocean_years=read_oceansoda(files["oceansoda/OceanSODA_ETHZ-v2025.OCADS.01-1982-2024.nc"]),
        forest=forest,
        forest_countries=forest_countries,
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


def _above(value: float, against: float) -> str:
    """Say how far ``value`` is from ``against``: "2.4% above", or "0.3% below"."""
    percent = 100 * (value / against - 1)
    return f"{abs(percent):.1f}% {'above' if percent >= 0 else 'below'}"


def people_curve(names: Names, hyde: Series, un: Series, un_source: str) -> Curve:
    """Make a count of people: HYDE's decades, then the UN's years from its first."""
    start = min(un)
    early = {year: value for year, value in hyde.items() if FIRST <= year < start}
    joined, _, evenly = filled({**early, **un}, {})
    values = kept(joined)
    made: dict[int, tuple[tuple[str, ...], str]] = {}
    for year in values:
        if year >= start:
            made[year] = ((un_source,), "projected" if year > WPP_ESTIMATES_TO else "reported")
        elif year in evenly:
            made[year] = (("hyde35", un_source) if year > max(early) else ("hyde35",), "between")
        else:
            made[year] = (("hyde35",), "reported")
    note = (
        f"To {max(early)}, HYDE 3.5's estimates, a historical reconstruction, filled "
        f"evenly between the years it gives and on to {start}, where the UN's begin. HYDE's own "
        f"figure for {start} is {_above(hyde[start], un[start])} the UN's."
    )
    return Curve(names.id, names.group, names.name, names.unit, values, runs(made), note=note)


def land_curve(hyde: Series, share: Series) -> Curve:
    """Make domesticated land: FAO's share of the land, carried back along HYDE's area.

    HYDE's area is smaller than FAO's where the two meet, so its years are scaled to meet
    FAO's first: a plain join would show land taken in that one year that never was.
    """
    start = min(share)
    early = {
        year: share[start] * area / hyde[start]
        for year, area in hyde.items()
        if FIRST <= year < start
    }
    joined, _, evenly = filled({**early, **share}, {})
    values = kept(joined)
    both = ("hyde35", "faostat")
    made = {
        year: (("faostat",), "reported")
        if year >= start
        else (both, "between" if year in evenly else "derived")
        for year in values
    }
    note = (
        f"Cropland and grazing land. From {start}, FAO's. Before, FAO's {start} share carried back "
        "by how HYDE 3.5's area of the two changed, a historical reconstruction, "
        "filled evenly between the years it gives. HYDE counts less grazing land than FAO; its "
        "own area is not used, only its change."
    )
    return Curve(
        "land", "earth-system", "Domesticated land", "% of land area", values, runs(made), note=note
    )


ENERGY_NOTE = (
    "The US Energy Information Administration's world total, its own estimate from government and "
    "commercial sources. By its figures it counts water, wind and sun as the electricity they "
    "make, and leaves out most of the wood and dung burned in homes. Steffen's curve counted the "
    "wood and dung, and stands 5 to 9% higher from 1980 to 2008."
)


def energy_curve(energy: Series) -> Curve:
    """Make primary energy use: EIA's own world total, from 1980."""
    values = kept(energy)
    made = dict.fromkeys(values, (("eiaInternational",), "reported"))
    return Curve(
        "energy",
        "socio-economic",
        "Primary energy use",
        "exajoules a year",
        values,
        runs(made),
        flow=True,
        note=ENERGY_NOTE,
    )


DAMS_NOTE = (
    "Counted here from Global Dam Watch's barriers that have both a building year and a height "
    "of 15 m or more, ICOLD's large dams, each from the year it was built to the year it was "
    "removed. Many have no height or no year, so the count is a lower bound: ICOLD's own "
    "register, which is sold, held 31,635 large dams by 2010. Dams join the database late, so "
    "its last years are thinner still."
)


def dams_curve(dams: Series) -> Curve:
    """Make large dams: Global Dam Watch's dated large dams standing each year, counted here."""
    values = kept(dams)
    made = dict.fromkeys(values, (("globalDamWatch",), "derived"))
    return Curve(
        "dams",
        "socio-economic",
        "Large dams",
        "thousand dams 15 m or taller, standing",
        values,
        runs(made),
        note=DAMS_NOTE,
    )


def nitrogen_curve(flows: Series, before: float) -> Curve:
    """Make nitrogen to the coast: RivR2O's rivers' nitrogen, summed here over its grid."""
    values = kept(flows)
    made = dict.fromkeys(values, (("rivr2o",), "derived"))
    note = (
        "Summed here over RivR2O's grid: the dissolved inorganic nitrogen rivers carry to the "
        "sea, the mean of three models. RivR2O puts the flow before industry at "
        f"{before:.1f} million tonnes a year. Steffen's curve, from a 2002 model, showed only "
        "the nitrogen people add, and counted sewage and nitrogen from the air as well."
    )
    return Curve(
        "nitrogen",
        "earth-system",
        "Nitrogen to the coastal zone",
        "million tonnes of nitrogen a year, dissolved inorganic, carried by rivers",
        values,
        runs(made),
        note=note,
    )


def acidification_curve(decades: Series, years: Series) -> tuple[Curve, float]:
    """Make ocean acidity: Jiang's decades to 1990, then OceanSODA's yearly means; and the step.

    OceanSODA's means are moved by how far they sat from Jiang's in 1990, so the curve carries
    on without a step.
    """
    early, _, evenly = filled(
        {year: value for year, value in decades.items() if year <= OCEAN_JOIN}, {}
    )
    joined, offset = spliced(early, years)
    values = kept(joined)
    made: dict[int, tuple[tuple[str, ...], str]] = {}
    for year in values:
        if year > OCEAN_JOIN:
            made[year] = (("jiangOceanAcidification", "oceanSodaEthz"), "shifted")
        else:
            made[year] = (("jiangOceanAcidification",), "between" if year in evenly else "derived")
    note = (
        "The surface ocean's hydrogen ions, averaged here over its area. To 1990, Jiang and "
        "colleagues' decades, the median of 14 Earth system models corrected to measurements, "
        "filled evenly between; after, OceanSODA's yearly means, worked out from measurements by "
        f"machine learning, moved by {offset:+.2f} nmol/kg to meet them. More hydrogen ions is "
        "more acid: the sea's pH falls as they rise."
    )
    return (
        Curve(
            "acidification",
            "earth-system",
            "Ocean acidification",
            "nmol of hydrogen ions per kg of surface sea water",
            values,
            runs(made),
            note=note,
        ),
        offset,
    )


def forest_curve(area: Series, countries: int) -> Curve:
    """Make tropical forest loss: the share of FAO's 1990 tropical primary forest lost since."""
    yearly, _, evenly = filled(area, {})
    start = yearly[min(yearly)]
    values = kept({year: 100 * (1 - value / start) for year, value in yearly.items()})
    made = {year: (("fra2025",), "between" if year in evenly else "derived") for year in values}
    note = (
        "Primary forest in FAO's tropical climatic domain, summed here over the "
        f"{countries} countries that have any and report it for each of FRA 2025's years, and "
        "the share of its 1990 area lost since, filled evenly between those years; FAO's records "
        "start in 1990. Some countries with large tropical forests, Colombia, Bolivia, Venezuela "
        "and Gabon among them, give FAO no figure and are left out. Steffen's curve counted all "
        "tropical forest and woody savanna lost since 1700."
    )
    return Curve(
        "forest",
        "earth-system",
        "Tropical forest loss",
        "% of 1990's tropical primary forest lost since",
        values,
        runs(made),
        note=note,
    )


def _millions(series: Series) -> Series:
    return {year: value / 1e6 for year, value in series.items()}


def curves(sources: Sources) -> tuple[list[Curve], list[str]]:
    """Make every curve rebuilt here, in Steffen's order; and notes on where sources meet."""
    gas = {name: gas_curve(name, *pair) for name, pair in sources.gases.items()}
    acidity, acidity_offset = acidification_curve(sources.ocean, sources.ocean_years)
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
        people_curve(
            Names("population", human, "Population", "million people"),
            sources.hyde_population,
            sources.population,
            "unWpp2024",
        ),
        gdp_curve(sources),
        investment,
        people_curve(
            Names("urban", human, "Urban population", "million people"),
            sources.hyde_urban,
            sources.urban,
            "unWup2025",
        ),
        energy_curve(sources.energy),
        curve(
            Names(
                "fertiliser", human, "Fertiliser consumption", "million tonnes of nutrients a year"
            ),
            _millions(sources.fertiliser),
            ("faostat",),
            flow=True,
        ),
        dams_curve(sources.dams),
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
        acidity,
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
        nitrogen_curve(sources.nitrogen, sources.nitrogen_before),
        forest_curve(sources.forest, sources.forest_countries),
        land_curve(sources.hyde_farmland, sources.farmland),
    ]
    notes = [gas[name][1] for name in ("co2", "n2o", "ch4")]
    notes.append(f"{acidity_offset:+.2f} nmol/kg")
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
    if made.note:
        out["note"] = made.note
    return out


def great_acceleration_file(made: list[Curve], notes: list[str]) -> dict[str, Json]:
    """Make the file: its header, the ways a year can be made, and the curves."""
    summed_notes = "".join(f"; {note}" for note in notes[4:])
    changes = " ".join(
        [
            "Each curve rebuilt from an open source, after",
            f"{cited('Steffen and colleagues 2015', 'steffen2015')}, as yearly world values",
            "rounded to four significant figures, each run of years with its sources and how it",
            "was made (ways). The gases are CMIP7's means to 2022, carried on after by NOAA GML's",
            f"yearly changes; in 2022 NOAA's means differ from CMIP7's by {', '.join(notes[:3])}.",
            f"Population and city dwellers are projections after {WPP_ESTIMATES_TO}; before the",
            "UN's first year they are HYDE's, and domesticated land before FAO's first is FAO's",
            "share carried back by HYDE's change.",
            "Real GDP is Maddison's at its own years, filled between and carried past 2022 by the",
            "World Bank's yearly world growth, and evenly before 1961. Telephones add fixed and",
            f"mobile subscriptions from {TELEPHONES_FROM}{summed_notes}. Marine catch is FAO's",
            "fishes caught in marine areas, without crustaceans or molluscs; shrimp farming, its",
            "shrimps and prawns in fresh, brackish and sea water; fertiliser, the nitrogen (N),",
            "phosphate (P2O5) and potash (K2O) used in farming, whose FAOSTAT method changes in",
            "2002. Primary energy is the US Energy Information Administration's world total from",
            "1980, without most of the wood and dung burned in homes. Large dams are counted",
            "from Global Dam Watch's dated dams 15 m or taller;",
            "nitrogen to the coast is summed over RivR2O's grid; ocean acidity is the sea's mean",
            f"hydrogen ions, Jiang and colleagues' decades to {OCEAN_JOIN}, then OceanSODA's",
            f"yearly means, moved by {notes[3]} to meet them; tropical forest loss is the share of",
            "the 1990 tropical primary forest lost since, in the countries that report it to FAO.",
            "Each says more in its note. For",
            "flows, each year's running share of the curve's own total, and the year half of it",
            "was reached. The IGBP's 2014 workbook is kept in the archive to check against, not",
            "served.",
        ]
    )
    return {
        **header(
            version=2,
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
