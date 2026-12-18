"""Build searchable Australian museum catalogues, keeping record and image rights separate.

Museums Victoria's search API serves 100 records per page. Cache the whole snapshot before
publishing it. Media on a public record can be restricted even when the record itself is CC0.
Never infer a locality from the holding institution, and never infer an age from a genus.
"""

import csv
import datetime as dt
import gzip
import html
import http.client
import io
import json
import re
import time
from typing import TYPE_CHECKING, cast
from zipfile import ZipFile

from PIL import Image, ImageOps

from histeclipse_pipeline.header import header

if TYPE_CHECKING:
    from collections.abc import Iterable
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

HOST = "collections.museumsvictoria.com.au"
BASE = "https://collections.museumsvictoria.com.au"
BY = "https://creativecommons.org/licenses/by/4.0"
ZERO = "https://creativecommons.org/publicdomain/zero/1.0"
MARK = "https://creativecommons.org/publicdomain/mark/1.0"
SEARCH = "/api/search?specimenscientificgroup=Palaeontology&perpage=100&page="
PAGE_SIZE = 100
type Row = dict[str, object]


def plain(value: object) -> str:
    """Drop the catalogue's HTML markup before putting its labels in text nodes."""
    return html.unescape(re.sub("<[^>]*>", "", value)).strip() if isinstance(value, str) else ""


def fields(value: object) -> Row:
    """Read a nested catalogue field which can be absent."""
    return cast("Row", value) if isinstance(value, dict) else {}


def terms(row: Row) -> str:
    """Read this individual record or image's licence."""
    return plain(fields(row.get("licence")).get("uri")).rstrip("/")


def credit(media: Row) -> str:
    """Keep the creators, source institutions, credit line and copyright statement."""
    components: list[str] = []
    for key in ("creators", "sources", "credit", "rightsStatement"):
        value = media.get(key)
        items = cast("list[object]", value) if isinstance(value, list) else [value]
        components.extend(plain(item) for item in items if plain(item))
    return " · ".join(dict.fromkeys(components))


def photos(record: Row) -> list[Row]:
    """Only include photos with explicit reusable rights and attribution."""
    return [
        image
        for image in cast("list[Row]", record.get("media") or [])
        if image.get("type") == "image" and terms(image) in {BY, MARK, ZERO} and credit(image)
    ]


def _number(row: Row, kind: str) -> int:
    prefix, _, number = plain(row.get("id")).partition("/")
    if prefix != kind or not number.isdecimal():
        message = f"Invalid {kind} id: {row.get('id')}"
        raise ValueError(message)
    return int(number)


def _url(photo: Row, size: str) -> str:
    url = plain(fields(photo.get(size)).get("uri"))
    if not url.startswith(BASE + "/content/media/"):
        message = f"Unexpected image address: {url}"
        raise ValueError(message)
    return url


def _image(photo: Row) -> dict[str, Json]:
    return {
        "id": _number(photo, "media"),
        "alt": plain(photo.get("alternativeText")) or plain(photo.get("caption")),
        "credit": credit(photo),
        "licence": terms(photo),
        "original": _url(photo, "large"),
    }


def _description(row: Row) -> tuple[str, ...]:
    site = fields(row.get("collectionSite"))
    taxonomy = fields(row.get("taxonomy"))
    place = [plain(site.get(key)) for key in ("town", "state", "country")]
    # Do not attach a plant, trace or pseudofossil to a namesake animal.
    genus = plain(taxonomy.get("genus")) if taxonomy.get("kingdom") == "Animalia" else ""
    return (
        plain(row["displayTitle"]),
        genus,
        ", ".join(dict.fromkeys(part for part in place if part)),
        plain(site.get("geologyPeriod")),
        "Pseudofossil" if taxonomy.get("kingdom") == "Pseudofossil" else plain(row["type"]),
        terms(row),
    )


def catalogue(rows: Iterable[Row], accessed: str) -> dict[str, Json]:
    """Intern repeated descriptions. Catalogue numbers remain strings including suffixes."""
    descriptions: dict[tuple[str, ...], int] = {}
    entries: list[Json] = []
    media: dict[str, Json] = {}
    seen: set[int] = set()
    for row in rows:
        key = _number(row, "specimens")
        if key in seen:
            message = f"Catalogue changed during pagination: duplicate {key}"
            raise ValueError(message)
        seen.add(key)
        if terms(row) not in {ZERO, BY}:
            continue
        index = descriptions.setdefault(_description(row), len(descriptions))
        entries.append([key, plain(row["registrationNumber"]), index])
        if images := photos(row):
            media[str(key)] = [_image(image) for image in images]
    return {
        **header(
            version=1,
            sources=["museumsVictoriaCollections"],
            credit="Museums Victoria Collections. Credits per photo.",
            licence="CC0 or CC BY 4.0 per record. See individual photo licences.",
            accessed=accessed,
            changes="Selected fields, removed markup and resized photos as WebP.",
        ),
        "descriptions": [list(item) for item in descriptions],
        "entries": entries,
        "media": media,
    }


def _get(path: str, host: str = HOST) -> tuple[bytes, int]:  # pragma: no cover - live museum
    time.sleep(0.6)  # Below Museums Victoria's limit of 20 requests per 10 seconds.
    connection = http.client.HTTPSConnection(host, timeout=45)
    try:
        connection.request("GET", path, headers={"User-Agent": "HistEclipse museum catalogue"})
        response = connection.getresponse()
        if response.status != http.client.OK:
            message = f"{path}: HTTP {response.status}"
            raise OSError(message)
        return response.read(), int(response.getheader("Total-Results") or 0)
    finally:
        connection.close()


def records(cache: Path) -> Iterable[Row]:  # pragma: no cover - live museum
    """Read the complete paged result. Start with an empty cache for a new snapshot."""
    folder = cache / "catalogue"
    folder.mkdir(parents=True, exist_ok=True)
    count = folder / "count"
    if not count.exists():
        first, total = _get(SEARCH + "1")
        if total <= 0:
            message = "Missing Museums Victoria record count"
            raise ValueError(message)
        _ = (folder / "1.json.gz").write_bytes(gzip.compress(first))
        _ = count.write_text(str(total))
    total = int(count.read_text())
    for offset in range(0, total, PAGE_SIZE):
        page = offset // PAGE_SIZE + 1
        path = folder / f"{page}.json.gz"
        if not path.exists():
            data, found = _get(SEARCH + str(page))
            if found != total:
                message = "Record count changed during pagination"
                raise ValueError(message)
            _ = path.write_bytes(gzip.compress(data))
        with gzip.open(path) as source:
            batch = cast("list[Row]", json.load(source))
        if len(batch) != min(PAGE_SIZE, total - offset):
            message = f"Incomplete page {page}"
            raise ValueError(message)
        yield from batch


def resized(raw: bytes) -> bytes:
    """Preserve the full frame and orientation of the fossil and its scale bar."""
    output = io.BytesIO()
    with Image.open(io.BytesIO(raw)) as original:
        image = ImageOps.exif_transpose(original).convert("RGB")
        image.thumbnail((800, 800), Image.Resampling.LANCZOS)
        image.save(output, "WEBP", quality=78)
    return output.getvalue()


def write_photo(media: Row, cache: Path, out: Path) -> None:
    """Keep original bytes in the local cache only."""
    key = _number(media, "media")
    cached = cache / "photos" / f"{key}.jpg"
    if not cached.exists():  # pragma: no cover - live museum
        data, _ = _get(_url(media, "medium").removeprefix(BASE))
        _ = cached.write_bytes(data)
    _ = (out / f"{key}.webp").write_bytes(resized(cached.read_bytes()))


ATLAS = "https://dwca-exports.ala.org.au"
BIRDS_CREDIT = "Worthy, Gully and Prideaux, doi:10.15468/jecbrz."
ARCHIVES = {
    "dr2289": ("alaVertebrates", "CC-BY"),
    "dr2290": ("alaFossilBirds", "CC-BY 3.0 (Au)"),
    "dr2342": ("alaFossilFish", "CC-BY 3.0 (Int)"),
}
HOLDERS = {
    "WAM",
    "MAGNT",
    "NMV",
    "SAMA",
    "QVMAG",
    "GA",
    "UNSW",
    "ANU",
    "UTAS",
    "JCU",
    "FU",
    "MELU",
    "GSNSW",
    "GSQ",
    "SADME",
    "Kronosaurus Korner",
}


def occurrences(raw: bytes, archive: str) -> Iterable[list[str]]:
    """Use only attributed Australian holdings. Omit coordinates and sensitive locality fields."""
    with ZipFile(io.BytesIO(raw)) as data:
        meta = data.read("meta.xml").decode()
        columns = [
            name.rsplit("/", 1)[-1]
            for name in cast(
                "list[str]", re.findall('term="([^"]+)"', meta.partition("</core>")[0])
            )
        ]
        with data.open("occurrence.tsv") as source:
            for row in csv.DictReader(io.TextIOWrapper(source), fieldnames=columns, delimiter="\t"):
                if (
                    row["institutionCode"] in HOLDERS
                    and row["basisOfRecord"] == "FOSSIL_SPECIMEN"
                    and row["license"] == ARCHIVES[archive][1]
                ):
                    yield [
                        archive,
                        row["occurrenceID"],
                        row["institutionCode"],
                        row["catalogNumber"],
                        row["scientificName"],
                        row["genus"],
                        row["stateProvince"],
                    ]


def atlas(cache: Path, accessed: str) -> dict[str, Json]:  # pragma: no cover - live archives
    """Keep occurrence IDs distinct even when the same fossil appears in another source."""
    rows: list[Json] = []
    for archive in ARCHIVES:
        path = cache / f"{archive}.zip"
        if not path.exists():
            data, _ = _get(f"/{archive}.zip", ATLAS.removeprefix("https://"))
            _ = path.write_bytes(data)
        rows.extend(list(row) for row in occurrences(path.read_bytes(), archive))
    return {
        **header(
            version=1,
            sources=[name for name, _ in ARCHIVES.values()],
            credit=f"Atlas of Living Australia. DAVO, Fossil Fish and {BIRDS_CREDIT}",
            licence="CC BY 4.0 (dr2289), CC BY 3.0 AU (dr2290), CC BY 3.0 (dr2342).",
            accessed=accessed,
            changes="Selected Australian holdings and fields. Omitted precise localities.",
        ),
        "occurrences": rows,
    }


def write_australian_fossils(cache: Path, public: Path) -> int:  # pragma: no cover - live museum
    """Publish the illustrated subset separately so browsing it never requires the full index."""
    pictures = public / "pictures" / "museums-victoria"
    data = public / "data" / "australian-fossils"
    for folder in (cache / "photos", pictures, data):
        folder.mkdir(parents=True, exist_ok=True)
    illustrated: list[Row] = []
    images: dict[int, Row] = {}

    def selected() -> Iterable[Row]:
        for row in records(cache):
            if terms(row) in {BY, ZERO} and (media := photos(row)):
                illustrated.append(row)
                images.update((_number(image, "media"), image) for image in media)
            yield row

    today = dt.datetime.now(dt.UTC).date().isoformat()
    complete = catalogue(selected(), today)
    for media in images.values():
        write_photo(media, cache, pictures)
    for name, content in (
        ("illustrated", catalogue(illustrated, today)),
        ("catalogue", complete),
        ("atlas", atlas(cache, today)),
    ):
        text = json.dumps(content, ensure_ascii=False, separators=(",", ":"))
        _ = (data / f"{name}.json").write_text(text + "\n")
    return len(images)
