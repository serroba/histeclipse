"""London's plan for a rising sea, area by area (#2060).

The Environment Agency's Thames Estuary 2100 plan parts the land beside the tidal Thames into 23
areas, and says for each whether its protection is to rise, to keep up with the sea, or to stay as
it is while the risk grows. This writes their edges, small enough to draw close up on the globe.

**By when.** The plan raises the defences downstream of the Thames Barrier by 2040 and those
upstream by 2050. Which areas each date is for is read from each area's own page, never from
where it lies on a map (#2396): the barrier stands between two of them.

**Simplified.** Corners less than 60 metres from the line are left out, and so are pieces of land
and holes smaller than 5 hectares: islets and slivers of the river's edge. So an edge here cannot
tell which side of it a street or a home is on.

**Places.** The source is in metres on the British National Grid. The sums that turn those into
latitude and longitude are Ordnance Survey's own ("A guide to coordinate systems in Great
Britain", annexes B and C), good to about five metres, a tenth of what the corners are rounded to.
"""

import json
import math
import zipfile
from itertools import pairwise
from typing import TYPE_CHECKING, cast

import numpy as np

from histeclipse_pipeline.earth_tiles import cached
from histeclipse_pipeline.empires import ring_area
from histeclipse_pipeline.header import header
from histeclipse_pipeline.mine_outlines import LEAST_HOLE, PER_DEGREE, TOLERANCE, packed, simpler

if TYPE_CHECKING:
    from pathlib import Path

    from numpy.typing import NDArray

    from histeclipse_pipeline.empires import Point
    from histeclipse_pipeline.sky import Json

    #: A piece of land: its edge, then its holes, each closed.
    type Piece = list[list[Point]]

URL = (
    "https://environment.data.gov.uk/api/file/download"
    "?fileDataSetId=6aa035cc-5bf2-4509-a413-138e1b8bdbce"
    "&fileName=Thames_Estuary_2100_Policy_Unit_boundaries.geojson.zip"
)
SHA256 = "ee96e691a2edd3a24af18e1eeeacb641ef01ebb10eefab211bb91a03c53847cd"
CREDIT = (
    "Thames Estuary 2100 Policy Unit boundaries, Environment Agency. © Environment Agency "
    "copyright and/or database right 2023. All rights reserved. Each area's dates for raising "
    "its defences: its own page of Thames Estuary 2100, Environment Agency, GOV.UK. © Crown "
    "copyright"
)
CHANGES = (
    f"Corners within {TOLERANCE} m of the line, and pieces of land and holes under "
    f"{LEAST_HOLE * 100:g} hectares, left out; places turned from the British National Grid into "
    f"latitude and longitude, rounded to 1/{PER_DEGREE} degree; each area's policy in a word, and "
    "a place inside it for its name; from each area's own page, the years by which the owners of "
    "its tidal defences are asked to raise them where required"
)
ACCESSED = "2026-12-28"
#: How many areas the plan has.
AREAS = 23
SQUARE_METRES = 1e6

#: What the plan's policies mean for an area's risk of flooding, by the plan's own code. Two areas
#: far up the river have one policy against the tide and another against the river's own floods.
POLICIES = {
    "P5": ("lower", "lower"),
    "P4": ("same", "same"),
    "P3": ("higher", "higher"),
    "P5/P3": ("lower", "higher"),
}

#: The years by which each area's own page asks the owners of its tidal defences to raise them
#: where required, as read on 2026-12-28. The pages are
#: www.gov.uk/guidance/<area>-policy-unit-thames-estuary-2100, each linked from the plan's list
#: of its areas. 2040 is the plan's date for the defences downstream of the Thames Barrier and
#: 2050 for those upstream. Greenwich's page and the Royal Docks' give both, each for its side
#: of the barrier. Three pages give no date: there the plan keeps the defences as they are.
RAISE_BY: dict[str, tuple[int, ...]] = {
    "Twickenham": (2050,),
    "Richmond": (2050,),
    "Barnes & Kew": (2050,),
    "Hammersmith": (2050,),
    "London City": (2050,),
    "Wandsworth to Deptford": (2050,),
    "Isle of Dogs & Lea Valley": (2050,),
    "Greenwich": (2040, 2050),
    "Royal Docks": (2040, 2050),
    "Barking & Dagenham": (2040,),
    "Thamesmead": (2040,),
    "Rainham Marshes": (2040,),
    "Dartford & Erith": (2040,),
    "Swanscombe & Northfleet": (2040,),
    "Purfleet, Grays & Tilbury": (2040,),
    "East Tilbury & Mucking Marshes": (),
    "Shell Haven & Fobbing Marshes": (),
    "North Kent Marshes": (2040,),
    "Bowers Marshes": (2040,),
    "Canvey Island": (2040,),
    "Hadleigh Marshes": (),
    "Isle of Grain": (2040,),
    "Leigh Old Town and Southend-on-Sea": (2040,),
}

# The Airy 1830 ellipsoid, and the National Grid laid on it.
_A, _B = 6377563.396, 6356256.909
_E2 = 1 - (_B / _A) ** 2
_F0 = 0.9996012717
_LAT0, _LON0 = math.radians(49), math.radians(-2)
_E0, _N0 = 400000.0, -100000.0
# WGS 84, and the way from the one to the other: metres, radians and a scale.
_WGS_A, _WGS_E2 = 6378137.0, 0.00669437999014
_SHIFT = (446.448, -125.157, 542.060)
_TURN = tuple(math.radians(seconds / 3600) for seconds in (0.1502, 0.2470, 0.8421))
_SCALE = 1 - 20.4894e-6


def _meridian(lat: float) -> float:
    """Metres along the meridian from the grid's true origin."""
    n = (_A - _B) / (_A + _B)
    less, more = lat - _LAT0, lat + _LAT0
    return (
        _B
        * _F0
        * (
            (1 + n + 5 / 4 * n**2 + 5 / 4 * n**3) * less
            - (3 * n + 3 * n**2 + 21 / 8 * n**3) * math.sin(less) * math.cos(more)
            + 15 / 8 * (n**2 + n**3) * math.sin(2 * less) * math.cos(2 * more)
            - 35 / 24 * n**3 * math.sin(3 * less) * math.cos(3 * more)
        )
    )


def from_grid(east: float, north: float) -> Point:
    """Turn metres on the National Grid into degrees on its own ellipsoid, longitude first."""
    lat = _LAT0
    while abs(rest := north - _N0 - _meridian(lat)) > 1e-5:  # noqa: PLR2004 - a hundredth of a mm
        lat += rest / (_A * _F0)
    sin2, tan = math.sin(lat) ** 2, math.tan(lat)
    nu = _A * _F0 / math.sqrt(1 - _E2 * sin2)
    rho = nu * (1 - _E2) / (1 - _E2 * sin2)
    eta2 = nu / rho - 1
    t2, sec, d = tan**2, 1 / math.cos(lat), east - _E0
    seven = tan / (2 * rho * nu)
    eight = tan / (24 * rho * nu**3) * (5 + 3 * t2 + eta2 - 9 * t2 * eta2)
    nine = tan / (720 * rho * nu**5) * (61 + 90 * t2 + 45 * t2**2)
    ten = sec / nu
    eleven = sec / (6 * nu**3) * (nu / rho + 2 * t2)
    twelve = sec / (120 * nu**5) * (5 + 28 * t2 + 24 * t2**2)
    return (
        math.degrees(_LON0 + ten * d - eleven * d**3 + twelve * d**5),
        math.degrees(lat - seven * d**2 + eight * d**4 - nine * d**6),
    )


def to_wgs84(place: Point) -> Point:
    """Move a place from the grid's ellipsoid to the one maps of the world use."""
    lon, lat = (math.radians(part) for part in place)
    nu = _A / math.sqrt(1 - _E2 * math.sin(lat) ** 2)
    x = nu * math.cos(lat) * math.cos(lon)
    y = nu * math.cos(lat) * math.sin(lon)
    z = (1 - _E2) * nu * math.sin(lat)
    (tx, ty, tz), (rx, ry, rz) = _SHIFT, _TURN
    x, y, z = (
        tx + _SCALE * x - rz * y + ry * z,
        ty + rz * x + _SCALE * y - rx * z,
        tz - ry * x + rx * y + _SCALE * z,
    )
    p = math.hypot(x, y)
    lat = math.atan2(z, p * (1 - _WGS_E2))
    for _ in range(5):
        nu = _WGS_A / math.sqrt(1 - _WGS_E2 * math.sin(lat) ** 2)
        lat = math.atan2(z + _WGS_E2 * nu * math.sin(lat), p)
    return (math.degrees(math.atan2(y, x)), math.degrees(lat))


def _pieces(geometry: dict[str, Json]) -> list[Piece]:
    """Read a shape's pieces of land, in metres on the grid."""
    coordinates = cast("list[Json]", geometry["coordinates"])
    pieces = coordinates if geometry["type"] == "MultiPolygon" else [coordinates]
    return [
        [
            [(float(corner[0]), float(corner[1])) for corner in ring]
            for ring in cast("list[list[list[float]]]", piece)
        ]
        for piece in pieces
    ]


def _between(values: NDArray[np.float64]) -> list[float]:
    """List 41 steps from the least value to the most, without the ends."""
    least, most = float(values.min()), float(values.max())
    return [least + (most - least) * step / 42 for step in range(1, 42)]


def middle(piece: Piece) -> Point:
    """Find the place inside a piece of land furthest from its corners, for its name."""
    corners = np.array([corner for ring in piece for corner in ring], dtype=np.float64)
    xs, ys = corners[:, 0], corners[:, 1]
    sides = [side for ring in piece for side in pairwise(ring)]
    best, room = piece[0][0], -1.0
    for y in _between(ys):
        crossings = [
            x1 + (x2 - x1) * (y - y1) / (y2 - y1)
            for (x1, y1), (x2, y2) in sides
            if (y1 > y) != (y2 > y)
        ]
        for x in _between(xs):
            if sum(crossing > x for crossing in crossings) % 2 == 0:
                continue
            away: NDArray[np.float64] = np.hypot(xs - x, ys - y)
            nearest = float(np.min(away))
            if nearest > room:
                best, room = (x, y), nearest
    return best


def area_row(feature: dict[str, Json]) -> dict[str, Json]:
    """Write one area: its name, what the plan means for it, and its pieces of land."""
    told = cast("dict[str, str]", feature["properties"])
    pieces = _pieces(cast("dict[str, Json]", feature["geometry"]))
    worth = [piece for piece in pieces if ring_area(piece[0]) >= LEAST_HOLE * SQUARE_METRES]
    tide, river = POLICIES[told["policy"]]
    name = told["pmu"].strip()
    if name not in RAISE_BY:
        message = f"no page of the plan was read for {name}"
        raise ValueError(message)
    largest = max(worth, key=lambda piece: ring_area(piece[0]))
    lon, lat = to_wgs84(from_grid(*middle(largest)))
    return {
        "name": name,
        "tide": tide,
        "river": river,
        "raiseBy": list(RAISE_BY[name]),
        "middle": [round(lat, 3), round(lon, 3)],
        "pieces": [
            [
                packed(ring)
                for ring in simpler(
                    [[to_wgs84(from_grid(*corner)) for corner in ring] for ring in piece]
                )
            ]
            for piece in worth
        ],
    }


def thames_areas(source: dict[str, Json], accessed: str) -> dict[str, Json]:
    """Build the file from the source's shapes, the areas from west to east."""
    rows = [
        area_row(cast("dict[str, Json]", each)) for each in cast("list[Json]", source["features"])
    ]
    if len(rows) != AREAS:
        message = f"the plan has {AREAS} areas, not {len(rows)}"
        raise ValueError(message)
    return {
        **header(
            version=1,
            sources=["te2100Areas", "te2100Units"],
            credit=CREDIT,
            licence="Open Government Licence v3.0",
            accessed=accessed,
            changes=CHANGES,
            units={"raiseBy": "year", "middle": "degrees", "pieces": f"1/{PER_DEGREE} degree"},
        ),
        "perDegree": PER_DEGREE,
        "areas": cast(
            "list[Json]", sorted(rows, key=lambda row: cast("list[float]", row["middle"])[1])
        ),
    }


def write_areas(zipped: Path, path: Path, accessed: str) -> int:
    """Write the file from the source's archive; return its size in bytes."""
    with zipfile.ZipFile(zipped) as archive:
        (name,) = (each for each in archive.namelist() if each.endswith(".geojson"))
        source = cast("dict[str, Json]", json.loads(archive.read(name)))
    text = json.dumps(thames_areas(source, accessed), ensure_ascii=False, separators=(",", ":"))
    path.parent.mkdir(parents=True, exist_ok=True)
    return path.write_bytes(f"{text}\n".encode())


def fetch_areas(path: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Bring the pinned archive into ``cache`` and write the file from it."""
    return write_areas(cached(URL, SHA256, cache), path, ACCESSED)
