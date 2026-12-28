"""Night lights (#2081): the faint light left out, the maps packed, the bright land added up."""

import hashlib
import io
import json
import math
from typing import TYPE_CHECKING, cast

import numpy as np
import pytest
from PIL import Image

from histeclipse_pipeline import night_lights
from histeclipse_pipeline.night_lights import (
    Year,
    bright_land,
    build,
    map_of,
    picture,
    reaches,
    read_lights,
    year_of,
)

if TYPE_CHECKING:
    from pathlib import Path

    import numpy.typing as npt


def tiff(lights: npt.NDArray[np.uint8]) -> bytes:
    """Pack lights as the source does, with its last row and column on the edge."""
    out = io.BytesIO()
    Image.fromarray(np.pad(lights, ((0, 1), (0, 1)))).save(out, "TIFF")
    return out.getvalue()


def test_given_faint_and_bright_cells_then_only_light_above_ten_is_on_the_map() -> None:
    """Haze at the uncertain level is dark; half a bright cell is half as much light."""
    lights = np.array([[10, 10, 63, 63], [9, 10, 10, 0]], dtype=np.uint8)
    # The byte follows the square root: half the light is 0.707 of the way, step 45 of 63.
    assert map_of(lights, 2).tolist() == [[0, 45 * 4]]
    assert map_of(np.full((2, 2), 63, dtype=np.uint8), 2).tolist() == [[252]]


def test_given_a_picture_then_it_gives_the_same_bytes_back() -> None:
    """The WebP loses nothing."""
    cells = (np.arange(64, dtype=np.uint8) * 4).reshape(8, 8)
    with Image.open(io.BytesIO(picture(cells))) as image:
        assert image.format == "WEBP"
        assert np.asarray(image)[..., 0].tolist() == cells.tolist()


def test_given_bright_land_then_its_area_shrinks_with_latitude() -> None:
    """A one-degree cell under 75 degrees north is about 3,300 square kilometres."""
    lights = np.array([[31, 31, 30], [31, 0, 63]], dtype=np.uint8)
    top = 111.195**2 * math.cos(math.radians(74.5))
    low = 111.195**2 * math.cos(math.radians(73.5))
    assert bright_land(lights, 1) == round(2 * (top + low) / 1000)


def test_given_the_sources_grid_then_its_edge_is_left_off(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    """A year is read, shrunk and added up; a grid of another size is refused."""
    monkeypatch.setattr(night_lights, "ROWS", 12)
    monkeypatch.setattr(night_lights, "COLUMNS", 24)
    lights = np.zeros((12, 24), dtype=np.uint8)
    lights[:, 12:] = 63
    usual = Image.MAX_IMAGE_PIXELS
    assert read_lights(tiff(lights)).tolist() == lights.tolist()
    # Raised for the source's own pictures only: other readers keep Pillow's guard.
    assert usual == Image.MAX_IMAGE_PIXELS
    path = tmp_path / "1992.tif"
    _ = path.write_bytes(tiff(lights))
    data, _, north = year_of(path)
    assert north == 75
    with Image.open(io.BytesIO(data)) as image:
        assert np.asarray(image)[..., 0].tolist() == [[0, 252]]
    with pytest.raises(ValueError, match="unexpected grid"):
        _ = read_lights(tiff(lights[:6]))
    with pytest.raises(ValueError, match="or brightness"):
        _ = read_lights(tiff(np.full((12, 24), 64, dtype=np.uint8)))


def test_given_years_then_the_list_pins_each_picture(tmp_path: Path) -> None:
    """The list has each picture's size and SHA-256; the world's file has the land by the year."""
    world = tmp_path / "site" / "night-lights-world.json"
    years = {1993: Year(b"later", 1200, 73.1), 1992: Year(b"first", 1100, 70)}
    assert build(years, tmp_path / "out", world) == 10
    made = cast(
        "dict[str, object]", json.loads((tmp_path / "out" / "night-lights.json").read_text())
    )
    assert made["years"] == [
        [1992, 5, hashlib.sha256(b"first").hexdigest(), 70],
        [1993, 5, hashlib.sha256(b"later").hexdigest(), 73.1],
    ]
    assert (made["columns"], made["rows"], made["north"], made["south"]) == (3600, 1400, 75, -65)
    assert (tmp_path / "out" / "1993.webp").read_bytes() == b"later"
    totals = cast("dict[str, object]", json.loads(world.read_text()))
    assert (totals["first"], totals["last"], totals["bright"]) == (1992, 1993, [1100, 1200])
    assert totals["north"] == [70, 73.1]


def test_given_a_year_seen_only_so_far_north_then_it_says_how_far() -> None:
    """2002's file is empty above 59 degrees: the first lit row gives where its lights begin."""
    lights = np.zeros((20, 4), dtype=np.uint8)
    lights[16:, 1] = 5
    assert reaches(lights, 1) == 59
    with pytest.raises(ValueError, match="without lights"):
        _ = reaches(np.zeros((2, 2), dtype=np.uint8))
