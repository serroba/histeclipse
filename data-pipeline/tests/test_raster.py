"""Reading an image back by its index's description alone (#1319)."""

import io

import numpy as np
import numpy.typing as npt
import pytest
from PIL import Image

from histeclipse_pipeline.raster import (
    DATA,
    Json,
    anomaly_channels,
    as_webp,
    categories,
    constant,
    decode,
    image,
    linear,
    nodes,
    number,
    raster,
    scale_of,
    section,
    trend_channels,
)
from histeclipse_pipeline.water_cycle import Trend, to_png


def _png(pixels: npt.NDArray[np.float64], mode: str) -> bytes:
    out = io.BytesIO()
    Image.fromarray(pixels.astype(np.uint8), mode=mode).save(out, format="PNG")
    return out.getvalue()


def test_reads_a_trend_map_back_within_half_a_step() -> None:
    rng = np.random.default_rng(7)
    slope = rng.uniform(-2.5, 2.5, (181, 361))
    slope[rng.random((181, 361)) < 0.2] = np.nan
    significant = rng.random((181, 361)) < 0.5
    packed = to_png(Trend(slope, significant), 2.0)
    kind = image("<file>", nodes(), trend_channels(), of="maps")
    read = decode(packed, kind, scale_of({"bound": 2.0}, {"bound": 99.0}))
    known = np.isfinite(slope)
    assert np.all(np.isnan(read["R"][~known]))
    within = np.clip(slope[known], -2.0, 2.0)
    assert np.allclose(read["R"][known], within, atol=2 * 2.0 / 255 / 2 + 1e-12)
    flagged: npt.NDArray[np.bool_] = np.equal(read["B"], 255)
    present: npt.NDArray[np.bool_] = np.equal(read["A"], 255)
    assert np.array_equal(flagged, significant & known)
    assert np.array_equal(present, known)
    assert "G" not in read


def test_reads_a_greyscale_image_in_pieces_with_a_byte_for_none() -> None:
    pixels = np.array([[0.0, 1.0, 128.0, 255.0]])
    kind: dict[str, Json] = {
        "files": "x.png",
        "grid": nodes(1, 4),
        "channels": [
            {
                "channel": "L",
                "holds": "height",
                "pieces": [
                    {"bytes": [1, 127], "from": "-depth", "to": 0},
                    {"bytes": [128, 255], "from": 0, "to": 100},
                ],
            }
        ],
        "noData": {"channel": "L", "bytes": [0]},
    }
    read = decode(_png(pixels, "L"), kind, scale_of({"depth": 126.0}))
    expected = np.array([[np.nan, -126.0, 0.0, 100.0]])
    assert np.array_equal(read["L"], expected, equal_nan=True)


def test_a_webp_keeps_every_byte_of_a_png_under_see_through_pixels_too() -> None:
    every = np.arange(256, dtype=np.float64)
    pixels = np.stack([every, every[::-1], np.roll(every, 7), np.where(every < 99, 0, 255)], -1)
    with Image.open(io.BytesIO(as_webp(_png(pixels[None], "RGBA")))) as opened:
        assert opened.format == "WEBP"
        assert np.array_equal(np.asarray(opened), pixels[None])


def test_reads_a_greyscale_webp_and_refuses_one_whose_channels_differ() -> None:
    height: Json = {
        "channel": "L",
        "holds": "height",
        "pieces": [{"bytes": [0, 255], "from": 0, "to": 255}],
    }
    kind: dict[str, Json] = {"files": "x.webp", "grid": nodes(1, 256), "channels": [height]}
    grey = np.arange(256, dtype=np.float64)[None]
    assert np.array_equal(decode(as_webp(_png(grey, "L")), kind, scale_of())["L"], grey)
    with pytest.raises(ValueError, match="channels differ"):
        _ = decode(as_webp(_png(np.eye(3)[None], "RGB")), kind, scale_of())


def test_refuses_a_constant_that_is_not_one_and_an_image_of_another_mode() -> None:
    pixels = np.zeros((1, 2, 4))
    pixels[0, 0, 1] = 7
    with pytest.raises(ValueError, match="not the constant 128"):
        _ = decode(
            _png(pixels, "RGBA"),
            image("x.png", nodes(1, 2), anomaly_channels()),
            scale_of({"bound": 1.0}),
        )
    palette = io.BytesIO()
    Image.new("P", (2, 1)).save(palette, format="PNG")
    with pytest.raises(ValueError, match="mode P"):
        _ = decode(palette.getvalue(), {"channels": []}, scale_of())


def test_reads_a_bound_as_a_number_or_a_name_negated_or_not() -> None:
    scale = scale_of({"bound": 3, "flag": True}, {"bound": 9.0, "other": 1.5})
    assert number(2, scale) == 2.0
    assert number("bound", scale) == 3.0
    assert number("-bound", scale) == -3.0
    assert number("other", scale) == 1.5
    with pytest.raises(KeyError, match="'flag'"):
        _ = number("flag", scale)
    bad: list[Json] = ["", "-", True, None]
    for each in bad:
        with pytest.raises(ValueError, match="a number or a name"):
            _ = number(each, scale)


def test_describes_grids_channels_and_kinds_of_image() -> None:
    assert nodes() == {
        "kind": "nodes",
        "rows": 181,
        "columns": 361,
        "north": 90.0,
        "west": -180.0,
        "step": 1.0,
    }
    assert section("section.levels", 160, 120.0, 280.0)["step"] == 1.0
    assert linear("R", "x", 0, 1, "m")["units"] == "m"
    assert "units" not in linear("R", "x", 0, 1)
    assert constant("B", 255, "nothing") == {"channel": "B", "holds": "nothing", "constant": 255}
    assert categories("B", "b", {255: "yes", 0: "no"})["categories"] == {"0": "no", "255": "yes"}
    plain = image("x.png", nodes(), [DATA], no_data=None)
    assert "of" not in plain
    assert "noData" not in plain
    assert raster(plain) == {"images": [plain]}
