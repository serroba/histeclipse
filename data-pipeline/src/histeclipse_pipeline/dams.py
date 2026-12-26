"""The world's dams, each from the year it was built, and the room for water behind them (#2081).

Two files from [Global Dam Watch v1.0](globalDamWatch), CC BY 4.0. ``dams.json``, for Histeclipse
Earth, has a row for each dam. ``dams-world.json``, for the site itself, adds them up by the year.

The database gives 15,229 of its 41,145 dams a building year: as reported, or, from 1985 on, the
year satellites saw the water rise. Another 2,518 were there in the first clear picture, so they
are known to stand by that year and no more. The rest have no year. The three are kept apart.

A few rows are not what they seem, by the database's own comments on them. Dams planned or not
finished are left out. So is the room of three barrages that hold no lake: Farakka's 35.7 cubic
kilometres are the water it turns aside in a year. It does not yet know that the Kakhovka dam was
destroyed in June 2023 ([Gan et al. 2024](gan2024Kakhovka)); that is added here.
"""

import csv
import io
import json
import zipfile
from dataclasses import dataclass
from typing import TYPE_CHECKING

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.great_acceleration import PINS
from histeclipse_pipeline.header import cited, header

if TYPE_CHECKING:
    from collections.abc import Iterable, Sequence
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

#: The database's archive (https://ndownloader.figshare.com/files/47913754), shared with the Great
#: Acceleration's count of large dams and pinned there.
ARCHIVE = "gdw/GDW_v1_0_shp.zip"
TABLE = "_barriers_v1_0.txt"
ACCESSED = "2026-12-24"
CREDIT = (
    "Lehner et al. (2024), Global Dam Watch database version 1.0 (figshare, "
    "doi:10.6084/m9.figshare.25988293), CC BY 4.0"
)
LICENCE = "CC BY 4.0"
#: The years the world's file adds up: from before nearly all of them to the last known change.
FIRST, LAST = 1750, 2023
#: What the database says of dams that are not there: some never were, some no longer are.
NOT_BUILT = frozenset({"Planned", "Under construction"})
#: Without a year it went, this is Vajont's dam: a landslide took its lake as it first filled.
DESTROYED = "Destroyed"
#: Corrections, by the database's own number for a dam (GDW_ID). Not finished, by its comments:
#: Rogun and Silvan.
UNFINISHED = frozenset({"6073", "7352"})
#: Barrages with no lake, whose figure is the flow they turn aside or let by, by its comments:
#: Farakka, North Koel and the Soo Locks.
NO_LAKE = frozenset({"7336", "7337", "7316"})
#: Gone, with the year: El Guapo gave way in 1999, by its comments; Kakhovka's was destroyed in
#: 2023, since the database was made.
GONE = {"5719": 1999, "54": 2023}
#: How many of a year's largest dams have a name in the file.
NAMED = 12
#: A dam with this much room has a name whatever its rank, in millions of cubic metres.
NAMED_FROM = 20_000
#: Millions of cubic metres in a cubic kilometre.
CUBIC_KM = 1000
#: Below this many million cubic metres the room is given to a tenth.
TENTHS_BELOW = 10
#: What the database adds to some dams' names and not to others'.
ENDINGS = (" Main Dam", " Dam", " Main", " Barrage", " Dike", " Spillway 1", " Outlet")
#: Names that would say too little without theirs.
WHOLE = frozenset({"Lock Dam", "Lower Red Lake Dam", "Middle Dam", "Upper Dam"})
#: Names as this site writes them, where the database's are plain ASCII or Russian adjectives.
KNOWN_AS = {
    "Ataturk": "Atatürk",
    "Cote d'Ivoire": "Côte d'Ivoire",
    "Churchill South": "Churchill",
    "Dniepr": "Dnipro",
    "El Chocon": "El Chocón",
    "Gotaalv": "Göta älv",
    "Grande Furnas": "Grande",
    "High Aswan Dam": "Aswan High Dam",
    "Kakhovskaya": "Kakhovka",
    "Mjosa": "Mjøsa",
    "Mosvatn": "Møsvatn",
    "Parana": "Paraná",
    "Parana Yacyreta": "Paraná",
    "Sao Francisco": "São Francisco",
    "Tres Marias": "Três Marias",
    "Tucurui": "Tucuruí",
    "Vargon": "Vargön",
    "Yacyreta": "Yacyretá",
}
#: The database's word for a lake off any river.
OFF_STREAM = "OS"

type Row = dict[str, str]


@dataclass(frozen=True)
class Dam:
    """One dam that stands or stood: where, since when, and the room for water behind it."""

    at: tuple[float, float]
    #: The year it was built; None where that is not known.
    built: int | None
    #: The year it is known to have stood by, where the year it was built is not known.
    by: int | None
    #: The year it was removed, replaced, drowned by a later one or destroyed.
    gone: int | None
    #: Millions of cubic metres; None where the database has none.
    water: float | None
    row: Row

    @property
    def since(self) -> int | None:
        """The first year it is known to stand."""
        return self.built if self.built is not None else self.by

    def stands(self, year: int) -> bool:
        """Whether it is known to stand at the end of ``year``."""
        since = self.since
        return since is not None and since <= year and (self.gone is None or year < self.gone)


def _given(row: Row, column: str) -> float | None:
    """Read a number; the database writes -99 for none."""
    value = float(row[column] or -1)
    return value if value > 0 else None


def _year(row: Row, column: str) -> int | None:
    value = _given(row, column)
    return None if value is None else int(value)


def dam_of(row: Row) -> Dam | None:
    """Read a dam's row; None where it was never finished, or never held its lake."""
    gone = _year(row, "REM_YEAR") or GONE.get(row["GDW_ID"])
    never = row["TIMELINE"] in NOT_BUILT or row["GDW_ID"] in UNFINISHED
    if never or (row["TIMELINE"] == DESTROYED and gone is None):
        return None
    built = _year(row, "YEAR_DAM")
    return Dam(
        at=(float(row["LAT_RIV"]), float(row["LONG_RIV"])),
        built=built,
        by=_year(row, "PRE_YEAR") if built is None else None,
        gone=gone,
        water=None if row["GDW_ID"] in NO_LAKE else _given(row, "CAP_MCM"),
        row=row,
    )


def read_rows(data: bytes) -> list[Row]:
    """Read the table of barriers from the database's archive."""
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        name = next((entry for entry in archive.namelist() if entry.endswith(TABLE)), None)
        if name is None:
            message = "Global Dam Watch: no table of barriers"
            raise ValueError(message)
        return list(csv.DictReader(io.TextIOWrapper(archive.open(name), encoding="utf-8")))


def _water(dam: Dam) -> float | None:
    if dam.water is None:
        return None
    if dam.water >= TENTHS_BELOW:
        return round(dam.water)
    return max(0.1, round(dam.water, 1))


def _largest_first(dams: Iterable[Dam]) -> list[Dam]:
    return sorted(dams, key=lambda dam: (-(dam.water or 0), dam.at))


def _place(dam: Dam) -> list[Json]:
    at: list[Json] = [round(dam.at[0], 2), round(dam.at[1], 2)]
    return [*at, _water(dam)] if dam.since is None else [*at, dam.since, _water(dam)]


def named_in(dams: Sequence[Dam]) -> list[int]:
    """List the largest dams, and the largest of any year, by place in ``dams``."""
    changes = {dam.built for dam in dams} | {dam.gone for dam in dams}
    named = {
        i for i, dam in enumerate(dams) if dam.row["DAM_NAME"] and (dam.water or 0) >= NAMED_FROM
    }
    for year in sorted(year for year in changes if year is not None):
        standing = (i for i, dam in enumerate(dams) if dam.row["DAM_NAME"] and dam.stands(year))
        named.update(i for i, _ in zip(standing, range(NAMED), strict=False))
    return sorted(named)


def known_as(name: str) -> str:
    """Write a name as this site does: not in capitals, and without 'Dam' at its end."""
    plain = name.title() if name.isupper() else name
    if plain in KNOWN_AS:
        return KNOWN_AS[plain]
    if plain in WHOLE or "Lock" in plain:
        return plain
    ending = next((each for each in ENDINGS if plain.endswith(each)), "")
    return KNOWN_AS.get(short := plain.removesuffix(ending), short)


def _name(dam: Dam, place: int) -> Json:
    """Write what a dam's card says of it, as the database has it."""
    row = dam.row
    river = row["RIVER"]
    height = _given(row, "DAM_HGT_M")
    others = [each.strip() for each in row["SEC_CNTRY"].split(";") if each.strip()]
    return {
        "dam": place,
        "name": known_as(row["DAM_NAME"]),
        "countries": [KNOWN_AS.get(country, country) for country in (row["COUNTRY"], *others)],
        "river": known_as(river) if river and river != OFF_STREAM else None,
        "height": None if height is None else round(height),
        "use": row["MAIN_USE"] or None,
        "lake": row["LAKE_CTRL"] == "Yes",
    }


def dams_file(dams: Sequence[Dam], left_out: int) -> dict[str, Json]:
    """Build the file with a row for each dam, those with a year, a 'by' and neither apart."""
    dated = _largest_first(dam for dam in dams if dam.built is not None)
    by = _largest_first(dam for dam in dams if dam.built is None and dam.by is not None)
    undated = _largest_first(dam for dam in dams if dam.since is None)
    return {
        **header(
            version=1,
            sources=["globalDamWatch", "gan2024Kakhovka"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                f"Kept: each dam's place, to 0.01 degrees, its year and the room behind it; "
                f"{left_out} dams never finished, or whose lake was lost as it filled, left out; "
                f"no room given to {len(NO_LAKE)} barrages with no lake, whose figure is a flow; "
                f"the years El Guapo and Kakhovka were destroyed added; some names cut or respelled"
            ),
            units={"water": "million cubic metres of room, at most, behind the dam"},
        ),
        "note": (
            f"{cited('Lehner et al. 2024', 'globalDamWatch')} give a year as reported, or, from "
            f"1985 on, the year satellites saw the water rise. The makers worked out most of the "
            f"smaller dams' room from the size of the lake behind them."
        ),
        "columns": {
            "dated": ["latitude", "longitude", "built", "water"],
            "standingBy": ["latitude", "longitude", "by", "water"],
            "undated": ["latitude", "longitude", "water"],
        },
        "dated": [_place(dam) for dam in dated],
        "standingBy": [_place(dam) for dam in by],
        "undated": [_place(dam) for dam in undated],
        "gone": [[i, dam.gone] for i, dam in enumerate(dated) if dam.gone is not None],
        "named": [_name(dated[i], i) for i in named_in(dated)],
    }


def _room(dams: Iterable[Dam]) -> int:
    """Add up the room behind ``dams``, in cubic kilometres."""
    return round(sum(dam.water or 0 for dam in dams) / CUBIC_KM)


def world_file(dams: Sequence[Dam]) -> dict[str, Json]:
    """Build the world's room and count by the year, for the site itself."""
    years = range(FIRST, LAST + 1)
    standing = [[dam for dam in dams if dam.stands(year)] for year in years]
    undated = [dam for dam in dams if dam.since is None]
    return {
        **header(
            version=1,
            sources=["globalDamWatch", "gan2024Kakhovka"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                "Added up here: the room behind the dams known to stand at the end of each year, "
                "and how many they are, each from the year it was built or, where that is not "
                "known, the year it is known to stand by"
            ),
            units={"room": "cubic kilometres", "dams": "dams"},
        ),
        "first": FIRST,
        "last": LAST,
        "room": [_room(each) for each in standing],
        "dams": [len(each) for each in standing],
        "undated": {"dams": len(undated), "room": _room(undated)},
    }


def _write(path: Path, made: dict[str, Json]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = path.write_text(body, encoding="utf-8")


def build(data: bytes, folder: Path, world: Path) -> int:
    """Write ``dams.json`` into ``folder`` and the world's file; return how many dams they hold."""
    rows = read_rows(data)
    dams = [dam for dam in map(dam_of, rows) if dam is not None]
    _write(folder / "dams.json", dams_file(dams, len(rows) - len(dams)))
    _write(world, world_file(dams))
    return len(dams)


def write_dams(
    out: Path, cache: Path, world: Path
) -> int:  # pragma: no cover - needs network access
    """Bring the database into ``cache``, checked against its SHA-256, and write both files."""
    url, sha256 = PINS[ARCHIVE]
    return build(cached(url, sha256, cache / ARCHIVE).read_bytes(), out, world)
