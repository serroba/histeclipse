"""The sphere of the oldest light (#1951): Planck's map of the microwave background, as a texture.

The source is the Planck 2018 (release 3) SMICA map, the one component separation keeps of the
microwave background with the Galaxy's own glow taken out (Planck 2018 results IV), pinned by
checksum. Its in-painted temperature fills the strip along the Galactic plane where the Galaxy is
too bright to see through, so the sphere has no hole; Planck makes it for pictures, not science.

The map is HEALPix, on the sky in Galactic coordinates. The texture is an equirectangular grid in
equatorial coordinates, as the site places galaxies: column by right ascension from 0 h eastward,
row by declination from +90° at the top. Each texel is the temperature there, smoothed to about a
third of a degree first, as Planck's own pictures are, as grey: 128 the mean, each step
``CLIP_MICROKELVIN / 127`` warmer or cooler, clipped at that many microkelvin. The ripples are
about 1 part in 100,000 of the 2.7 kelvin; the site colours and strengthens them.
"""

from __future__ import annotations

import io
import math
from typing import TYPE_CHECKING, cast

import numpy as np
from PIL import Image

from histeclipse_pipeline.planet_maps import checked, download

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.arrays import FloatArray

URL = (
    "https://irsa.ipac.caltech.edu/data/Planck/release_3/all-sky-maps/maps/component-maps/cmb/"
    "COM_CMB_IQU-smica_2048_R3.00_full.fits"
)
SHA256 = "60952c645eb33d151905ddf5837477e15ca02a3261feca4ceca3c3feece4f9ac"
#: The in-painted temperature, K_CMB: the map with the Galactic plane filled.
COLUMN = "I_STOKES_INP"
#: The texture's width; its height is half.
WIDTH = 2048
#: Averaged to this HEALPix resolution before sampling: pixels of about 7 arcmin, a texel's size.
NSIDE = 512
#: Smoothed to this width, arcmin, before sampling: the finest ripples and the noise hide the
#: patches at the scale the eye reads, a degree or so, as Planck's own pictures smooth them.
SMOOTHING_ARCMIN = 20.0
#: Grey's range either side of the mean, microkelvin: about three times the smoothed ripples'
#: typical size, so only the strongest few clip.
CLIP_MICROKELVIN = 250.0
QUALITY = 88


def grid(width: int) -> tuple[FloatArray, FloatArray]:
    """Each texel's centre: right ascension and declination, degrees, rows from the north."""
    height = width // 2
    ra = (np.arange(width) + 0.5) * 360.0 / width
    dec = 90.0 - (np.arange(height) + 0.5) * 180.0 / height
    ras, decs = np.meshgrid(ra, dec)
    return cast("FloatArray", ras), cast("FloatArray", decs)


def grey(kelvin: FloatArray) -> FloatArray:
    """Temperatures about their mean as grey, 128 the mean, clipped at ``CLIP_MICROKELVIN``."""
    micro = (kelvin - float(np.mean(kelvin))) * 1e6
    return np.clip(np.round(128.0 + micro * 127.0 / CLIP_MICROKELVIN), 1.0, 255.0)


def cmb_texture(sky: FloatArray, width: int = WIDTH) -> Image.Image:
    """Make the texture of a Galactic HEALPix map ``sky`` (ring order, kelvin), ``width`` wide."""
    import healpy as hp  # noqa: PLC0415 - heavy, only for this command

    nside = hp.npix2nside(sky.size)
    coarse = hp.ud_grade(sky, NSIDE) if nside > NSIDE else sky
    # The ripples alone: smoothed with its 2.7 kelvin still in, they would be lost to rounding.
    ripples = coarse - float(np.mean(coarse))
    coarse = hp.smoothing(ripples, fwhm=math.radians(SMOOTHING_ARCMIN / 60.0))
    ras, decs = grid(width)
    rotator = hp.Rotator(coord=["C", "G"])
    theta, phi = rotator(np.radians(90.0 - decs.ravel()), np.radians(ras.ravel()))
    values = hp.get_interp_val(coarse, theta, phi)
    shades = grey(values.reshape(ras.shape)).astype(np.uint8)
    return Image.fromarray(shades, "L").convert("RGB")


def webp(image: Image.Image) -> bytes:
    """Encode the texture as WebP."""
    buffer = io.BytesIO()
    image.save(buffer, "WEBP", quality=QUALITY, method=6)
    return buffer.getvalue()


def read_sky(path: Path) -> FloatArray:  # pragma: no cover - needs the 2 GB map
    """Read the in-painted temperature from the SMICA file at ``path``, in ring order."""
    import healpy as hp  # noqa: PLC0415
    from astropy.io import fits  # noqa: PLC0415

    with fits.open(path, memmap=True) as hdus:
        names = list(hdus[1].columns.names)
    # read_map gives ring order whatever the file's own.
    return hp.read_map(path, field=names.index(COLUMN))


def fetch_cmb_sky(out: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Write the sphere's texture to ``out``, from the map cached in ``cache``; its width."""
    path = cache / URL.rsplit("/", 1)[1]
    if not path.exists():
        download(URL, path)
    image = cmb_texture(read_sky(checked(path, SHA256)))
    out.parent.mkdir(parents=True, exist_ok=True)
    _ = out.write_bytes(webp(image))
    return image.width
