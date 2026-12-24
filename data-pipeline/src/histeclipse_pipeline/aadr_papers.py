"""Name the AADR's papers as a reader knows them (#2210): first author, year, journal.

The AADR gives each paper a key of its own (`RaghavanWillerslevScience2015`) and its DOI. The
first author, year and journal come from the DOI's Crossref record (open metadata).
"""

import html
import json
import time
import urllib.error
import urllib.parse
import urllib.request

RESOLVER = "https://doi.org/"
#: Crossref asks callers to go slowly; one it turns away is asked again after a wait.
PAUSE_SECONDS = 0.1
TRIES = 5
TOO_MANY = 429
NOT_FOUND = 404


def _first(value: object) -> object:
    return value[0] if isinstance(value, list) and value else None  # pyright: ignore[reportUnknownVariableType]


def _field(value: object, name: str) -> object:
    return value.get(name) if isinstance(value, dict) else None  # pyright: ignore[reportUnknownVariableType, reportUnknownMemberType]


def cite_of(record: object) -> str | None:
    """Give a Crossref record's first author, year and journal; None without the first two."""
    authors = _field(record, "author")
    family = _field(_first(authors), "family")
    year = _first(_first(_field(_field(record, "issued"), "date-parts")))
    if not isinstance(family, str) or not isinstance(year, int):
        return None
    several = isinstance(authors, list) and len(authors) > 1  # pyright: ignore[reportUnknownArgumentType]
    journal = _first(_field(record, "container-title"))
    # A preprint has no journal, but says where it is posted.
    posted = _field(_first(_field(record, "institution")), "name")
    where = next((each for each in (journal, posted) if isinstance(each, str) and each), None)
    who = f"{family}{' et al.' if several else ''} {year}"
    return who if where is None else f"{who}, {html.unescape(where)}"


def _record(api: str, doi: str) -> object:  # pragma: no cover - needs network access
    url = api + urllib.parse.quote(doi, safe="/")
    request = urllib.request.Request(url, headers={"User-Agent": "histeclipse-pipeline"})  # noqa: S310
    for attempt in range(TRIES):
        time.sleep(PAUSE_SECONDS)
        try:
            with urllib.request.urlopen(request, timeout=30) as response:  # noqa: S310  # pyright: ignore[reportAny]
                body: object = json.loads(response.read())  # pyright: ignore[reportAny]
                return _field(body, "message")
        except urllib.error.HTTPError as error:
            if error.code == NOT_FOUND:
                return None
            if error.code != TOO_MANY or attempt == TRIES - 1:
                raise
            time.sleep(float(1 << attempt))
    return None


def fetch_cites(
    api: str, dois: set[str]
) -> dict[str, str]:  # pragma: no cover - needs network access
    """Name each paper that has a DOI and a record in Crossref, whose works are at `api`."""
    cites = {
        doi: cite_of(_record(api, doi.removeprefix(RESOLVER)))
        for doi in sorted(dois)
        if doi.startswith(RESOLVER)
    }
    return {doi: cite for doi, cite in cites.items() if cite is not None}
