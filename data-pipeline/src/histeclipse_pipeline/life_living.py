"""Where an animal's living kinds are recorded today: GBIF's occurrences, counted in cells.

A story's fossils end in the last few million years, at a handful of sites. Where its kinds
live now is known far better: the Global Biodiversity Information Facility (GBIF,
https://www.gbif.org) gathers the records of museums, surveys and people who watch, hundreds
of millions of them. For each living genus of a group's story this asks GBIF's maps service
how many records fall in each cell of a grid over the world, and keeps the cells with enough
to trust. So a story can end on where the animal is found today, fine enough to see how far
across a continent it has spread.

What it is and is not:

- records, not ranges: a cell is marked where the genus was recorded, native there or brought
  by people (the house sparrow's cells are the world's), and far more is recorded where more
  people look;
- records of any year GBIF has, of sightings, specimens and samples: fossils and animals kept
  alive in collections are left out (`BASIS`);
- under several licences. Each dataset GBIF serves states its own: CC0, CC BY or CC BY-NC.
  The maps service counts them together and takes no filter by licence, so these cells count
  records under all three, and the file says so: it is not for commercial use.

Each genus is asked for by name in its class (`species/match`), and only a name GBIF holds
exactly, as a genus, is taken: its accepted name's key if GBIF holds it as a synonym. The
answers are kept in a cache folder as they come, so a run that stops goes on from there.
"""

import datetime as dt
import json
import time
import urllib.parse
import urllib.request
from typing import TYPE_CHECKING, TypedDict, cast

from histeclipse_pipeline.header import header
from histeclipse_pipeline.pictures import USER_AGENT

if TYPE_CHECKING:
    from collections.abc import Callable, Iterator
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

GBIF = "https://api.gbif.org"
SOURCE = "https://www.gbif.org"
#: The groups asked for, each with the class GBIF holds its genera in.
GROUPS: dict[str, str] = {"birds": "Aves"}
#: The records counted: seen, heard, collected or sampled; not fossils, not animals kept alive.
BASIS = (
    "HUMAN_OBSERVATION",
    "OBSERVATION",
    "MACHINE_OBSERVATION",
    "PRESERVED_SPECIMEN",
    "MATERIAL_SAMPLE",
    "OCCURRENCE",
)
#: A tile of the maps service is this many units across, and the world, in plain latitude and
#: longitude (EPSG:4326), is two of them side by side at zoom 0, each 180° wide and high.
EXTENT = 4096
TILES = 2
#: The side of a cell in a tile's units: 180° times 32 / 4096, about 1.4°.
SQUARE = 32
COLUMNS = TILES * EXTENT // SQUARE
ROWS = EXTENT // SQUARE
#: A cell with fewer records of a genus than this is left out: a stray bird, a zoo's escape or
#: a place written down wrong.
ENOUGH = 3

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


def _varint(data: bytes, at: int) -> tuple[int, int]:
    value = shift = 0
    while True:
        byte = data[at]
        at += 1
        value |= (byte & 0x7F) << shift
        shift += 7
        if byte < 0x80:  # noqa: PLR2004 - the bit that says another byte follows
            return value, at


def _fields(data: bytes) -> Iterator[tuple[int, int | bytes]]:
    """Read a protocol-buffers message's fields: each one's number and its value."""
    at = 0
    while at < len(data):
        key, at = _varint(data, at)
        number, wire = key >> 3, key & 7
        if wire == 0:
            value, at = _varint(data, at)
            yield number, value
        elif wire == 2:  # noqa: PLR2004 - a length, then that many bytes
            length, at = _varint(data, at)
            yield number, data[at : at + length]
            at += length
        elif wire in {1, 5}:
            length = 8 if wire == 1 else 4
            yield number, data[at : at + length]
            at += length
        else:
            msg = f"a field of wire type {wire} is not read"
            raise ValueError(msg)


def _packed(data: bytes) -> list[int]:
    values: list[int] = []
    at = 0
    while at < len(data):
        value, at = _varint(data, at)
        values.append(value)
    return values


def _zigzag(value: int) -> int:
    return (value >> 1) ^ -(value & 1)


def _value(data: bytes) -> int | str | None:
    """Read a vector tile's value: a count is one of its whole-number kinds, a name a string."""
    for number, value in _fields(data):
        if isinstance(value, int):
            return _zigzag(value) if number == 6 else value  # noqa: PLR2004 - a signed int
        if number == 1:
            return value.decode()
    return None


def _square(
    feature: bytes, keys: list[str], values: list[int | str | None]
) -> tuple[int, int, int] | None:
    """Read one square of a layer: its first point, its top left corner, and its count."""
    tags: list[int] = []
    geometry: list[int] = []
    for field, value in _fields(feature):
        if isinstance(value, bytes) and field == 2:  # noqa: PLR2004 - its tags
            tags = _packed(value)
        elif isinstance(value, bytes) and field == 4:  # noqa: PLR2004 - its geometry
            geometry = _packed(value)
    named = {keys[tags[at]]: values[tags[at + 1]] for at in range(0, len(tags) - 1, 2)}
    total = named.get("total")
    if not isinstance(total, int) or len(geometry) < 3:  # noqa: PLR2004 - a first point
        return None
    return (_zigzag(geometry[1]), _zigzag(geometry[2]), total)


def squares(tile: bytes) -> list[tuple[int, int, int]]:
    """Read a vector tile's squares: each one's corner (x, y, in the tile's units) and count.

    The maps service draws each cell as a square with its count as `total`; a square's first
    point is its top left corner.
    """
    found: list[tuple[int, int, int]] = []
    for number, layer in _fields(tile):
        if number != 3 or not isinstance(layer, bytes):  # noqa: PLR2004 - a tile's layers
            continue
        keys: list[str] = []
        values: list[int | str | None] = []
        features: list[bytes] = []
        for field, value in _fields(layer):
            if isinstance(value, bytes) and field == 2:  # noqa: PLR2004
                features.append(value)
            elif isinstance(value, bytes) and field == 3:  # noqa: PLR2004
                keys.append(value.decode())
            elif isinstance(value, bytes) and field == 4:  # noqa: PLR2004
                values.append(_value(value))
        for feature in features:
            square = _square(feature, keys, values)
            if square is not None:
                found.append(square)
    return found


def cells(tiles: list[bytes]) -> list[int]:
    """Give the cells with records enough, from the world's tiles west to east, in order.

    A cell's number is its row from the north times `COLUMNS`, plus its column from 180° W.
    """
    counted: dict[int, int] = {}
    for tile_x, tile in enumerate(tiles):
        for x, y, total in squares(tile):
            column = (tile_x * EXTENT + x) // SQUARE
            row = y // SQUARE
            if 0 <= column < COLUMNS and 0 <= row < ROWS:
                cell = row * COLUMNS + column
                counted[cell] = counted.get(cell, 0) + total
    return sorted(cell for cell, total in counted.items() if total >= ENOUGH)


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


def tile_url(key: int, tile_x: int) -> str:
    """Give the address of one of the world's two tiles of a genus's records, in cells."""
    query = urllib.parse.urlencode(
        [
            ("srs", "EPSG:4326"),
            ("taxonKey", key),
            ("bin", "square"),
            ("squareSize", SQUARE),
            *(("basisOfRecord", basis) for basis in BASIS),
        ]
    )
    return f"{GBIF}/v2/map/occurrence/density/0/{tile_x}/0.mvt?{query}"


def recorded(name: str, in_class: str, fetch: Fetch) -> list[int] | None:
    """Ask where a genus is recorded: its cells, or None if GBIF does not hold its name."""
    answer = cast("dict[str, object]", json.loads(fetch(match_url(name, in_class))))
    match = cast("Match", cast("object", {**answer, "class_": answer.get("class")}))
    key = key_of(match, in_class)
    if key is None:
        return None
    return cells([fetch(tile_url(key, tile_x)) for tile_x in range(TILES)])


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


def living_file(group: str, genera: dict[int, list[int]], accessed: str) -> dict[str, Json]:
    """Build a group's file: each genus's cells, by its number in the group's stories."""
    order = sorted(number for number, found in genera.items() if found)
    return {
        **header(
            version=1,
            sources=["gbif"],
            credit=(
                "Occurrence records gathered by GBIF.org, the Global Biodiversity Information "
                "Facility, from its publishers' datasets, counted in cells by its maps service"
            ),
            licence=(
                "Counts of records under CC0 1.0, CC BY 4.0 and CC BY-NC 4.0 together, as "
                "each dataset states: not for commercial use"
            ),
            accessed=accessed,
            changes=(
                "Derived, not copied: for each living genus, the cells of the grid with "
                f"{ENOUGH} records or more; records of fossils and of animals kept alive in "
                "collections left out"
            ),
        ),
        "source": SOURCE,
        "id": group,
        "columns": COLUMNS,
        "rows": ROWS,
        "enough": ENOUGH,
        "pbdb": cast("list[Json]", order),
        # Each genus's cells as runs: cells to pass over, then cells in a row, and so on.
        "runs": [cast("list[Json]", runs(genera[number])) for number in order],
    }


def _fetch(url: str) -> bytes:  # pragma: no cover - needs network access
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})  # noqa: S310
    with urllib.request.urlopen(request, timeout=60) as response:  # noqa: S310  # pyright: ignore[reportAny]
        body = cast("bytes", response.read())  # pyright: ignore[reportAny]
    time.sleep(0.15)  # Gently: a shared service.
    return body


def fetch_life_living(  # pragma: no cover - needs network access
    stories: Path, cache: Path, out: Path
) -> int:
    """Ask GBIF for each group's living genera and write its file; count the genera found."""
    cache.mkdir(parents=True, exist_ok=True)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    total = 0
    for group, in_class in GROUPS.items():
        story = cast("dict[str, list[object]]", json.loads((stories / f"{group}.json").read_text()))
        names = cast("list[str]", story["names"])
        numbers = cast("list[int]", story["pbdb"])
        living = cast("list[int]", story["living"])
        sites = cast("list[list[float]]", story["sites"])
        kept_path = cache / f"{group}.jsonl"
        kept: dict[str, list[int] | None] = {}
        if kept_path.exists():
            for line in kept_path.read_text().splitlines():
                entry = cast("dict[str, list[int] | None]", json.loads(line))
                kept.update(entry)
        wanted = [at for at in range(len(names)) if living[at] and sites[at]]
        with kept_path.open("a") as log:
            for done, at in enumerate(wanted):
                name = names[at]
                if name not in kept:
                    try:
                        kept[name] = recorded(name, in_class, _fetch)
                    except (OSError, ValueError) as error:
                        print(f"living {name}: {error}", flush=True)  # noqa: T201
                        continue
                    _ = log.write(json.dumps({name: kept[name]}) + "\n")
                    log.flush()
                if done % 50 == 0:
                    print(f"living {group} {done}/{len(wanted)} {name}", flush=True)  # noqa: T201
        genera = {numbers[at]: kept.get(names[at]) or [] for at in wanted}
        built = living_file(group, genera, accessed)
        _ = (out / f"living-{group}.json").write_text(
            json.dumps(built, separators=(",", ":")) + "\n"
        )
        total += sum(1 for found in genera.values() if found)
    return total
