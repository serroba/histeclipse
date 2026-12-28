"""Haze, smoke and dust (#507): each year from its months, on squares of a degree, by area."""

import hashlib
import io
import json
from typing import TYPE_CHECKING, cast

import h5py
import numpy as np
import pytest
from PIL import Image

from histeclipse_pipeline.haze import (
    LAST,
    NODES,
    STEP,
    YEARS,
    build,
    curves,
    digest,
    mean_over,
    read_months,
    request,
    to_squares,
    yearly,
)

if TYPE_CHECKING:
    from pathlib import Path

    import numpy.typing as npt

ROWS, COLUMNS = NODES
LATITUDE = (90 - STEP * np.arange(ROWS)).astype(np.float64)
LONGITUDE = (STEP * np.arange(COLUMNS)).astype(np.float64)


def _file(months: npt.NDArray[np.float32], longitude: npt.NDArray[np.float64] = LONGITUDE) -> bytes:
    out = io.BytesIO()
    with h5py.File(out, "w") as made:
        for name, held in (("latitude", LATITUDE), ("longitude", longitude), ("aod550", months)):
            _ = made.create_dataset(name, data=held)
    return out.getvalue()


def test_given_the_request_then_it_names_every_month_once() -> None:
    """Twenty-three years of twelve months of one quantity."""
    asked = request()
    assert asked["year"] == [str(year) for year in range(2003, LAST + 1)]
    assert asked["month"] == [
        "01",
        "02",
        "03",
        "04",
        "05",
        "06",
        "07",
        "08",
        "09",
        "10",
        "11",
        "12",
    ]


def test_given_a_file_then_its_grid_and_months_are_checked() -> None:
    """A map missing, or turned to start elsewhere, is refused before it is drawn wrongly."""
    months = np.full((len(YEARS) * 12, *NODES), 0.25, dtype=np.float32)
    held = read_months(_file(months))
    assert held.shape == months.shape
    assert digest(held) == hashlib.sha256(months.tobytes()).hexdigest()
    with pytest.raises(ValueError, match="grid"):
        _ = read_months(_file(months[:1], np.flip(LONGITUDE)))
    with pytest.raises(ValueError, match="missing"):
        _ = read_months(_file(months[:12]))


def test_given_a_slope_then_each_square_is_read_at_its_middle() -> None:
    """Depth that rises evenly to the north stays so, and the last square wraps to Greenwich."""
    up = np.broadcast_to(LATITUDE[:, None], NODES)[None].astype(np.float64)
    made = to_squares(up)
    assert made.shape == (1, 180, 360)
    assert made[0, :, 0] == pytest.approx([89.5 - row for row in range(180)])
    one = np.zeros((1, *NODES))
    one[0, :, 0] = 1.0
    assert to_squares(one)[0, 90, 359:] == pytest.approx([1 / 3])


def test_given_boxes_then_they_are_averaged_by_area_to_their_edges() -> None:
    """The north with twice the south's haze is one more than it; polar haze is left out."""
    maps = np.where(LATITUDE > 0, 2.0, 1.0)[:, None] * np.ones(COLUMNS)
    maps[LATITUDE == 0] = 1.5
    maps[np.abs(LATITUDE) > 60] = 9.0
    made = curves(maps[None])
    assert cast("list[float]", made["difference"]) == pytest.approx([1.0], abs=0.01)
    assert made["southAsia"] == [2.0]
    west = np.where(LONGITUDE <= 100, 1.0, 5.0) * np.ones((ROWS, 1))
    assert mean_over(west[None], 5, 40, 65, 100).tolist() == pytest.approx([1.0])


def test_given_the_months_then_the_maps_and_curves_are_written(tmp_path: Path) -> None:
    """The south clears by 0.1 in ten years, clearly; the north only wavers."""
    years = np.arange(len(YEARS), dtype=np.float64)
    south = 0.5 - 0.01 * years + np.resize([0.001, -0.001], len(YEARS))
    north = 0.4 + np.resize([0.02, 0.02, -0.02, -0.02], len(YEARS))
    level = np.where(LATITUDE[None, :] < 0, south[:, None], north[:, None])
    months = np.repeat(level, 12, axis=0)[:, :, None] * np.ones(COLUMNS)
    assert yearly(months.astype(np.float32)).shape == (len(YEARS), *NODES)
    size = build(months.astype(np.float32), tmp_path / "out", tmp_path / "site")
    index = cast(
        "dict[str, list[list[object]]]", json.loads((tmp_path / "out/haze.json").read_text())
    )
    assert [row[0] for row in index["years"]] == YEARS
    assert size == sum(path.stat().st_size for path in (tmp_path / "out").glob("*.webp"))
    kept = (tmp_path / "out" / f"{LAST}.webp").read_bytes()
    assert index["years"][-1] == [LAST, len(kept), hashlib.sha256(kept).hexdigest()]
    world = cast("dict[str, float]", json.loads((tmp_path / "site/index.json").read_text()))
    assert world["thickening"] == 0
    assert world["clearing"] == pytest.approx(50, abs=1)
    with Image.open(io.BytesIO((tmp_path / "site/change.webp").read_bytes())) as image:
        # Less by a tenth on a scale from -0.3 to 0.2, and clear.
        assert image.convert("RGB").getpixel((0, 150)) == (103, 255, 0)
    with Image.open(io.BytesIO((tmp_path / "site/average.webp").read_bytes())) as image:
        assert image.size == (360, 180)
