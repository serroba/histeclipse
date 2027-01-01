"""The pictures between M87 and its black hole, for the zoom from one to the other.

Four pictures from ESO's archive, CC BY 4.0, each cut down to what was seen: the frames, labels
and backdrops their makers added for print are taken away, so that each can be laid in space at
its own size over the one before it (``src/features/milkyWay/heart/m87Pictures.ts``). Every one is
placed by where M87's nucleus is in it, and sized by a paper's own scale, not by the page's: the
field ESO's page gives ALMA's picture, 0.06 arcminutes, is six times too small for the jet in it.

The files fetched are pinned by their SHA-256. Nothing is painted in but the thin white lines of
one inset, which take the colours either side of them.
"""

import hashlib
import io
from dataclasses import dataclass
from typing import TYPE_CHECKING

import numpy as np
from PIL import Image

from histeclipse_pipeline.telescope_pictures import (
    _download,  # pyright: ignore[reportPrivateUsage]
)

if TYPE_CHECKING:
    from collections.abc import Callable
    from pathlib import Path

    from numpy.typing import NDArray

    type Pixels = NDArray[np.float64]

#: Where each large file is fetched from.
FILES = "https://cdn.eso.org/images/large"
FOLDER = "m87"
#: The longest side served.
LONGEST = 1200
QUALITY = 84

#: Arcseconds in a light-year at 55 million light-years, the distance ESO's own bars take.
ARCSEC_PER_LY = 206_264.806 / 55e6


@dataclass(frozen=True)
class Cut:
    """A picture, the part of it kept, and where M87's nucleus is, all in the file's pixels."""

    key: str
    #: ESO's picture it is cut from.
    page: str
    sha256: str
    #: Left, top, right, bottom.
    box: tuple[int, int, int, int]
    #: The nucleus: across, down.
    core: tuple[float, float]
    arcsec_per_pixel: float
    clean: Callable[[Pixels], Pixels]


def floored(pixels: Pixels, floor: float = 14) -> Pixels:
    """Take a faint even backdrop away, so that no frame shows where the picture is laid."""
    return np.clip(pixels - floor, 0, None) * (255 / (255 - floor))


def lifted(pixels: Pixels) -> Pixels:
    """Take a grey backdrop from a picture in reds: what is alike in all three colours.

    The brightest part of the jet is near white itself, and stays as it is.
    """
    grey = pixels.min(axis=2, keepdims=True)
    bright = np.clip((pixels[..., :1] - 235) / 20, 0, 1)
    return (pixels - grey) * (1 - bright) + pixels * bright


#: The label lies left of this and below this, in shares of the picture's width.
LABEL = (0.0335, 0.64)


def jet_alone(pixels: Pixels) -> Pixels:
    """Keep the VLBA's jet: not the backdrop, ALMA's jet above it, nor the label by it."""
    height, width = len(pixels), len(pixels[0:1].reshape(-1, 3))
    down = np.arange(height, dtype=np.float64)[:, None] / width
    across = np.arange(width, dtype=np.float64)[None, :] / width
    cleaned = lifted(pixels)
    cleaned[(down < 0.215 - 0.4 * across) | ((across < LABEL[0]) & (down > LABEL[1]))] = 0
    return floored(cleaned)


def unframed(pixels: Pixels) -> Pixels:
    """Paint out an inset's thin white frame and the lines to it, from the colours beside them."""
    # The inset itself, up to its frame: it stands clear of the jet, in the picture's corner.
    pixels = pixels.copy()
    pixels[: 1318 - 540, : 1072 - 960] = 0
    filled = pixels.copy()
    line = pixels.min(axis=2) > pixels.max(axis=2) * 0.72
    line &= pixels.max(axis=2) > 60  # noqa: PLR2004 - darker than this nothing shows
    for _ in range(2):
        line |= np.roll(line, 1, 0) | np.roll(line, -1, 0)
        line |= np.roll(line, 1, 1) | np.roll(line, -1, 1)
    while line.any():
        total = np.zeros_like(filled)
        count = np.zeros(line.shape)
        for step, axis in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
            known = np.roll(~line, step, axis)
            total += np.roll(filled, step, axis) * known[..., None]
            count += known
        edge = line & (count > 0)
        if not edge.any():
            break
        filled[edge] = total[edge] / count[edge][:, None]
        line &= ~edge
    return filled


CUTS = (
    # ALMA at 1.3 mm. Its knots lie on those of Hubble's picture of the jet (D 2.8 arcseconds from
    # the nucleus, A 12.4, C 17.6), and on Goddi et al. 2021's figure 1, at this many a pixel.
    Cut(
        "alma",
        "eso2105d",
        "d52f41c5d3de7c80a8f5367b1ad5ec99cdf45d5057f0e69ebcd27753a5dd4c94",
        (180, 820, 3340, 2460),
        (408.4, 2246.7),
        0.0064,
        floored,
    ),
    # The VLBA at 7 mm. ESO's bar: 650 pixels are a quarter of a light-year; the jet is then as
    # wide as in Kravchenko et al. 2020's figure 1.
    Cut(
        "vlba",
        "eso2105c",
        "c396cb697566808a619eba181f8046ee951315bfecc7abf9d546ad00b3f1eb6b",
        (1320, 1707, 5186, 4542),
        (2019.6, 3713.3),
        0.25 * ARCSEC_PER_LY / 650,
        jet_alone,
    ),
    # The Global Millimetre VLBI Array at 3.5 mm, to Lu et al. 2023's figure 1b: two knots of the
    # jet, 354 and 458 millionths of an arcsecond from the core, are 496 and 651 pixels from it.
    Cut(
        "gmva",
        "eso2305a",
        "6dcf8120946a287078e10610d4d5896e8f11baec22d79f35d83e0100f708b874",
        (960, 540, 3300, 1960),
        (1243.2, 1706.6),
        0.708e-6,
        unframed,
    ),
    # The Event Horizon Telescope at 1.3 mm: its ring, 976 pixels across where it is brightest, is
    # 42 millionths of an arcsecond (EHT 2019).
    Cut(
        "eht",
        "eso1907a",
        "dec83728157a12b10d97a2122798868917a3baba021f3579edd467ce700a7a64",
        (1700, 0, 5700, 4000),
        (3700, 1980),
        42e-6 / 976,
        floored,
    ),
)


@dataclass(frozen=True)
class Placed:
    """What the page needs to lay a picture in space."""

    key: str
    #: Arcseconds on the sky.
    width: float
    height: float
    #: The nucleus, as shares of the picture's width and height from its top left.
    core: tuple[float, float]


def placed(cut: Cut) -> Placed:
    """Say how large a cut is on the sky, and where the nucleus is in it."""
    left, top, right, bottom = cut.box
    return Placed(
        cut.key,
        (right - left) * cut.arcsec_per_pixel,
        (bottom - top) * cut.arcsec_per_pixel,
        ((cut.core[0] - left) / (right - left), (cut.core[1] - top) / (bottom - top)),
    )


def cut_picture(data: bytes, cut: Cut) -> bytes:
    """Cut, clean and shrink a picture, as a WebP."""
    Image.MAX_IMAGE_PIXELS = None
    with Image.open(io.BytesIO(data)) as image:
        pixels = np.asarray(image.convert("RGB").crop(cut.box), dtype=np.float64)
    cleaned = np.clip(cut.clean(pixels), 0, 255).astype(np.uint8)
    made = Image.fromarray(cleaned)
    made.thumbnail((LONGEST, LONGEST), Image.Resampling.LANCZOS)
    out = io.BytesIO()
    made.save(out, "WEBP", quality=QUALITY, method=6)
    return out.getvalue()


def fetch_pictures(public: Path, cache: Path) -> list[Placed]:  # pragma: no cover - needs network
    """Fetch every picture, write its cut, and give where each lies."""
    cache.mkdir(parents=True, exist_ok=True)
    folder = public / "pictures" / FOLDER
    folder.mkdir(parents=True, exist_ok=True)
    for cut in CUTS:
        kept = cache / f"{cut.page}.jpg"
        if not kept.exists():
            _ = kept.write_bytes(_download(f"{FILES}/{cut.page}.jpg"))
        data = kept.read_bytes()
        if hashlib.sha256(data).hexdigest() != cut.sha256:
            message = f"{cut.page}: not the file these cuts were measured on"
            raise ValueError(message)
        _ = (folder / f"{cut.key}.webp").write_bytes(cut_picture(data, cut))
    return [placed(cut) for cut in CUTS]
