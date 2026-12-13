"""Photos of the fossils themselves, from the museums that hold them, for the animals' stories.

Museums publish their fossil specimens to GBIF (https://www.gbif.org), many with photos: the
Natural History Museum in London, the Smithsonian, Yale's Peabody Museum, Berkeley's Museum of
Paleontology and others. For each genus a story has, its GBIF name is matched (an animal, a
genus, the same name), and its fossil specimens with a still image are asked for. Up to `MOST`
are kept, from different holders where there are several, each with the holder (the
organisation that published it), its catalogue number, the species it is filed as, who took the
photo and under what licence. A photo is kept only when the photo itself carries an open
licence: one that only says "usage conditions apply", or forbids changes (a thumbnail is a
change), is left out.

Nothing is copied: each photo is shown through GBIF's own image cache, the address gbif.org's
pages show it by, and links to its record at GBIF. Answers are kept in a cache folder as they
come, so a run that stops goes on from where it was.
"""

import datetime as dt
import hashlib
import http.client
import itertools
import json
import threading
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from typing import TYPE_CHECKING, TextIO, cast

from histeclipse_pipeline.header import header
from histeclipse_pipeline.life_pictures import wanted
from histeclipse_pipeline.pictures import USER_AGENT

if TYPE_CHECKING:
    from collections.abc import Callable
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

GBIF = "https://api.gbif.org/v1"
#: The photo, at a card's width, from GBIF's cache of the holder's image.
PHOTO = GBIF + "/image/cache/{size}/occurrence/{key}/media/{md5}"
RECORD = "https://www.gbif.org/occurrence/{key}"
#: The most photos kept of a genus.
MOST = 3
#: How many specimens are read to choose from.
READ = 20
#: How many lookups run at once: some of GBIF's searches take a minute, so enough that the
#: rest go on meanwhile, and few enough for a shared service.
WORKERS = 10
#: The open licences a photo may carry, by their address without its scheme or a final slash.
LICENCES = {
    "creativecommons.org/publicdomain/zero/1.0": "CC0 1.0",
    "creativecommons.org/publicdomain/mark/1.0": "Public domain",
    "creativecommons.org/licenses/by/3.0": "CC BY 3.0",
    "creativecommons.org/licenses/by/4.0": "CC BY 4.0",
    "creativecommons.org/licenses/by-sa/3.0": "CC BY-SA 3.0",
    "creativecommons.org/licenses/by-sa/4.0": "CC BY-SA 4.0",
    "creativecommons.org/licenses/by-nc/3.0": "CC BY-NC 3.0",
    "creativecommons.org/licenses/by-nc/4.0": "CC BY-NC 4.0",
    "creativecommons.org/licenses/by-nc-sa/3.0": "CC BY-NC-SA 3.0",
    "creativecommons.org/licenses/by-nc-sa/4.0": "CC BY-NC-SA 4.0",
}

type Fetch = Callable[[str], object]


def licence_of(said: object) -> tuple[str, str] | None:
    """Read a photo's licence as GBIF gives it: its name and address, or None if not open."""
    if not isinstance(said, str):
        return None
    address = said.strip().lower().split("://", 1)[-1].removesuffix("legalcode").rstrip("/")
    name = LICENCES.get(address)
    return None if name is None else (name, f"https://{address}/")


def genus_key(name: str, fetch: Fetch) -> int | None:
    """GBIF's key for an animal genus of this very name, if it has one."""
    query = urllib.parse.urlencode(
        {"name": name, "rank": "GENUS", "kingdom": "Animalia", "strict": "true"}
    )
    match = cast("dict[str, object]", fetch(f"{GBIF}/species/match?{query}"))
    key = match.get("usageKey")
    same = match.get("canonicalName") == name and match.get("kingdom") == "Animalia"
    return key if match.get("rank") == "GENUS" and same and isinstance(key, int) else None


def _photo(record: dict[str, object]) -> tuple[str, dict[str, object], tuple[str, str]] | None:
    """Find a specimen's first still image with an open licence: its address and licence."""
    for media in cast("list[dict[str, object]]", record.get("media") or []):
        identifier = media.get("identifier")
        licence = licence_of(media.get("license"))
        if media.get("type") == "StillImage" and isinstance(identifier, str) and licence:
            return identifier, media, licence
    return None


def _species(record: dict[str, object], genus: str) -> str:
    species = record.get("species")
    return species if isinstance(species, str) and species.startswith(genus) else genus


def specimen(
    record: dict[str, object], genus: str, holder: Callable[[str], str | None]
) -> dict[str, Json] | None:
    """Say a specimen as the site shows it, if it has an open photo and a holder to name."""
    found = _photo(record)
    key = record.get("key")
    org = record.get("publishingOrgKey")
    held = holder(org) if isinstance(org, str) else None
    if found is None or not isinstance(key, int) or held is None:
        return None
    identifier, media, (licence, licence_url) = found
    md5 = hashlib.md5(identifier.encode(), usedforsecurity=False).hexdigest()
    by = media.get("creator") or media.get("rightsHolder") or held
    catalogue = record.get("catalogNumber")
    return {
        "photo": PHOTO.format(size="480x", key=key, md5=md5),
        "of": _species(record, genus),
        "holder": held,
        "catalogue": catalogue if isinstance(catalogue, str) and catalogue else None,
        "by": str(by),
        "licence": licence,
        "licenceUrl": licence_url,
        "record": RECORD.format(key=key),
    }


def specimens(
    name: str, fetch: Fetch, holder: Callable[[str], str | None]
) -> list[dict[str, Json]]:
    """Up to `MOST` photographed fossils of a genus, from as many holders as there are.

    The name is matched to GBIF's animal genus of that very name first: asked by name alone,
    GBIF misses many of a genus's records.
    """
    key = genus_key(name, fetch)
    if key is None:
        return []
    query = urllib.parse.urlencode(
        {
            "taxonKey": key,
            "basisOfRecord": "FOSSIL_SPECIMEN",
            "mediaType": "StillImage",
            "limit": READ,
        }
    )
    answer = cast("dict[str, object]", fetch(f"{GBIF}/occurrence/search?{query}"))
    shown = [
        each
        for record in cast("list[dict[str, object]]", answer.get("results") or [])
        if (each := specimen(record, name, holder)) is not None
    ]
    # One from each holder first, in the order GBIF gives them; then a second from each, and on.
    seen: dict[str, int] = {}
    rounds: list[int] = []
    for each in shown:
        holder_name = str(each["holder"])
        rounds.append(seen.get(holder_name, 0))
        seen[holder_name] = rounds[-1] + 1
    order = sorted(range(len(shown)), key=lambda at: rounds[at])
    return [shown[at] for at in order[:MOST]]


def _credited(specimen: dict[str, Json]) -> dict[str, Json]:
    """Write two photographers as "A and B": "A & B" reads as a study left uncited (#1643)."""
    return {**specimen, "by": str(specimen["by"]).replace(" & ", " and ")}


def museums_file(found: dict[str, list[dict[str, Json]]], made: str) -> dict[str, Json]:
    """Build the site's file: each genus's photographed fossils, where it has any."""
    return {
        **header(
            version=1,
            sources=["gbif"],
            credit=(
                "Fossil specimens and their photos as the museums that hold them publish them "
                "to GBIF (gbif.org); each photo by its author under its licence"
            ),
            licence=(
                "Each photo under its own licence, stated with it: CC0, CC BY, CC BY-SA, or "
                "for non-commercial use (CC BY-NC, CC BY-NC-SA)"
            ),
            accessed=made,
            changes=(
                "Nothing is copied: each photo is shown through GBIF's image cache, with its "
                "holder, catalogue number, author, licence and record; only photos with an "
                "open licence that allows a thumbnail are kept"
            ),
        ),
        "names": cast(
            "Json",
            {
                name: [_credited(each) for each in kept]
                for name, kept in sorted(found.items())
                if kept
            },
        ),
    }


_connections = threading.local()


def _connection(*, fresh: bool = False) -> http.client.HTTPSConnection:  # pragma: no cover
    """Give the worker its connection to GBIF, kept open between requests."""
    held = cast("http.client.HTTPSConnection | None", getattr(_connections, "gbif", None))
    if held is None or fresh:
        if held is not None:
            held.close()
        held = http.client.HTTPSConnection(urllib.parse.urlsplit(GBIF).netloc, timeout=20)
        _connections.gbif = held
    return held


def _fetch(url: str) -> object:  # pragma: no cover - needs network access
    """Ask GBIF over this worker's open connection.

    A connection is kept open between requests: here, a new one now and then is never answered,
    and a run that opened one for each request spent most of its time waiting on those.
    """
    path = urllib.parse.urlsplit(url)._replace(scheme="", netloc="").geturl()
    for attempt in range(3):
        try:
            connection = _connection(fresh=attempt > 0)
            connection.request("GET", path, headers={"User-Agent": USER_AGENT})
            response = connection.getresponse()
            body = response.read()
        except OSError, http.client.HTTPException:
            time.sleep(1 + attempt)
            continue
        if response.status == 404:  # noqa: PLR2004
            return {}
        if response.status == 429 or response.status >= 500:  # noqa: PLR2004
            time.sleep(5 * (attempt + 1))
            continue
        if response.status >= 400:  # noqa: PLR2004
            message = f"{url}: HTTP {response.status}"
            raise ValueError(message)
        time.sleep(0.05)
        return cast("object", json.loads(body))
    raise TimeoutError(url)


def _kept(path: Path) -> dict[str, list[dict[str, Json]]]:
    if not path.exists():
        return {}
    rows = (
        cast("dict[str, Json]", json.loads(line))
        for line in path.read_text().splitlines()
        if line.strip()
    )
    return {str(row["name"]): cast("list[dict[str, Json]]", row["found"]) for row in rows}


def _holders(fetch: Fetch, cache: Path) -> Callable[[str], str | None]:  # pragma: no cover
    """Name an organisation by its GBIF key, asking once and keeping the answer."""
    path = cache / "holders.json"
    known = cast("dict[str, str | None]", json.loads(path.read_text()) if path.exists() else {})
    lock = threading.Lock()

    def holder(key: str) -> str | None:
        with lock:
            if key in known:
                return known[key]
        title = cast("dict[str, object]", fetch(f"{GBIF}/organization/{key}")).get("title")
        with lock:
            known[key] = title if isinstance(title, str) and title else None
            _ = path.write_text(json.dumps(known, ensure_ascii=False, indent=1))
            return known[key]

    return holder


def fetch_life_museums(stories: Path, cache: Path) -> int:  # pragma: no cover - network
    """Look up every genus the stories have that is not yet in the cache."""
    cache.mkdir(parents=True, exist_ok=True)
    path = cache / "specimens.jsonl"
    kept = _kept(path)
    names = [name for name, genus in wanted(stories, set(), every_kind=True) if genus]
    todo = [name for name in names if name not in kept]
    holder = _holders(_fetch, cache)
    lock = threading.Lock()
    done = 0

    def look(name: str, out: TextIO) -> None:
        nonlocal done
        try:
            found = specimens(name, _fetch, holder)
        except (OSError, ValueError, KeyError) as error:
            print(f"museums {name}: {error}", flush=True)  # noqa: T201
            return
        with lock:
            _ = out.write(json.dumps({"name": name, "found": found}, ensure_ascii=False) + "\n")
            out.flush()
            done += 1
            if done % 100 == 0:
                print(f"museums {done}/{len(todo)} {name}", flush=True)  # noqa: T201

    with path.open("a") as out, ThreadPoolExecutor(WORKERS) as pool:
        _ = list(pool.map(look, todo, itertools.repeat(out)))
    return len(names)


def write_life_museums(cache: Path, out: Path) -> int:
    """Write the site's file from what the cache holds; count the genera with a photo."""
    found = _kept(cache / "specimens.jsonl")
    made = dt.datetime.now(tz=dt.UTC).date().isoformat()
    _ = out.write_text(
        json.dumps(museums_file(found, made), separators=(",", ":"), ensure_ascii=False) + "\n"
    )
    return sum(1 for kept in found.values() if kept)
