"""Every image the site serves can be read back by its index's description alone (#1319).

For each index with a ``raster`` field: each kind of image it describes matches files on disk, every
image in the index's folder is of some kind, and a sample of each kind decodes to the grid's size
with every value inside its channel's range. Where an entry states the mean of its map, the
decoded map's area mean is close to it.
"""

import hashlib
import json
import re
from pathlib import Path
from typing import cast

import numpy as np
import numpy.typing as npt
import pytest

from histeclipse_pipeline.raster import Json, decode, number, scale_of

DATA = Path(__file__).parents[2] / "public" / "data"

type Entry = dict[str, Json]


def _described() -> list[Path]:
    return sorted(
        path
        for path in DATA.rglob("*.json")
        if path.parent != DATA
        and path.stat().st_size < 1_000_000
        and '"raster":' in path.read_text("utf-8")
    )


INDEXES = _described()


def _name(path: Path) -> str:
    return path.relative_to(DATA).as_posix()


def _load(path: Path) -> Entry:
    return cast("Entry", json.loads(path.read_text("utf-8")))


def _at(index: Entry, where: str) -> Json:
    found: Json = index
    for step in where.split("."):
        found = cast("Entry", found)[step]
    return found


def _entries(index: Entry, kind: Entry) -> list[tuple[Entry, list[Entry]]]:
    """Each entry the kind's images belong to, with what holds it along ``of``, innermost first."""
    where = kind.get("of")
    if where is None:
        return [({}, [])]
    places: list[tuple[Json, list[Entry]]] = [(index, [])]
    for step in cast("str", where).split("."):
        name, each = step.removesuffix("[]"), step.endswith("[]")
        nxt: list[tuple[Json, list[Entry]]] = []
        for place, chain in places:
            holder = cast("Entry", place)
            found = holder[name]
            inner = [holder, *chain] if holder is not index else chain
            if each:
                nxt.extend((item, inner) for item in cast("list[Json]", found))
            else:
                nxt.append((found, inner))
        places = nxt
    flat: list[tuple[Entry, list[Entry]]] = []
    for place, chain in places:
        if isinstance(place, list):
            flat.extend((cast("Entry", item), chain) for item in place)
        else:
            flat.append((cast("Entry", place), chain))
    return flat


def _pattern(files: str, entry: Entry) -> re.Pattern[str]:
    """Turn a kind's name pattern, for one entry, into a regular expression of its files."""
    parts: list[str] = []
    for piece in re.split(r"(<\w+>|YYYY|MM)", files):
        if piece == "YYYY":
            parts.append(r"-?\d{4}")
        elif piece == "MM":
            parts.append(r"\d{2}")
        elif piece.startswith("<"):
            parts.append(re.escape(str(entry[piece[1:-1]])))
        else:
            parts.append(re.escape(piece))
    return re.compile("".join(parts))


def _is_picture(path: Path, folder: Path) -> bool:
    """Whether an image is drawn to be looked at, and holds no numbers to read back."""
    return folder.name == "paleodem" and (path.parent.name == "native" or path.stem == "scrub")


def _images(folder: Path) -> dict[str, Path]:
    # A WebP counts where an index says so: PALEOMAP's shaded maps are pictures, not numbers.
    local = {
        path.relative_to(folder).as_posix(): path
        for path in folder.rglob("*")
        if path.suffix == ".png" or (path.suffix == ".webp" and not _is_picture(path, folder))
    }
    if folder.name not in {"enso-sst", "enso-ersst", "ocean-currents"}:
        return local
    # Earth verifies the full release. Decode the pinned browser samples offline here.
    assert not local
    currents = folder.name == "ocean-currents"
    fixtures = DATA.parents[1] / "e2e/fixtures" / ("currents" if currents else "earth")
    images: dict[str, Path] = {}
    for decade in fixtures.glob(f"{folder.name}-*.json"):
        # Reconstruct the header's logical paths so both depth scales get decoded.
        prefix = ""
        if currents:
            depth = decade.stem.removeprefix("ocean-currents-").rsplit("-", 1)[0]
            assert depth in {"surface", "1500m"}
            prefix = f"{depth}/"
        for month, size, digest in cast("list[tuple[str, int, str]]", _load(decade)["months"]):
            png = fixtures / f"{digest}.png"
            if png.is_file():
                assert png.stat().st_size == size
                assert hashlib.sha256(png.read_bytes()).hexdigest() == digest
                images[f"{prefix}{month}.png"] = png
    return images


def _kinds(index: Entry) -> list[Entry]:
    return cast("list[Entry]", cast("Entry", index["raster"])["images"])


@pytest.mark.parametrize("path", INDEXES, ids=_name)
def test_every_kind_has_images_and_every_image_a_kind(path: Path) -> None:
    folder = path.parent
    every = set(_images(folder))
    claimed: set[str] = set()
    for sibling in INDEXES:
        if sibling.parent != folder:
            continue
        index = _load(sibling)
        for kind in _kinds(index):
            mine = {
                name
                for entry, _ in _entries(index, kind)
                for name in every
                if _pattern(cast("str", kind["files"]), entry).fullmatch(name)
            }
            assert mine, f"{sibling.name}: no image named {kind['files']}"
            claimed |= mine
    assert sorted(every - claimed) == []


def _sample(names: list[str]) -> list[str]:
    ordered = sorted(names)
    return sorted({ordered[0], ordered[len(ordered) // 2], ordered[-1]})


def _ranges(kind: Entry, places: list[Entry]) -> dict[str, tuple[float, float]]:
    scale = scale_of(*places)
    ranges: dict[str, tuple[float, float]] = {}
    for channel in cast("list[Entry]", kind["channels"]):
        pieces = cast("list[Entry] | None", channel.get("pieces"))
        if pieces is None:
            continue
        ends = [number(piece[side], scale) for piece in pieces for side in ("from", "to")]
        ranges[cast("str", channel["channel"])] = (min(ends), max(ends))
    return ranges


def _shape(kind: Entry, index: Entry, entry: Entry) -> tuple[int, int]:
    grid = cast("Entry", kind["grid"])
    if grid["kind"] == "section":
        levels = cast("list[Json]", _at(index, cast("str", grid["levels"])))
        return len(levels), cast("int", grid["columns"])
    stack = kind.get("stack")
    grids = 1 if stack is None else cast("int", entry[cast("str", stack)])
    return cast("int", grid["rows"]) * grids, cast("int", grid["columns"])


def _area_mean(values: npt.NDArray[np.float64], grid: Entry) -> float | None:
    rows, columns = cast("tuple[int, int]", values.shape)
    north, step = cast("float", grid["north"]), cast("float", grid["step"])
    latitudes = north - step * np.arange(rows, dtype=np.float64)
    weights = np.broadcast_to(np.cos(np.radians(latitudes))[:, None], (rows, columns)).copy()
    if (columns - 1) * step == 360:  # the last column repeats the first
        weights[:, -1] = 0.0
    keep = np.isfinite(values) & (weights > 0)
    if not keep.any():
        return None
    return float(np.average(values[keep], weights=weights[keep]))


@pytest.mark.parametrize("path", INDEXES, ids=_name)
def test_a_sample_of_each_kind_reads_back_by_its_description(path: Path) -> None:
    index = _load(path)
    folder = path.parent
    every = _images(folder)
    for kind in _kinds(index):
        for entry, holders in _entries(index, kind):
            places = [entry, *holders, index]
            pattern = _pattern(cast("str", kind["files"]), entry)
            for name in _sample([each for each in every if pattern.fullmatch(each)]):
                read = decode(every[name].read_bytes(), kind, scale_of(*places))
                for channel, (low, high) in _ranges(kind, places).items():
                    values = read[channel]
                    assert values.shape == _shape(kind, index, entry), name
                    known = values[np.isfinite(values)]
                    assert known.size > 0, f"{name}: channel {channel} holds no value"
                    assert known.min() >= low - 1e-9, name
                    assert known.max() <= high + 1e-9, name
                stated = entry.get("mean")
                first = next(iter(_ranges(kind, places)), None)
                if isinstance(stated, int | float) and first is not None and "stack" not in kind:
                    low, high = _ranges(kind, places)[first]
                    mean = _area_mean(read[first], cast("Entry", kind["grid"]))
                    assert mean is not None, name
                    assert abs(mean - stated) <= 0.02 * (high - low), f"{name}: {mean} vs {stated}"
