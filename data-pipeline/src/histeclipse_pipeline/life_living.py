"""Where an animal's living kinds are recorded today: GBIF's occurrences, counted in cells.

A story's fossils end in the last few million years, at a handful of sites. Where its kinds
live now is known far better: the Global Biodiversity Information Facility (GBIF,
https://www.gbif.org) gathers the records of museums, surveys and people who watch, billions
of them. For each living genus of a group's story this counts its records in each cell of a
grid over the world, and keeps the cells with enough to trust. So a story can end on where the
animal is found today, fine enough to see how far across a continent it has spread.

The records come from GBIF's monthly snapshot: every occurrence it holds, as Parquet files on
AWS, open to anyone and cited by a DOI of its own (`citation.txt` beside the files). It is too
large to read from a home connection (272 GB; the columns needed are about 53 GB), so it is
read in two steps:

1. `aggregate` runs where the data is near, in a GitHub Actions job (`gbif-aggregates.yml`):
   DuckDB reads only the columns it needs and writes the records counted by class, genus and
   cell, a few megabytes, with the snapshot's citation;
2. `write_life_living` runs anywhere, on that small table: each story genus is found by its
   name in its class, or by the name GBIF accepts for it (`species/match`), and each group's
   file is written.

The same job does both each month, when GBIF's newest snapshot is newer than the one served:
it pushes the files to a branch and opens an issue with a link to the pull request, for a
person to open and look at (`.github/scripts/gbif_refresh.py`).

What it is and is not:

- records, not ranges: a cell is marked where the genus was recorded, native there or brought
  by people (the house sparrow's cells are the world's), and far more is recorded where more
  people look;
- records of any year, of sightings, specimens and samples: fossils and animals kept alive in
  collections are left out (`BASIS`);
- records under all three of GBIF's licences, CC0 1.0, CC BY 4.0 and CC BY-NC 4.0: about a
  tenth of the birds' records and nearly half the reptiles' are under CC BY-NC, so the counts
  are for non-commercial use.
"""

import datetime as dt
import json
import re
import time
import urllib.parse
import urllib.request
from typing import TYPE_CHECKING, TypedDict, cast

from histeclipse_pipeline.header import header
from histeclipse_pipeline.pictures import USER_AGENT

if TYPE_CHECKING:
    from collections.abc import Callable
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

GBIF = "https://api.gbif.org"
SOURCE = "https://www.gbif.org"
#: GBIF's snapshot on AWS: the bucket, its region, and its address on the web.
BUCKET = "gbif-open-data-us-east-1"
REGION = "us-east-1"
SNAPSHOTS = "https://gbif-open-data-us-east-1.s3.us-east-1.amazonaws.com"
#: Where a DOI resolves.
DOI = "https://doi.org/"
#: The story groups with living kinds, each with the classes GBIF holds them in (the class
#: an older name is looked up in is the first).
GROUPS: dict[str, tuple[str, ...]] = {
    "birds": ("Aves",),
    "mammals": ("Mammalia",),
    "reptiles": ("Reptilia",),
    "amphibians": ("Amphibia",),
    "sharks": ("Elasmobranchii", "Holocephali"),
    "fishes": ("Teleostei", "Chondrostei", "Holostei", "Cladistii"),
}
#: The records counted: seen, heard, collected or sampled; not fossils, not animals kept alive.
BASIS = (
    "HUMAN_OBSERVATION",
    "OBSERVATION",
    "MACHINE_OBSERVATION",
    "PRESERVED_SPECIMEN",
    "MATERIAL_SAMPLE",
    "OCCURRENCE",
)
#: The grid, in plain latitude and longitude: cells of 1.40625°, 256 round and 128 from pole to
#: pole.
CELL_DEGREES = 1.40625
COLUMNS = 256
ROWS = 128
#: A cell with fewer records of a genus than this is left out: a stray bird, a zoo's escape or
#: a place written down wrong.
ENOUGH = 3
#: What the snapshot's citation says, read for its date and DOI.
CITATION = re.compile(
    r"GBIF\.org \((?P<date>[^)]+)\) GBIF Occurrence Download " + re.escape(DOI) + r"(?P<doi>\S+)"
)

type Fetch = Callable[[str], bytes]
type Row = tuple[str, str, int, int, int]


class Snapshot(TypedDict):
    """A snapshot as a file cites it: its folder, its DOI, its date and the records counted."""

    key: str
    doi: str
    records: int
    created: str


def _quoted(values: tuple[str, ...]) -> str:
    return ", ".join(f"'{value}'" for value in values)


def query(files: str, classes: tuple[str, ...]) -> str:
    """Write the SQL that counts the classes' records by class, genus and cell, in DuckDB.

    `files` is the snapshot's Parquet, as a path or pattern DuckDB reads; the cell is reckoned
    from the record's place, its row from the North Pole and its column from 180° W.
    """
    row = f"CAST(FLOOR((90 - decimallatitude) / {CELL_DEGREES}) AS INTEGER)"
    column = f"CAST(FLOOR((decimallongitude + 180) / {CELL_DEGREES}) AS INTEGER)"
    # Every value is a constant here: nothing a reader typed reaches the SQL.
    return (
        f"SELECT class, genus, {row} AS r, {column} AS c, COUNT(*) AS n "  # noqa: S608
        f"FROM read_parquet('{files}') "
        f"WHERE class IN ({_quoted(classes)}) AND genus IS NOT NULL "
        "AND decimallatitude IS NOT NULL AND decimallongitude IS NOT NULL "
        f"AND basisofrecord IN ({_quoted(BASIS)}) "
        "GROUP BY ALL"
    )


def snapshot_of(citation: str, folder: str, records: int) -> Snapshot:
    """Read a snapshot's citation for its DOI and date.

    Raises `ValueError` if the citation is not in the form GBIF writes.
    """
    found = CITATION.search(citation)
    if found is None:
        msg = f"not a GBIF citation: {citation!r}"
        raise ValueError(msg)
    created = dt.datetime.strptime(found["date"], "%d %B %Y").replace(tzinfo=dt.UTC)
    return {
        "key": folder,
        "doi": found["doi"].rstrip("."),
        "records": records,
        "created": created.date().isoformat(),
    }


def accepted_name(name: str, in_class: str, fetch: Fetch) -> str | None:
    """Ask GBIF the genus name it accepts for one it holds under another (an older name).

    Only an exact match of a genus of the class is taken: Gallus is also a crab's.
    """
    asked = urllib.parse.urlencode({"name": name, "rank": "GENUS", "class": in_class})
    answer = cast("dict[str, object]", json.loads(fetch(f"{GBIF}/v1/species/match?{asked}")))
    if answer.get("matchType") != "EXACT" or answer.get("rank") != "GENUS":
        return None
    if answer.get("class") != in_class:
        return None
    genus = answer.get("genus")
    return genus if isinstance(genus, str) and genus != name else None


def counts_by_genus(rows: list[Row]) -> dict[str, dict[str, dict[int, int]]]:
    """Gather the counted rows (class, genus, row, column, records) by class, genus and cell.

    A place on the grid's edges (180° E, or the South Pole) falls in the cell beyond: the
    column wraps round, and a row past the last is left out.
    """
    found: dict[str, dict[str, dict[int, int]]] = {}
    for in_class, genus, row, column, count in rows:
        if not 0 <= row < ROWS:
            continue
        cell = row * COLUMNS + column % COLUMNS
        by_cell = found.setdefault(in_class, {}).setdefault(genus, {})
        by_cell[cell] = by_cell.get(cell, 0) + count
    return found


def cells_of(by_cell: dict[int, int]) -> list[int]:
    """Give a genus's cells with records enough, rising."""
    return sorted(cell for cell, total in by_cell.items() if total >= ENOUGH)


def genus_cells(
    names: list[str],
    classes: tuple[str, ...],
    counted: dict[str, dict[str, dict[int, int]]],
    accepted: Callable[[str], str | None],
) -> dict[str, list[int]]:
    """Each story genus's cells: by its own name in the group's classes, else by GBIF's name.

    `accepted` gives the name GBIF accepts for a name it does not count under; it is asked
    only of names not found as they are.
    """

    def found(name: str) -> dict[int, int]:
        merged: dict[int, int] = {}
        for in_class in classes:
            for cell, total in counted.get(in_class, {}).get(name, {}).items():
                merged[cell] = merged.get(cell, 0) + total
        return merged

    out: dict[str, list[int]] = {}
    for name in names:
        by_cell = found(name)
        if not by_cell:
            other = accepted(name)
            by_cell = found(other) if other is not None else {}
        out[name] = cells_of(by_cell)
    return out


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


def citation(snapshot: Snapshot) -> str:
    """Cite the snapshot as GBIF asks: GBIF.org, its date, and its DOI."""
    return f"GBIF.org ({snapshot['created']}) GBIF Occurrence Download {DOI}{snapshot['doi']}"


def living_file(
    group: str, genera: dict[int, list[int]], snapshot: Snapshot, accessed: str
) -> dict[str, Json]:
    """Build a group's file: each genus's cells, by its number in the group's stories."""
    order = sorted(number for number, found in genera.items() if found)
    return {
        **header(
            version=1,
            sources=["gbif"],
            credit=(
                f"{citation(snapshot)}: occurrence records gathered by GBIF.org, the Global "
                "Biodiversity Information Facility, from its publishers' datasets"
            ),
            licence=(
                "CC BY-NC 4.0: counts of records under CC0 1.0, CC BY 4.0 and CC BY-NC 4.0 "
                "together, as each dataset states; not for commercial use"
            ),
            accessed=accessed,
            changes=(
                f"Derived, not copied: GBIF's monthly snapshot counted by genus and cell of "
                f"{CELL_DEGREES}°; kept, for each living genus, the cells with {ENOUGH} records "
                "or more. Records of fossils and of animals kept alive in collections not counted"
            ),
        ),
        "source": SOURCE,
        "id": group,
        "download": cast("Json", dict(snapshot)),
        "columns": COLUMNS,
        "rows": ROWS,
        "enough": ENOUGH,
        "pbdb": cast("list[Json]", order),
        # Each genus's cells as runs: cells to pass over, then cells in a row, and so on.
        "runs": [cast("list[Json]", runs(genera[number])) for number in order],
    }


def living_genera(story: dict[str, list[object]]) -> list[tuple[str, int]]:
    """Give a story file's living genera with finds: each one's name and number."""
    names = cast("list[str]", story["names"])
    numbers = cast("list[int]", story["pbdb"])
    living = cast("list[int]", story["living"])
    sites = cast("list[list[float]]", story["sites"])
    return [(names[at], numbers[at]) for at in range(len(names)) if living[at] and sites[at]]


def _fetch(url: str) -> bytes:  # pragma: no cover - needs network access
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})  # noqa: S310
    with urllib.request.urlopen(request, timeout=120) as response:  # noqa: S310  # pyright: ignore[reportAny]
        body = cast("bytes", response.read())  # pyright: ignore[reportAny]
    time.sleep(0.15)  # Gently: a shared service.
    return body


def latest_snapshot(listing: str) -> str:
    """Give the newest month of the snapshot's folders, from the bucket's listing (S3 XML).

    Raises `ValueError` if the listing names none.
    """
    months: list[str] = re.findall(r"<Prefix>occurrence/(\d{4}-\d{2}-\d{2})/</Prefix>", listing)
    if not months:
        msg = "the bucket lists no snapshot"
        raise ValueError(msg)
    return max(months)


def listing_url() -> str:
    """Give the address that lists the snapshot's monthly folders."""
    return f"{SNAPSHOTS}/?list-type=2&prefix=occurrence/&delimiter=/"


def aggregate(out: Path, snapshot: str = "", files: str = "*") -> int:  # pragma: no cover
    """Count the snapshot's records by class, genus and cell; write them and the citation.

    Run where the snapshot is near (it reads tens of gigabytes). `snapshot` is a month's folder
    (`2026-11-01`), the newest if empty; `files` narrows the files read, to try it.
    """
    import duckdb  # noqa: PLC0415 - only where the snapshot is read

    out.mkdir(parents=True, exist_ok=True)
    month = snapshot or latest_snapshot(_fetch(listing_url()).decode())
    folder = f"occurrence/{month}"
    citation_text = _fetch(f"{SNAPSHOTS}/{folder}/citation.txt")
    _ = (out / "citation.txt").write_bytes(citation_text)
    # Counting six classes by genus and cell holds more than a runner's memory: DuckDB spills to
    # disk, which an in-memory connection does only when given a folder for it.
    spill = out.parent / f"{out.name}-spill"
    con = duckdb.connect()
    for setting in (
        "INSTALL httpfs",
        "LOAD httpfs",
        f"SET s3_region='{REGION}'",
        # Each reader holds buffers DuckDB cannot spill: 32 of them over all six groups at once
        # ran out of a runner's memory one time in three. One group a pass, with 16 readers,
        # keeps well within it, at the cost of reading the snapshot six times.
        "SET threads=16",
        "SET memory_limit='10GB'",
        f"SET temp_directory='{spill}'",
        "SET preserve_insertion_order=false",
    ):
        _ = con.execute(setting)
    parquet = f"s3://{BUCKET}/{folder}/occurrence.parquet/{files}"
    parts: list[Path] = []
    for group, classes in GROUPS.items():
        part = out.parent / f"{out.name}-{group}.parquet"
        _ = con.execute(f"COPY ({query(parquet, classes)}) TO '{part}' (FORMAT parquet)")
        parts.append(part)
        print(f"counted {group}", flush=True)  # noqa: T201
    table = out / "counts.parquet"
    listed = ", ".join(f"'{part}'" for part in parts)
    # The parts are the ones just written: their paths are the pipeline's own.
    joined = f"SELECT * FROM read_parquet([{listed}])"  # noqa: S608
    _ = con.execute(f"COPY ({joined}) TO '{table}' (FORMAT parquet, COMPRESSION zstd)")
    for part in parts:
        part.unlink()
    # The table is the one just written: its path is the pipeline's own.
    rows = cast(
        "tuple[int, int | None] | None",
        con.execute(f"SELECT COUNT(*), SUM(n) FROM '{table}'").fetchone(),  # noqa: S608
    )
    records = int(rows[1] or 0) if rows else 0
    _ = (out / "snapshot.json").write_text(json.dumps({"folder": folder, "records": records}))
    return int(rows[0]) if rows else 0


def write_life_living(  # pragma: no cover - reads the aggregate and asks GBIF for old names
    aggregated: Path, stories: Path, cache: Path, out: Path
) -> int:
    """Write each group's file from the snapshot's counts; count the genera with cells."""
    import duckdb  # noqa: PLC0415 - reads the counts' Parquet

    table = aggregated / "counts.parquet"
    rows = cast(
        "list[Row]",
        duckdb.connect().execute(f"SELECT class, genus, r, c, n FROM '{table}'").fetchall(),  # noqa: S608
    )
    counted = counts_by_genus(rows)
    kept = cast("dict[str, object]", json.loads((aggregated / "snapshot.json").read_text()))
    snapshot = snapshot_of(
        (aggregated / "citation.txt").read_text(),
        str(kept["folder"]),
        int(cast("int", kept["records"])),
    )
    cache.mkdir(parents=True, exist_ok=True)
    names_path = cache / "accepted-names.json"
    names = (
        cast("dict[str, str | None]", json.loads(names_path.read_text()))
        if names_path.exists()
        else {}
    )
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    total = 0
    for group, classes in GROUPS.items():

        def accepted(name: str, in_class: str = classes[0]) -> str | None:
            key = f"{in_class}:{name}"
            if key not in names:
                names[key] = accepted_name(name, in_class, _fetch)
                _ = names_path.write_text(json.dumps(names, indent=1, sort_keys=True))
            return names[key]

        story = cast("dict[str, list[object]]", json.loads((stories / f"{group}.json").read_text()))
        genera = living_genera(story)
        cells = genus_cells([name for name, _ in genera], classes, counted, accepted)
        by_number = {number: cells[name] for name, number in genera}
        built = living_file(group, by_number, snapshot, accessed)
        _ = (out / f"living-{group}.json").write_text(
            json.dumps(built, separators=(",", ":")) + "\n"
        )
        found = sum(1 for each in by_number.values() if each)
        total += found
        print(f"living {group}: {found} of {len(genera)} living genera with cells", flush=True)  # noqa: T201
    return total
