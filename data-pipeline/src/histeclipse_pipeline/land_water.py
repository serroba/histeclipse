"""How much water the land holds, a map for each year since 2003, and its trend (#506).

From [COST-G GravIS RL02](costgTws), CC BY 4.0: the pull of all the water on and under the land,
weighed each month by the GRACE and GRACE-FO satellites, on a grid of one degree and against its
mean from April 2002 to March 2020. It is in centimetres of water spread over the ground.

The satellites missed months, more of them as GRACE aged, and none flew from July 2017 to May 2018.
So the seasons are fitted, with the trend, and taken out before a year is averaged: a year without
its wet months would else look dry. A year with fewer than nine months is left out.
"""

import datetime as dt
import hashlib
import io
import json
import math
from typing import TYPE_CHECKING, cast

import numpy as np
from PIL import Image

from histeclipse_pipeline.enso_composites import cached
from histeclipse_pipeline.header import header
from histeclipse_pipeline.netcdf3 import read_netcdf3

if TYPE_CHECKING:
    from collections.abc import Mapping, Sequence
    from pathlib import Path

    import numpy.typing as npt

    from histeclipse_pipeline.sky import Json

    type Grid = npt.NDArray[np.float64]
    type Flags = npt.NDArray[np.bool_]

#: GFZ writes each new month into this same file, so its archived copy is the one to build from.
URL = (
    "https://isdc-data.gfz.de/grace/GravIS/COST-G/Level-3/TWS/"
    "GRAVIS-3_COSTG_0200_TWS_GRID_GFZ_0001.nc"
)
SHA256 = "5f079ab789738c957ab93c9fa7e786e5a23270575fb39c044c00fa862c417b5c"
ACCESSED = "2026-12-27"
CREDIT = (
    "Boergens, Dobslaw and Dill (2025), COST-G GravIS RL02 Terrestrial Water Storage Anomalies, "
    "V. 0001 (GFZ Data Services, doi:10.5880/COST-G.GRAVIS_02_L3_TWS), CC BY 4.0"
)
LICENCE = "CC BY 4.0"
SOURCES = ["costgTws"]
FIRST, LAST = 2003, 2025
#: The fewest months a year is averaged from: 2017 and 2018 have five each.
FEWEST = 9
#: The source's months are days since this one.
EPOCH = dt.date(2002, 4, 18)
#: What the source writes where it has no value is far below this.
UNKNOWN = -1e30
ROWS, COLUMNS = 180, 360
EARTH_KM = 6371.0
#: A centimetre over a square kilometre, in cubic kilometres.
CENTIMETRE = 1e-5
#: The least and most a byte can say: centimetres in a year's map, centimetres a year in the trend.
YEARLY, TREND = (-200.0, 100.0), (-15.0, 5.0)
#: Steps in a byte: 1 is the least, 255 the most, and 0 sea or unknown.
STEPS = 254


def dates(days: Sequence[float]) -> list[dt.date]:
    """Turn the source's days into dates."""
    return [EPOCH + dt.timedelta(days=float(day)) for day in days]


def _waves(when: Sequence[dt.date]) -> tuple[Grid, Grid]:
    """Lay out the fit's terms for each month: level and trend, then the seasons' two waves."""
    years = np.array([day.year + (day.timetuple().tm_yday - 1) / 365.25 for day in when])
    turns = 2 * math.pi * years
    steady = np.column_stack([np.ones(len(years)), years - (FIRST + LAST) / 2])
    seasons = np.column_stack([np.cos(turns), np.sin(turns), np.cos(2 * turns), np.sin(2 * turns)])
    return steady, seasons


def without_seasons(water: Grid, when: Sequence[dt.date]) -> Grid:
    """Take the yearly and half-yearly waves out of each cell, fitted beside its level and trend."""
    flat = water.reshape(len(when), -1)
    known = np.isfinite(flat).all(axis=0)
    steady, seasons = _waves(when)
    fitted: Grid = np.linalg.lstsq(np.hstack([steady, seasons]), flat[:, known])[0]
    made = np.full(flat.shape, np.nan)
    made[:, known] = flat[:, known] - seasons @ fitted[2:]
    return made.reshape(water.shape)


def years_held(when: Sequence[dt.date]) -> list[int]:
    """List the years with enough months, of those the maps cover."""
    months = [day.year for day in when]
    return [year for year in range(FIRST, LAST + 1) if months.count(year) >= FEWEST]


def yearly(steady: Grid, when: Sequence[dt.date], years: Sequence[int]) -> Grid:
    """Average each year's months, their seasons already out."""
    of = np.array([day.year for day in when])
    return np.stack([np.mean(steady[of == year], axis=0) for year in years])


def trend(maps: Grid, years: Sequence[int]) -> tuple[Grid, Flags]:
    """Fit a line through each cell's years: its slope, and whether it is clear of the noise.

    Clear is a slope beyond twice its standard error, with fewer years counted where one is like
    the next, as dry and wet years come in runs.
    """
    at = np.array(years, dtype=np.float64)
    at -= at.mean()
    spread = float(np.sum(at**2))
    slope: Grid = np.tensordot(at, maps, axes=1) / spread
    rest = maps - maps.mean(axis=0) - at[:, None, None] * slope
    size = np.sum(rest**2, axis=0)
    pairs = [i for i in range(len(years) - 1) if years[i + 1] - years[i] == 1]
    after = [i + 1 for i in pairs]
    count = len(years)
    with np.errstate(invalid="ignore", divide="ignore"):
        alike = np.sum(rest[pairs] * rest[after], axis=0) / size * count / len(pairs)
        alike = np.clip(np.where(size > 0, alike, 0), 0, 0.95)
        apart = np.maximum(count * (1 - alike) / (1 + alike) - 2, 0.5)
        clear: Flags = np.abs(slope) > 2 * np.sqrt(size / apart / spread)
    return slope, clear


def packed(values: Grid, scale: tuple[float, float]) -> npt.NDArray[np.uint8]:
    """Pack values as bytes along their scale, from 180 degrees west."""
    least, most = scale
    known = np.isfinite(values)
    along = np.clip((np.where(known, values, least) - least) / (most - least), 0, 1)
    steps = np.where(known, np.round(along * STEPS) + 1, 0)
    _, columns = cast("tuple[int, int]", values.shape)
    return np.roll(steps, columns // 2, axis=1).astype(np.uint8)


def picture(bands: Sequence[npt.NDArray[np.uint8]]) -> bytes:
    """Make a picture of three bands of bytes, none of them changed by it."""
    out = io.BytesIO()
    image = Image.merge("RGB", [Image.fromarray(band) for band in bands])
    image.save(out, "WEBP", lossless=True, quality=100, method=6)
    return out.getvalue()


def yearly_pictures(maps: Grid, years: Sequence[int]) -> dict[int, bytes]:
    """Make each year's picture, the same byte in all three channels."""
    made: dict[int, bytes] = {}
    for at, year in enumerate(years):
        band = packed(cast("Grid", maps[at]), YEARLY)
        made[year] = picture([band, band, band])
    return made


def trend_picture(slope: Grid, clear: Flags) -> bytes:
    """Make the trend's picture: red the trend, green 255 where it is clear and 1 where not."""
    band = packed(slope, TREND)
    sure = packed(np.where(np.isfinite(slope), clear.astype(np.float64), np.nan), (0, 1))
    return picture([band, sure, np.zeros_like(band)])


def area(known: Flags) -> Grid:
    """Give each known cell's area, in square kilometres."""
    rows, columns = cast("tuple[int, int]", known.shape)
    edges: Grid = np.sin(np.radians(np.linspace(90, -90, rows + 1)))
    each: Grid = 2 * math.pi * EARTH_KM**2 * (edges[:-1] - edges[1:]) / columns
    return np.where(known, each[:, None], 0.0)


def world(corrected: Grid, slope: Grid, clear: Flags, years: Sequence[int]) -> dict[str, Json]:
    """Add up the land: its water each year in cubic kilometres, and how much dries or wets."""
    known = np.isfinite(slope)
    cells = area(known)
    total: Grid = np.sum(np.where(known, corrected, 0) * cells, axis=(1, 2)) * CENTIMETRE
    by_year = dict(zip(years, cast("list[float]", np.round(total).tolist()), strict=True))
    size = float(np.sum(cells))

    def share(chosen: Flags) -> float:
        return round(float(np.sum(cells * (chosen & clear))) / size * 100, 1)

    with np.errstate(invalid="ignore"):
        dries, wets = share(slope < 0), share(slope > 0)
    return {
        "area": round(size / 1e6, 1),
        "drying": dries,
        "wetting": wets,
        "total": [by_year.get(year) for year in range(FIRST, LAST + 1)],
    }


_YEARS = (
    "The yearly and half-yearly waves fitted beside a level and a trend and taken out, then each "
    f"year averaged from its months, at least {FEWEST} of them: 2017 and 2018 have too few"
)
_TREND = (
    "the trend a straight line through those years, clear where it is beyond twice its standard "
    "error, with fewer years counted where one is like the next"
)
_TOTAL = (
    "the total added up by area with the makers' correction for signal that leaks over coasts "
    "taken off, which the maps leave in"
)
_PACKED = (
    "centimetres of water spread over the ground, against the mean of April 2002 to March 2020, "
    "from the scale's least at byte 1 to its most at 255; byte 0 is sea or unknown"
)
_GRID: dict[str, Json] = {"north": 90, "south": -90, "columns": COLUMNS, "rows": ROWS}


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


def index_file(made: Mapping[int, bytes]) -> dict[str, Json]:
    """Build the list of the yearly maps: each one's size and SHA-256, and how to read it."""
    return {
        **_header(
            f"{_YEARS}; packed as pictures",
            _PACKED,
        ),
        **_GRID,
        "scale": list(YEARLY),
        "years": [[year, len(one), hashlib.sha256(one).hexdigest()] for year, one in made.items()],
    }


def world_file(sums: Mapping[str, Json]) -> dict[str, Json]:
    """Build the land's total for the site, and how to read the trend's map beside it."""
    return {
        **_header(
            f"{_YEARS}; {_TREND}; {_TOTAL}",
            {
                "area": "million square kilometres of land mapped",
                "drying": "percent of it with a clear loss",
                "wetting": "percent of it with a clear gain",
                "total": "cubic kilometres of water against the mean of April 2002 to March 2020",
                "trend": "centimetres of water a year",
            },
        ),
        **_GRID,
        "scale": list(TREND),
        "first": FIRST,
        "last": LAST,
        **sums,
    }


def _write(path: Path, made: dict[str, Json]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = path.write_text(body, encoding="utf-8")


def build(water: Grid, leaked: Grid, when: Sequence[dt.date], out: Path, site: Path) -> int:
    """Write the yearly maps and their list, and the site's total and trend; count the bytes."""
    years = years_held(when)
    maps = yearly(without_seasons(water, when), when, years)
    corrected = yearly(without_seasons(water - leaked, when), when, years)
    slope, clear = trend(maps, years)
    made = yearly_pictures(maps, years)
    _write(out / "land-water.json", index_file(made))
    for year, one in made.items():
        _ = (out / f"{year}.webp").write_bytes(one)
    _write(site / "index.json", world_file(world(corrected, slope, clear, years)))
    _ = (site / "trend.webp").write_bytes(trend_picture(slope, clear))
    return sum(len(one) for one in made.values())


def write_land_water(
    out: Path, cache: Path, site: Path
) -> int:  # pragma: no cover - needs network access
    """Bring the source in, 541 MB, checked against its SHA-256, and write the maps and total."""
    path = cached(URL, SHA256, cache / "land-water" / URL.rsplit("/", 1)[-1])
    held, _ = read_netcdf3(path.read_bytes())
    water, leaked = held["tws"].values, held["leakage"].values
    unknown = water < UNKNOWN
    days = cast("list[float]", held["time"].values.tolist())
    return build(
        np.where(unknown, np.nan, water), np.where(unknown, np.nan, leaked), dates(days), out, site
    )
