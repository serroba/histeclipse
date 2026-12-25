"""Today's oil and gas fields and coal mines, each with the year it opened (#2077).

One file, ``extraction/fuel-fields.json``, from two trackers by Global Energy Monitor, CC BY 4.0:
the [Global Oil and Gas Extraction Tracker](gemOilGas2026), March 2026, and the
[Global Coal Mine Tracker](gemCoalMines2026), August 2026. Both are handed out behind a form, so
no script can fetch them: they are read from the pipeline's cache, and checked against their
SHA-256.

They list what is there today, and coal mines closed mainly since 2015. So a year shows which of
these had opened by then, not all there were.

- **A place** is a field or a mine that has worked: those only found, planned or given up are
  left out, and those worked out or plugged, whose last year the tracker does not say.
- **A project** in the oil and gas tracker is made of fields, and either may have the output. It
  stands for its fields where it gives over a tenth more than they add up to, so none is counted
  twice.
- **The year** is when it first sold what it dug. A year of discovery is never taken for one.
- **The energy** is its latest yearly output, turned into petajoules by what its country's coal,
  oil and gas hold in the US EIA's figures (``fuel-dug.json``). Chinese mines' output is mostly
  the tracker's estimate: what they could dig, times the share the whole industry used.
"""

import json
import re
from collections import defaultdict
from dataclasses import dataclass, replace
from io import BytesIO
from itertools import zip_longest
from typing import TYPE_CHECKING, Literal, cast

from openpyxl import load_workbook

from histeclipse_pipeline.fuel_dug import Place, read_places
from histeclipse_pipeline.header import header
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from collections.abc import Iterable, Mapping
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

type Row = dict[str, object]
type Kind = Literal["coal", "oil", "gas"]

OIL_GAS = "Global-Oil-and-Gas-Extraction-Tracker-March-2026.xlsx"
COAL = "Global-Coal-Mine-Tracker-August-2026.xlsx"
#: Each file read, by name, with its SHA-256.
PINS = {
    OIL_GAS: "10ed7bc007e47895c2f387449365c20d0a87679cb8c69be678d0cc60df4d1aa5",
    COAL: "9aa804479c4b76456678fa02f1b5b9af826e12fa57d98cbcade35f4ee0417d43",
}
ACCESSED = "2026-12-25"
CREDIT = (
    "Global Oil and Gas Extraction Tracker, Global Energy Monitor, March 2026 release; Global "
    "Energy Monitor, Global Coal Mine Tracker, August 2026 release, both CC BY 4.0; heat of each "
    "country's fuel from the U.S. Energy Information Administration; country places from Natural "
    "Earth (public domain)"
)
LICENCE = "CC BY 4.0"
#: The last full year of both trackers.
LAST = 2025
KINDS: tuple[Kind, ...] = ("coal", "oil", "gas")

#: Statuses of what has not worked yet, or never did.
UNOPENED = {"discovered", "in-development", "exploration", "cancelled"}
#: Statuses of what is over, with no year for its end.
OVER = {"abandoned", "decommissioning", "underground gas storage"}
WORKED = {"Operating", "Mothballed"}
#: A project stands for its fields where its output is this many times theirs.
MORE = 1.1

#: Descriptions that already hold a field's oil and gas together.
TOGETHER = {
    "hydrocarbons",
    "oil, NGL, and gas",
    "oil and gas",
    "gas and condensate",
    "[not stated]",
}
#: Petajoules in a million barrels of oil equivalent (5.8 million British thermal units each).
EQUIVALENT = 6.119
BARRELS, METRES, EQUIVALENTS = "million bbl/y", "million m³/y", "million boe/y"

#: The trackers' names for countries, where the site has another.
ALIASES = {
    "Bosnia and Herzegovina": "BIH",
    "Brunei": "BRN",
    "Czech Republic": "CZE",
    "Czechia": "CZE",
    "Democratic Republic of the Congo": "COD",
    "DR Congo": "COD",
    "Eswatini": "SWZ",
    "Ivory Coast": "CIV",
    "Côte d'Ivoire": "CIV",
    "Kosovo": "KSV",
    "Kyrgyzstan": "KGZ",
    "Laos": "LAO",
    "Myanmar": "MMR",
    "North Korea": "PRK",
    "North Macedonia": "MKD",
    "Republic of the Congo": "COG",
    "Russia": "RUS",
    "South Korea": "KOR",
    "Syria": "SYR",
    "Tanzania": "TZA",
    "Timor-Leste": "TLS",
    "Türkiye": "TUR",
    "Turkey": "TUR",
    "United States": "USA",
    "Vietnam": "VNM",
}
#: Places the coal tracker has wrong, by the mine's name, as they are: one with its two numbers
#: the wrong way round, and one north of the equator that is as far south of it.
MISPLACED: dict[str, tuple[float, float]] = {
    "Anglesea Coal Mine": (-38.39175, 144.16996),
    "Jellinbah Coal Mine": (-22.285, 148.47),
}
#: The largest named each year: this many fields, and this many mines.
NAMED_FIELDS, NAMED_MINES = 5, 3
#: A country is said to lack years where they are missing for over half its fields' energy,
#: and that energy is over this share of the world's.
LARGE = 0.01


@dataclass(frozen=True)
class Found:
    """A field or a mine: its latest yearly energy in petajoules, where the tracker has one."""

    name: str
    country: str
    at: tuple[float, float] | None
    kind: Kind
    opened: int | None
    closed: int | None
    energy: float | None


@dataclass(frozen=True)
class Heat:
    """Petajoules in a million tonnes of coal, a million barrels, or a billion cubic metres."""

    world: Mapping[Kind, float]
    countries: Mapping[str, Mapping[Kind, float]]
    codes: Mapping[str, str]

    def of(self, kind: Kind, country: str) -> float:
        """Give a country's own, or the world's where it has none."""
        own = self.countries.get(self.codes.get(country, ""), {})
        return own.get(kind, self.world[kind])


def _ratio(fuel: Mapping[str, list[float | None]]) -> float | None:
    """Divide the energy by the amount in the latest year that has both."""
    for amount, energy in zip(reversed(fuel["amount"]), reversed(fuel["energy"]), strict=True):
        if amount and energy:
            return energy / amount
    return None


def read_heat(dug: str, places: Mapping[str, Place]) -> Heat:
    """Read what each country's fuel holds from the site's own file of who dug it."""
    made = cast("dict[str, object]", json.loads(dug))
    world = cast("dict[Kind, dict[str, list[float | None]]]", made["world"])
    listed = cast("list[dict[str, object]]", made["countries"])
    countries: dict[str, dict[Kind, float]] = {}
    for country in listed:
        own: dict[Kind, float] = {}
        for kind in KINDS:
            fuel = cast("dict[str, list[float | None]] | None", country.get(kind))
            ratio = None if fuel is None else _ratio(fuel)
            if ratio is not None:
                own[kind] = ratio
        countries[str(country["code"])] = own
    codes = {place.name: code for code, place in places.items()} | ALIASES
    return Heat({kind: _ratio(world[kind]) or 0.0 for kind in KINDS}, countries, codes)


def _number(value: object) -> float | None:
    """Read a number, or none from a blank or a word."""
    try:
        return float(str(value))
    except ValueError:
        return None


def _year(row: Row, column: str) -> int | None:
    number = _number(row[column])
    return None if number is None else int(number)


def _text(row: Row, column: str) -> str:
    value = row[column]
    return "" if value is None else str(value).strip()


def _at(row: Row) -> tuple[float, float] | None:
    latitude, longitude = _number(row["Latitude"]), _number(row["Longitude"])
    return None if latitude is None or longitude is None else (latitude, longitude)


def _output(rows: Iterable[Row], heat: Heat) -> tuple[float, float]:
    """Add up a field's yearly oil and gas, in petajoules; a total takes the place of its parts."""
    per: dict[str, tuple[float, float]] = {}
    for row in rows:
        quantity = _number(row["Quantity (converted)"])
        if quantity is None:
            continue
        units, country = _text(row, "Units (converted)"), _text(row, "Country/Area")
        if units == METRES:
            made = (0.0, quantity / 1000 * heat.of("gas", country))
        elif units == BARRELS:
            made = (quantity * heat.of("oil", country), 0.0)
        elif units == EQUIVALENTS:
            made = (quantity * EQUIVALENT, 0.0)
        else:
            message = f"unknown units: {units}"
            raise ValueError(message)
        what = _text(row, "Fuel description").replace("crude oil", "oil")
        per[what] = max(per.get(what, (0.0, 0.0)), made, key=sum)
    together = [made for what, made in per.items() if what in TOGETHER]
    counted = together or per.values()
    return sum(oil for oil, _ in counted), sum(gas for _, gas in counted)


def _outputs(rows: Iterable[Row], by: str, heat: Heat) -> dict[str, tuple[float, float]]:
    grouped: dict[str, list[Row]] = defaultdict(list)
    for row in rows:
        grouped[_text(row, by)].append(row)
    return {name: _output(each, heat) for name, each in grouped.items()}


FUELS = "Oil and Gas|Oil|Gas and Condensate|Gas|Condensate|Coal"
SITES = "Field|Project|Asset|Phase|[Mm]ine|Colliery"
#: What the trackers add after a place's own name.
ADDED = re.compile(rf"\s+(({FUELS})\s+)?({SITES})s?$")


def short_name(name: str) -> str:
    """Take a place's own name out of the tracker's: 'Ghawar Oil and Gas Project (…)', Ghawar."""
    bare = re.sub(r"\s*\([^()]*\)", "", name).strip()
    return ADDED.sub("", bare)


def _field(row: Row, name: str, output: tuple[float, float]) -> Found:
    oil, gas = output
    alone = _text(row, "Fuel type") in {"gas", "gas and condensate"}
    kind: Kind = "gas" if (gas > oil if oil or gas else alone) else "oil"
    return Found(
        name=_text(row, name),
        country=_text(row, "Country/Area"),
        at=_at(row),
        kind=kind,
        opened=_year(row, "Production start year"),
        closed=None,
        energy=oil + gas or None,
    )


def _worked(row: Row, output: tuple[float, float]) -> bool:
    """Whether a field has worked, so far as the tracker says, and is not over."""
    status = _text(row, "Status")
    if status:
        return status not in UNOPENED | OVER
    return sum(output) > 0 or _year(row, "Production start year") is not None


def _whole(row: Row, output: tuple[float, float], fields: list[Row]) -> Found:
    """Make one place of a project and its fields: as old as the first, and placed as they are."""
    project = _field(row, "Project Name", output)
    years = [project.opened, *(_year(field, "Production start year") for field in fields)]
    opened = [year for year in years if year is not None]
    placed = [at for at in [project.at, *map(_at, fields)] if at is not None]
    return replace(
        project,
        opened=min(opened) if opened else None,
        at=placed[0] if placed else None,
    )


def read_fields(sheets: Mapping[str, list[Row]], heat: Heat) -> list[Found]:
    """Read the oil and gas tracker: every field, or the project that stands for several."""
    fields = {_text(row, "Unit ID"): row for row in sheets["Field-level main data"]}
    made = _outputs(sheets["Field-level production data"], "Unit ID", heat)
    whole = _outputs(sheets["Project-level production data"], "Project ID", heat)
    nothing = (0.0, 0.0)
    found: list[Found] = []
    stood_for: set[str] = set()
    for row in sheets["Project-level main data"]:
        output = whole.get(_text(row, "Project ID"), nothing)
        units = [unit.strip() for unit in _text(row, "Units (list of IDs)").split(",")]
        parts = sum(sum(made.get(unit, nothing)) for unit in units)
        if sum(output) > MORE * parts and _worked(row, output):
            stood_for.update(units)
            found.append(_whole(row, output, [fields[unit] for unit in units if unit in fields]))
    for unit, row in fields.items():
        output = made.get(unit, nothing)
        if unit not in stood_for and _worked(row, output):
            found.append(_field(row, "Unit Name", output))
    return found


def _tonnes(row: Row, yearly: Row | None) -> float | None:
    """Find a mine's latest yearly output above nought, in millions of tonnes."""
    years = range(LAST, 2016, -1)
    listed = (
        [] if yearly is None else [yearly[f"Coal Output (Annual, Mt) {year}"] for year in years]
    )
    for value in [*listed, row["Production (Mtpa)"]]:
        number = _number(value)
        if number is not None and number > 0:
            return number
    return None


def read_mines(sheets: Mapping[str, list[Row]], heat: Heat) -> tuple[list[Found], int]:
    """Read the coal tracker: the mines, and how many closed ones lack a year to show them by."""
    yearly = {_text(row, "GEM Mine ID"): row for row in sheets["Historic Production (2018-2025)"]}

    def mine(row: Row, closed: int | None) -> Found:
        tonnes = _tonnes(row, yearly.get(_text(row, "GEM Mine ID")))
        name, country = _text(row, "Mine Name"), _text(row, "Country / Area")
        return Found(
            name=name,
            country=country,
            at=MISPLACED.get(name) or _at(row),
            kind="coal",
            opened=_year(row, "Opening Year"),
            closed=closed,
            energy=None if tonnes is None else tonnes * heat.of("coal", country),
        )

    found: dict[str, Found] = {}
    for row in sheets["Non-closed mines"]:
        if _text(row, "Status") not in WORKED:
            continue
        name, each = _text(row, "GEM Mine ID"), mine(row, None)
        # A mine worked in two parts is listed twice: it is as old as the older.
        if name not in found or (each.opened or LAST) < (found[name].opened or LAST):
            found[name] = each
    unknown = 0
    for row in sheets["Closed mines"]:
        name, opened, closed = (
            _text(row, "GEM Mine ID"),
            *(_year(row, column) for column in ("Opening Year", "Closing Year")),
        )
        if name in found:
            continue
        if opened is None or closed is None:
            unknown += 1
        else:
            found[name] = mine(row, closed)
    return list(found.values()), unknown


def _share(found: Iterable[Found]) -> float:
    """Say how much of some places' energy is of those with an opening year."""
    listed = list(found)
    whole = sum(each.energy or 0 for each in listed)
    dated = sum(each.energy or 0 for each in listed if each.opened is not None)
    return round(dated / whole, 3) if whole else 0.0


def _named(kept: list[Found]) -> list[Json]:
    """Name the largest of every year, by their number in the list: largest first."""
    names: set[int] = set()
    dated = [(i, each) for i, each in enumerate(kept) if each.opened is not None]
    for year in sorted({each.opened for _, each in dated if each.opened is not None}):
        there = [
            (i, each)
            for i, each in dated
            if (each.opened or 0) <= year and (each.closed is None or year <= each.closed)
        ]
        names.update([i for i, each in there if each.kind != "coal"][:NAMED_FIELDS])
        names.update([i for i, each in there if each.kind == "coal"][:NAMED_MINES])
    return [[i, short_name(kept[i].name), kept[i].country] for i in sorted(names)]


def _lacking(kept: list[Found], heat: Heat, places: Mapping[str, Place]) -> list[Json]:
    """List the large countries where most of the fields' energy has no opening year."""
    fields = [each for each in kept if each.kind != "coal"]
    world = sum(each.energy or 0 for each in fields)
    by_country: dict[str, list[Found]] = defaultdict(list)
    for each in fields:
        by_country[each.country].append(each)
    listed: list[tuple[float, Json]] = []
    for country, theirs in by_country.items():
        energy = sum(each.energy or 0 for each in theirs)
        code = heat.codes.get(country, "")
        if code not in places or energy < LARGE * world or _share(theirs) >= 1 / 2:
            continue
        place = places[code]
        undated = sum(each.opened is None for each in theirs)
        listed.append(
            (
                energy,
                {
                    "code": code,
                    "name": place.name,
                    "at": [place.at[0], place.at[1]],
                    "fields": len(theirs),
                    "undated": undated,
                },
            )
        )
    return [country for _, country in sorted(listed, key=lambda each: -each[0])]


def _place(each: Found) -> Json:
    latitude, longitude = each.at or (0.0, 0.0)
    energy = None if each.energy is None else float(f"{each.energy:.3g}")
    return [
        round(latitude, 2),
        round(longitude, 2),
        KINDS.index(each.kind),
        each.opened,
        each.closed,
        int(energy) if energy is not None and energy >= 10 else energy,  # noqa: PLR2004
    ]


def fields_file(
    fields: list[Found], mines: tuple[list[Found], int], heat: Heat, places: Mapping[str, Place]
) -> dict[str, Json]:
    """Build the file: the places with the most energy first."""
    dug, closed_unknown = mines
    every = [each for each in [*fields, *dug] if each.opened is None or each.opened <= LAST]
    kept = sorted(
        (each for each in every if each.at is not None),
        key=lambda each: (-(each.energy or 0), each.name, each.at),
    )
    later = len(fields) + len(dug) - len(every)
    return {
        **header(
            version=1,
            sources=["gemOilGas2026", "gemCoalMines2026", "eiaInternational", "naturalEarth"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                f"Only fields and mines that have worked; those worked out or plugged left out, "
                f"as are {closed_unknown:,} closed coal mines with no opening or closing year, "
                f"{len(every) - len(kept):,} places with no coordinates and {later:,} opened "
                f"after {LAST}; a project shown in place of its fields where its output is over a "
                f"tenth more than theirs; latest yearly output turned into energy by the heat of "
                f"each country's own fuel, to three significant figures; a field of oil and gas "
                f"counted as the one it gives more energy of, or as oil where its output is not "
                f"known; places rounded to 0.01 degrees, and those of two Australian mines put "
                f"right, Anglesea's numbers swapped and Jellinbah's missing its minus sign"
            ),
            units={"energy": "PJ/yr"},
        ),
        "note": (
            "These are the fields and mines of today, with coal mines closed mainly since 2015: "
            "those that shut earlier are not listed. The oil and gas tracker has fields that "
            "give at least a million barrels of oil equivalent a year or hold 25 million; the "
            "coal tracker, mines that can dig at least a million tonnes a year, or 0.45 million "
            "in China. Most Chinese mines' output is the tracker's estimate."
        ),
        "first": min(each.opened for each in kept if each.opened is not None),
        "last": LAST,
        "kinds": list(KINDS),
        "dated": {
            "fields": _share(each for each in kept if each.kind != "coal"),
            "mines": _share(each for each in kept if each.kind == "coal"),
        },
        "undated": _lacking(kept, heat, places),
        "named": _named(kept),
        "columns": ["latitude", "longitude", "kind", "opened", "closed", "energy"],
        "places": [_place(each) for each in kept],
    }


def read_sheets(workbook: bytes) -> dict[str, list[Row]]:
    """Read every sheet of a tracker as rows by column; the first of two columns alike counts."""
    book = load_workbook(BytesIO(workbook), read_only=True, data_only=True)
    sheets: dict[str, list[Row]] = {}
    for sheet in book.worksheets:
        rows = sheet.iter_rows(values_only=True)
        columns = [" ".join(str(cell).split()) for cell in next(rows, ())]
        listed = sheets[sheet.title.strip()] = []
        for cells in rows:
            if all(cell in {None, ""} for cell in cells):
                continue
            row: Row = {}
            for column, cell in zip_longest(columns, cells[: len(columns)]):
                _ = row.setdefault(str(column), cell)
            listed.append(row)
    return sheets


def build(files: Mapping[str, bytes], named: str, dug: str, out: Path) -> tuple[int, int]:
    """Write the file; return how many places it holds, and how many have an opening year."""
    places = read_places(named)
    heat = read_heat(dug, places)
    made = fields_file(
        read_fields(read_sheets(files[OIL_GAS]), heat),
        read_mines(read_sheets(files[COAL]), heat),
        heat,
        places,
    )
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = out.write_text(body, encoding="utf-8")
    listed = cast("list[list[Json]]", made["places"])
    return len(listed), sum(place[3] is not None for place in listed)


def write_fuel_fields(out: Path, cache: Path) -> tuple[int, int]:  # pragma: no cover - needs files
    """Read the two trackers from ``cache``, checked against their SHA-256, and write the file."""
    files = {
        name: verified((cache / name).read_bytes(), sha256, name) for name, sha256 in PINS.items()
    }
    return build(
        files,
        (out.parent / "fossil-co2.json").read_text(encoding="utf-8"),
        (out.parent / "fuel-dug.json").read_text(encoding="utf-8"),
        out,
    )
