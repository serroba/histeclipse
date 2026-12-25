"""Fossil carbon dug up and burned (#2072, #2076): the world's, each country's, and the mines.

Three sources, one file, ``extraction/fossil-co2.json``:

- The Global Carbon Project's fossil CO2 emissions dataset, version 2026v11 (Andrew & Peters,
  Zenodo, doi:10.5281/zenodo.23667912, CC BY 4.0), the national emissions of the Global Carbon
  Budget 2026: each country's CO2 from coal, oil, gas, cement, flaring and the others, and the
  world's, in Mt CO2 a year from 1750. A country's cement, flaring and others are summed as
  ``rest``. Fuel for international shipping and aviation, and the Kuwaiti oil fires, are in the
  world's lists but no country's.
- Natural Earth's countries at 1:50m (public domain): where each country's name goes on a map,
  found by its ISO 3166-1 alpha-3 code. A country with no place there (France's overseas
  departments, which Natural Earth counts as France) is left out, and the file says how much of
  the world's CO2 that and the shipping and aviation leave out.
- Jasansky et al.'s open database of coal and metal mine production (Zenodo,
  doi:10.5281/zenodo.7369478, CC BY 4.0; Jasansky et al. 2023, Scientific Data): each mine with
  a place and reported ore or coal, with the most it reported in a year and the first year it
  reported, between 2000 and 2021.

Each country's lists start at the first year it emitted. Values are rounded to three significant
figures, far finer than any of them is known; the world's to two decimal places.
"""

import csv
import io
import json
import math
import sqlite3
import struct
import urllib.request
import zipfile
from dataclasses import dataclass, field
from typing import TYPE_CHECKING

from histeclipse_pipeline.archaeoglobe import dbf_rows, read_regions
from histeclipse_pipeline.header import header
from histeclipse_pipeline.sky import Json, verified

if TYPE_CHECKING:
    from pathlib import Path

GCP_URL = "https://zenodo.org/api/records/23667912/files/GCB2026v11_MtCO2_flat.csv/content"
GCP_SHA256 = "51981027f2de992ed824c21f40a93784dc618db9348755d0c6e67441c921d30a"
COUNTRIES_URL = "https://naciscdn.org/naturalearth/50m/cultural/ne_50m_admin_0_countries.zip"
COUNTRIES_SHA256 = "5fed433373581fa648920435f937d95f2d3c0200e067409c6478dcdf1b853139"
MINES_URL = "https://zenodo.org/records/7369478/files/open_database_mine_production.zip?download=1"
MINES_SHA256 = "40c733543450341ed65abdcf36a34eb0c79a9979cdd09dc56e3b9e68e570dba6"

CREDIT = (
    "Andrew & Peters, The Global Carbon Project's fossil CO2 emissions dataset, 2026v11 "
    "(Zenodo, doi:10.5281/zenodo.23667912), CC BY 4.0; country label points from Natural Earth "
    "(public domain); mines from Jasansky et al., Open database on global coal and metal mine "
    "production (Zenodo, doi:10.5281/zenodo.7369478), CC BY 4.0"
)
#: The day the sources were fetched for the file served.
ACCESSED = "2026-12-22"
USER_AGENT = "histeclipse-pipeline"

#: The dataset's fuels, by its column names, as the world's lists name them.
WORLD_FUELS = {
    "Coal": "coal",
    "Oil": "oil",
    "Gas": "gas",
    "Cement": "cement",
    "Flaring": "flaring",
    "Other": "other",
}
#: A country's lists: coal, oil and gas as given, the rest summed.
COUNTRY_FUELS = ("coal", "oil", "gas", "rest")
#: The world's row in the dataset.
WORLD = "WLD"
#: Fuel for international shipping and aviation, burned in no country.
BUNKERS = frozenset({"XIS", "XIA"})
#: Codes the dataset gives that Natural Earth knows by another.
ALIASES = {"KSV": "KOS"}
#: The fields of Natural Earth's table that may hold a country's code, the first found kept.
CODE_FIELDS = ("ISO_A3", "ISO_A3_EH", "ADM0_A3", "SOV_A3")
#: The rows of the mine database that count as what a mine dug.
DUG = frozenset({"Ore mined", "Ore processed", "Coal mined", "Clean coal", "Saleable coal"})
#: What a mine digs, where the database's main commodity is not it. Vale's Itabira is listed as
#: gold, with its products as "Iron, Gold": it is an iron mine, and the ore it reports is iron's.
DIGS = {"COM00583.00": "Iron"}
FIGURES = 3
POINT = 1
MULTIPOINT = 4
#: A WKB point: byte order, type and two doubles.
POINT_BYTES = 21


@dataclass
class Country:
    """A country's yearly CO2 from each fuel, from the dataset's first year."""

    name: str
    series: dict[str, list[float]] = field(default_factory=dict)


@dataclass
class Fossil:
    """The dataset as read: its years, the world's lists and each country's."""

    first: int
    last: int
    world: dict[str, list[float]]
    countries: dict[str, Country]


def significant(value: float, figures: int = FIGURES) -> float | int:
    """Round to `figures` significant figures, a whole number as an int."""
    if value == 0 or not math.isfinite(value):
        return 0
    rounded = round(value, figures - 1 - math.floor(math.log10(abs(value))))
    return int(rounded) if float(rounded).is_integer() else rounded


def _number(text: str) -> float:
    return float(text) if text not in {"", "NA"} else 0.0


def read_fossil(text: str) -> Fossil:
    """Read the dataset's flat table: one row a country a year."""
    rows = list(csv.DictReader(io.StringIO(text)))
    years = [int(row["Year"]) for row in rows]
    first, last = min(years), max(years)
    count = last - first + 1
    world = {name: [0.0] * count for name in WORLD_FUELS.values()}
    countries: dict[str, Country] = {}
    for row in rows:
        code = row["ISO 3166-1 alpha-3"]
        i = int(row["Year"]) - first
        if code == WORLD:
            for column, name in WORLD_FUELS.items():
                world[name][i] = _number(row[column])
            continue
        if len(code) != 3:  # noqa: PLR2004 - the oil fires and two former territories
            continue
        country = countries.setdefault(
            code, Country(row["Country"], {fuel: [0.0] * count for fuel in COUNTRY_FUELS})
        )
        country.series["coal"][i] = _number(row["Coal"])
        country.series["oil"][i] = _number(row["Oil"])
        country.series["gas"][i] = _number(row["Gas"])
        country.series["rest"][i] = sum(_number(row[c]) for c in ("Cement", "Flaring", "Other"))
    return Fossil(first, last, world, countries)


def label_points(table: bytes) -> dict[str, tuple[float, float]]:
    """Where each country's name goes, latitude and longitude, by every code Natural Earth gives."""
    points: dict[str, tuple[float, float]] = {}
    for row in dbf_rows(table, "utf-8"):
        at = (round(float(row["LABEL_Y"]), 2), round(float(row["LABEL_X"]), 2))
        for name in CODE_FIELDS:
            code = row.get(name, "")
            if code not in {"", "-99"} and code not in points:
                points[code] = at
    return points


def _kind(wkb: bytes) -> int:
    """Read a WKB geometry's type, without its Z or M."""
    return int.from_bytes(wkb[1:5], "little" if wkb[0] == 1 else "big") % 1000


def gpkg_point(blob: bytes) -> tuple[float, float] | None:
    """Read a GeoPackage geometry's point, latitude and longitude: a multipoint's first, or None."""
    envelope = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}.get((blob[3] >> 1) & 7, 0)
    wkb = blob[8 + envelope :]
    if len(wkb) > POINT_BYTES and _kind(wkb) == MULTIPOINT:
        wkb = wkb[9:]
    if len(wkb) < POINT_BYTES or _kind(wkb) != POINT:
        return None
    lonlat: tuple[float, float] = struct.unpack("<dd" if wkb[0] == 1 else ">dd", wkb[5:21])
    return (round(lonlat[1], 3), round(lonlat[0], 3))


def read_mines(archive: bytes) -> list[dict[str, Json]]:
    """Each mine with a place and what it dug, the most first."""
    with zipfile.ZipFile(io.BytesIO(archive)) as zipped:
        tables = [
            zipped.read(f"data/{name}").decode("utf-8") for name in ("minerals.csv", "coal.csv")
        ]
        facilities = zipped.read("data/facilities.gpkg")
    most: dict[str, float] = {}
    since: dict[str, int] = {}
    for table in tables:
        for row in csv.DictReader(io.StringIO(table)):
            if row["type"] not in DUG or row["value_tonnes"] == "":
                continue
            key = row["facility_id"]
            most[key] = max(most.get(key, 0.0), float(row["value_tonnes"]))
            since[key] = min(since.get(key, 9999), int(row["year"]))
    database = sqlite3.connect(":memory:")
    database.deserialize(facilities)
    mines: list[dict[str, Json]] = []
    query = "select facility_id, geom, facility_name, primary_commodity, country from facilities"
    rows: list[tuple[str, bytes | None, str, str | None, str | None]] = database.execute(
        query
    ).fetchall()
    for key, geometry, name, what, country in rows:
        at = gpkg_point(geometry) if geometry is not None else None
        if at is None or key not in most or most[key] <= 0:
            continue
        mines.append(
            {
                "name": name,
                "at": [at[0], at[1]],
                "what": DIGS.get(key, what or "Unknown"),
                "country": country or None,
                "tonnes": significant(most[key]),
                "from": since[key],
            }
        )
    database.close()
    mines.sort(key=lambda mine: -float(str(mine["tonnes"])))
    return mines


@dataclass
class Placed:
    """The countries with a place, the most emitted first, and the shares of all CO2 left out."""

    countries: list[dict[str, Json]]
    bunkers: float
    unplaced: float


def place_countries(fossil: Fossil, points: dict[str, tuple[float, float]]) -> Placed:
    """Each country with a place, its lists from its first year; and what is left out."""
    placed: list[tuple[float, dict[str, Json]]] = []
    world = sum(sum(values) for values in fossil.world.values()) or 1.0
    bunkers = unplaced = 0.0
    for code, country in fossil.countries.items():
        totals = [sum(values) for values in zip(*country.series.values(), strict=True)]
        all_years = sum(totals)
        if all_years <= 0:
            continue
        at = points.get(ALIASES.get(code, code))
        if code in BUNKERS or at is None:
            if code in BUNKERS:
                bunkers += all_years
            else:
                unplaced += all_years
            continue
        start = next(i for i, total in enumerate(totals) if total > 0)
        entry: dict[str, Json] = {
            "iso": code,
            "name": country.name,
            "at": [at[0], at[1]],
            "from": fossil.first + start,
        }
        for fuel in COUNTRY_FUELS:
            entry[fuel] = [significant(value) for value in country.series[fuel][start:]]
        placed.append((all_years, entry))
    placed.sort(key=lambda each: -each[0])
    return Placed([entry for _, entry in placed], bunkers / world, unplaced / world)


def extraction_file(
    fossil: Fossil, points: dict[str, tuple[float, float]], mines: list[dict[str, Json]]
) -> dict[str, Json]:
    """Build the file: its header, the world's lists, the countries placed, and the mines."""
    placed = place_countries(fossil, points)
    changes = (
        "The world's CO2 from each fuel each year, to two decimal places; each country's coal, "
        "oil and gas, and its cement, flaring and others summed as rest, from its first year, to "
        "three significant figures, at its Natural Earth label point; left out as no country's, "
        f"international shipping and aviation ({100 * placed.bunkers:.2f}% of all the CO2), and "
        f"places with no label point of their own ({100 * placed.unplaced:.2f}%); each mine with "
        "a place and reported ore or coal, the most it reported in a year, to three significant "
        "figures, and the first year it reported; Itabira, listed as a gold mine, put with the "
        "iron mines, as the ore it reports is iron's"
    )
    return {
        **header(
            version=1,
            sources=["gcpFossilCo2", "naturalEarth", "jasansky2023"],
            credit=CREDIT,
            licence="CC BY 4.0",
            accessed=ACCESSED,
            changes=changes,
            units="Mt CO2/yr",
        ),
        "first": fossil.first,
        "last": fossil.last,
        "world": {
            name: [round(value, 2) for value in values] for name, values in fossil.world.items()
        },
        "countries": list[Json](placed.countries),
        "mines": list[Json](mines),
    }


def build(fossil: bytes, countries: bytes, mines: bytes, path: Path) -> tuple[int, int]:
    """Write the file from the three downloads; return how many countries and mines it holds."""
    _, table = read_regions(countries)
    made = extraction_file(
        read_fossil(fossil.decode("utf-8")), label_points(table), read_mines(mines)
    )
    text = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(text, encoding="utf-8")
    placed = made["countries"]
    dug = made["mines"]
    return (
        len(placed) if isinstance(placed, list) else 0,
        len(dug) if isinstance(dug, list) else 0,
    )


def _download(url: str) -> bytes:  # pragma: no cover - needs network access
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})  # noqa: S310
    with urllib.request.urlopen(request, timeout=300) as response:  # noqa: S310  # pyright: ignore[reportAny]
        body: object = response.read()  # pyright: ignore[reportAny]
    if not isinstance(body, bytes):
        msg = f"{url}: expected bytes"
        raise TypeError(msg)
    return body


def fetch_extraction(path: Path) -> tuple[int, int]:  # pragma: no cover - needs network access
    """Download the three sources (each checked against its checksum) and write the file."""
    fossil = verified(_download(GCP_URL), GCP_SHA256, "fossil CO2 emissions")
    countries = verified(_download(COUNTRIES_URL), COUNTRIES_SHA256, "Natural Earth countries")
    mines = verified(_download(MINES_URL), MINES_SHA256, "mine production")
    return build(fossil, countries, mines, path)
