"""Where an animal's living kinds are recorded today: GBIF's occurrences, counted in cells.

A story's fossils end in the last few million years, at a handful of sites. Where its kinds
live now is known far better: the Global Biodiversity Information Facility (GBIF,
https://www.gbif.org) gathers the records of museums, surveys and people who watch, billions
of them. For each living genus of a group's story this counts its records in each cell of a
grid over the world, and keeps the cells with enough to trust. So a story can end on where the
animal is found today, fine enough to see how far across a continent it has spread.

The counting is done by GBIF, in one SQL download a group (`query`): it groups the records by
genus and cell, and the download gets a DOI of its own, which names every dataset counted.
That DOI is how GBIF asks to be cited, and the file carries it. A download is made under a
GBIF user: the pipeline reads the user's name and password from the macOS Keychain
(`security add-generic-password -s gbif-api -a <user> -w`), never from the repository.

What it is and is not:

- records, not ranges: a cell is marked where the genus was recorded, native there or brought
  by people (the house sparrow's cells are the world's), and far more is recorded where more
  people look;
- records of any year, of sightings, specimens and samples, with coordinates GBIF found no
  fault with: fossils and animals kept alive in collections are left out (`BASIS`);
- only records under CC0 1.0 or CC BY 4.0 (`LICENCES`): those under CC BY-NC are not counted,
  so the file may be used as freely as CC BY allows.

Each genus is asked for by name in its class (`species/match`), and only a name GBIF holds
exactly, as a genus of that class, is taken: its accepted name's key if GBIF holds it as a
synonym. The keys, and a download's key once asked for, are kept in a cache folder, so a run
that stops goes on from there rather than asking again.
"""

import base64
import csv
import datetime as dt
import io
import json
import time
import urllib.parse
import urllib.request
import zipfile
from math import floor
from typing import TYPE_CHECKING, TypedDict, cast

from histeclipse_pipeline.header import header
from histeclipse_pipeline.pictures import USER_AGENT

if TYPE_CHECKING:
    from collections.abc import Callable
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

GBIF = "https://api.gbif.org"
SOURCE = "https://www.gbif.org"
#: The groups asked for, each with the class GBIF holds its genera in, and that class's key.
GROUPS: dict[str, tuple[str, int]] = {"birds": ("Aves", 212)}
#: The records counted: seen, heard, collected or sampled; not fossils, not animals kept alive.
BASIS = (
    "HUMAN_OBSERVATION",
    "OBSERVATION",
    "MACHINE_OBSERVATION",
    "PRESERVED_SPECIMEN",
    "MATERIAL_SAMPLE",
    "OCCURRENCE",
)
#: The licences of the records counted: those that let the counts be used freely, with credit.
LICENCES = ("CC0_1_0", "CC_BY_4_0")
#: The grid, in plain latitude and longitude: cells of 1.40625°, 256 round and 128 from pole to
#: pole, the cells the maps service drew before (a tile of 4096 units, 32 to a cell).
CELL_DEGREES = 1.40625
COLUMNS = 256
ROWS = 128
#: A cell with fewer records of a genus than this is left out: a stray bird, a zoo's escape or
#: a place written down wrong.
ENOUGH = 3
#: How long to wait between asking whether a download is ready, and how long in all (s).
POLL_SECONDS = 60
WAIT_SECONDS = 12 * 3600
#: The states a download ends in other than ready.
FAILED = frozenset({"FAILED", "KILLED", "CANCELLED", "FILE_ERASED"})

type Fetch = Callable[[str], bytes]


class Match(TypedDict, total=False):
    """What `species/match` answers, as far as it is read."""

    usageKey: int
    acceptedUsageKey: int
    rank: str
    matchType: str
    status: str
    #: The class GBIF holds it in.
    class_: str


class Download(TypedDict):
    """A download GBIF has made: its key, its DOI, and how many records it read."""

    key: str
    doi: str
    records: int
    created: str


def key_of(match: Match, in_class: str) -> int | None:
    """Give the key to ask records by, if GBIF holds the name exactly, as a genus of the class.

    Many a genus's name is another's too (Gallus is also a crab's, Arenaria a plant's): GBIF
    is asked for the name in its class, and an answer of another class is not taken.
    """
    if match.get("matchType") != "EXACT" or match.get("rank") != "GENUS":
        return None
    if match.get("class_") != in_class:
        return None
    return match.get("acceptedUsageKey") or match.get("usageKey")


def match_url(name: str, in_class: str) -> str:
    """Give the address that asks GBIF for a genus by name, in its class."""
    # Not "strict": strictly, GBIF answers nothing for a name shared with a plant or a crab.
    query = urllib.parse.urlencode({"name": name, "rank": "GENUS", "class": in_class})
    return f"{GBIF}/v1/species/match?{query}"


def genus_key(name: str, in_class: str, fetch: Fetch) -> int | None:
    """Ask GBIF for a genus's key by its name, in its class; None if GBIF does not hold it."""
    answer = cast("dict[str, object]", json.loads(fetch(match_url(name, in_class))))
    return key_of(
        cast("Match", cast("object", {**answer, "class_": answer.get("class")})), in_class
    )


def _quoted(values: tuple[str, ...]) -> str:
    return ", ".join(f"'{value}'" for value in values)


def query(class_key: int, keys: list[int]) -> str:
    """Write the SQL that has GBIF count a group's records by genus and cell.

    The keys are of GBIF's backbone taxonomy, which `species/match` answers in; the cell is
    reckoned from the record's place, its row from the North Pole and its column from 180° W.
    """
    row = f"FLOOR((90 - decimallatitude) / {CELL_DEGREES})"
    column = f"FLOOR((decimallongitude + 180) / {CELL_DEGREES})"
    genus = "occurrence.gbif_classification.genuskey"
    listed = ", ".join(f"'{key}'" for key in sorted(set(keys)))
    # Every value is a whole number or a constant here: nothing a reader typed reaches the SQL.
    return (
        f"SELECT {genus}, {row} AS r, {column} AS c, COUNT(*) AS n FROM occurrence "  # noqa: S608
        f"WHERE occurrence.gbif_classification.classkey = '{class_key}' "
        f"AND {genus} IN ({listed}) "
        "AND hascoordinate = TRUE AND hasgeospatialissues = FALSE "
        f"AND license IN ({_quoted(LICENCES)}) "
        f"AND basisofrecord IN ({_quoted(BASIS)}) "
        f"GROUP BY {genus}, {row}, {column}"
    )


def request_body(sql: str) -> bytes:
    """Give what is sent to ask for an SQL download: no email, as the pipeline asks itself."""
    return json.dumps({"sendNotification": False, "format": "SQL_TSV_ZIP", "sql": sql}).encode()


def authorisation(user: str, password: str) -> str:
    """Give the header that signs a request as a GBIF user."""
    return "Basic " + base64.b64encode(f"{user}:{password}".encode()).decode()


def ready(status: dict[str, object]) -> Download | None:
    """Read a download's status: the download once it has succeeded, None while it is made.

    Raises `RuntimeError` if it ended any other way.
    """
    state = str(status.get("status", ""))
    if state in FAILED:
        msg = f"GBIF download {status.get('key')} ended {state}"
        raise RuntimeError(msg)
    if state != "SUCCEEDED":
        return None
    return {
        "key": str(status["key"]),
        "doi": str(status["doi"]),
        "records": int(cast("int", status.get("totalRecords", 0))),
        "created": str(status.get("created", ""))[:10],
    }


def counted(table: bytes) -> dict[int, dict[int, int]]:
    """Read a download's table (a zip of one TSV): each genus key's records by cell."""
    with zipfile.ZipFile(io.BytesIO(table)) as archive:
        [name] = [each for each in archive.namelist() if not each.endswith("/")]
        text = archive.read(name).decode()
    rows = csv.reader(io.StringIO(text), delimiter="\t")
    _ = next(rows, None)
    found: dict[int, dict[int, int]] = {}
    for genus, row, column, count in rows:
        r, c = floor(float(row)), floor(float(column))
        if not genus or not (0 <= r < ROWS):
            continue
        cell = r * COLUMNS + c % COLUMNS
        by_cell = found.setdefault(int(genus), {})
        by_cell[cell] = by_cell.get(cell, 0) + int(count)
    return found


def cells_of(by_cell: dict[int, int]) -> list[int]:
    """Give a genus's cells with records enough, rising."""
    return sorted(cell for cell, total in by_cell.items() if total >= ENOUGH)


def runs(numbers: list[int]) -> list[int]:
    """Write rising cells as runs: cells to pass over, then cells in a row, and so on.

    A kind's cells lie mostly side by side, so `[3, 4, 5, 9]` is `[3, 3, 3, 1]`: pass over
    three, take three, pass over three, take one.
    """
    out: list[int] = []
    after = 0
    at = 0
    while at < len(numbers):
        end = at
        while end + 1 < len(numbers) and numbers[end + 1] == numbers[end] + 1:
            end += 1
        out += [numbers[at] - after, end - at + 1]
        after = numbers[end] + 1
        at = end + 1
    return out


def citation(download: Download) -> str:
    """Cite a download as GBIF asks: GBIF.org, the date it was made, and its DOI."""
    return f"GBIF.org ({download['created']}) GBIF Occurrence Download https://doi.org/{download['doi']}"


def living_file(
    group: str, genera: dict[int, list[int]], download: Download, accessed: str
) -> dict[str, Json]:
    """Build a group's file: each genus's cells, by its number in the group's stories."""
    order = sorted(number for number, found in genera.items() if found)
    return {
        **header(
            version=1,
            sources=["gbif"],
            credit=(
                f"{citation(download)}: occurrence records gathered by GBIF.org, the Global "
                "Biodiversity Information Facility, from its publishers' datasets"
            ),
            licence="CC BY 4.0: counts of records under CC0 1.0 and CC BY 4.0 only",
            accessed=accessed,
            changes=(
                f"Derived, not copied: GBIF counted the records by genus and cell of "
                f"{CELL_DEGREES}° in its download; kept, for each living genus, the cells with "
                f"{ENOUGH} records or more. Records under CC BY-NC, of fossils and of animals "
                "kept alive in collections were not counted"
            ),
        ),
        "source": SOURCE,
        "id": group,
        "download": cast("Json", dict(download)),
        "columns": COLUMNS,
        "rows": ROWS,
        "enough": ENOUGH,
        "pbdb": cast("list[Json]", order),
        # Each genus's cells as runs: cells to pass over, then cells in a row, and so on.
        "runs": [cast("list[Json]", runs(genera[number])) for number in order],
    }


def credentials() -> tuple[str, str]:  # pragma: no cover - reads the macOS Keychain
    """Read the GBIF user's name and password from the Keychain (service `gbif-api`)."""
    import subprocess  # noqa: PLC0415 - only when a download is asked for

    found = subprocess.run(
        ["/usr/bin/security", "find-generic-password", "-s", "gbif-api", "-g"],
        capture_output=True,
        text=True,
        check=False,
    )
    if found.returncode != 0:
        msg = (
            "no GBIF password in the Keychain: add it with "
            "`security add-generic-password -s gbif-api -a <user> -w`"
        )
        raise RuntimeError(msg)
    user = next(
        line.split("=", 1)[1].strip().strip('"')
        for line in found.stdout.splitlines()
        if line.strip().startswith('"acct"')
    )
    password = subprocess.run(
        ["/usr/bin/security", "find-generic-password", "-s", "gbif-api", "-w"],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()
    return user, password


def _open(request: urllib.request.Request) -> bytes:  # pragma: no cover - needs network access
    with urllib.request.urlopen(request, timeout=300) as response:  # noqa: S310  # pyright: ignore[reportAny]
        return cast("bytes", response.read())  # pyright: ignore[reportAny]


def _fetch(url: str) -> bytes:  # pragma: no cover - needs network access
    body = _open(urllib.request.Request(url, headers={"User-Agent": USER_AGENT}))  # noqa: S310
    time.sleep(0.15)  # Gently: a shared service.
    return body


def _keys(  # pragma: no cover - needs network access
    group: str, in_class: str, names: list[str], cache: Path
) -> dict[str, int | None]:
    """Each genus's GBIF key, asked once and kept in the cache."""
    path = cache / f"keys-{group}.json"
    kept = cast("dict[str, int | None]", json.loads(path.read_text())) if path.exists() else {}
    for done, name in enumerate(names):
        if name in kept:
            continue
        try:
            kept[name] = genus_key(name, in_class, _fetch)
        except (OSError, ValueError) as error:
            print(f"living {name}: {error}", flush=True)  # noqa: T201
            continue
        if done % 50 == 0:
            _ = path.write_text(json.dumps(kept))
            print(f"living {group} keys {done}/{len(names)} {name}", flush=True)  # noqa: T201
    _ = path.write_text(json.dumps(kept))
    return kept


def _download(group: str, sql: str, cache: Path) -> tuple[Download, bytes]:  # pragma: no cover
    """Ask GBIF for the download, or go on waiting for the one asked for; give it and its table."""
    path = cache / f"download-{group}.json"
    kept = cast("dict[str, str]", json.loads(path.read_text())) if path.exists() else {}
    if kept.get("sql") != sql:
        user, password = credentials()
        request = urllib.request.Request(  # noqa: S310
            f"{GBIF}/v1/occurrence/download/request",
            data=request_body(sql),
            headers={
                "User-Agent": USER_AGENT,
                "Content-Type": "application/json",
                "Authorization": authorisation(user, password),
            },
            method="POST",
        )
        kept = {"sql": sql, "key": _open(request).decode().strip()}
        _ = path.write_text(json.dumps(kept))
        print(f"living {group}: asked GBIF for download {kept['key']}", flush=True)  # noqa: T201
    waited = 0
    while True:
        status = cast(
            "dict[str, object]", json.loads(_fetch(f"{GBIF}/v1/occurrence/download/{kept['key']}"))
        )
        found = ready(status)
        if found is not None:
            break
        if waited >= WAIT_SECONDS:
            msg = f"GBIF download {kept['key']} not ready after {waited} s: run again to wait on"
            raise TimeoutError(msg)
        print(f"living {group}: download {kept['key']} {status.get('status')}", flush=True)  # noqa: T201
        time.sleep(POLL_SECONDS)
        waited += POLL_SECONDS
    table = _fetch(f"{GBIF}/v1/occurrence/download/request/{found['key']}.zip")
    return found, table


def fetch_life_living(  # pragma: no cover - needs network access
    stories: Path, cache: Path, out: Path
) -> int:
    """Have GBIF count each group's living genera and write its file; count the genera found."""
    cache.mkdir(parents=True, exist_ok=True)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    total = 0
    for group, (in_class, class_key) in GROUPS.items():
        story = cast("dict[str, list[object]]", json.loads((stories / f"{group}.json").read_text()))
        names = cast("list[str]", story["names"])
        numbers = cast("list[int]", story["pbdb"])
        living = cast("list[int]", story["living"])
        sites = cast("list[list[float]]", story["sites"])
        wanted = [at for at in range(len(names)) if living[at] and sites[at]]
        keys = _keys(group, in_class, [names[at] for at in wanted], cache)
        by_key = {key: numbers[at] for at in wanted if (key := keys.get(names[at])) is not None}
        download, table = _download(group, query(class_key, list(by_key)), cache)
        found = counted(table)
        genera = {number: cells_of(found.get(key, {})) for key, number in by_key.items()}
        built = living_file(group, genera, download, accessed)
        _ = (out / f"living-{group}.json").write_text(
            json.dumps(built, separators=(",", ":")) + "\n"
        )
        total += sum(1 for cells in genera.values() if cells)
        print(f"living {group}: {citation(download)}, {download['records']} records", flush=True)  # noqa: T201
    return total
