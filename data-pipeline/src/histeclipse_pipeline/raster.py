"""How a data file's images hold their numbers, stated in its index (#1319), and read back.

Most of the site's data are PNG or lossless WebP images with values packed into their channels.
Each index says,
under ``raster``, for each kind of image it lists:

- ``files``: how the files are named, from the index's folder. ``YYYY`` and ``MM`` are a year and
  a month; a name in angle brackets is a field of the image's entry (``<file>`` the whole name,
  ``<id>`` a folder or part named after the entry).
- ``of``: where in the index the image's entries are: a list (one entry an image, or one a set
  of images) or one object; ``periods[].maps`` is each period's list of maps. Absent where the
  image has no entry of its own.
- ``grid``: where each pixel is. ``nodes``: row ``r`` at latitude ``north - r * step``, column
  ``c`` at longitude ``west + c * step``, both edges included, so the last column may repeat the
  first; a grid of cells is described by their centres. ``section``:
  a vertical slice, rows at the depths listed under ``levels`` (surface first), columns cells
  from ``west`` to ``east``.
- ``channels``: what each of R, G, B, A (or L, the one channel of a greyscale image) holds. A byte
  ``b`` in a piece's ``bytes`` ``[first, last]`` stands for
  ``from + (to - from) * (b - first) / (last - first)``. A ``from`` or ``to`` given as a name is
  the number under that name on the image's entry, else on the objects that hold the entry
  along ``of`` (innermost first), else on the index; a leading ``-`` negates it.
  ``categories`` names what each byte means instead; ``constant`` is a byte every pixel has,
  holding nothing to read. A channel's own ``noData`` names the channel and bytes
  that mean it has no value at a pixel.
- ``noData``: the channel and bytes that mean a pixel has no value in any channel.
- ``stack``: where one image holds several grids one under the other, the field of the entry
  that says how many; the first is at the top.

:func:`decode` reads an image back by that description alone. The tests read every kind of
image the site serves with it, so the description cannot drift from the packing.
"""

import io
from collections.abc import Callable, Mapping, Sequence
from typing import cast

import numpy as np
import numpy.typing as npt
from PIL import Image

type Json = bool | int | float | str | list[Json] | dict[str, Json] | None
type Bound = float | str
type Grid = npt.NDArray[np.float64]

#: The site's usual grid: a node every degree, 90° N to 90° S and 180° W to 180° E.
NODES_ROWS = 181
NODES_COLUMNS = 361


def nodes(
    rows: int = NODES_ROWS,
    columns: int = NODES_COLUMNS,
    north: float = 90.0,
    west: float = -180.0,
    step: float = 1.0,
) -> dict[str, Json]:
    """Describe a grid of nodes, ``step`` apart from ``north`` and ``west``, both edges in."""
    return {
        "kind": "nodes",
        "rows": rows,
        "columns": columns,
        "north": north,
        "west": west,
        "step": step,
    }


def section(levels: str, columns: int, west: float, east: float) -> dict[str, Json]:
    """Describe a vertical slice: rows at the depths listed under ``levels``, columns cells."""
    return {
        "kind": "section",
        "levels": levels,
        "columns": columns,
        "west": west,
        "east": east,
        "step": (east - west) / columns,
    }


def linear(
    channel: str, holds: str, low: Bound, high: Bound, units: str | None = None
) -> dict[str, Json]:
    """Describe a channel whose bytes 0 to 255 run evenly from ``low`` to ``high``."""
    made: dict[str, Json] = {"channel": channel, "holds": holds}
    if units is not None:
        made["units"] = units
    made["pieces"] = [{"bytes": [0, 255], "from": low, "to": high}]
    return made


def masked(described: dict[str, Json], channel: str, byte: int = 0) -> dict[str, Json]:
    """Say a channel holds no value where ``channel`` has ``byte``."""
    return {**described, "noData": {"channel": channel, "bytes": [byte]}}


def constant(channel: str, byte: int, holds: str) -> dict[str, Json]:
    """Describe a channel every pixel gives the same byte: nothing to read in it."""
    return {"channel": channel, "holds": holds, "constant": byte}


def categories(channel: str, holds: str, named: Mapping[int, str]) -> dict[str, Json]:
    """Describe a channel whose bytes each name a category."""
    return {
        "channel": channel,
        "holds": holds,
        "categories": {str(byte): meaning for byte, meaning in sorted(named.items())},
    }


#: The usual last channel: where there is a value.
DATA = categories("A", "where there is a value", {0: "no value", 255: "a value"})
NO_DATA: dict[str, Json] = {"channel": "A", "bytes": [0]}


def image(
    files: str,
    grid: dict[str, Json],
    channels: Sequence[dict[str, Json]],
    of: str | None = None,
    no_data: dict[str, Json] | None = NO_DATA,
) -> dict[str, Json]:
    """One kind of image an index lists: how its files are named, its grid and its channels."""
    made: dict[str, Json] = {"files": files}
    if of is not None:
        made["of"] = of
    made["grid"] = grid
    made["channels"] = list(channels)
    if no_data is not None:
        made["noData"] = no_data
    return made


def stacked(described: dict[str, Json], field: str) -> dict[str, Json]:
    """Say an image holds several grids one under the other, as many as its entry's ``field``."""
    return {**described, "stack": field}


def raster(*images: dict[str, Json]) -> dict[str, Json]:
    """Build the ``raster`` field of an index."""
    return {"images": list(images)}


def trend_channels(units: str | None = None) -> list[dict[str, Json]]:
    """Describe a trend map's channels, as ``water_cycle.encode`` packs them."""
    return [
        linear("R", "the trend", "-bound", "bound", units),
        constant("G", 128, "the byte no trend would take"),
        categories(
            "B",
            "whether the trend is significant at the index's level",
            {0: "not significant", 255: "significant"},
        ),
        DATA,
    ]


def anomaly_channels(
    units: str | None = None, *, b_constant: bool = False
) -> list[dict[str, Json]]:
    """Describe an anomaly map's channels: the value, a zero mark, B, the mask.

    Packed by ``water_cycle.to_png``, B repeats the mask; packed on its own, B is 255 throughout.
    """
    b = (
        constant("B", 255, "nothing: a constant")
        if b_constant
        else categories("B", "where there is a value, as A", {0: "no value", 255: "a value"})
    )
    return [
        linear("R", "the anomaly", "-bound", "bound", units),
        constant("G", 128, "the byte no anomaly would take"),
        b,
        DATA,
    ]


Scale = Callable[[str], float]


def number(bound: Json, scale: Scale) -> float:
    """Read a piece's ``from`` or ``to``: a number, or a name ``scale`` reads (``-`` negates)."""
    if isinstance(bound, int | float) and not isinstance(bound, bool):
        return float(bound)
    if not isinstance(bound, str) or bound in {"", "-"}:
        msg = f"a bound must be a number or a name: {bound!r}"
        raise ValueError(msg)
    return -scale(bound[1:]) if bound.startswith("-") else scale(bound)


def scale_of(*places: Mapping[str, Json]) -> Scale:
    """Read names from the first of ``places`` that has each as a number: entry, then index."""

    def read(name: str) -> float:
        for place in places:
            value = place.get(name)
            if isinstance(value, int | float) and not isinstance(value, bool):
                return float(value)
        msg = f"no number named {name!r}"
        raise KeyError(msg)

    return read


def as_webp(png: bytes) -> bytes:
    """Repack a PNG as a lossless WebP, about a quarter smaller, every byte of a pixel kept.

    ``exact`` keeps the colours under see-through pixels, which hold numbers here. WebP has no
    greyscale: a grey image's one channel comes back as three alike.
    """
    out = io.BytesIO()
    with Image.open(io.BytesIO(png)) as image:
        image.save(out, "WEBP", lossless=True, quality=60, method=4, exact=True)
    return out.getvalue()


def _bands(data: bytes, *, grey: bool) -> dict[str, npt.NDArray[np.uint8]]:
    with Image.open(io.BytesIO(data)) as opened:
        mode = opened.mode
        pixels = np.asarray(opened)
    if mode == "L":
        return {"L": pixels}
    if grey and mode == "RGB":
        if not np.array_equal(pixels, np.repeat(pixels[..., :1], 3, axis=2)):
            msg = "a greyscale image whose channels differ"
            raise ValueError(msg)
        return {"L": pixels[..., 0]}
    if mode not in {"RGB", "RGBA"}:
        msg = f"an image in mode {mode} is not one the site writes"
        raise ValueError(msg)
    return {band: pixels[..., index] for index, band in enumerate(mode)}


def _numbers(bytes_: npt.NDArray[np.uint8], channel: Mapping[str, Json], scale: Scale) -> Grid:
    values = np.full(bytes_.shape, np.nan)
    for piece in cast("list[dict[str, Json]]", channel["pieces"]):
        first, last = cast("list[int]", piece["bytes"])
        low = number(piece["from"], scale)
        high = number(piece["to"], scale)
        inside = (bytes_ >= first) & (bytes_ <= last)
        share = (bytes_.astype(np.float64) - first) / (last - first)
        values = np.where(inside, low + (high - low) * share, values)
    return values


def decode(data: bytes, kind: Mapping[str, Json], scale: Scale) -> dict[str, Grid]:
    """Read an image by its kind's description: each channel with numbers, NaN where none.

    Channels of categories come back as their bytes; constant ones are checked and left out.
    """
    channels = cast("list[dict[str, Json]]", kind["channels"])
    bands = _bands(data, grey=[channel["channel"] for channel in channels] == ["L"])
    gone = np.zeros(next(iter(bands.values())).shape, dtype=bool)
    missing = cast("dict[str, Json] | None", kind.get("noData"))
    if missing is not None:
        gone = np.isin(bands[cast("str", missing["channel"])], cast("list[int]", missing["bytes"]))
    read: dict[str, Grid] = {}
    for channel in channels:
        name = cast("str", channel["channel"])
        found = bands[name]
        if "constant" in channel:
            expected = cast("int", channel["constant"])
            if not bool(np.all(np.equal(found, expected))):
                msg = f"channel {name} is not the constant {channel['constant']}"
                raise ValueError(msg)
            continue
        if "pieces" in channel:
            own = cast("dict[str, Json] | None", channel.get("noData"))
            mine = gone
            if own is not None:
                mine = gone | np.isin(
                    bands[cast("str", own["channel"])], cast("list[int]", own["bytes"])
                )
            read[name] = np.where(mine, np.nan, _numbers(found, channel, scale))
        else:
            read[name] = found.astype(np.float64)
    return read


def two_values(
    this: str, other: str, other_known: str, scale: tuple[Bound, Bound], units: str
) -> list[dict[str, Json]]:
    """Describe images that hold two values, each with its own mask, as ``krapp`` packs them.

    R and G share one scale, so a change is R minus G; B is G's mask and A is R's.
    """
    low, high = scale
    return [
        masked(linear("R", this, low, high, units), "A"),
        masked(linear("G", other, low, high, units), "B"),
        categories("B", other_known, {0: "no value", 255: "a value"}),
        categories("A", "where R has a value", {0: "no value", 255: "a value"}),
    ]


def two_temperatures(this: str, other: str, other_known: str) -> list[dict[str, Json]]:
    """Describe images that hold two temperatures on the index's ``coldest`` to ``warmest``."""
    return two_values(this, other, other_known, ("coldest", "warmest"), "°C")
