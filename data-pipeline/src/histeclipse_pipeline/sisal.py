"""Cave formations dated by uranium-thorium: the SISALv3 database (#1493).

Kaushal, N. et al. (2024), *SISALv3: a global speleothem stable isotope and trace element
database*, Earth System Science Data 16, 1933-1963 (doi:10.5194/essd-16-1933-2024); the data
(doi:10.5287/ora-2nanwp4rk, Oxford University Research Archive) CC BY 4.0. Its MySQL dump as CSV
tables is read here, pinned by checksum.

For each cave: its place, and each of its speleothems (stalagmites, flowstones) with the years it
grew over, from its own age model (years before 1950), and the clocks that dated it. Those are
the dates the database marks as used in its chronology; where it marks none, those whose use it
leaves unknown. Uranium-thorium dates of every lab technique are one clock, radiocarbon the
other. Dates it marks as not used, hiatuses and the other events, and counts of annual layers
are left out. A speleothem with no age model takes its span from its dates.

Speleothems superseded by a later version are left out, as are those whose only sources are
unpublished: the database asks that their contributors be contacted before such records are
used one by one. Each cave keeps its published references, which the database asks to be cited
with it.
"""

import csv
import datetime as dt
import io
import json
import urllib.request
import zipfile
from collections import defaultdict
from dataclasses import dataclass
from typing import TYPE_CHECKING

from histeclipse_pipeline.header import header
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from collections.abc import Callable, Mapping
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

ZIP_URL = "https://ora.ox.ac.uk/objects/uuid:1e91e2ac-ca9f-46e5-85f3-8d82d4d3cfd4/files/rst74cr50f"
ZIP_SHA256 = "3878aeab8d5a0e46a53cc54f6c886c241a449a4f2a3c01bc27b1f435b96b8e2e"
FOLDER = "sisalv3_database_mysql_csv/sisalv3_csv/"
CREDIT = (
    "SISALv3 (Kaushal et al. 2024, Earth System Science Data 16, 1933-1963, "
    "doi:10.5194/essd-16-1933-2024; data "
    "doi:10.5287/ora-2nanwp4rk), building on Atsawawaranunt et al. 2018 "
    "(doi:10.5194/essd-10-1687-2018), Comas-Bru et al. 2019 (doi:10.5194/cp-15-1557-2019) and "
    "2020 (doi:10.5194/essd-12-2579-2020)"
)
CHANGES = (
    "For each cave, its speleothems' spans from their age models and the clocks that dated them, "
    "with its published references; superseded and unpublished-only speleothems left out"
)
#: The database's date types read as clocks: every uranium-thorium technique, and radiocarbon.
CLOCKS: Mapping[str, str] = {
    "MC-ICP-MS U/Th": "u-th",
    "ICP-MS U/Th Other": "u-th",
    "TIMS": "u-th",
    "Alpha U/Th": "u-th",
    "U/Th unspecified": "u-th",
    "C14": "radiocarbon",
}
TABLES = ("site", "entity", "dating", "sample", "original_chronology", "entity_link_reference")
NOT_A_NUMBER = frozenset({"", "NA"})

Rows = list[dict[str, str]]


@dataclass(frozen=True)
class Speleothem:
    """One speleothem: its name and kind, the years it grew over, and its clocks' dates."""

    id: int
    name: str
    kind: str
    youngest: int
    oldest: int
    dates: dict[str, int]


@dataclass(frozen=True)
class Cave:
    """A cave: its place, its speleothems, and the published references to cite with them."""

    id: int
    name: str
    latitude: float
    longitude: float
    speleothems: list[Speleothem]
    references: list[tuple[str, str | None]]


def _number(text: str) -> float | None:
    return None if text.strip() in NOT_A_NUMBER else float(text)


def read_tables(archive: bytes) -> dict[str, Rows]:
    """Read the tables this step needs from the database's CSV zip."""
    tables: dict[str, Rows] = {}
    with zipfile.ZipFile(io.BytesIO(archive)) as files:
        for name in (*TABLES, "reference"):
            text = files.read(f"{FOLDER}{name}.csv").decode("utf-8")
            tables[name] = list(csv.DictReader(io.StringIO(text)))
    return tables


def clock_counts(dating: Rows) -> dict[str, dict[str, int]]:
    """Each speleothem's dates by clock: those used in its chronology, else those not ruled out."""
    used: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    maybe: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    for row in dating:
        clock = CLOCKS.get(row["date_type"])
        if clock is None:
            continue
        if row["date_used"] == "yes":
            used[row["entity_id"]][clock] += 1
        elif row["date_used"] == "unknown":
            maybe[row["entity_id"]][clock] += 1
    return {
        entity: dict(used.get(entity) or maybe[entity]) for entity in {*used.keys(), *maybe.keys()}
    }


def age_spans(tables: Mapping[str, Rows]) -> dict[str, tuple[float, float]]:
    """Each speleothem's youngest and oldest age in its age model, years before 1950."""
    entity_of = {row["sample_id"]: row["entity_id"] for row in tables["sample"]}
    spans: dict[str, tuple[float, float]] = {}
    for row in tables["original_chronology"]:
        age = _number(row["interp_age"])
        entity = entity_of.get(row["sample_id"])
        if age is None or entity is None:
            continue
        young, old = spans.get(entity, (age, age))
        spans[entity] = (min(young, age), max(old, age))
    return spans


def date_spans(dating: Rows) -> dict[str, tuple[float, float]]:
    """Each speleothem's youngest and oldest dated age, from the dates not ruled out."""
    spans: dict[str, tuple[float, float]] = {}
    for row in dating:
        age = _number(row["corr_age"])
        if age is None or row["date_type"] not in CLOCKS or row["date_used"] == "no":
            continue
        young, old = spans.get(row["entity_id"], (age, age))
        spans[row["entity_id"]] = (min(young, age), max(old, age))
    return spans


def caves(tables: Mapping[str, Rows]) -> list[Cave]:
    """Gather the caves with at least one current, published speleothem that has a span."""
    references = {row["ref_id"]: row for row in tables["reference"]}
    cited: dict[str, list[dict[str, str]]] = defaultdict(list)
    for row in tables["entity_link_reference"]:
        cited[row["entity_id"]].append(references[row["ref_id"]])
    clocks = clock_counts(tables["dating"])
    spans = {**date_spans(tables["dating"]), **age_spans(tables)}
    by_site: dict[str, list[tuple[Speleothem, list[dict[str, str]]]]] = defaultdict(list)
    for row in tables["entity"]:
        entity = row["entity_id"]
        published = [ref for ref in cited[entity] if ref["publication_DOI"] != "unpublished"]
        if row["entity_status"] == "superseded" or not published or entity not in spans:
            continue
        young, old = spans[entity]
        by_site[row["site_id"]].append(
            (
                Speleothem(
                    id=int(entity),
                    name=row["entity_name"],
                    kind=row["speleothem_type"],
                    youngest=round(young),
                    oldest=round(old),
                    dates=dict(sorted(clocks.get(entity, {}).items())),
                ),
                published,
            )
        )
    found: list[Cave] = []
    for site in tables["site"]:
        held = by_site.get(site["site_id"])
        if not held:
            continue
        seen: dict[str, tuple[str, str | None]] = {}
        for _, refs in held:
            for ref in refs:
                doi = ref["publication_DOI"].strip()
                _ = seen.setdefault(
                    ref["ref_id"], (ref["citation"].strip(), None if doi in NOT_A_NUMBER else doi)
                )
        found.append(
            Cave(
                id=int(site["site_id"]),
                name=site["site_name"].strip(),
                latitude=float(site["latitude"]),
                longitude=float(site["longitude"]),
                speleothems=sorted((s for s, _ in held), key=lambda s: s.oldest, reverse=True),
                references=list(seen.values()),
            )
        )
    return found


def caves_file(found: list[Cave], accessed: str) -> dict[str, Json]:
    """Build the site's file: each cave, its speleothems' spans and clocks, its references."""
    return {
        **header(
            version=1,
            sources=["sisal"],
            credit=CREDIT,
            licence="CC BY 4.0",
            accessed=accessed,
            changes=CHANGES,
            units="years before 1950",
        ),
        "caves": [
            {
                "id": cave.id,
                "name": cave.name,
                "latitude": round(cave.latitude, 4),
                "longitude": round(cave.longitude, 4),
                "speleothems": [
                    {
                        "id": s.id,
                        "name": s.name,
                        "kind": s.kind,
                        "youngest": s.youngest,
                        "oldest": s.oldest,
                        "dates": dict(s.dates),
                    }
                    for s in cave.speleothems
                ],
                "references": [
                    {"citation": citation, "doi": doi} for citation, doi in cave.references
                ],
            }
            for cave in found
        ],
    }


def fetch_archive(url: str) -> bytes:  # pragma: no cover - needs network access
    """Download the database's zip; it is checked by its checksum after."""
    # urlopen is typed loosely; the body is checked below.
    with urllib.request.urlopen(url, timeout=300) as response:  # noqa: S310  # pyright: ignore[reportAny]
        body: object = response.read()  # pyright: ignore[reportAny]
    if not isinstance(body, bytes):
        msg = f"{url}: expected bytes"
        raise TypeError(msg)
    return body


def write_caves(
    out: Path, download: Callable[[str], bytes] = fetch_archive, today: dt.date | None = None
) -> int:
    """Fetch the database, check it, and write the site's file; the number of caves."""
    archive = verified(download(ZIP_URL), ZIP_SHA256, "SISALv3")
    found = caves(read_tables(archive))
    accessed = (today or dt.datetime.now(tz=dt.UTC).date()).isoformat()
    out.parent.mkdir(parents=True, exist_ok=True)
    _ = out.write_text(
        json.dumps(caves_file(found, accessed), separators=(",", ":"), ensure_ascii=False) + "\n"
    )
    return len(found)
