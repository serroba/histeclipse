"""How acid the sea's surface is, a map for each year since 1983 (#504).

From [OceanSODA-ETHZ](oceanSodaEthz), CC0: the sea's pH and aragonite saturation each month,
on a grid of one degree. Ships' measurements are few, so the makers fill the gaps with
statistical models trained on them ([Gregor & Gruber 2021](oceanSodaEthz)): a map is an
estimate, not a reading.

A year here is the mean of its twelve months, and a cell without all twelve, as where the sea is
under ice for part of the year, is left out. Acidity is the hydrogen ions themselves: pH is their
logarithm, so they are averaged first and turned back into pH after.
"""

import hashlib
import io
import json
from typing import TYPE_CHECKING, cast

import h5py
import numpy as np
from PIL import Image

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.header import header

if TYPE_CHECKING:
    from collections.abc import Mapping
    from pathlib import Path

    import numpy.typing as npt

    from histeclipse_pipeline.sky import Json

    type Grid = npt.NDArray[np.float64]

URL = (
    "https://www.ncei.noaa.gov/data/oceans/ncei/ocads/data/0220059/"
    "OceanSODA_ETHZ-v2025.OCADS.01-1982-2024.nc"
)
SHA256 = "2dbba395da13386c2c59eb6259b3777dd6de002a214e6a36330d662a0f341455"
ACCESSED = "2026-12-27"
CREDIT = (
    "Gregor and Gruber (2020), OceanSODA-ETHZ: A global gridded dataset of the surface ocean "
    "carbonate system for seasonal to decadal studies of ocean acidification (v2025), NCEI "
    "Accession 0220059 (NOAA NCEI, doi:10.25921/m5wx-ja34), CC0 1.0"
)
LICENCE = "CC0 1.0"
SOURCES = ["oceanSodaEthz"]
#: The source starts in February 1982, so 1983 is its first whole year.
STARTS, FIRST, LAST = 1982, 1983, 2024
#: The years at the start whose mean the change in acidity is told against.
AGAINST = 5
MONTHS, ROWS, COLUMNS = 12, 180, 360
#: What each of a picture's channels says, red, green and blue, and the least and most it can.
SCALES: dict[str, tuple[float, float]] = {
    "aragonite": (0, 5),
    "ph": (7.75, 8.35),
    "change": (-50, 50),
}
#: Steps in a byte: 1 is the least, 255 the most, and 0 land or unknown.
STEPS = 254


def by_month(values: npt.NDArray[np.float32]) -> Grid:
    """Split the source's months into years from 1983, each of its twelve months."""
    held: Grid = values[(FIRST - STARTS) * MONTHS :].astype(np.float64)
    years = LAST - FIRST + 1
    if len(held) != years * MONTHS:
        message = f"ocean acidity: expected months to the end of {LAST}, found {len(values)}"
        raise ValueError(message)
    _, rows, columns = cast("tuple[int, int, int]", held.shape)
    return held.reshape(years, MONTHS, rows, columns)


def yearly(aragonite: npt.NDArray[np.float32], ph: npt.NDArray[np.float32]) -> dict[str, Grid]:
    """Average each year: aragonite, pH, and the change in acidity in percent.

    A month unknown leaves its whole year unknown, so no cell is a summer's mean beside a year's.
    """
    ions = np.mean(10 ** -by_month(ph), axis=1)
    start = np.mean(ions[:AGAINST], axis=0)
    return {
        "aragonite": np.mean(by_month(aragonite), axis=1),
        "ph": -np.log10(ions),
        "change": (ions / start - 1) * 100,
    }


def packed(values: Grid, scale: tuple[float, float]) -> npt.NDArray[np.uint8]:
    """Pack values as bytes along their scale, the north first."""
    least, most = scale
    along = np.clip((values - least) / (most - least), 0, 1)
    known = np.isfinite(values)
    steps = np.where(known, np.round(np.where(known, along, 0) * STEPS) + 1, 0)
    return steps[..., ::-1, :].astype(np.uint8)


def pictures(maps: Mapping[str, Grid]) -> dict[int, bytes]:
    """Make each year's picture, lossless, a channel for each measure."""
    made: dict[int, bytes] = {}
    for at in range(LAST - FIRST + 1):
        bands = [
            Image.fromarray(packed(cast("Grid", maps[name][at]), scale))
            for name, scale in SCALES.items()
        ]
        out = io.BytesIO()
        Image.merge("RGB", bands).save(out, "WEBP", lossless=True, quality=100, method=6)
        made[FIRST + at] = out.getvalue()
    return made


def world(maps: Mapping[str, Grid]) -> dict[str, Json]:
    """Average the sea each year, over the cells known in all of them, by their area."""
    known = np.isfinite(maps["aragonite"]).all(axis=0)
    rows = len(known)
    south_to_north = (np.arange(rows, dtype=np.float64) - (rows - 1) / 2) * (180 / rows)
    area: Grid = np.cos(np.radians(south_to_north))[:, None] * known

    def mean(values: Grid) -> Grid:
        total: Grid = np.sum(np.where(known, values, 0) * area, axis=(1, 2))
        return total / float(np.sum(area))

    ions = mean(10 ** -maps["ph"])
    change = (ions / np.mean(ions[:AGAINST]) - 1) * 100
    return {
        "aragonite": np.round(mean(maps["aragonite"]), 3).tolist(),
        "ph": np.round(-np.log10(ions), 4).tolist(),
        "change": np.round(change, 1).tolist(),
    }


def _header(changes: str, units: str | dict[str, str]) -> dict[str, Json]:
    return header(
        version=1,
        sources=SOURCES,
        credit=CREDIT,
        licence=LICENCE,
        accessed=ACCESSED,
        changes=changes,
        units=units,
    )


_YEARS = (
    "Each year the mean of its twelve months, pH by way of the hydrogen ions, and a cell without "
    f"all twelve left out; the change against the mean of {FIRST} to {FIRST + AGAINST - 1}"
)
_AVERAGED = (
    f"{_YEARS}; averaged by area over the cells known in every year, which leaves out seas under "
    "ice for part of the year"
)
_PICTURE = (
    "red is aragonite saturation, green pH (total scale) and blue the change in acidity (hydrogen "
    "ions) in percent, each from its scale's least at byte 1 to its most at 255; byte 0 is land "
    "or unknown"
)
_GRID: dict[str, Json] = {
    "north": 90,
    "south": -90,
    "columns": COLUMNS,
    "rows": ROWS,
    "scales": {name: list(scale) for name, scale in SCALES.items()},
}


def index_file(made: Mapping[int, bytes]) -> dict[str, Json]:
    """Build the list of the maps: each year's size and SHA-256, and how to read a picture."""
    return {
        **_header(
            changes=f"{_YEARS}; packed as pictures",
            units=_PICTURE,
        ),
        **_GRID,
        "years": [[year, len(one), hashlib.sha256(one).hexdigest()] for year, one in made.items()],
    }


def world_file(maps: Mapping[str, Grid]) -> dict[str, Json]:
    """Build the world's curve for the site, and how to read the one map it keeps, the last."""
    return {
        **_header(
            _AVERAGED,
            {
                "aragonite": "aragonite saturation (no unit)",
                "ph": "pH, total scale",
                "change": "percent more hydrogen ions",
            },
        ),
        **_GRID,
        "first": FIRST,
        "last": LAST,
        **world(maps),
    }


def _write(path: Path, made: dict[str, Json]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = path.write_text(body, encoding="utf-8")


def build(
    aragonite: npt.NDArray[np.float32], ph: npt.NDArray[np.float32], out: Path, site: Path
) -> int:
    """Write the pictures and their list, and the site's curve and last map; count the bytes."""
    maps = yearly(aragonite, ph)
    made = pictures(maps)
    _write(out / "ocean-acidity.json", index_file(made))
    for year, one in made.items():
        _ = (out / f"{year}.webp").write_bytes(one)
    _write(site / "index.json", world_file(maps))
    _ = (site / f"{LAST}.webp").write_bytes(made[LAST])
    return sum(len(one) for one in made.values())


def write_ocean_acidity(
    out: Path, cache: Path, site: Path
) -> int:  # pragma: no cover - needs network access
    """Bring the source in, 1.2 GB, checked against its SHA-256, and write the maps and curve."""
    path = cached(URL, SHA256, cache / "ocean-acidity" / URL.rsplit("/", 1)[-1])
    with h5py.File(str(path), "r") as opened:
        aragonite = np.asarray(opened["omega_ar"][()], dtype=np.float32)
        ph = np.asarray(opened["ph_total"][()], dtype=np.float32)
    return build(aragonite, ph, out, site)
