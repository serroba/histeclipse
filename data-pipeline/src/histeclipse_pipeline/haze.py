"""How much haze, smoke and dust hangs in the air, a map for each year since 2003 (#507).

From the [CAMS global reanalysis, EAC4](camsEac4Monthly), CC BY 4.0: the aerosol optical depth at
550 nm, each month, every 0.75 degrees. It is a model of the air kept to what satellites measured,
and counts every particle: dust, sea salt, smoke, sulphates and soot.

The curves are the two the Planetary Health Check 2026 draws from the same data: how much more the
north holds than the south, both to 60 degrees, and the mean over South Asia, as it bounds it.
"""

import hashlib
import io
import json
from typing import TYPE_CHECKING, cast

import h5py
import numpy as np

from histeclipse_pipeline.atmosphere_store import retrieve
from histeclipse_pipeline.header import header
from histeclipse_pipeline.land_water import area, packed, picture, trend

if TYPE_CHECKING:
    from collections.abc import Mapping
    from pathlib import Path

    import numpy.typing as npt

    from histeclipse_pipeline.sky import Json

    type Grid = npt.NDArray[np.float64]
    type Flags = npt.NDArray[np.bool_]

DATASET = "cams-global-reanalysis-eac4-monthly"
#: The SHA-256 of the months' numbers as they are read, not of the file, which the store makes anew.
DIGEST = "8955b38f9f620148e76d3a7640a7d94d7f8d1df2fbc23f3aefbd3a700abe7653"
ACCESSED = "2026-12-27"
CREDIT = (
    "CAMS global reanalysis, EAC4, monthly averaged fields (Inness et al. 2019, Atmos. Chem. Phys. "
    "19, 3515, doi:10.5194/acp-19-3515-2019), Copernicus Atmosphere Monitoring Service, Atmosphere "
    "Data Store (doi:10.24381/fd75fff2), CC BY 4.0. Contains modified Copernicus Atmosphere "
    "Monitoring Service information; neither the European Commission nor ECMWF is responsible for "
    "any use of it"
)
LICENCE = "CC BY 4.0"
SOURCES = ["camsEac4Monthly"]
FIRST, LAST = 2003, 2025
YEARS = list(range(FIRST, LAST + 1))
MONTHS = 12
#: The source's grid: from the north pole down, and from Greenwich eastwards.
NODES, STEP = (241, 480), 0.75
ROWS, COLUMNS = 180, 360
#: How far the north and the south are compared, and South Asia: south, north, west, east.
REACH = 60.0
SOUTH_ASIA = (5.0, 40.0, 65.0, 100.0)
#: The least and most a byte can say: optical depth, and its change in ten years.
DEPTH, CHANGE = (0.0, 2.0), (-0.3, 0.2)


def request() -> dict[str, Json]:
    """Name what is asked of the store."""
    return {
        "variable": ["total_aerosol_optical_depth_550nm"],
        "year": [str(year) for year in YEARS],
        "month": [f"{month:02d}" for month in range(1, MONTHS + 1)],
        "product_type": ["monthly_mean"],
        "data_format": "netcdf",
    }


def read_months(body: bytes) -> npt.NDArray[np.float32]:
    """Read every month's map, once its grid is found to be the one asked for."""
    with h5py.File(io.BytesIO(body)) as opened:

        def held(name: str) -> npt.NDArray[np.float64]:
            return np.asarray(opened[name][()], dtype=np.float64)

        rows, columns = NODES
        if not (
            np.allclose(held("latitude"), 90 - STEP * np.arange(rows))
            and np.allclose(held("longitude"), STEP * np.arange(columns))
        ):
            msg = "the aerosols are not on the grid expected"
            raise ValueError(msg)
        months = np.asarray(opened["aod550"][()], dtype=np.float32)
    if months.shape != (len(YEARS) * MONTHS, *NODES) or not np.isfinite(months).all():
        msg = "the aerosols have months or places missing"
        raise ValueError(msg)
    return months


def digest(months: npt.NDArray[np.float32]) -> str:
    """Give the checksum over the months' numbers."""
    return hashlib.sha256(months.astype("<f4").tobytes()).hexdigest()


def yearly(months: npt.NDArray[np.float32]) -> Grid:
    """Average each year's twelve months."""
    split = months.astype(np.float64).reshape(-1, MONTHS, *NODES)
    return np.mean(split, axis=1)


def to_squares(maps: Grid) -> Grid:
    """Take the maps from the source's points to squares of one degree, each read at its middle."""
    down = (90 - (89.5 - np.arange(ROWS))) / STEP
    along = (np.arange(COLUMNS) + 0.5) / STEP
    top, left = np.floor(down).astype(int), np.floor(along).astype(int)
    low, right = down - top, along - left
    after = (left + 1) % NODES[1]

    def across(rows: npt.NDArray[np.int_]) -> Grid:
        kept = maps[:, rows]
        made: Grid = kept[:, :, left] * (1 - right) + kept[:, :, after] * right
        return made

    made: Grid = across(top) * (1 - low)[:, None] + across(top + 1) * low[:, None]
    return made


def mean_over(maps: Grid, south: float, north: float, west: float, east: float) -> Grid:
    """Average each map over a box by area; a point on the equator is half in each half."""
    rows, columns = NODES
    latitude, longitude = 90 - STEP * np.arange(rows), STEP * np.arange(columns)
    inside = (longitude >= west) & (longitude <= east)
    weight = np.cos(np.radians(latitude)) * ((latitude >= south) & (latitude <= north))
    if 0 in {south, north}:
        weight[latitude == 0] /= 2
    across: Grid = np.mean(maps[:, :, inside], axis=2)
    return np.average(across, axis=1, weights=weight)


def curves(maps: Grid) -> dict[str, Json]:
    """Work out each year's difference between north and south, and South Asia's mean."""
    difference = mean_over(maps, 0, REACH, 0, 360) - mean_over(maps, -REACH, 0, 0, 360)
    return {
        "difference": cast("list[Json]", np.round(difference, 3).tolist()),
        "southAsia": cast("list[Json]", np.round(mean_over(maps, *SOUTH_ASIA), 3).tolist()),
    }


def shares(slope: Grid, clear: Flags) -> dict[str, Json]:
    """Say on how much of the Earth the air has clearly cleared, and clearly grown hazier."""
    cells = area(np.isfinite(slope))
    size = float(np.sum(cells))
    return {
        "clearing": round(float(np.sum(cells * (clear & (slope < 0)))) / size * 100, 1),
        "thickening": round(float(np.sum(cells * (clear & (slope > 0)))) / size * 100, 1),
    }


_PACKED = (
    "aerosol optical depth at 550 nm, from the scale's least at byte 1 to its most at 255; byte 0 "
    "is unknown"
)
_YEARS = "Each year averaged from its twelve months, and read at the middle of each degree"
_CURVES = (
    "the difference from the mean of the north less that of the south, both to 60 degrees; South "
    "Asia from 5 to 40 degrees north and 65 to 100 east"
)
_CHANGE = (
    "the change a straight line through the years, clear where it is beyond twice its standard "
    "error, with fewer years counted where one is like the next"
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
        **_header(f"{_YEARS}; packed as pictures", _PACKED),
        **_GRID,
        "scale": list(DEPTH),
        "years": [[year, len(one), hashlib.sha256(one).hexdigest()] for year, one in made.items()],
    }


def world_file(figures: Mapping[str, Json]) -> dict[str, Json]:
    """Build the curves for the site, and how to read the two maps beside them."""
    return {
        **_header(
            f"{_YEARS}; {_CURVES}; {_CHANGE}",
            {
                "clearing": "percent of the Earth where the air has clearly cleared",
                "thickening": "percent of the Earth where it has clearly grown hazier",
                "difference": "aerosol optical depth at 550 nm, north less south",
                "southAsia": "aerosol optical depth at 550 nm",
                "average": "aerosol optical depth at 550 nm",
                "change": "aerosol optical depth at 550 nm, in ten years",
            },
        ),
        **_GRID,
        "scales": {"average": list(DEPTH), "change": list(CHANGE)},
        "first": FIRST,
        "last": LAST,
        **figures,
    }


def _write(path: Path, made: dict[str, Json]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = path.write_text(body, encoding="utf-8")


def _depth_picture(depth: Grid) -> bytes:
    band = packed(depth, DEPTH)
    return picture([band, band, band])


def build(months: npt.NDArray[np.float32], out: Path, site: Path) -> int:
    """Write the yearly maps and their list, and the site's curves and two maps; count the bytes."""
    points = yearly(months)
    maps = to_squares(points)
    slope, clear = trend(maps, YEARS)
    made = {year: _depth_picture(cast("Grid", maps[at])) for at, year in enumerate(YEARS)}
    _write(out / "haze.json", index_file(made))
    for year, one in made.items():
        _ = (out / f"{year}.webp").write_bytes(one)
    _write(site / "index.json", world_file({**shares(slope, clear), **curves(points)}))
    _ = (site / "average.webp").write_bytes(_depth_picture(np.mean(maps, axis=0)))
    band, sure = packed(slope * 10, CHANGE), packed(clear.astype(np.float64), (0, 1))
    _ = (site / "change.webp").write_bytes(picture([band, sure, np.zeros_like(band)]))
    return sum(len(one) for one in made.values())


def write_haze(
    out: Path, cache: Path, site: Path
) -> int:  # pragma: no cover - needs network access
    """Bring the months in, 85 MB, checked against their digest, and write the maps and curves."""
    kept = cache / "aerosols" / f"eac4-aod-{FIRST}-{LAST}.nc"
    if not kept.exists():
        kept.parent.mkdir(parents=True, exist_ok=True)
        _ = kept.write_bytes(retrieve(DATASET, request()))
    months = read_months(kept.read_bytes())
    found = digest(months)
    if found != DIGEST:
        msg = f"{kept.name}: its numbers' SHA-256 {found} does not match the pinned one"
        raise ValueError(msg)
    return build(months, out, site)
