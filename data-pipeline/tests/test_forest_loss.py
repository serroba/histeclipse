"""Forest loss (#503): tiles counted by year, shares of the forest of 2000, and what cleared it."""

import hashlib
import io
import json
import math
import struct
from typing import TYPE_CHECKING, cast

import numpy as np
import pytest
from PIL import Image

from histeclipse_pipeline import forest_loss
from histeclipse_pipeline.forest_loss import (
    CELLS,
    COARSE,
    COLUMNS,
    FINER,
    LEAD,
    LEADS,
    LEVELS,
    ROWS,
    WORTH,
    YEARS,
    Tile,
    build,
    corner_of,
    counted,
    digest,
    laid,
    main_cause,
    of_forest,
    packed_root,
    read_causes,
    read_forest,
    read_tile,
)

if TYPE_CHECKING:
    from pathlib import Path

    import numpy.typing as npt

    from histeclipse_pipeline.sky import Json

TILE = "Hansen_GFC-2025-v1.13_lossyear_10N_050W.tif"
#: Points along a side of the tests' tiles: two to a cell.
SIDE = CELLS * 2


def told(body: bytes) -> object:
    """Give the colour of the one square that these tests fill, 24 down at the left."""
    with Image.open(io.BytesIO(body)) as image:
        return image.getpixel((0, 24))


def worth(share: float) -> int:
    """Give the byte a share is packed as."""
    return round(math.sqrt(share) * LEVELS) * FINER + 1


def lzw(width: int, values: npt.NDArray[np.uint8]) -> bytes:
    """Pack bytes by LZW, through Pillow, and take the run out of the TIFF it makes."""
    out = io.BytesIO()
    grey = Image.fromarray(values.reshape(-1, width))
    grey.save(out, "TIFF", compression="tiff_lzw", strip_size=values.size)
    with Image.open(io.BytesIO(out.getvalue())) as image:
        tags = cast("dict[int, tuple[int, ...]]", cast("object", getattr(image, "tag_v2")))  # noqa: B009
        (start,), (size,) = tags[273], tags[279]
    return out.getvalue()[start : start + size]


def causes_tiff(causes: npt.NDArray[np.uint8], block: int, order: bytes = b"II") -> bytes:
    """Pack causes as the source does: blocks of two bands, the second of them noise."""
    height, width = cast("tuple[int, int]", causes.shape)
    down, beside = -(-height // block), -(-width // block)
    runs: list[bytes] = []
    for at in range(down * beside):
        whole = np.full((block, block, 2), 9, dtype=np.uint8)
        top, left = at // beside * block, at % beside * block
        part = causes[top : top + block, left : left + block]
        whole[: part.shape[0], : part.shape[1], 0] = part
        runs.append(lzw(block * 2, whole))
    runs[-1] = b""  # a block the source left out
    entries = [(256, 3, 1), (257, 3, 1), (277, 3, 1), (322, 3, 1), (323, 3, 1)]
    entries += [(324, 4, len(runs)), (325, 4, len(runs)), (33550, 12, 3)]
    lists = 8 + 2 + 12 * len(entries) + 4
    first = lists + 8 * len(runs)
    starts = [first + sum(map(len, runs[:at])) for at in range(len(runs))]
    held = {256: width, 257: height, 277: 2, 322: block, 323: block, 33550: 0}
    held |= {324: lists, 325: lists + 4 * len(runs)}
    body = struct.pack("<2sHIH", order, 42, 8, len(entries))
    for tag, kind, count in entries:
        body += struct.pack("<HHII", tag, kind, count, held[tag])
    body += bytes(4) + struct.pack(f"<{len(runs)}I", *starts)
    return body + struct.pack(f"<{len(runs)}I", *map(len, runs)) + b"".join(runs)


def test_given_a_tiles_name_then_it_says_where_its_corner_lies() -> None:
    """East and north count up, west and south down; another name is refused."""
    assert corner_of(TILE) == (-50, 10)
    assert corner_of("Hansen_GFC-2025-v1.13_lossyear_20S_140E.tif") == (140, -20)
    with pytest.raises(ValueError, match="a tile named"):
        _ = corner_of("Hansen_GFC-2025-v1.13_gain_20S_140E.tif")


def test_given_a_tile_then_each_cells_lost_points_are_counted_by_year() -> None:
    """Three points of the second cell across went in 2001, and one of the last in 2025."""
    points = np.zeros((SIDE, SIDE), dtype=np.uint8)
    points[0, 2:4] = points[1, 2] = 1
    points[-1, -1] = len(YEARS)
    out = io.BytesIO()
    Image.fromarray(points).save(out, "TIFF", compression="tiff_lzw")
    limit = Image.MAX_IMAGE_PIXELS
    west, north, lost = read_tile(TILE, out.getvalue())
    assert (west, north) == (-50, 10)
    assert np.argwhere(lost).tolist() == [[0, 0, 1], [len(YEARS) - 1, CELLS - 1, CELLS - 1]]
    assert lost[lost > 0].tolist() == [3, 1]
    assert limit == Image.MAX_IMAGE_PIXELS


def test_given_a_year_not_known_or_an_uneven_tile_then_it_is_refused() -> None:
    """A new edition's year would otherwise be dropped in silence."""
    with pytest.raises(ValueError, match="up to 26"):
        _ = counted(np.full((SIDE, SIDE), 26, dtype=np.uint8))
    with pytest.raises(ValueError, match="points"):
        _ = counted(np.zeros((SIDE + 1, SIDE + 1), dtype=np.uint8))


def test_given_tiles_then_they_lie_where_they_are_named_for() -> None:
    """Ten degrees north and fifty west is 320 cells down and 520 across."""
    one = np.zeros((len(YEARS), CELLS, CELLS), dtype=np.uint32)
    one[3, 0, 0] = 7
    lost = laid([Tile(-50, 10, one)])
    assert np.argwhere(lost).tolist() == [[3, 320, 520]]
    assert lost[lost > 0].tolist() == [7]
    assert digest(lost) == hashlib.sha256(lost.astype("<u4").tobytes()).hexdigest()


def test_given_loss_then_it_is_a_share_of_the_forest_there_was() -> None:
    """Half a square's forest is half; more than all of it is all; too little is unknown."""
    forest = np.array([[0.5, 0.5, 0.04]])
    share = of_forest(np.array([[0.25, 0.6, 0.01]]), forest)
    np.testing.assert_array_equal(share, [[0.5, 1.0, np.nan]])
    small = packed_root(np.array([[0, 0.01, 1, np.nan]]))
    assert small.tolist() == [[1, worth(0.01), 253, 0]]


def test_given_the_forest_of_2000_then_its_grid_must_be_the_maps(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A grid that ran from the south, or began at Greenwich, would be drawn upside down."""

    class Held:
        def __init__(self, values: npt.NDArray[np.float64]) -> None:
            self.values: npt.NDArray[np.float64] = values

    grid = {
        "band_data": Held(np.zeros((ROWS, COLUMNS))),
        "lat": Held(90 - (np.arange(ROWS) + 0.5) / 4),
        "lon": Held(-180 + (np.arange(COLUMNS) + 0.5) / 4),
    }

    def read(_: bytes) -> tuple[dict[str, Held], dict[str, str]]:
        return grid, {}

    monkeypatch.setattr(forest_loss, "read_netcdf3", read)
    assert read_forest(b"").shape == (ROWS, COLUMNS)
    grid["lat"] = Held(-grid["lat"].values)
    with pytest.raises(ValueError, match="grid"):
        _ = read_forest(b"")


def test_given_the_causes_then_the_first_band_is_read_block_by_block() -> None:
    """The blocks run over the map's edges, and one the source left empty stays unknown."""
    causes = np.arange(48 * 80, dtype=np.int64).reshape(48, 80) % 7 + 1
    held = causes.astype(np.uint8)
    read = read_causes(causes_tiff(held, 32))
    assert read.shape == (48, 80)
    assert np.array_equal(read[:32], held[:32])
    assert np.array_equal(read[32:, :64], held[32:, :64])
    assert not read[32:, 64:].any()
    with pytest.raises(ValueError, match="TIFF expected"):
        _ = read_causes(causes_tiff(held, 32, b"MM"))


def causes_map() -> npt.NDArray[np.uint8]:
    """Give a map of causes, known in its first square alone: three rows of fire, else logging."""
    causes = np.full((COARSE * 2, COARSE * 2), 255, dtype=np.uint8)
    causes[:COARSE, :COARSE] = 4
    causes[:3, :COARSE] = 5
    return causes


def test_given_causes_then_the_one_leading_most_of_a_square_is_its_main_one() -> None:
    """The map of causes starts at 84 degrees north; a square with little forest has none."""
    forest = np.ones((ROWS, COLUMNS))
    leading, share = main_cause(causes_map(), forest)
    assert np.argwhere(leading).tolist() == [[24, 0]]
    assert leading[leading > 0].tolist() == [4]
    assert share[share > 0].tolist() == [22 / 25]
    forest[24, 0] = 0.01
    bare, _ = main_cause(causes_map(), forest)
    assert not bare.any()


def test_given_everything_then_the_maps_and_their_lists_are_written(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Each year has a picture named by its digest, and the site's two say how to be read."""
    ends = [YEARS[0], YEARS[-1]]
    monkeypatch.setattr(forest_loss, "YEARS", ends)
    lost = np.zeros((len(ends), ROWS, COLUMNS), dtype=np.uint32)
    lost[0, 24, 0] = lost[-1, 24, 0] = 125_000
    forest = np.ones((ROWS, COLUMNS))
    out, site = tmp_path / "out", tmp_path / "site"
    size = build(lost, forest, causes_map(), out, site)

    index = cast("dict[str, Json]", json.loads((out / "forest-loss.json").read_text()))
    years = cast("list[tuple[int, int, str]]", index["years"])
    assert [year for year, _, _ in years] == ends
    assert size == sum(length for _, length, _ in years)
    body = (out / "2001.webp").read_bytes()
    assert years[0][2] == hashlib.sha256(body).hexdigest()
    assert told(body) == (worth(0.125),) * 3

    world = cast("dict[str, Json]", json.loads((site / "index.json").read_text()))
    assert (world["first"], world["last"]) == (YEARS[0], YEARS[-1])
    assert told((site / "lost.webp").read_bytes()) == (worth(0.25),) * 3
    leads = round(22 / 25 * LEADS) * LEAD
    assert told((site / "cause.webp").read_bytes()) == (4 * WORTH, leads, 0)
