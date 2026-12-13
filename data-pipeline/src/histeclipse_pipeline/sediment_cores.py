"""Sediment cores dated by lead-210 and caesium-137: [Foucher et al.](doi:10.5194/essd-13-4951-2021) 2021 (#1502).

Foucher, A., Chaboche, P.-A., Sabatier, P. and Evrard, O. (2021), *A worldwide meta-analysis
(1977-2020) of sediment core dating using fallout radionuclides including 137Cs and 210Pbxs*,
Earth System Science Data 13, 4951-4966 (doi:10.5194/essd-13-4951-2021). Its database is on
PANGAEA (doi:10.1594/PANGAEA.931493), CC BY 4.0: one spreadsheet, a row per dated core from 573
studies, read here pinned by checksum.

For each core: its place (and whether the compilers estimated it from the study's map), the year
it was cored, where (a lake, a coast, the sea floor...), the depths at which its caesium-137
peaks lie (1963 bomb tests, 1986 Chernobyl, 2011 Fukushima) and where caesium first appears
(1954), the fallout events and local releases the study found in it, the lead-210 age models it
used, its average sedimentation rate from lead-210 where given in cm a year, and the study, with
its DOI. Depths are kept only where the database gives one number; ranges and notes are left out.
Rows without a name or a place are left out.

PANGAEA answers scripted downloads with a browser check, so the file may have to be fetched by
hand: `--source` reads such a copy, which must match the same checksum.
"""

import datetime as dt
import io
import json
import re
import urllib.request
import zipfile
from dataclasses import dataclass
from typing import TYPE_CHECKING

import openpyxl

from histeclipse_pipeline.header import header
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from collections.abc import Callable, Mapping, Sequence
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

ZIP_URL = "https://download.pangaea.de/dataset/931493/files/137CS_210Pb_Foucher-etal_2021.zip"
ZIP_SHA256 = "31067e5f685b6797e4cd82c4464172b297890fc1b8dfef535f492b47e150e19b"
SHEET = "137CS_210Pb_Foucher-etal_2021.xlsx"
DATASET_DOI = "10.1594/PANGAEA.931493"
PAPER_DOI = "10.5194/essd-13-4951-2021"
CREDIT = (
    "Foucher, Chaboche, Sabatier and Evrard 2021, Earth System Science Data 13, 4951-4966 "
    f"(doi:{PAPER_DOI}); data on PANGAEA (doi:{DATASET_DOI}), CC BY 4.0"
)
CHANGES = (
    "For each core: its place, coring year, setting, caesium-137 peak depths, fallout events "
    "and local releases found, lead-210 age models, lead-210 sedimentation rate in cm a year "
    "and its study; rows without a name or place left out, depths given as ranges or notes "
    "left out"
)

# Columns of the database sheet, by position (its first three rows are headers).
_NAME, _AUTHORS, _DOI, _JOURNAL, _YEAR = 0, 1, 2, 3, 4
_LATITUDE, _LONGITUDE, _GIVEN, _CORED, _SETTING = 8, 9, 10, 11, 14
_DEPTHS: Mapping[str, int] = {"2011": 39, "1986": 41, "1963": 43, "1954": 44}
_EVENTS: Mapping[int, int] = {2011: 55, 1986: 56, 1963: 57}
_RATE, _RATE_UNIT, _MODEL = 46, 47, 49
_RELEASES = range(59, 83)
_HEADER_ROWS = 3

#: The database's coring environments, as the site's ids.
SETTINGS: Mapping[str, str] = {
    "lacustrine": "lake",
    "coastal/bay/estuarine": "coast",
    "marine": "sea",
    "floodplain/riverine": "river",
    "marsh/weatland/peatland": "marsh",
    "lagoon": "lagoon",
}
#: Years a core could have been cored in: after the first fallout, by the database's last.
FIRST_CORED, LAST_CORED = 1954, 2021
_SPAN = re.compile(r"^\s*(\d{4})\s*-\s*(\d{2}|\d{4})\s*$")
_MODEL_NAME = re.compile(r"^[A-Z]{2,6}$")


@dataclass(frozen=True)
class Paper:
    """The study a core comes from, as the database names it."""

    authors: str
    doi: str | None
    journal: str | None
    year: int


@dataclass(frozen=True)
class Core:
    """One dated core: where, when, the depths of its markers, and how it was dated."""

    name: str
    latitude: float
    longitude: float
    estimated: bool
    cored: int | None
    setting: str | None
    peaks: dict[str, float]
    events: list[int]
    releases: list[str]
    models: list[str]
    rate: float | None
    paper: Paper


def number(value: object) -> float | None:
    """Read a cell as one number: a number, or text that is one ("0.22"); else None."""
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        try:
            return float(value.strip())
        except ValueError:
            return None
    return None


def cored_year(value: object) -> int | None:
    """Read when a core was taken: a year, or the last of a span ("1993-95"); else None."""
    year: int | None = None
    if isinstance(value, int) and not isinstance(value, bool):
        year = value
    elif isinstance(value, str) and (span := _SPAN.match(value)) is not None:
        start, end = span.group(1), span.group(2)
        year = int(start[:2] + end) if len(end) == 2 else int(end)  # noqa: PLR2004
    return year if year is not None and FIRST_CORED <= year <= LAST_CORED else None


def text(value: object) -> str | None:
    """Give a cell's text, trimmed, or None where empty."""
    if value is None:
        return None
    trimmed = " ".join(str(value).split())
    return trimmed or None


def models_of(value: object) -> list[str]:
    """Name the lead-210 age models given ("CRS, CIC") by abbreviation, each once."""
    found: list[str] = []
    for part in (text(value) or "").upper().split(","):
        name = part.strip()
        if _MODEL_NAME.match(name) and name not in found:
            found.append(name)
    return found


def core_of(row: Sequence[object], releases: Sequence[str | None]) -> Core | None:
    """Read one row as a core, or None where it has no name or place."""
    name = text(row[_NAME])
    latitude, longitude = number(row[_LATITUDE]), number(row[_LONGITUDE])
    if name is None or latitude is None or longitude is None:
        return None
    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):  # noqa: PLR2004
        return None
    peaks = {
        year: depth
        for year, column in _DEPTHS.items()
        if (depth := number(row[column])) is not None and depth >= 0
    }
    rate = number(row[_RATE]) if text(row[_RATE_UNIT]) == "cm/yr" else None
    setting = text(row[_SETTING])
    year = number(row[_YEAR])
    return Core(
        name=name,
        latitude=latitude,
        longitude=longitude,
        estimated=row[_GIVEN] == 0,
        cored=cored_year(row[_CORED]),
        setting=None if setting is None else SETTINGS.get(setting.lower()),
        peaks=peaks,
        events=sorted(event for event, column in _EVENTS.items() if row[column] == 1),
        releases=[
            release
            for column, release in zip(_RELEASES, releases, strict=True)
            if release is not None and row[column] == 1
        ],
        models=models_of(row[_MODEL]),
        rate=rate if rate is not None and rate > 0 else None,
        paper=Paper(
            authors=text(row[_AUTHORS]) or "Unknown",
            doi=text(row[_DOI]),
            journal=text(row[_JOURNAL]),
            year=0 if year is None else int(year),
        ),
    )


def read_cores(sheet_bytes: bytes) -> list[Core]:
    """Read every core of the database's sheet, in its order."""
    book = openpyxl.load_workbook(io.BytesIO(sheet_bytes), read_only=True, data_only=True)
    rows = list(book["database"].iter_rows(values_only=True))
    names = rows[_HEADER_ROWS - 1]
    releases = [text(names[column]) for column in _RELEASES]
    found = [core_of(row, releases) for row in rows[_HEADER_ROWS:]]
    return [core for core in found if core is not None]


def cores_file(found: list[Core], accessed: str) -> dict[str, Json]:
    """Build the site's file: the studies once each, then each core."""
    papers = sorted({core.paper for core in found}, key=lambda p: (p.authors, p.year, p.doi or ""))
    index = {paper: at for at, paper in enumerate(papers)}
    return {
        **header(
            version=1,
            sources=["foucher2021", "foucherCores"],
            credit=CREDIT,
            licence="CC BY 4.0",
            accessed=accessed,
            changes=CHANGES,
            units="depths in centimetres below the core's top; rates in centimetres a year",
        ),
        "papers": [
            {"authors": p.authors, "doi": p.doi, "journal": p.journal, "year": p.year}
            for p in papers
        ],
        "cores": [
            {
                "name": core.name,
                "latitude": round(core.latitude, 4),
                "longitude": round(core.longitude, 4),
                "estimated": core.estimated,
                "cored": core.cored,
                "setting": core.setting,
                "peaks": dict(core.peaks),
                "events": list(core.events),
                "releases": list(core.releases),
                "models": list(core.models),
                "rate": core.rate,
                "paper": index[core.paper],
            }
            for core in found
        ],
    }


def _download(url: str) -> bytes:  # pragma: no cover - needs network access
    # urlopen is typed loosely; the body is checked below.
    with urllib.request.urlopen(url, timeout=300) as response:  # noqa: S310  # pyright: ignore[reportAny]
        body: object = response.read()  # pyright: ignore[reportAny]
    if not isinstance(body, bytes):
        msg = f"{url}: expected bytes"
        raise TypeError(msg)
    return body


def write_cores(
    out: Path,
    download: Callable[[str], bytes] = _download,
    source: Path | None = None,
    today: dt.date | None = None,
) -> int:
    """Fetch the database (or read `source`), check it, and write the site's file; how many."""
    body = source.read_bytes() if source is not None else download(ZIP_URL)
    archive = verified(body, ZIP_SHA256, "the Foucher 2021 cores")
    with zipfile.ZipFile(io.BytesIO(archive)) as zipped:
        found = read_cores(zipped.read(SHEET))
    accessed = (today or dt.datetime.now(tz=dt.UTC).date()).isoformat()
    out.parent.mkdir(parents=True, exist_ok=True)
    _ = out.write_text(
        json.dumps(cores_file(found, accessed), separators=(",", ":"), ensure_ascii=False) + "\n"
    )
    return len(found)
