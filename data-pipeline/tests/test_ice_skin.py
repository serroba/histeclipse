"""The snowball ice's skin: three photographed sets' shading and normals, packed (#1573)."""

from __future__ import annotations

import io
from typing import TYPE_CHECKING

import numpy as np
from PIL import Image

if TYPE_CHECKING:
    from histeclipse_pipeline.arrays import FloatArray

from histeclipse_pipeline.ice_skin import SPREAD, brightness, detail, packed, skin, webp


def test_brightness_weighs_green_most_as_the_eye_does() -> None:
    rgb = np.array([[[255.0, 0.0, 0.0], [0.0, 255.0, 0.0], [0.0, 0.0, 255.0]]])
    red, green, blue = (float(value) for value in brightness(rgb)[0].tolist())  # pyright: ignore[reportAny]
    assert green > red > blue


def test_a_maps_shading_is_kept_about_mid_grey_its_colour_dropped() -> None:
    # Mossy green and plain grey with the same pattern of light give the same detail.
    pattern = np.array([[0.0, 1.0], [1.0, 0.0]])
    grey = np.stack([100.0 + 50.0 * pattern] * 3, axis=-1)
    green = np.stack(
        [20.0 + 10.0 * pattern, 100.0 + 50.0 * pattern, 20.0 + 10.0 * pattern], axis=-1
    )
    assert np.allclose(detail(grey), detail(green))
    assert float(detail(grey).mean()) == 128.0
    assert np.allclose(detail(grey).std(), SPREAD)
    # A flat map has no shading: all mid-grey.
    flat = detail(np.full((2, 2, 3), 77.0))
    assert float(flat.min()) == float(flat.max()) == 128.0


def test_three_sets_pack_into_a_detail_and_a_normals_texture() -> None:
    side = 4
    rng = np.random.default_rng(1)
    maps = [rng.uniform(0.0, 255.0, (side, side, 3)) for _ in range(5)]
    snow, snow_normal, ice, ice_normal, grain = maps
    details, normals = skin(snow, snow_normal, ice, ice_normal, grain)
    assert details.mode == "RGB"
    assert normals.mode == "RGBA"
    pixels = np.asarray(normals, dtype=np.float64)
    assert np.allclose(pixels[..., 0], snow_normal[..., 0].round())
    assert np.allclose(pixels[..., 3], ice_normal[..., 1].round())
    shading = np.asarray(details, dtype=np.float64)
    assert np.allclose(shading[..., 2], detail(grain).round())


def test_packed_channels_come_back_out_of_webp() -> None:
    image = packed([np.full((8, 8), 200.0), np.full((8, 8), 50.0), np.full((8, 8), 128.0)])
    with Image.open(io.BytesIO(webp(image))) as back:
        assert back.size == (8, 8)
        pixels: FloatArray = np.asarray(back, dtype=np.float64)
        assert abs(float(pixels[4:5, 4:5, 0].mean()) - 200.0) < 6.0
