"""Built-up land (#2349): tiles shared out among the map's cells, added up and packed."""

import hashlib
import io
import json
import math
from typing import TYPE_CHECKING, cast

import numpy as np
import pytest
from PIL import Image, TiffImagePlugin

from histeclipse_pipeline import built_up
from histeclipse_pipeline.built_up import (
    CELLS,
    COLUMNS,
    CORNER_TAG,
    ROWS,
    SCALE_TAG,
    YEARS,
    Tile,
    build,
    built_land,
    cell_area,
    cells_along,
    corner_of,
    covered,
    picture,
    read_tile,
    shares_of,
)

if TYPE_CHECKING:
    from pathlib import Path

    import numpy.typing as npt

#: Points along a side of the tests' tiles: four to a cell, and one over the far edge.
SIDE = CELLS * 4 + 1


def tiff(numbers: npt.NDArray[np.uint8], west: float, north: float) -> bytes:
    """Pack a tile as the source does, with its place and its points' size."""
    tags = TiffImagePlugin.ImageFileDirectory_v2()
    tags.tagtype[SCALE_TAG] = tags.tagtype[CORNER_TAG] = 12  # doubles
    tags[SCALE_TAG] = (0.025, 0.025, 0.0)
    tags[CORNER_TAG] = (0.0, 0.0, 0.0, west, north, 0.0)
    out = io.BytesIO()
    Image.fromarray(numbers).save(out, "TIFF", tiffinfo=tags)
    return out.getvalue()


def empty() -> npt.NDArray[np.uint8]:
    """Give a tile with nothing built."""
    return np.zeros((SIDE, SIDE), dtype=np.uint8)


def test_given_a_tiles_name_then_it_says_where_its_corner_lies() -> None:
    """East and north count up, west and south down; another name is refused."""
    assert corner_of("GISD30_1985-2020_E170S35.tif") == (170, -35)
    assert corner_of("GISD30_1985-2020_W5N40.tif") == (-5, 40)
    with pytest.raises(ValueError, match="a tile named"):
        _ = corner_of("GISD30_1985-2020.tif")


def test_given_points_then_each_falls_in_the_cell_its_middle_is_in() -> None:
    """A tile that starts a hair early keeps its points; the one over the far edge is left out."""
    assert cells_along(-0.0001, 0.025, 5).tolist() == [0, 0, 0, 0, 1]
    assert cells_along(0, 0.025, SIDE)[-1] == CELLS


def test_given_a_tile_then_each_cell_has_its_share_of_each_step() -> None:
    """One of a cell's sixteen points is a sixteenth of it, in the step it was built."""
    numbers = empty()
    numbers[0, 0], numbers[1, 1:3], numbers[-1, -1] = 1, 8, 5
    west, north, shares = read_tile("a_E170S35.tif", tiff(numbers, 169.9999, -35.0001))
    assert (west, north) == (170, -35)
    assert shares.shape == (len(YEARS), CELLS, CELLS)
    assert shares[0, 0, 0] == pytest.approx(1 / 16)
    assert shares[7, 0, 0] == pytest.approx(2 / 16)
    # The last point lies in the next tile's first cell, which counts it itself.
    assert shares.sum() == pytest.approx(3 / 16)


def test_given_the_line_at_180_written_as_east_then_the_tile_is_still_the_wests() -> None:
    """The source writes the corner of its westernmost tiles as 180 degrees east."""
    numbers = empty()
    numbers[0, 0] = 3
    west, _, shares = read_tile("a_W180N55.tif", tiff(numbers, 180.00001, 55.0001))
    assert west == -180
    assert shares[2, 0, 0] == pytest.approx(1 / 16)


def test_given_a_tile_out_of_place_or_an_unknown_number_then_it_is_refused() -> None:
    """A wrong corner or a number past the last step stops the work."""
    usual = Image.MAX_IMAGE_PIXELS
    numbers = empty()
    numbers[5, 5] = 1
    with pytest.raises(ValueError, match="lies at"):
        _ = read_tile("a_E5N40.tif", tiff(numbers, 10, 40))
    # With nothing built in it, there is nothing to misplace: two of Greenland's are aside.
    assert not read_tile("a_W35N70.tif", tiff(empty(), -37, 70)).shares.any()
    # Raised for the source's own tiles only: other readers keep Pillow's guard.
    assert usual == Image.MAX_IMAGE_PIXELS
    with pytest.raises(ValueError, match="numbered 9"):
        _ = shares_of(np.full((2, 2), 9, dtype=np.uint8), np.zeros(2, int), np.zeros(2, int))


def shares(step: int, share: float) -> npt.NDArray[np.float32]:
    """Give a tile whose first cell has ``share`` built in ``step``, and more in the last one."""
    made = np.zeros((len(YEARS), CELLS, CELLS), dtype=np.float32)
    made[step, 0, 0], made[-1, 0, 0] = share, 0.25
    return made


def test_given_tiles_then_the_map_adds_each_step_to_those_before() -> None:
    """What is built stays built; a tile lies where its corner says."""
    cover = covered([Tile(0, 40, shares(2, 0.5))])
    assert cover.shape == (len(YEARS), ROWS, COLUMNS)
    assert cover[:, 450, 1800].tolist() == [0, 0, 0.5, 0.5, 0.5, 0.5, 0.5, 0.75]
    assert cover.sum() == pytest.approx(3.25)
    with pytest.raises(ValueError, match="off the map"):
        _ = covered([Tile(0, 90, shares(0, 1))])


def test_given_built_land_then_its_area_shrinks_with_latitude() -> None:
    """A tenth of a degree is about 124 square kilometres at the equator, half that at 60."""
    side = 6371.0088 * math.radians(0.1)
    assert cell_area(0) == pytest.approx(side**2, rel=1e-5)
    assert cell_area(60) == pytest.approx(side**2 / 2, rel=1e-5)
    cover = np.zeros((ROWS, COLUMNS), dtype=np.float32)
    cover[849:851] = 0.5
    assert built_land(cover) == round(COLUMNS * side**2 / 1000)


def test_given_cover_then_the_pictures_bytes_follow_its_square_root() -> None:
    """A quarter built is half way up; the WebP loses nothing."""
    with Image.open(io.BytesIO(picture(np.array([[0, 0.25, 1]], dtype=np.float32)))) as image:
        assert image.format == "WEBP"
        assert np.asarray(image)[..., 0].tolist() == [[0, 128, 252]]


def test_given_the_years_then_the_list_pins_each_picture(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    """The list has each picture's size and SHA-256; the world's file has the land by the year."""

    def as_text(cover: npt.NDArray[np.float32]) -> bytes:
        return f"{float(cover.max()):.2f}".encode()

    monkeypatch.setattr(built_up, "picture", as_text)
    world = tmp_path / "site" / "built-up-world.json"
    cover = np.zeros((len(YEARS), ROWS, COLUMNS), dtype=np.float32)
    for step in range(len(YEARS)):
        cover[step, 850] = (step + 1) / 10
    assert build(cover, tmp_path / "out", world) == 4 * len(YEARS)
    made = cast("dict[str, object]", json.loads((tmp_path / "out" / "built-up.json").read_text()))
    years = cast("list[list[object]]", made["years"])
    assert years[0] == [1985, 4, hashlib.sha256(b"0.10").hexdigest()]
    assert [each[0] for each in years] == list(YEARS)
    assert (made["columns"], made["rows"], made["north"], made["south"]) == (3600, 1450, 85, -60)
    assert (tmp_path / "out" / "2020.webp").read_bytes() == b"0.80"
    totals = cast("dict[str, list[int]]", json.loads(world.read_text()))
    assert totals["years"] == list(YEARS)
    assert totals["built"][7] == round(8 * COLUMNS * cell_area(-0.05) / 10_000)
