"""Thirty metals and minerals the world digs or makes since 1900, and who dug them lately (#2075).

Two files, both from the US Geological Survey (USGS), public domain:

- ``extraction/minerals.json``: the world's yearly production of each. The years to 2019-2022 are
  from [Historical Statistics for Mineral and Material Commodities](usgsDs140) (Data Series 140), a
  workbook a commodity, in Our World in Data's archived copy; the later ones from the world tables
  of the Mineral Commodity Summaries, [2022](usgsMcs2022) to [2026](usgsMcs2026), each year from the
  newest summary that gives it. The last year is an early estimate.

- ``extraction/minerals-by-country.json``: the countries the 2026 summary names, for its two
  years. No openly licensed source gives each country's history.

What a series counts is in its ``counts``, from the notes USGS puts in each workbook, and what to
mind in its ``note``: it is not always what was mined. Where a workbook has no figure the list has
null, and where its record starts late, so does the list.

Two series do not carry on as they were. The workbooks count the chromium in chromite ore and the
summaries the ore; the workbooks count all six platinum-group metals and the summaries platinum
and palladium. The later years are scaled by the two sources' ratio in the last year both have,
and ``scaledFrom`` says from when. The archive's bromine workbook holds boron's sheet; neither is
among the thirty.
"""

import csv
import io
import json
import re
import zipfile
from dataclasses import dataclass
from typing import TYPE_CHECKING, cast

from openpyxl import load_workbook

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.extraction import significant
from histeclipse_pipeline.fuel_dug import Place, read_places
from histeclipse_pipeline.header import cited, header
from histeclipse_pipeline.sky import Json

if TYPE_CHECKING:
    from collections.abc import Mapping
    from pathlib import Path

ACCESSED = "2026-12-25"
FIRST, LAST = 1900, 2025
OWID = "https://snapshots.owid.io/"
SCIENCEBASE = "https://www.sciencebase.gov/catalog/file/get/696a75d5d4be0228872d3bf8"

HISTORY = "usgs-ds140.zip"
NEWEST = "mcs2026-commodities.csv"
#: Each file, where it comes from and its SHA-256. usgs.gov refuses scripts; ScienceBase, where
#: USGS publishes its data releases, and Our World in Data's archive do not.
PINS: dict[str, tuple[str, str]] = {
    HISTORY: (
        OWID + "13/a7622cbcb1e671075622d8c022b295",
        "322575de328e41c37b07d153e6a3fd2c038002cbee55527c1057ee8f7518a0f7",
    ),
    "mcs2022-world.zip": (
        OWID + "bc/99eea307ef640892a1f6205beaaa4a",
        "2a36d87dd273ea4fef93149e1fc6ff834c0f7ae170ca2f91b8ecdb15f59bd2c1",
    ),
    "mcs2023-world.zip": (
        OWID + "1b/dcb1293beed4d492e40c39d6ab7cf0",
        "fe8e3e020e8413c3b4efb4ba2c732f582ece2a111b81540ac63a8b2eedaa82b4",
    ),
    "mcs2024-world.zip": (
        OWID + "50/e0391cd54d5f463f52dc6e85f33c96",
        "c64a9ff717b2df14de936b5ee87422f19373a42856a1de60efb212afaa400da1",
    ),
    "mcs2025-world.zip": (
        OWID + "e1/18dee17775f593724ee7da8b91acc4",
        "c8d4f62366cfce698ce701948608efdbf321fe1e105e0acd41313f1c814292d8",
    ),
    NEWEST: (
        SCIENCEBASE + "?f=__disk__eb%2F4d%2Fd1%2Feb4dd129d4f08cfba010a8b11cbbd2d88bbefdcb",
        "582a0aa231aea53d8a97dc8d1cd3dfa5f885cf3760353e3d029d7f0ae4fbaaf5",
    ),
}

#: Tonnes in each unit the summaries use, as a column's heading or a column of its own names it.
UNITS = {
    "t": 1.0,
    "kt": 1e3,
    "mt": 1e6,
    "mmt": 1e6,
    "kg": 1e-3,
    "metric tons": 1.0,
    "thousand metric tons": 1e3,
    "thousand metric dry tons": 1e3,
    "million metric tons": 1e6,
    "kilograms": 1e-3,
}
#: What a summary writes for none, for a figure it withholds and for one it does not have.
NOUGHT, WITHHELD, UNKNOWN = "\u2014", "W", "NA"
#: How far the two sources may differ in the last year both give.
AGREE = 0.1
#: How far a summary's rounded total may be from the sum of its countries.
SUMS = 0.05


@dataclass(frozen=True)
class Material:
    """One material: how to find it in each source, and what to say of it."""

    code: str
    name: str
    #: What its tonnes are tonnes of.
    counts: str
    #: Its workbook, the start of its sheet's name, and of its column's heading if not the usual.
    sheet: tuple[str, str, str]
    #: The stem of its file in the summaries of 2022 to 2024, and its names in the later ones.
    stem: str
    commodities: tuple[str, ...]
    #: What the summaries' type of figure holds, one of these, in lower case.
    types: tuple[str, ...]
    #: How many such figures make it up: platinum's and palladium's are added.
    parts: int = 1
    #: What the summaries count, where it is not what the workbook does: its years are then scaled.
    summaries: str = ""
    note: str = ""
    #: What to mind of the countries' figures in the newest summary.
    producers: str = ""


WORLD_COLUMN = "world production"
MATERIALS = (
    Material(
        code="copper",
        name="Copper",
        counts="copper in the ore mined",
        sheet=("copper", "Copper", ""),
        stem="coppe",
        commodities=("copper",),
        types=("mine production",),
    ),
    Material(
        code="iron-ore",
        name="Iron ore",
        counts="usable iron ore, its concentrates and agglomerates",
        sheet=("iron_ore", "Iron ore", ""),
        stem="feore",
        commodities=("iron ore",),
        types=("usable ore",),
        note="From 1913 to 1922, the main producing countries alone.",
    ),
    Material(
        code="pig-iron",
        name="Pig iron",
        counts="pig iron made",
        sheet=("iron_and_steel", "Pig Iron", ""),
        stem="feste",
        commodities=("iron and steel",),
        types=("pig iron",),
        note="To 1922, the main producing countries alone.",
    ),
    Material(
        code="steel",
        name="Steel",
        counts="raw steel made",
        sheet=("iron_and_steel", "Steel", ""),
        stem="feste",
        commodities=("iron and steel",),
        types=("raw steel",),
    ),
    Material(
        code="cement",
        name="Cement",
        counts="hydraulic cement made",
        sheet=("cement", "Cement", ""),
        stem="cemen",
        commodities=("cement",),
        types=("cement production",),
    ),
    Material(
        code="bauxite",
        name="Bauxite",
        counts="bauxite mined, as if dry",
        sheet=("bauxite_and_alumina", "Bauxite", ""),
        stem="bauxi",
        commodities=("bauxite",),
        types=("bauxite",),
        note="Leaves out the United States from 1989, which withholds its figure.",
    ),
    Material(
        code="aluminium",
        name="Aluminium",
        counts="new aluminium smelted, none of it recycled",
        sheet=("aluminum", "Aluminum", ""),
        stem="alumi",
        commodities=("aluminum",),
        types=("smelter production",),
    ),
    Material(
        code="phosphate-rock",
        name="Phosphate rock",
        counts="phosphate rock fit to sell",
        sheet=("phosphate_rock", "Phosphate rock", ""),
        stem="phosp",
        commodities=("phosphate rock",),
        types=("mine production",),
        producers="China's counts its large mines alone.",
    ),
    Material(
        code="potash",
        name="Potash",
        counts="potash mined, as potassium oxide",
        sheet=("potash", "Potash", ""),
        stem="potas",
        commodities=("potash",),
        types=("mine production",),
    ),
    Material(
        code="nitrogen",
        name="Nitrogen (ammonia)",
        counts="nitrogen in the ammonia made",
        sheet=("nitrogen", "Nitrogen", ""),
        stem="nitro",
        commodities=("nitrogen(fixed) - ammonia", "nitrogen (fixed)\u2014ammonia"),
        types=("plant production",),
        note=(
            "From 1946 to 1957 it counts nitrogen fertiliser, by years that run from July to June."
        ),
    ),
    Material(
        code="sulphur",
        name="Sulphur",
        counts="sulphur in every form produced",
        sheet=("sulfur", "Sulfur", ""),
        stem="sulfu",
        commodities=("sulfur",),
        types=("production, all forms",),
        note=(
            "Before 1936, native sulphur from the main producing countries and the world's "
            "pyrite. 1902 and 1903 stand at three times the years beside them."
        ),
    ),
    Material(
        code="salt",
        name="Salt",
        counts="salt produced",
        sheet=("salt", "Salt", ""),
        stem="salt",
        commodities=("salt",),
        types=("mine production",),
        note="Not known for 1907 to 1912.",
    ),
    Material(
        code="gold",
        name="Gold",
        counts="gold in the ore mined",
        sheet=("gold", "Gold", ""),
        stem="gold",
        commodities=("gold",),
        types=("mine production",),
    ),
    Material(
        code="silver",
        name="Silver",
        counts="silver in the ore mined",
        sheet=("silver", "Silver", ""),
        stem="silve",
        commodities=("silver",),
        types=("mine production",),
    ),
    Material(
        code="platinum-metals",
        name="Platinum metals",
        counts="the six platinum-group metals in the ore mined",
        sheet=("platinum_group_metals", "Platinum", ""),
        stem="plati",
        commodities=("platinum-group metals", "platinum", "palladium"),
        types=("platinum", "palladium"),
        parts=2,
        summaries="platinum and palladium in the ore mined",
        note=(
            "The summaries give platinum and palladium alone, so from {since} their sum is raised "
            "by the share the two had in {common}, {share}%."
        ),
    ),
    Material(
        code="nickel",
        name="Nickel",
        counts="nickel in the ore mined",
        sheet=("nickel", "Nickel", ""),
        stem="nicke",
        commodities=("nickel",),
        types=("mine production",),
        note="Leaves out the Soviet Union before 1953.",
    ),
    Material(
        code="cobalt",
        name="Cobalt",
        counts="cobalt in the ore mined or in what was refined from it, by country and year",
        sheet=("cobalt", "Cobalt", "world mine production"),
        stem="cobal",
        commodities=("cobalt",),
        types=("mine production",),
        note="Leaves out the Soviet Union before 1961.",
    ),
    Material(
        code="lithium",
        name="Lithium",
        counts="lithium in the ore and brine extracted",
        sheet=("lithium", "Lithium", "world production (lithium content)"),
        stem="lithi",
        commodities=("lithium",),
        types=("mine production",),
        note=(
            "Leaves out the United States, which withholds its figure. USGS has the weight of "
            "lithium minerals from 1925, but the lithium in them only from 2000."
        ),
    ),
    Material(
        code="rare-earths",
        name="Rare earths",
        counts="rare-earth oxides in the ore mined",
        sheet=("rare_earths", "Rare earths", ""),
        stem="raree",
        commodities=("rare earths",),
        types=("mine production",),
        note=(
            "At least from 2021, China's part is its production quota, which leaves out "
            "undocumented mining."
        ),
        producers=(
            "China's is its production quota, which leaves out undocumented mining. Those of "
            "Madagascar, Malaysia, Myanmar, Thailand and Vietnam are estimates from what China "
            "reports importing."
        ),
    ),
    Material(
        code="graphite",
        name="Graphite",
        counts="natural graphite mined",
        sheet=("graphite__natural", "Graphite", ""),
        stem="graph",
        commodities=("graphite", "graphite (natural)"),
        types=("mine production",),
    ),
    Material(
        code="manganese",
        name="Manganese",
        counts="manganese in the ore mined",
        sheet=("manganese", "Manganese", ""),
        stem="manga",
        commodities=("manganese",),
        types=("mine production",),
        note="To 1963, taken as 45% of the ore's weight.",
    ),
    Material(
        code="chromium",
        name="Chromium",
        counts="chromium in the chromite ore mined",
        sheet=("chromium", "Chromium", ""),
        stem="chrom",
        commodities=("chromium",),
        types=("mine production", "chromite ore"),
        summaries="chromite ore mined, by its weight",
        note=(
            "An estimate from the ore's weight. The summaries give the ore alone, so from {since} "
            "the metal is taken as {share}% of it, as in {common}."
        ),
    ),
    Material(
        code="vanadium",
        name="Vanadium",
        counts="vanadium in the ore mined",
        sheet=("vanadium", "Vanadium", ""),
        stem="vanad",
        commodities=("vanadium",),
        types=("mine production",),
        note=(
            "Not known for 1923, 1924 and 1948 to 1959; 1926, 1932, 1933, 1944 and 1985 to 1989 "
            "are USGS's own interpolations. Leaves out the United States from 1927 to 1931 and "
            "1997 to 1999."
        ),
    ),
    Material(
        code="molybdenum",
        name="Molybdenum",
        counts="molybdenum in the ore mined",
        sheet=("molybdenum", "Molybdenum", ""),
        stem="molyb",
        commodities=("molybdenum",),
        types=("mine production",),
    ),
    Material(
        code="tungsten",
        name="Tungsten",
        counts="tungsten in the concentrates made from the ore",
        sheet=("tungsten", "Tungsten", ""),
        stem="tungs",
        commodities=("tungsten",),
        types=("mine production",),
    ),
    Material(
        code="zinc",
        name="Zinc",
        counts="zinc in the ore mined",
        sheet=("zinc", "Zinc", ""),
        stem="zinc",
        commodities=("zinc",),
        types=("mine production",),
        note="1900 to 1912, 1914 to 1917 and 1929 to 1942 count the zinc smelted instead.",
    ),
    Material(
        code="lead",
        name="Lead",
        counts="lead in the ore mined",
        sheet=("lead", "Lead", ""),
        stem="lead",
        commodities=("lead",),
        types=("mine production",),
        note=(
            "To 1954 it counts the lead smelted instead. Not known for 1901 to 1905, 1914 to "
            "1918, 1926, 1937 and 1940 to 1944."
        ),
    ),
    Material(
        code="tin",
        name="Tin",
        counts="tin in the ore mined",
        sheet=("tin", "Tin", ""),
        stem="tin",
        commodities=("tin",),
        types=("mine production",),
    ),
    Material(
        code="mercury",
        name="Mercury",
        counts="mercury mined",
        sheet=("mercury", "Mercury", ""),
        stem="mercu",
        commodities=("mercury",),
        types=("mine production",),
        note=(
            "Leaves out the United States from 1993. The 2025 summary puts China at 1,000 tonnes "
            "in 2024 and the 2026 one at 200, so most of the fall from 2023 may be a new estimate "
            "and not less mining."
        ),
    ),
    Material(
        code="asbestos",
        name="Asbestos",
        counts="asbestos mined",
        sheet=("asbestos", "Asbestos", ""),
        stem="asbes",
        commodities=("asbestos",),
        types=("mine production",),
        note=(
            "The 2025 summary puts Russia at 600,000 tonnes in 2024 and the 2026 one at 306,900, "
            "so most of the fall from 2023 may be a new figure and not less mining."
        ),
        producers="Brazil's in 2024 is what its one producer reports having exported.",
    ),
)

#: The files read of the summaries of 2022 to 2024, whose other tables are not all laid out alike.
STEMS = {material.stem for material in MATERIALS}

#: USGS's names for countries that are not the site's.
NAMES = {
    "Burma": "MMR",
    "Congo (Kinshasa)": "COD",
    "Côte d\u2019Ivoire": "CIV",
    "Korea, North": "PRK",
    "Korea, Republic of": "KOR",
    "Turkey": "TUR",
    "United States": "USA",
    "Vietnam": "VNM",
}
WORLD, OTHERS = "world total", "other countries"
#: The summaries' years, and each one's id in the site's registry.
SUMMARIES = {year: f"usgsMcs{year}" for year in range(2022, 2027)}
CREDIT = (
    f"US Geological Survey: {cited('Data Series 140', 'usgsDs140')} and the Mineral Commodity "
    f"Summaries of {', '.join(cited(str(year), source) for year, source in SUMMARIES.items())}"
)
LICENCE = "Public domain (US government work)"


@dataclass(frozen=True)
class Figure:
    """One figure of a summary's world tables: a country's or the world's, for a year."""

    country: str
    #: What it counts, in lower case: "mine production, nickel content".
    kind: str
    year: int
    #: As printed: a number, or a mark for none.
    printed: str
    #: Tonnes in its unit.
    unit: float
    estimated: bool

    @property
    def tonnes(self) -> float | None:
        """Read the number, in tonnes, a dash being nought; None where a mark stands for one."""
        plain = "0" if self.printed == NOUGHT else self.printed.replace(",", "")
        return float(plain) * self.unit if re.fullmatch(r"\d+(\.\d+)?", plain) else None


type Summary = dict[str, list[Figure]]


def _plain(value: str | None) -> str:
    """Trim a cell and turn its hard spaces into plain ones."""
    return re.sub(r"\s+", " ", value or "").strip()


def _by_file(archive: zipfile.ZipFile) -> Summary:
    """Read a summary of 2022 to 2024: a table a commodity, its unit and years in the headings."""
    found: Summary = {}
    for name in archive.namelist():
        stem = re.search(r"mcs\d{4}-(\w+)_world\.csv$", name)
        if stem is None or stem[1] not in STEMS:
            continue
        rows = csv.DictReader(io.StringIO(archive.read(name).decode("utf-8-sig")))
        figures = found.setdefault(stem[1], [])
        for row in rows:
            # The 2023 summary heads chromium's columns in tonnes, and says thousands in a note.
            note = _plain(row.get("Prod_notes") or row.get("Prod_note"))
            thousands = note.startswith("Units are thousand metric tons")
            for heading, cell in row.items():
                named = re.fullmatch(r"prod_([a-z]+)_(est_)?(\d{4})", (heading or "").lower())
                if named is None:
                    continue
                kind = _plain(row["Type"]).lower()
                figures.append(
                    Figure(
                        _plain(row["Country"]),
                        kind,
                        int(named[3]),
                        _plain(cell),
                        UNITS["kt" if thousands else named[1]],
                        named[2] is not None or "estimated" in kind,
                    )
                )
    return found


def _in_one(text: str) -> Summary:
    """Read the 2025 summary: one table, its years in the headings and its unit in a column."""
    found: Summary = {}
    for row in csv.DictReader(io.StringIO(text)):
        kind, unit = _plain(row["TYPE"]).lower(), _plain(row["UNIT_MEAS"]).lower()
        if unit not in UNITS:
            continue
        for heading, cell in row.items():
            named = re.fullmatch(r"PROD_(EST_ ?)?(\d{4})", heading or "")
            if named is not None:
                found.setdefault(_plain(row["COMMODITY"]).lower(), []).append(
                    Figure(
                        _plain(row["COUNTRY"]),
                        kind,
                        int(named[2]),
                        _plain(cell),
                        UNITS[unit],
                        named[1] is not None or "estimated" in kind,
                    )
                )
    return found


def _in_rows(text: str) -> Summary:
    """Read the 2026 summary: one table of every figure in the book, a row each."""
    found: Summary = {}
    for row in csv.DictReader(io.StringIO(text)):
        unit = _plain(row["Unit"]).lower()
        if (
            row["Section"].startswith("World")
            and row["Statistics"] == "Production"
            and unit in UNITS
        ):
            found.setdefault(_plain(row["Commodity"]).lower(), []).append(
                Figure(
                    _plain(row["Country"]),
                    _plain(row["Statistics_detail"]).lower(),
                    int(row["Year"]),
                    _plain(row["Value"]),
                    UNITS[unit],
                    "estimated" in row["Notes"].lower(),
                )
            )
    return found


def read_summary(data: bytes) -> Summary:
    """Read one year's summary, whichever way it is laid out, by its file's stem or commodity."""
    if not zipfile.is_zipfile(io.BytesIO(data)):
        return _in_rows(data.decode("cp1252"))
    archive = zipfile.ZipFile(io.BytesIO(data))
    whole = next((name for name in archive.namelist() if name.endswith("_World_Data.csv")), None)
    if whole is None:
        return _by_file(archive)
    return _in_one(archive.read(whole).decode("utf-8-sig"))


def _of(material: Material, summary: Summary) -> list[Figure]:
    """Pick a material's figures from a summary."""
    return [
        figure
        for key in dict.fromkeys((material.stem, *material.commodities))
        for figure in summary.get(key, [])
        if any(kind in figure.kind for kind in material.types)
    ]


def world_since(material: Material, summaries: list[Summary]) -> dict[int, tuple[float, bool]]:
    """Give the world's tonnes and whether they are an estimate, each year from the newest.

    ``summaries`` run from the oldest to the newest.
    """
    found: dict[int, tuple[float, bool]] = {}
    for summary in summaries:
        by_year: dict[int, list[Figure]] = {}
        for figure in _of(material, summary):
            if figure.country.lower().startswith(WORLD):
                by_year.setdefault(figure.year, []).append(figure)
        for year, figures in by_year.items():
            tonnes = [each.tonnes for each in figures if each.tonnes is not None]
            if len(tonnes) != material.parts or len(figures) != material.parts:
                msg = f"{material.code}: {len(figures)} world totals for {year}"
                raise ValueError(msg)
            found[year] = (sum(tonnes), any(each.estimated for each in figures))
    return found


def read_history(archive: bytes, material: Material) -> dict[int, float]:
    """Read the world's tonnes by year from a material's workbook."""
    book_name, sheet_start, column_start = material.sheet
    data = zipfile.ZipFile(io.BytesIO(archive)).read(f"supply_demand/{book_name}.xlsx")
    book = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    sheet = next((name for name in book.sheetnames if name.startswith(sheet_start)), None)
    if sheet is None:
        msg = f"{material.code}: no sheet {sheet_start} in {book_name}"
        raise ValueError(msg)
    rows = [list(row) for row in book[sheet].iter_rows(values_only=True)]
    top = next((at for at, row in enumerate(rows) if str(row[0]).strip().lower() == "year"), None)
    above = " ".join(str(cell) for row in rows[:top] for cell in row if cell is not None)
    if (
        top is None
        or re.search(r"All (values|quantities) (are )?in metric tons \(t\)", above) is None
    ):
        msg = f"{material.code}: not a table by year in metric tons"
        raise ValueError(msg)
    heads = [re.sub(r"\s+", " ", str(cell)).strip().lower() for cell in rows[top]]
    wanted = column_start or "world production"
    column = next((at for at, head in enumerate(heads) if head.startswith(wanted)), None)
    if column is None:
        msg = f"{material.code}: no column {wanted}"
        raise ValueError(msg)
    found: dict[int, float] = {}
    for row in rows[top + 1 :]:
        year, tonnes = row[0], row[column] if column < len(row) else None
        if isinstance(year, int | float) and isinstance(tonnes, int | float):
            found[int(year)] = float(tonnes)
    return found


@dataclass(frozen=True)
class Joined:
    """A material's whole record, and how its two sources meet."""

    tonnes: dict[int, float]
    #: The first year from the summaries, and those USGS marks as estimates.
    since: int
    estimated: list[int]
    #: The last year both sources give, and the summaries' figure over the workbook's in it.
    common: int | None
    ratio: float


def join(
    material: Material, history: Mapping[int, float], later: Mapping[int, tuple[float, bool]]
) -> Joined:
    """Carry a workbook's years on with the summaries', scaled where they count something else."""
    since = max(history) + 1
    missing = [year for year in range(since, LAST + 1) if year not in later]
    if missing:
        msg = f"{material.code}: no figure for {missing}"
        raise ValueError(msg)
    common = max((year for year in later if year in history), default=None)
    ratio = 1.0 if common is None else later[common][0] / history[common]
    if material.summaries and common is None:
        msg = f"{material.code}: no year in both sources to scale by"
        raise ValueError(msg)
    if not material.summaries and abs(ratio - 1) > AGREE:
        msg = f"{material.code}: the sources differ by {ratio:.2f} in {common}"
        raise ValueError(msg)
    scale = ratio if material.summaries else 1.0
    new = range(since, LAST + 1)
    return Joined(
        tonnes=dict(history) | {year: later[year][0] / scale for year in new},
        since=since,
        estimated=[year for year in new if later[year][1]],
        common=common,
        ratio=ratio,
    )


def _entry(material: Material, joined: Joined) -> dict[str, Json]:
    """Lay out a material for the world's file."""
    first = min(joined.tonnes)
    entry: dict[str, Json] = {
        "code": material.code,
        "name": material.name,
        "counts": material.counts,
        "from": first,
        "tonnes": [
            significant(joined.tonnes[year]) if year in joined.tonnes else None
            for year in range(first, LAST + 1)
        ],
        "summariesFrom": joined.since,
        "estimated": list[Json](joined.estimated),
    }
    if material.summaries:
        entry["scaledFrom"] = joined.since
    if material.note:
        share = 100 * min(joined.ratio, 1 / joined.ratio)
        entry["note"] = material.note.format(
            since=joined.since, common=joined.common, share=f"{share:.0f}"
        )
    return entry


def meeting(joins: Mapping[str, Joined]) -> str:
    """Say how the two sources meet, from how far apart they are in the last year both give."""
    unscaled = {material.name for material in MATERIALS if not material.summaries}
    apart = {
        name: abs(joined.ratio - 1)
        for name, joined in joins.items()
        if name in unscaled and joined.common is not None
    }
    widest = max(apart, key=lambda name: apart[name])
    alone = [name.lower() for name, joined in joins.items() if joined.common is None]
    return (
        "Each list joins two USGS sources at its summariesFrom. In the last year both give, they "
        f"are at most {100 * apart[widest]:.0f}% apart ({widest.lower()}), so a small step there "
        f"may be the change of source; {' and '.join(alone)} have no year in both. "
        "The summaries round the world's total, often to two figures, and "
        f"{LAST} is their early estimate. USGS revises: a later summary may move any of these "
        "years."
    )


def world_file(joins: Mapping[str, Joined]) -> dict[str, Json]:
    """Build the world's file: its header, then each material's list."""
    return {
        **header(
            version=1,
            sources=["usgsDs140", *SUMMARIES.values()],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                "The world's production of thirty materials, from the first year the workbooks of "
                "Data Series 140 give one; the years after each workbook's last from the newest "
                "of the 2022 to 2026 Mineral Commodity Summaries that gives them; turned into "
                "tonnes, to three significant figures; null where a workbook has none; platinum "
                "and palladium summed; the summaries' chromite ore and their platinum and "
                "palladium scaled to the workbooks' chromium and platinum-group metals by the "
                "ratio in the last year both give"
            ),
            units="t/yr",
        ),
        "note": meeting(joins),
        "first": FIRST,
        "last": LAST,
        "materials": [_entry(material, joins[material.name]) for material in MATERIALS],
    }


def _code(country: str, codes: Mapping[str, str]) -> str:
    code = NAMES.get(country) or codes.get(country)
    if code is None:
        msg = f"{country}: no such country in the site's fossil CO2 file"
        raise ValueError(msg)
    return code


def _producers(
    material: Material, summary: Summary, codes: Mapping[str, str]
) -> tuple[dict[str, Json], set[str]]:
    """Lay out who dug a material in the newest summary, and the countries it names."""
    figures = _of(material, summary)
    years = sorted({figure.year for figure in figures})
    made: dict[str, dict[int, float]] = {}
    marks: dict[str, set[str]] = {}
    for figure in figures:
        if figure.tonnes is not None:
            by_year = made.setdefault(figure.country.lower(), {})
            by_year[figure.year] = by_year.get(figure.year, 0.0) + figure.tonnes
        else:
            marks.setdefault(figure.printed, set()).add(figure.country)
    world = next(made.pop(name) for name in list(made) if name.startswith(WORLD))
    others = made.pop(OTHERS, None)
    for year in years:
        summed = sum(by_year.get(year, 0.0) for by_year in (*made.values(), others or {}))
        if abs(summed / world[year] - 1) > SUMS:
            msg = f"{material.code}: countries sum to {summed:,.0f} of {world[year]:,.0f} in {year}"
            raise ValueError(msg)

    def listed(by_year: dict[int, float]) -> list[Json]:
        return [significant(by_year[year]) if year in by_year else None for year in years]

    names = {figure.country.lower(): figure.country for figure in figures}
    dug = {_code(names[name], codes): by_year for name, by_year in made.items()}
    some = {code: by_year for code, by_year in dug.items() if any(by_year.values())}
    order = sorted(some, key=lambda code: (-some[code].get(years[-1], 0.0), code))
    entry: dict[str, Json] = {
        "code": material.code,
        "name": material.name,
        "counts": material.summaries or material.counts,
        "world": listed(world),
        "countries": [{"code": code, "tonnes": listed(some[code])} for code in order],
    }
    if others is not None:
        entry["others"] = listed(others)
    if material.producers:
        entry["note"] = material.producers
    named = set(some)
    for field, mark in (("withheld", WITHHELD), ("unknown", UNKNOWN)):
        found = sorted({_code(country, codes) for country in marks.get(mark, set())} - set(some))
        if found:
            entry[field] = list[Json](found)
            named |= set(found)
    return entry, named


def countries_file(summary: Summary, places: Mapping[str, Place]) -> dict[str, Json]:
    """Build the countries' file: its header, each material's producers, and where they are."""
    codes = {place.name: code for code, place in places.items()}
    materials: list[Json] = []
    named: set[str] = set()
    for material in MATERIALS:
        entry, some = _producers(material, summary, codes)
        materials.append(entry)
        named |= some
    return {
        **header(
            version=1,
            sources=["usgsMcs2026", "naturalEarth"],
            credit=(
                f"{cited('Mineral Commodity Summaries 2026', 'usgsMcs2026')}, US Geological Survey"
            ),
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                "The production tables' countries for thirty materials, turned into tonnes, to "
                "three significant figures; platinum and palladium summed; countries given "
                "nothing in both years left out; names and places as in extraction/fossil-co2.json"
            ),
            units="t/yr",
        ),
        "note": (
            "USGS names the main producers and puts the rest together, as others. The countries "
            f"sum to within {100 * SUMS:.0f}% of the world, which USGS rounds. Many figures are "
            f"estimates, {LAST}'s all early ones. A country that withholds its figure is listed "
            "under withheld, and one whose figure USGS does not have under unknown."
        ),
        "years": [LAST - 1, LAST],
        "materials": materials,
        "countries": [
            {"code": code, "name": places[code].name, "at": list[Json](places[code].at)}
            for code in sorted(named)
        ],
    }


def build(files: Mapping[str, bytes], places: str, folder: Path) -> tuple[int, int]:
    """Write both files into ``folder``; return how many materials and countries they hold."""
    summaries = [read_summary(files[name]) for name in PINS if name != HISTORY]
    joins = {
        material.name: join(
            material, read_history(files[HISTORY], material), world_since(material, summaries)
        )
        for material in MATERIALS
    }
    countries = countries_file(summaries[-1], read_places(places))
    folder.mkdir(parents=True, exist_ok=True)
    for name, made in (
        ("minerals.json", world_file(joins)),
        ("minerals-by-country.json", countries),
    ):
        text = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
        _ = (folder / name).write_text(text, encoding="utf-8")
    return len(joins), len(cast("list[Json]", countries["countries"]))


def fetch_minerals(
    folder: Path, cache: Path
) -> tuple[int, int]:  # pragma: no cover - needs network
    """Bring each pinned file into ``cache`` (checked against its SHA-256) and write the files."""
    files = {
        name: cached(url, sha256, cache / name).read_bytes() for name, (url, sha256) in PINS.items()
    }
    return build(files, (folder / "fossil-co2.json").read_text(encoding="utf-8"), folder)
