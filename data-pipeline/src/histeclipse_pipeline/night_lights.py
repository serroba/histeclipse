"""The lights people leave on at night, a map for each year from 1992 to 2024 (#2081).

From [Li et al.'s harmonised night lights](harmonizedNightLights), CC BY 4.0: a brightness from 0
to 63 every 30 arc-seconds, 75 degrees north to 65 south. Two families of satellites saw them, one
to 2013 and one since. The makers brought the newer one's figures onto the older one's scale.

They call figures under 10 uncertain ([Li et al. 2020](li2020NightLights)), and it shows: from 2016
to 2017 the land brighter than 7 grows by two thirds, as faint light around towns comes and goes.
So the maps, for Histeclipse Earth, add up only the light above 10. The world's total, for the
site itself, counts only land brighter than 30, where the makers find the years compare best.

Some years' files stop short in the north: 2002's has no light at all above 59 degrees, where the
years on either side have cities. So each year says how far north its lights reach.
"""

import hashlib
import io
import json
import math
from concurrent.futures import ProcessPoolExecutor
from typing import TYPE_CHECKING, NamedTuple, cast

import numpy as np
from PIL import Image

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.header import header

if TYPE_CHECKING:
    from collections.abc import Mapping
    from pathlib import Path

    import numpy.typing as npt

    from histeclipse_pipeline.sky import Json

#: Each year's file at https://ndownloader.figshare.com/files/ and its SHA-256.
FILES = "https://ndownloader.figshare.com/files/"
PINS: dict[int, tuple[str, str]] = {
    1992: ("17626052", "0769de05f9b8db661fb498ccd4fd52ab7c2f510e8822bd05a5ec4888375e1136"),
    1993: ("17626055", "7bde6c215dd64f48bb030b95a2733b349eb797015c73a40e8b9672620b5c8e65"),
    1994: ("17626061", "49254234bf54875f0ec5177361b53e20660378c9a9090429118b6f4d76948e58"),
    1995: ("17626067", "cbb8c4270915b78741ace77a0c3c71822882a1492af381e61ad71a9d87e5de93"),
    1996: ("17626070", "1383aae431e9a071aa1e37752bf7e67444feeb26b9e1609e94e3a91a00f192b4"),
    1997: ("17626073", "63ccd5e6ff6600e3285f476d9db5f3b74070506a1ea792e8575a6537eaeaaf08"),
    1998: ("17626079", "c0f57cccae6e3ac49d411aaf9faf59ea34e87f56d6e4f97c5ef316f0f9098a95"),
    1999: ("17626082", "da84e6ebd9287c026ec8a7cfa5bb3052dcc1012c5a07a26b76c0c4125b6ca874"),
    2000: ("17626085", "277c83af924d874605ab74eb5185d86a83bb64471584c7eb8f8f7a3cf790759a"),
    2001: ("17626088", "ae533dbabbbc8bedff0c4e42c92fd25448392bd0d4189fb6ef4cc418058c1c49"),
    2002: ("17626091", "c79bbb0014dc8d6d66544babcefd25f9a556849efe31a553ae2078b8b3dfd52d"),
    2003: ("17626094", "4c034f54ffb577d858ddcb129f3b099f5edca6cff0bde2f728f8dfbafca772ad"),
    2004: ("17626097", "376af27e6a3cd730876db71f0b89826ca2205eb95338ed7c1af2fb768a9ed9d1"),
    2005: ("17626100", "954b51f8907f173e9691cd7c9ee4806420f42b0f32fa6946d128517db36f8277"),
    2006: ("17626103", "f2d61acbcfdcc82f2a6864333248d93cbf49ee24e0151f17c538bed02aa28e8d"),
    2007: ("17626109", "e6d7d3574d8a8f8ec3c925f3c45643eb929b4f2c1dcd83c18993c8cd22967ff4"),
    2008: ("17626016", "66b59f7be9379749f64e09559afd44bb14793c2c8463a15aa6e5b0080f339171"),
    2009: ("17626019", "bd5fe071adee5e4adb575fa99155c40fda96ab939ef2b22f323695d56ec8fd42"),
    2010: ("17626022", "4b586f3a0e1cf06e729e72e4fa67dac6608632dd516e2371c85dd7c9a8e2f22c"),
    2011: ("17626025", "66039870b662ef4d090f6212379d946f90c3e69c6e2fa0422b9e4e5f5fa6523f"),
    2012: ("17626031", "c8cc3244a3ab26bd17e987c8c1e3501430f5542b201b9b12e4911be4ee2fa1f4"),
    2013: ("17626034", "81e33f3a191c4c50b87be8414463b60405e159b9f2409266a17a332996a3bf6d"),
    2014: ("57065276", "f785e5093e6a133f012589200de741c935f1039da0b157ef5e4ade8e9b866694"),
    2015: ("57065321", "be4f2664b820805e275220b4f12f64ee0dd4026f34a3358be2d6121f20d7602c"),
    2016: ("57065291", "2bd518ac99d327cdac7525a7e71afe38312013e1c95bcec7a30c752fc6419966"),
    2017: ("57065282", "502116867984f7ec7ec085f27ed5d09d843323a811e238ce29ddcd35d569da9c"),
    2018: ("57065288", "03e787fc1eea462f46d3c88d4935cd71c5cc381289dca8ea101a100f54091319"),
    2019: ("57065285", "20bf7432ee02268791621ae700b291949e4a3b4ae641446aadc7525c2047b42e"),
    2020: ("57065297", "099d73bb65c7f399feec58cf28a9f119e2e9bcd339be03b03f2b0c5860ab466d"),
    2021: ("57065294", "8a5543791227926ef67452df11dc557b51dc113df64d62ea15e9db1deb39797f"),
    2022: ("57065303", "864f8423b7c192a43e25e9f3fe532fe9ccd4fa099feed3489e9f394781e368dc"),
    2023: ("57065300", "0158178834e45b596e7f21f7a8bb0621270e22444ff5520624be6a53bf9d2cf7"),
    2024: ("57065306", "a7fc013c99a2e4cca4fa0472198b2ce53f97a87d070ab499dbb4c2933bc8a31d"),
}
ACCESSED = "2026-12-26"
CREDIT = (
    "Li, Zhou, Zhao and Zhao (2020), Harmonization of DMSP and VIIRS nighttime light data from "
    "1992-2024 at the global scale, version 10 of August 2025 (figshare, "
    "doi:10.6084/m9.figshare.9828827.v10), "
    "CC BY 4.0"
)
LICENCE = "CC BY 4.0"
#: The last year of the older satellites; the newer ones' figures are made to match theirs.
OLDER_TO = 2013
#: The source's cells in a degree, and its rows and columns without the last of each, which lie
#: on the edge (the last column is the first one again).
PER_DEGREE, ROWS, COLUMNS = 120, 16_800, 43_200
NORTH, SOUTH = 75, -65
#: How many of the source's cells go into one of the map's each way: a tenth of a degree.
STEP = 12
#: The brightest figure; what the maps add up only light above; what counts as bright.
BRIGHTEST, FROM, BRIGHT = 63, 10, 30
#: The map's steps of brightness, and what each is worth in a picture's byte.
LEVELS, WORTH = 63, 4
#: The Earth's mean radius, in kilometres.
RADIUS = 6371.0088
#: The world's bright land is given to the thousand square kilometres.
THOUSAND = 1000


def read_lights(data: bytes) -> npt.NDArray[np.uint8]:
    """Read a year's brightness from its GeoTIFF, the edge's row and column left off."""
    # The source's pictures are larger than Pillow takes from strangers; these are pinned.
    usual = Image.MAX_IMAGE_PIXELS
    Image.MAX_IMAGE_PIXELS = (ROWS + 1) * (COLUMNS + 1)
    try:
        with Image.open(io.BytesIO(data)) as image:
            lights = np.asarray(image)
    finally:
        Image.MAX_IMAGE_PIXELS = usual
    if lights.shape != (ROWS + 1, COLUMNS + 1) or lights.min() < 0 or lights.max() > BRIGHTEST:
        message = f"night lights: unexpected grid {lights.shape} or brightness"
        raise ValueError(message)
    return lights[:ROWS, :COLUMNS].astype(np.uint8)


def bright_land(lights: npt.NDArray[np.uint8], per_degree: int = PER_DEGREE) -> int:
    """Add up the land brighter than ``BRIGHT``, in thousands of square kilometres."""
    side = math.radians(1 / per_degree)
    land = 0.0
    for row in range(len(lights)):
        middle = math.radians(NORTH) - side * (row + 0.5)
        land += (
            np.count_nonzero(lights[row : row + 1] > BRIGHT)
            * (RADIUS * side) ** 2
            * math.cos(middle)
        )
    return round(land / THOUSAND)


def reaches(lights: npt.NDArray[np.uint8], per_degree: int = PER_DEGREE) -> float:
    """Give the latitude of the northernmost light, to a tenth of a degree."""
    for row in range(len(lights)):
        if np.count_nonzero(lights[row : row + 1]):
            return round(NORTH - row / per_degree, 1)
    message = "a year without lights"
    raise ValueError(message)


def map_of(lights: npt.NDArray[np.uint8], step: int = STEP) -> npt.NDArray[np.uint8]:
    """Shrink a year to the map: each cell's mean light above ``FROM``, as a picture's bytes.

    The bytes follow the square root of the light, so the small towns keep steps of their own.
    """
    height, width = cast("tuple[int, int]", lights.shape)
    rows, columns = height // step, width // step
    above = np.maximum(lights, FROM).astype(np.float32) - FROM
    mean = above.reshape(rows, step, columns, step).mean(axis=(1, 3)) / (BRIGHTEST - FROM)
    return (np.round(np.sqrt(mean) * LEVELS) * WORTH).astype(np.uint8)


def picture(cells: npt.NDArray[np.uint8]) -> bytes:
    """Pack a map as a lossless WebP."""
    out = io.BytesIO()
    Image.fromarray(cells).convert("RGB").save(out, "WEBP", lossless=True, quality=100, method=6)
    return out.getvalue()


class Year(NamedTuple):
    """One year: its picture, its bright land and the latitude its lights reach."""

    picture: bytes
    bright: int
    north: float


def year_of(path: Path) -> Year:
    """Make one year's picture, add up its bright land and find how far north it goes."""
    lights = read_lights(path.read_bytes())
    return Year(picture(map_of(lights)), bright_land(lights), reaches(lights))


def index_file(made: Mapping[int, Year]) -> dict[str, Json]:
    """Build the list of the years' maps: each one's size, SHA-256 and northernmost light."""
    years: list[Json] = [
        [year, len(one.picture), hashlib.sha256(one.picture).hexdigest(), one.north]
        for year, one in made.items()
    ]
    return {
        **header(
            version=1,
            sources=["harmonizedNightLights"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                f"Shrunk from 30 arc-seconds to 0.1 degrees: each cell holds the mean of its "
                f"light above {FROM} of {BRIGHTEST}, as the makers call fainter light uncertain; "
                f"packed as pictures, a byte following the square root of the light"
            ),
            units="mean brightness above 10, 0 to 53, as (byte / 252) squared times 53",
        ),
        "north": NORTH,
        "south": SOUTH,
        "columns": COLUMNS // STEP,
        "rows": ROWS // STEP,
        "olderTo": OLDER_TO,
        "years": years,
    }


def world_file(made: Mapping[int, Year]) -> dict[str, Json]:
    """Build the world's bright land, and how far north it was seen, by the year, for the site."""
    return {
        **header(
            version=1,
            sources=["harmonizedNightLights"],
            credit=CREDIT,
            licence=LICENCE,
            accessed=ACCESSED,
            changes=(
                f"Added up here: the land brighter than {BRIGHT} of {BRIGHTEST} in each year, "
                f"where the makers find the years compare best"
            ),
            units={"bright": "thousand square kilometres", "north": "degrees north"},
        ),
        "first": min(made),
        "last": max(made),
        "bright": [one.bright for one in made.values()],
        "north": [one.north for one in made.values()],
    }


def _write(path: Path, made: dict[str, Json]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = path.write_text(body, encoding="utf-8")


def build(years: Mapping[int, Year], folder: Path, world: Path) -> int:
    """Write the pictures and their list into ``folder``, and the world's file; count the bytes."""
    folder.mkdir(parents=True, exist_ok=True)
    made = {year: years[year] for year in sorted(years)}
    for year, one in made.items():
        _ = (folder / f"{year}.webp").write_bytes(one.picture)
    _write(folder / "night-lights.json", index_file(made))
    _write(world, world_file(made))
    return sum(len(one.picture) for one in made.values())


def write_night_lights(
    out: Path, cache: Path, world: Path
) -> int:  # pragma: no cover - needs network access
    """Bring the files into ``cache``, checked against their SHA-256, and write the maps."""
    paths = [cached(FILES + number, sha, cache / f"{y}.tif") for y, (number, sha) in PINS.items()]
    with ProcessPoolExecutor(4) as pool:
        made = pool.map(year_of, paths)
        return build(dict(zip(PINS, made, strict=True)), out, world)
