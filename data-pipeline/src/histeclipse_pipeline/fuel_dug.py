"""Coal, oil and gas taken out of the ground, by country (#2072, #2074): who dug it up.

The site's ``extraction/fossil-co2.json`` counts fuel where it was burned. These two files count
it where it was dug. They are apart because their terms and their units differ:

- ``fuel-dug.json``, 1980 on, from the US Energy Information Administration's International
  Energy Statistics (public domain): coal in million tonnes, crude oil (with lease condensate) in
  million barrels and dry natural gas in billion cubic metres a year, and the energy in each.
  EIA leaves many countries' oil out of its barrels before 1985, and out of its energy before
  1992, though it gives their tonnes to 1999. So oil given only in tonnes is turned into barrels
  by the country's own barrels to the tonne in the nearest year that has both (or the world's that
  year), and those years are listed; and its energy is worked out from the barrels, by the
  country's heat content in the nearest year that has one (or the world's that year). East and
  West Germany, apart in EIA's files to 1990, are summed.

- ``fuel-dug-before-1980.json``, 1900 to 1979, from [Etemad & Luciani](etemadLuciani1991)'s
  *World Energy Production 1800-1985*, as The Shift Data Portal digitised it with Etemad's
  agreement (CC BY-SA 3.0, so this file is too), in Our World in Data's archived copy. It gives
  energy only. The portal's table writes nought both where nothing was dug and where nothing is
  known (Yugoslavia digs no coal in either world war), so a nought between two years with some
  is written as null: not known.

The Soviet Union, Yugoslavia, Czechoslovakia and Serbia and Montenegro are kept whole, set at the
place of the country named in ``placedAt``. EIA's borders are each year's own. The older table's are
not: it gives Poland, Czechoslovakia and Yugoslavia figures from 1900, before they were states, and
does not say whose borders it uses. Its Austria digs 550 PJ of coal in 1916 and 35 in 1917, so it
reads as the Austrian half of the empire until then: Bohemia's coal is in Austria's row and in
Czechoslovakia's, and twice in the world's. The figures are left as given, and that file's ``note``
says so. Names and places are those of the site's ``extraction/fossil-co2.json``, which this
reads, so it runs after ``extraction``.

A country's list runs from the first year it dug some to the last. The two sources do not value a
fuel's energy alike, and coal's least of all: where they meet, between 1979 and 1980, a step is
the change of source, and each file's ``note`` gives its size.
"""

import csv
import io
import json
import re
import zipfile
from calendar import isleap
from dataclasses import dataclass, field
from typing import TYPE_CHECKING, cast

from histeclipse_pipeline.earth_tiles import cached
from histeclipse_pipeline.extraction import significant
from histeclipse_pipeline.great_acceleration import PINS
from histeclipse_pipeline.header import header
from histeclipse_pipeline.sky import Json

if TYPE_CHECKING:
    from pathlib import Path

#: Our World in Data's archive of The Shift Data Portal's table, named by its MD5.
SHIFT_URL = "https://snapshots.owid.io/e1/b6c175c3a516d0fb0d0905b6baa258"
SHIFT_SHA256 = "71d94ace35d0d02103cccad7c77e78b00846722963b638c0b043fd92398954e5"
#: EIA's bulk file (https://www.eia.gov/opendata/bulk/INTL.zip), shared with the Great
#: Acceleration's curves and pinned there. EIA answers scripts with 403, and updates the file in
#: place: use the archive's copy.
EIA = "eia/INTL.zip"
EIA_ACCESSED = "2026-12-24"
SHIFT_ACCESSED = "2026-12-25"

FUELS = ("coal", "oil", "gas")
#: The first year EIA's countries are read from, and the last year of the older file.
EIA_FIRST = 1980
SHIFT_FIRST = 1900
SHIFT_LAST = EIA_FIRST - 1

EIA_CREDIT = (
    "U.S. Energy Information Administration, International Energy Statistics (downloaded 24 "
    "December 2026), public domain; country places from Natural Earth (public domain)"
)
SHIFT_CREDIT = (
    "[Etemad & Luciani](etemadLuciani1991), World Energy Production 1800-1985 (Geneva: Librairie "
    "Droz), via The Shift Data Portal, theshiftdataportal.org (published 5 June 2019, accessed 25 "
    "December 2026 in Our World in Data's archived copy), CC BY-SA 3.0; country places from "
    "Natural Earth (public domain)"
)

type Yearly = dict[int, float]
type Places = dict[str, Yearly]

#: EIA's production columns: its product number, its unit's code and its unit's name.
COLUMNS = {
    "coal": ("7", "MT", "1000 metric tons"),
    "coalEnergy": ("7", "QBTU", "quadrillion Btu"),
    "gas": ("26", "BCM", "billion cubic meters"),
    "gasEnergy": ("26", "QBTU", "quadrillion Btu"),
    "barrels": ("57", "TBPD", "thousand barrels per day"),
    "tonnes": ("57", "MT", "1000 metric tons"),
    "oilEnergy": ("57", "QBTU", "quadrillion Btu"),
}
SERIES = re.compile(r"INTL\.(\d+)-1-([A-Z]+)-([A-Z]+)\.A")
WORLD = "WORL"
# The last year the older table's Austria is the whole Austrian half of the empire.
AUSTRIA_WHOLE_TO = 1916
# A year of the older table may be a slip when it is under this share of both its neighbours, and
# they are over this many petajoules: small diggers do jump about.
SLIP_SHARE = 0.4
SLIP_BESIDE = 20
#: EIA's codes that the site knows by another, and the parts it gives of a country it splits.
EIA_ALIASES = {"XKS": "KSV"}
EIA_PARTS = {"DDR": "DEU", "DEUW": "DEU"}
#: A quadrillion Btu and a terawatt-hour, in petajoules.
QUAD_PJ = 1055.05585262
TWH_PJ = 3.6
#: How far the countries may sum from the world EIA gives (1984's oil is furthest, 1.7% short).
TOLERANCE = 0.02

#: States that are no more: their names, and the country whose place stands in for theirs.
FORMER = {
    "SUN": ("Soviet Union", "RUS"),
    "YUG": ("Yugoslavia", "SRB"),
    "SCG": ("Serbia and Montenegro", "SRB"),
    "CSK": ("Czechoslovakia", "CZE"),
}
#: What the older file calls the first of them, which it carries back to 1900.
SUN_SINCE_1900 = "Russian Empire and Soviet Union"

#: The portal's names for places that dug any before 1980, by the site's codes. Two names of one
#: country (its table splits India's lignite and Czechoslovakia's gas from the rest) are summed.
SHIFT_CODES = {
    "Afghanistan": "AFG",
    "Albania": "ALB",
    "Algeria": "DZA",
    "Angola": "AGO",
    "Argentina": "ARG",
    "Australia": "AUS",
    "Austria": "AUT",
    "Bahrain": "BHR",
    "Bangladesh": "BGD",
    "Barbados": "BRB",
    "Belgium": "BEL",
    "Bolivia": "BOL",
    "Botswana": "BWA",
    "Brazil": "BRA",
    "Brunei Darussalam": "BRN",
    "Bulgaria": "BGR",
    "Burma": "MMR",
    "Burundi": "BDI",
    "Cameroon": "CMR",
    "Canada": "CAN",
    "Chile": "CHL",
    "China": "CHN",
    "Colombia": "COL",
    "Congo": "COG",
    "Cuba": "CUB",
    "Czech republic": "CSK",
    "Czechoslovakia": "CSK",
    "Democratic Republic of the Congo": "COD",
    "Denmark": "DNK",
    "Ecuador": "ECU",
    "Egypt": "EGY",
    "France": "FRA",
    "Gabon": "GAB",
    "Germany": "DEU",
    "Ghana": "GHA",
    "Greece": "GRC",
    "Greenland": "GRL",
    "Guatemala": "GTM",
    "Hungary": "HUN",
    "Inde": "IND",
    "India": "IND",
    "Indonesia": "IDN",
    "Iran": "IRN",
    "Iraq": "IRQ",
    "Ireland": "IRL",
    "Israel": "ISR",
    "Italy": "ITA",
    "Japan": "JPN",
    "Kuwait": "KWT",
    "Libya": "LBY",
    "Madagascar": "MDG",
    "Malaysia": "MYS",
    "Mexico": "MEX",
    "Mongolia": "MNG",
    "Morocco": "MAR",
    "Mozambique": "MOZ",
    "Nepal": "NPL",
    "Netherlands": "NLD",
    "New Zealand": "NZL",
    "Nigeria": "NGA",
    "North Korea": "PRK",
    "Norway": "NOR",
    "Oman": "OMN",
    "Pakistan": "PAK",
    "Peru": "PER",
    "Philippines": "PHL",
    "Poland": "POL",
    "Portugal": "PRT",
    "Qatar": "QAT",
    "Romania": "ROU",
    "Russian Federation & USSR": "SUN",
    "Saudi Arabia": "SAU",
    "South Africa": "ZAF",
    "South Korea": "KOR",
    "Spain": "ESP",
    "Swaziland": "SWZ",
    "Sweden": "SWE",
    "Syria": "SYR",
    "Taiwan": "TWN",
    "Tanzania": "TZA",
    "Thailand": "THA",
    "Trinidad and Tobago": "TTO",
    "Tunisia": "TUN",
    "Turkey": "TUR",
    "United Arab Emirates": "ARE",
    "United Kingdom": "GBR",
    "United States of America": "USA",
    "Venezuela": "VEN",
    "Viet Nam": "VNM",
    "Yugoslavia": "YUG",
    "Zambia": "ZMB",
    "Zimbabwe": "ZWE",
}
SHIFT_WORLD = "World"
#: The portal's groupings, which hold countries counted already.
SHIFT_GROUPS = frozenset(
    {
        "Africa",
        "Asia and Oceania",
        "Central and South America",
        "EU28",
        "Eurasia",
        "Europe",
        "Middle East",
        "North America",
        "OECD",
        "OPEC",
        "Persian Gulf",
    }
)


@dataclass
class Dug:
    """One fuel: how much each place dug a year, the energy in it, and the world's."""

    amount: Places
    energy: Places
    #: The years a place's oil barrels were worked out from its tonnes.
    from_tonnes: dict[str, list[int]] = field(default_factory=dict)


def _put(into: Places, place: str, year: int, value: float) -> None:
    years = into.setdefault(place, {})
    years[year] = years.get(year, 0.0) + value


def read_eia(data: bytes) -> dict[str, Places]:
    """Read EIA's production columns: each place's value each year from 1980, where it gives one.

    The parts of a country it splits are summed. A year it marks with a dash, as not available or
    as counted elsewhere is left out.
    """
    wanted = {(product, unit): name for name, (product, unit, _) in COLUMNS.items()}
    columns: dict[str, Places] = {name: {} for name in COLUMNS}
    with zipfile.ZipFile(io.BytesIO(data)) as archive, archive.open("INTL.txt") as lines:
        for line in lines:
            if b'"INTL.' not in line:
                continue
            record = cast("dict[str, object]", json.loads(line))
            found = SERIES.fullmatch(str(record.get("series_id")))
            name = None if found is None else wanted.get((found[1], found[3]))
            if found is None or name is None:
                continue
            if record["units"] != COLUMNS[name][2]:
                msg = f"EIA: {found[0]} in {record['units']}, not {COLUMNS[name][2]}"
                raise ValueError(msg)
            place = EIA_PARTS.get(found[2], EIA_ALIASES.get(found[2], found[2]))
            for year, value in cast("list[tuple[str, object]]", record["data"]):
                if isinstance(value, int | float) and int(year) >= EIA_FIRST:
                    _put(columns[name], place, int(year), float(value))
    empty = [name for name, places in columns.items() if WORLD not in places]
    if empty:
        msg = f"EIA: no world for {', '.join(empty)}"
        raise ValueError(msg)
    return columns


def nearest(over: Yearly, under: Yearly, year: int) -> float | None:
    """Divide one list by another in the year nearest ``year`` that has both, the earlier first."""
    both = [each for each, value in under.items() if value > 0 and over.get(each, 0.0) > 0]
    if not both:
        return None
    best = min(both, key=lambda each: (abs(each - year), each))
    return over[best] / under[best]


def barrels_of(daily: Places, tonnes: Places) -> tuple[Places, dict[str, list[int]]]:
    """Give oil in million barrels a year; and the years worked out from tonnes, by place."""
    made: Places = {
        place: {
            year: value * (366 if isleap(year) else 365) / 1000 for year, value in years.items()
        }
        for place, years in daily.items()
    }
    given = {place: dict(years) for place, years in made.items()}
    worked: dict[str, list[int]] = {}
    for place, years in tonnes.items():
        for year, value in sorted(years.items()):
            if value <= 0 or place == WORLD or year in given.get(place, {}):
                continue
            ratio = nearest(given.get(place, {}), years, year) or nearest(
                given[WORLD], tonnes[WORLD], year
            )
            if ratio is None:
                msg = f"EIA: no year with the world's oil in both barrels and tonnes for {place}"
                raise ValueError(msg)
            made.setdefault(place, {})[year] = value * ratio
            worked.setdefault(place, []).append(year)
    return made, worked


def energy_of(barrels: Places, energy: Places) -> Places:
    """Give oil's energy in EIA's own unit: as given, or by the nearest heat content there is."""
    made: Places = {}
    for place, years in barrels.items():
        given = energy.get(place, {})
        for year, value in years.items():
            if year in given and (given[year] > 0 or value <= 0):
                heat = None
            else:
                heat = nearest(given, years, year) or nearest(energy[WORLD], barrels[WORLD], year)
            made.setdefault(place, {})[year] = (
                given.get(year, 0.0) if heat is None else value * heat
            )
    return made


def _scaled(places: Places, by: float) -> Places:
    return {
        place: {year: value * by for year, value in years.items()}
        for place, years in places.items()
    }


def check_sums(fuel: str, amount: Places) -> None:
    """Refuse a fuel whose places do not sum to the world in some year, within the tolerance."""
    for year, world in amount[WORLD].items():
        total = sum(years.get(year, 0.0) for place, years in amount.items() if place != WORLD)
        if abs(total / world - 1) > TOLERANCE:
            msg = f"EIA: {fuel} in {year}: the countries sum to {total:.0f}, the world {world:.0f}"
            raise ValueError(msg)


def since_1980(columns: dict[str, Places]) -> dict[str, Dug]:
    """Each fuel dug from 1980, in the file's units, from EIA's columns."""
    barrels, worked = barrels_of(columns["barrels"], columns["tonnes"])
    fuels = {
        "coal": Dug(
            _scaled(columns["coal"], 1e-3),
            _scaled(columns["coalEnergy"], QUAD_PJ),
        ),
        "oil": Dug(barrels, _scaled(energy_of(barrels, columns["oilEnergy"]), QUAD_PJ), worked),
        "gas": Dug(columns["gas"], _scaled(columns["gasEnergy"], QUAD_PJ)),
    }
    for fuel, dug in fuels.items():
        check_sums(fuel, dug.amount)
    return fuels


def read_shift(text: str) -> dict[str, Places]:
    """Read the energy in each fuel each place dug, in petajoules, from 1900 to 1979.

    Two names of one country are summed. A year with nothing written is left out; a nought is
    kept, for ``run`` to judge by the years around it.
    """
    fuels: dict[str, Places] = {fuel: {} for fuel in FUELS}
    for row in csv.DictReader(io.StringIO(text)):
        name, year = row["country"], int(row["year"])
        if not SHIFT_FIRST <= year <= SHIFT_LAST or name in SHIFT_GROUPS:
            continue
        for fuel in FUELS:
            if row[fuel] == "":
                continue
            value = float(row[fuel]) * TWH_PJ
            code = WORLD if name == SHIFT_WORLD else SHIFT_CODES.get(name)
            if code is not None:
                _put(fuels[fuel], code, year, value)
            elif value > 0:
                msg = f"The Shift Data Portal: no code for {name}, which dug {fuel} in {year}"
                raise ValueError(msg)
    return fuels


def run(years: Yearly, *, noughts: bool) -> tuple[int, int] | None:
    """Find the first and last years a list has some; none if it never does.

    With ``noughts`` false, a nought between them is dropped from the list: it may mean not known.
    """
    some = [year for year, value in years.items() if value > 0]
    if not some:
        return None
    if not noughts:
        for year in [each for each, value in years.items() if value <= 0]:
            del years[year]
    return min(some), max(some)


def _values(years: Yearly, first: int, last: int) -> list[Json]:
    return [significant(years[year]) if year in years else None for year in range(first, last + 1)]


@dataclass(frozen=True)
class Place:
    """A country as the site names it, and where."""

    name: str
    at: tuple[float, float]


def read_places(text: str) -> dict[str, Place]:
    """Each country's name and place, by its code, from the site's fossil CO2 file."""
    countries = cast("list[dict[str, object]]", json.loads(text)["countries"])
    places: dict[str, Place] = {}
    for country in countries:
        latitude, longitude = cast("list[float]", country["at"])
        places[str(country["iso"])] = Place(str(country["name"]), (latitude, longitude))
    return places


def _state(code: str, places: dict[str, Place], former: dict[str, str]) -> dict[str, Json]:
    """Name and place a state: one that is no more stands at its heir's place."""
    if code in FORMER:
        name, heir = FORMER[code]
        at = places[heir].at
        return {
            "code": code,
            "name": former.get(code, name),
            "at": [at[0], at[1]],
            "placedAt": heir,
        }
    if code not in places:
        msg = f"{code}: no name or place in the site's fossil CO2 file"
        raise ValueError(msg)
    place = places[code]
    return {"code": code, "name": place.name, "at": [place.at[0], place.at[1]]}


def recent_file(fuels: dict[str, Dug], places: dict[str, Place], note: str) -> dict[str, Json]:
    """Build the file from 1980: its header, the world's lists and each country's."""
    last = max(fuels["coal"].amount[WORLD])
    world: dict[str, Json] = {
        fuel: {
            "amount": _values(dug.amount[WORLD], EIA_FIRST, last),
            "energy": _values(dug.energy[WORLD], EIA_FIRST, last),
        }
        for fuel, dug in fuels.items()
    }
    made: list[tuple[float, dict[str, Json]]] = []
    for code in sorted({code for dug in fuels.values() for code in dug.amount} - {WORLD}):
        lists: dict[str, Json] = {}
        energy = 0.0
        for fuel, dug in fuels.items():
            amount = dug.amount.get(code, {})
            span = run(amount, noughts=True)
            if span is None:
                continue
            lists[fuel] = {
                "from": span[0],
                "amount": _values(amount, *span),
                "energy": _values(dug.energy.get(code, {}), *span),
            }
            worked = [year for year in dug.from_tonnes.get(code, []) if span[0] <= year <= span[1]]
            if worked:
                cast("dict[str, Json]", lists[fuel])["fromTonnes"] = list[Json](worked)
            energy += sum(dug.energy.get(code, {}).values())
        if lists:
            made.append((energy, {**_state(code, places, {}), **lists}))
    made.sort(key=lambda each: -each[0])
    return {
        **header(
            version=1,
            sources=["eiaInternational", "naturalEarth"],
            credit=EIA_CREDIT,
            licence="Public domain (US government work)",
            accessed=EIA_ACCESSED,
            changes=(
                "Each country's production of coal, crude oil with lease condensate and dry "
                "natural gas, from the first year it dug some to the last, to three significant "
                "figures; thousand barrels a day turned into million barrels a year; oil EIA "
                "gives only in tonnes, mostly before 1985, turned into barrels by the country's "
                "own barrels to the tonne in the nearest year with both, or the world's, with "
                "those years listed in fromTonnes; oil's energy, where EIA gives none, by the "
                "country's heat content in the nearest year with one, or the world's; East and "
                "West Germany summed; quadrillion Btu turned into petajoules; null where EIA "
                "gives no value; names and places as in extraction/fossil-co2.json"
            ),
            units={
                "coal": "million tonnes/yr",
                "oil": "million barrels/yr",
                "gas": "billion cubic metres/yr",
                "energy": "PJ/yr",
            },
        ),
        "note": note,
        "first": EIA_FIRST,
        "last": last,
        "world": world,
        "countries": [country for _, country in made],
    }


def older_file(fuels: dict[str, Places], places: dict[str, Place], note: str) -> dict[str, Json]:
    """Build the file to 1979: its header, the world's lists and each country's."""
    world: dict[str, Json] = {
        fuel: _values(by_place[WORLD], SHIFT_FIRST, SHIFT_LAST) for fuel, by_place in fuels.items()
    }
    made: list[tuple[float, dict[str, Json]]] = []
    for code in sorted({code for by_place in fuels.values() for code in by_place} - {WORLD}):
        lists: dict[str, Json] = {}
        energy = 0.0
        for fuel, by_place in fuels.items():
            years = dict(by_place.get(code, {}))
            span = run(years, noughts=False)
            if span is not None:
                lists[fuel] = {"from": span[0], "energy": _values(years, *span)}
                energy += sum(years.values())
        if lists:
            state = _state(code, places, {"SUN": SUN_SINCE_1900})
            made.append((energy, {**state, **lists}))
    made.sort(key=lambda each: -each[0])
    return {
        **header(
            version=1,
            sources=["etemadLuciani1991", "shiftDataPortal", "naturalEarth"],
            credit=SHIFT_CREDIT,
            licence="CC BY-SA 3.0",
            accessed=SHIFT_ACCESSED,
            changes=(
                "The energy in the coal, oil and gas each country dug, from the first year it dug "
                "some to the last, to three significant figures; terawatt-hours turned into "
                "petajoules; India's and Czechoslovakia's figures, which the table splits between "
                "two names each, summed; a nought or a blank between two years with some given as "
                "null, because the table writes nought both for nothing dug and for not known; "
                "groups of countries, and the years from 1980, left out; names and places as in "
                "extraction/fossil-co2.json"
            ),
            units="PJ/yr",
        ),
        "note": note,
        "first": SHIFT_FIRST,
        "last": SHIFT_LAST,
        "world": world,
        "countries": [country for _, country in made],
    }


def joining(older: dict[str, Places], recent: dict[str, Dug]) -> str:
    """Say how the two files meet: the world's step from 1979 to 1980 in each fuel's energy."""
    steps: list[str] = []
    for fuel in FUELS:
        before = significant(older[fuel][WORLD][SHIFT_LAST])
        after = significant(recent[fuel].energy[WORLD][EIA_FIRST])
        steps.append(f"{fuel} {before:,} to {after:,} PJ")
    return (
        "fuel-dug-before-1980.json and fuel-dug.json come from two sources that do not value a "
        "fuel's energy alike, coal's least of all. Between 1979, the last year of the older, and "
        f"1980, the first of the newer, the world goes from {', '.join(steps)}. Read a step "
        "there as the change of source, not as a change in what was dug."
    )


def overlapping(older: dict[str, Places]) -> str:
    """Say where the older table's borders overlap, and how much coal that may count twice."""
    coal = older["coal"]
    shares = [
        100 * dug / coal[WORLD][year]
        for year, dug in coal["CSK"].items()
        if year <= AUSTRIA_WHOLE_TO and dug > 0 and year in coal[WORLD]
    ]
    return (
        "Borders before 1919 are mixed: Poland, Czechoslovakia and Yugoslavia have figures from "
        "1900, before they were states, and the source's table does not say whose borders it uses. "
        f"Austria's coal falls by nine tenths after {AUSTRIA_WHOLE_TO}, so until then it reads as "
        "that of the Austrian half of the empire: Bohemia's is in both Austria's figures and "
        "Czechoslovakia's, and twice in the world's. "
        f"Czechoslovakia's is {min(shares):.1f}% to {max(shares):.1f}% of the world's in those "
        "years. Other lands that changed hands, such as Upper Silesia, may overlap too."
    )


def standing_out(older: dict[str, Places]) -> str:
    """Name the single years far below both their neighbours, which may be slips in the table."""
    found: list[str] = []
    for fuel, by_place in older.items():
        for code, years in by_place.items():
            for year, dug in years.items():
                beside = min(years.get(year - 1, 0.0), years.get(year + 1, 0.0))
                if beside > SLIP_BESIDE and 0 < dug < SLIP_SHARE * beside:
                    found.append(f"{code} {fuel} {year}")
    if not found:
        return ""
    return (
        " Some single years are far below the years on both sides, and may be slips in the source "
        f"and not a fall in what was dug; they are left as given: {', '.join(sorted(found))}."
    )


def build(eia: bytes, shift: str, places: str, folder: Path) -> tuple[int, int]:
    """Write both files into ``folder``; return how many countries each holds."""
    recent, older = since_1980(read_eia(eia)), read_shift(shift)
    where, note = read_places(places), joining(older, recent)
    files = {
        "fuel-dug.json": recent_file(recent, where, note),
        "fuel-dug-before-1980.json": older_file(
            older, where, f"{note} {overlapping(older)}{standing_out(older)}"
        ),
    }
    folder.mkdir(parents=True, exist_ok=True)
    counts: list[int] = []
    for name, made in files.items():
        text = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
        _ = (folder / name).write_text(text, encoding="utf-8")
        counts.append(len(cast("list[Json]", made["countries"])))
    return counts[0], counts[1]


def fetch_fuel_dug(
    folder: Path, cache: Path
) -> tuple[int, int]:  # pragma: no cover - needs network
    """Bring the two sources into ``cache`` (checked against their SHA-256) and write the files."""
    url, sha256 = PINS[EIA]
    eia = cached(url, sha256, cache / "great-acceleration" / EIA)
    shift = cached(SHIFT_URL, SHIFT_SHA256, cache / "extraction" / "shift_fossil.csv")
    return build(
        eia.read_bytes(),
        shift.read_text(encoding="utf-8"),
        (folder / "fossil-co2.json").read_text(encoding="utf-8"),
        folder,
    )
