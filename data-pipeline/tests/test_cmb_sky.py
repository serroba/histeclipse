"""The sphere of the oldest light: Planck's map as an equatorial texture (#1951)."""

from __future__ import annotations

import healpy as hp
import numpy as np

from histeclipse_pipeline.cmb_sky import CLIP_MICROKELVIN, cmb_texture, grey, grid

#: The Galactic north pole in equatorial coordinates, J2000, degrees.
NORTH_POLE_RA, NORTH_POLE_DEC = 192.85948, 27.12825


def test_texels_run_east_from_0h_and_south_from_the_pole() -> None:
    ras, decs = grid(8)
    assert ras.shape == (4, 8)
    assert ras[0, 0] == 22.5
    assert ras[0, -1] == 337.5
    assert decs[0, 0] == 67.5
    assert decs[-1, 0] == -67.5


def test_grey_centres_the_mean_and_clips_at_the_range() -> None:
    kelvin = 2.7255 + np.array([0.0, 1e-6 * CLIP_MICROKELVIN, -1e-6 * CLIP_MICROKELVIN, 1.0, -1.0])
    shades = grey(kelvin - float(np.mean(kelvin)) + 2.7255)
    assert shades.min() >= 1
    assert shades.max() <= 255
    assert grey(np.array([2.0, 2.0])).tolist() == [128.0, 128.0]


def test_a_galactic_map_lands_where_its_equatorial_directions_are() -> None:
    nside = 32
    theta, _ = hp.pix2ang(nside, np.arange(hp.nside2npix(nside), dtype=np.int64))
    # Warmest at the Galactic north pole, coolest at the south: a dipole along its axis.
    sky = 2.7255 + 1e-4 * np.cos(theta)
    image = cmb_texture(sky, width=64)
    assert image.size == (64, 32)
    shades = np.asarray(image, dtype=np.float64)[..., 0]

    def at(ra: float, dec: float) -> float:
        row, column = int((90 - dec) / 180 * 32), int(ra / 360 * 64)
        pixel = image.getpixel((column, row))
        assert isinstance(pixel, tuple)
        return float(pixel[0])

    # Warmest at the Galactic north pole's place on the equatorial sky, coolest at the south's.
    assert at(NORTH_POLE_RA, NORTH_POLE_DEC) > 160
    assert at(NORTH_POLE_RA - 180, -NORTH_POLE_DEC) < 96
    # 100 microkelvin either way is about 36 steps of grey either side of 128.
    assert shades.max() - shades.min() > 60
