import dataclasses
import io
import re

import numpy as np
import pytest
from PIL import Image

from histeclipse_pipeline.m87_pictures import (
    CUTS,
    LONGEST,
    cut_picture,
    floored,
    jet_alone,
    lifted,
    placed,
    unframed,
)


def test_every_picture_is_pinned_and_holds_the_nucleus() -> None:
    assert [cut.key for cut in CUTS] == ["alma", "vlba", "gmva", "eht"]
    for cut in CUTS:
        assert re.fullmatch(r"eso\d{4}[a-z]", cut.page)
        assert re.fullmatch(r"[0-9a-f]{64}", cut.sha256)
        across, down = placed(cut).core
        assert 0 < across < 1
        assert 0 < down < 1


def test_each_picture_lies_inside_the_one_before_as_the_page_has_it() -> None:
    # `src/features/milkyWay/heart/m87Pictures.ts` lays them in space by these numbers.
    lies = {cut.key: placed(cut) for cut in CUTS}
    widths = [lies[cut.key].width for cut in CUTS]
    assert widths == sorted(widths, reverse=True)
    assert lies["alma"].width == pytest.approx(20.224)
    assert lies["alma"].core == pytest.approx((0.07228, 0.86994), abs=1e-5)
    assert lies["vlba"].width == pytest.approx(5.5764e-3, rel=1e-4)
    assert lies["gmva"].width == pytest.approx(1.65672e-3, rel=1e-4)
    assert lies["eht"].width == pytest.approx(172.13e-6, rel=1e-4)
    assert lies["eht"].core == pytest.approx((0.5, 0.495))


def test_an_even_backdrop_goes_and_the_brightest_stays() -> None:
    made = floored(np.array([[[14.0, 10, 0], [255, 255, 255]]]))
    assert np.array_equal(made, [[[0, 0, 0], [255, 255, 255]]])


def test_a_grey_backdrop_goes_from_a_red_picture_but_not_its_white_heart() -> None:
    made = lifted(np.array([[[60.0, 60, 60], [200, 40, 30], [255, 250, 245]]]))
    assert np.array_equal(made, [[[0, 0, 0], [170, 10, 0], [255, 250, 245]]])


def test_only_the_jet_is_kept_of_the_composite() -> None:
    pixels = np.zeros((800, 1000, 3))
    pixels[...] = (240, 60, 40)
    made = jet_alone(pixels)
    assert not np.any(made[:1, :1])  # what lies above
    assert not np.any(made[700:701, 10:11])  # the label
    assert np.any(made[500:501, 500:501] > 150)  # the jet


def test_an_insets_white_lines_take_the_colours_beside_them() -> None:
    pixels = np.zeros((1000, 600, 3))
    pixels[...] = (120, 20, 90)
    pixels[:, 300] = 255
    made = unframed(pixels)
    assert not np.any(made[:1, :1])
    assert np.allclose(made[500:501, 290:310], (120, 20, 90))
    assert np.allclose(pixels[500:501, 300:301], 255)


def test_a_cut_is_cleaned_shrunk_and_written_as_webp() -> None:
    page = Image.new("RGB", (3000, 2000), (14, 14, 14))
    page.paste((250, 180, 60), (1000, 500, 2000, 1500))
    out = io.BytesIO()
    page.save(out, "PNG")
    cut = dataclasses.replace(CUTS[-1], box=(0, 0, 2400, 2000), clean=floored)
    with Image.open(io.BytesIO(cut_picture(out.getvalue(), cut))) as made:
        assert made.format == "WEBP"
        assert made.size == (LONGEST, 1000)
        corner = made.convert("RGB").getpixel((5, 5))
        middle = made.convert("RGB").getpixel((750, 500))
    assert isinstance(corner, tuple)
    assert max(corner) < 6
    assert isinstance(middle, tuple)
    assert middle[0] > 230
