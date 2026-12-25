"""Where oil fields and gas plants burn off gas, each year since 2012, as satellites see it (#2077).

One file, ``fuel-places/flares.json``, for Histeclipse Earth, from the Earth Observation Group at
the Colorado School of Mines: [Zhizhin et al. 2026](zhizhin2026Flares), CC BY-NC 4.0. Its record
has 27,229 flares at oil and gas fields; those at refineries and at plants that liquefy gas are
not in it.

A flare is kept if it burned at least a million cubic metres in some year: those are nearly all of
the gas, and ``share`` says how much of each year's. Its years are millions of cubic metres, to the
nearest one. A year with too few clear nights to tell, and nothing seen, is null, not nought.

The list grew for 2025: 1,973 flares were looked for in that year alone, and are null before it.
They may have burned earlier, and ``addedLast`` says how much of that year's gas is theirs.
"""

import csv
import json
from collections import defaultdict
from dataclasses import dataclass, field
from typing import TYPE_CHECKING

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.fuel_dug import Place, read_places
from histeclipse_pipeline.header import cited, header

if TYPE_CHECKING:
    from collections.abc import Iterable, Mapping
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

ZENODO = "https://zenodo.org/api/records/23091822/files"
SITES = "annual_flare_site_records.csv"
#: Each file read, by name, with its SHA-256.
PINS = {
    SITES: "a462555fcb03ecfa37bb1e04ed28127121bcdaaefa3c8a04a790f291eb2001cb",
    "annual_country.csv": "1c3fdd8c739e38df31430277b6aa2efe3b15f25639cd54afd3168c5c203c7ca3",
}
ACCESSED = "2026-12-25"
CREDIT = (
    "Zhizhin et al., VIIRS Nightfire Upstream Gas-Flaring Volumes, 2012-2025 (MYC25Q4), version "
    "1.0, Earth Observation Group, Payne Institute, Colorado School of Mines (Zenodo, "
    "doi:10.5281/zenodo.23091822), CC BY-NC 4.0"
)
LICENCE = "CC BY-NC 4.0"
FIRST, LAST = 2012, 2025
YEARS = range(FIRST, LAST + 1)
KINDS = ("oil", "gas", "mixed-unknown")
#: The least a flare burned in its largest year to be kept, in millions of cubic metres.
LEAST = 1.0
#: The regime of a year with too few clear nights to tell.
UNSEEN = "insufficient_observations"
#: The code the record gives the area Australia and Timor-Leste share.
JOINT = "-"
#: Millions of cubic metres in one of the record's billions.
MILLIONS = 1000


@dataclass
class Flare:
    """One flare: where it burns, what it burns off, and each year's millions of cubic metres."""

    at: tuple[float, float]
    kind: str
    years: dict[int, float] = field(default_factory=dict)
    unseen: set[int] = field(default_factory=set)

    @property
    def most(self) -> float:
        """The most it burned in a year."""
        return max(self.years.values(), default=0.0)

    @property
    def added_last(self) -> bool:
        """Whether it was looked for in the last year alone."""
        return self.unseen == set(YEARS) - {LAST}


def read_flares(text: str) -> list[Flare]:
    """Read the site records, a row a flare and year; every flare has every year."""
    flares: dict[str, Flare] = {}
    for row in csv.DictReader(text.splitlines()):
        name, year = row["flare_id"], int(row["year"])
        flare = flares.get(name)
        if flare is None:
            kind = row["upstream_class"]
            if kind not in KINDS:
                message = f"flare {name}: unknown kind {kind}"
                raise ValueError(message)
            flare = flares[name] = Flare((float(row["lat"]), float(row["lon"])), kind)
        if year not in YEARS or year in flare.years:
            message = f"flare {name}: unexpected or repeated year {year}"
            raise ValueError(message)
        flare.years[year] = float(row["bcm"]) * MILLIONS
        if row["regime"] == UNSEEN and flare.years[year] == 0:
            flare.unseen.add(year)
    short = [name for name, flare in flares.items() if len(flare.years) != len(YEARS)]
    if short:
        message = f"{len(short)} flares lack a year, {short[0]} the first"
        raise ValueError(message)
    return list(flares.values())


def _total(flares: Iterable[Flare], year: int) -> float:
    return sum(flare.years[year] for flare in flares)


def _row(flare: Flare) -> Json:
    """Write a flare as its latitude, longitude, kind, and each year's gas or null."""
    lat, lon = flare.at
    years: list[Json] = [
        None if year in flare.unseen else round(flare.years[year]) for year in YEARS
    ]
    return [round(lat, 2), round(lon, 2), KINDS.index(flare.kind), *years]


def read_countries(text: str) -> dict[str, list[int]]:
    """Each country's yearly gas by its code, in millions of cubic metres, most in the last first.

    The record splits the gas of the zone Saudi Arabia and Kuwait share between the two.
    """
    gas: dict[str, dict[int, float]] = defaultdict(dict)
    for row in csv.DictReader(text.splitlines()):
        gas[row["country_iso"]][int(row["year"])] = float(row["bcm"]) * MILLIONS
    listed = {
        code: [round(years.get(year, 0.0)) for year in YEARS]
        for code, years in gas.items()
        if max(years.values()) >= LEAST
    }
    return dict(sorted(listed.items(), key=lambda each: (-each[1][-1], each[0])))


def _country(code: str, gas: list[int], place: Place) -> Json:
    """Write a country under the site's name for it, at the place its name goes on a map."""
    return {"code": code, "name": place.name, "at": list(place.at), "gas": list(gas)}


def flares_file(
    flares: list[Flare], countries: Mapping[str, list[int]], places: Mapping[str, Place]
) -> dict[str, Json]:
    """Build the file: the largest flares first, so a reader may stop early."""
    unplaced = set(countries) - set(places) - {JOINT}
    if unplaced:
        message = f"no name or place for {', '.join(sorted(unplaced))}"
        raise ValueError(message)
    kept = sorted(
        (flare for flare in flares if flare.most >= LEAST),
        key=lambda flare: (-sum(flare.years.values()), flare.at),
    )
    world = [_total(flares, year) for year in YEARS]
    added = [flare for flare in flares if flare.added_last]
    return {
        **header(
            version=1,
            sources=["zhizhin2026Flares"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                f"Flares that never burned a million cubic metres in a year left out "
                f"({len(flares) - len(kept):,} of {len(flares):,}); places rounded to 0.01 degrees "
                f"and volumes to a million cubic metres; years with too few clear nights to tell "
                f"set to null; countries under this site's names, but for the area Australia and "
                f"Timor-Leste share, in the world's gas alone"
            ),
            units="million cubic metres of gas a year",
        ),
        "note": (
            f"{cited('Zhizhin et al. 2026', 'zhizhin2026Flares')} estimate the gas from the heat "
            f"satellites see at night, at oil and gas fields only. 2012 is worked out from March "
            f"on. {len(added):,} flares were looked for in {LAST} alone, and may have burned "
            f"before it."
        ),
        "first": FIRST,
        "last": LAST,
        "world": [round(total) for total in world],
        "share": [
            round(_total(kept, year) / total, 4) for year, total in zip(YEARS, world, strict=True)
        ],
        "addedLast": round(_total(added, LAST) / world[-1], 4),
        "kinds": list(KINDS),
        "countries": [
            _country(code, gas, places[code]) for code, gas in countries.items() if code != JOINT
        ],
        "columns": ["latitude", "longitude", "kind", *[str(year) for year in YEARS]],
        "flares": [_row(flare) for flare in kept],
    }


def build(files: Mapping[str, bytes], places: str, folder: Path) -> int:
    """Write ``flares.json`` into ``folder``; return how many flares it holds."""
    text = {name: data.decode("utf-8") for name, data in files.items()}
    made = flares_file(
        read_flares(text[SITES]),
        read_countries(text["annual_country.csv"]),
        read_places(places),
    )
    folder.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = (folder / "flares.json").write_text(body, encoding="utf-8")
    kept = made["flares"]
    return len(kept) if isinstance(kept, list) else 0


def fetch_flares(folder: Path, cache: Path, named: Path) -> int:  # pragma: no cover - needs network
    """Bring each pinned file into ``cache`` (checked against its SHA-256) and write the file.

    ``named`` is the site's fossil CO2 file, which has the countries' names and places.
    """
    files = {
        name: cached(f"{ZENODO}/{name}/content", sha256, cache / name).read_bytes()
        for name, sha256 in PINS.items()
    }
    return build(files, named.read_text(encoding="utf-8"), folder)
