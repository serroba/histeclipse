"""Where each museum photo comes from: the specimen's page at its museum, and the museum's place.

The museums file (`life_museums`) links each photo to its record at GBIF. Many museums also
publish a page of their own for each specimen, and GBIF passes its address on, in the record's
`references` or as the record's own identifier (`occurrenceID`) where that is a web address. Each
museum is also an organisation at GBIF, with its city, country and home page. This step reads
those for the photos the file already has, and writes them into it: `source` on a photo whose
museum has a page for it, and `museums`, each holder's place and home page.

Nothing is fetched from the museums themselves: their addresses are as GBIF gives them, with
`http://` written as `https://`, and an address to a machine of the museum's own (`localhost`)
left out. One museum is the exception: the Natural History Museum, London, gives GBIF only the
bare identifier of each specimen, and publishes each specimen's page at
`https://data.nhm.ac.uk/object/<identifier>`, so for its collection dataset the page is said
from the identifier (#1773).
"""

import json
import re
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from typing import TYPE_CHECKING, cast

from histeclipse_pipeline.life_museums import GBIF, WORKERS

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.life_museums import Fetch
    from histeclipse_pipeline.sky import Json


def web_address(said: object) -> str | None:
    """Say an address GBIF passes on as https, if it is a web address on a public host."""
    if not isinstance(said, str):
        return None
    parts = urllib.parse.urlsplit(said.strip())
    host = parts.hostname or ""
    if parts.scheme not in {"http", "https"} or "." not in host or host.endswith(".local"):
        return None
    return parts._replace(scheme="https").geturl()


NHM_SPECIMENS = "7e380070-f762-11e1-a439-00145eb45e9a"
"""The Natural History Museum (London) collection specimens dataset at GBIF."""

_UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")


def source_of(record: dict[str, object]) -> str | None:
    """Find the specimen's own page at its museum, where GBIF's record gives one."""
    said = record.get("occurrenceID")
    found = web_address(record.get("references")) or web_address(said)
    if found or record.get("datasetKey") != NHM_SPECIMENS or not isinstance(said, str):
        return found
    return f"https://data.nhm.ac.uk/object/{said}" if _UUID.fullmatch(said) else None


def place_of(organisation: dict[str, object]) -> dict[str, Json]:
    """Read a museum's city, country (two-letter code) and home page, as far as GBIF knows."""
    city = organisation.get("city")
    country = organisation.get("country")
    pages = organisation.get("homepage")
    first = cast("list[object]", pages)[0] if isinstance(pages, list) and pages else None
    return {
        "city": city.strip() if isinstance(city, str) and city.strip() else None,
        "country": country if isinstance(country, str) and len(country) == 2 else None,  # noqa: PLR2004
        "homepage": web_address(first),
    }


def _key(specimen: dict[str, Json]) -> int:
    return int(str(specimen["record"]).rsplit("/", 1)[1])


def linked(museums: dict[str, Json], fetch: Fetch) -> dict[str, Json]:
    """Write each photo's source and each holder's place into the museums file."""
    names = cast("dict[str, list[dict[str, Json]]]", museums["names"])
    every = [each for kept in names.values() for each in kept]

    def occurrence(each: dict[str, Json]) -> dict[str, object]:
        return cast("dict[str, object]", fetch(f"{GBIF}/occurrence/{_key(each)}"))

    def organisation(name: str) -> dict[str, object]:
        return cast("dict[str, object]", fetch(f"{GBIF}/organization/{orgs[name]}"))

    with ThreadPoolExecutor(WORKERS) as pool:
        records = list(pool.map(occurrence, every))
    orgs: dict[str, str] = {}
    for each, record in zip(every, records, strict=True):
        org = record.get("publishingOrgKey")
        if isinstance(org, str):
            _ = orgs.setdefault(str(each["holder"]), org)
    holders = sorted(orgs)
    with ThreadPoolExecutor(WORKERS) as pool:
        places = list(pool.map(organisation, holders))
    sources = {id(each): source_of(record) for each, record in zip(every, records, strict=True)}
    return {
        **{key: value for key, value in museums.items() if key not in {"names", "museums"}},
        "museums": cast(
            "Json", {name: place_of(org) for name, org in zip(holders, places, strict=True)}
        ),
        "names": cast(
            "Json",
            {
                name: [
                    {**each, "source": source} if (source := sources[id(each)]) else each
                    for each in kept
                ]
                for name, kept in names.items()
            },
        ),
    }


def link_life_museums(path: Path, fetch: Fetch) -> int:  # pragma: no cover - needs network
    """Write the sources and places into the museums file; count the photos with a source."""
    museums = cast("dict[str, Json]", json.loads(path.read_text()))
    done = linked(museums, fetch)
    _ = path.write_text(json.dumps(done, separators=(",", ":"), ensure_ascii=False) + "\n")
    names = cast("dict[str, list[dict[str, Json]]]", done["names"])
    return sum(1 for kept in names.values() for each in kept if "source" in each)
