"""The stars round the Sun in 3D, for zooming out between the Solar System and the Galaxy.

Hipparcos measured the parallaxes of some 118,000 stars, published by ESA in 1997: the table
NASA's HEASARC serves at https://heasarc.gsfc.nasa.gov, pinned in ``skycultures``. Every star
whose parallax is at least five times its error, its distance known to 20% or better, is kept:
some 49,000, out to about 1,600 light-years. Each is moved to J2000 by its proper motion as the
figures' stars are, and given with its magnitude and B-V colour, so the app can draw it as
bright and as coloured as it would look from anywhere near the Sun. Brightest first, so a weak
device may take only the first part.
"""

import gzip
import json
from dataclasses import dataclass
from typing import TYPE_CHECKING, TypedDict

from histeclipse_pipeline.sky import verified
from histeclipse_pipeline.skycultures import (
    HIPPARCOS_LICENCE,
    HIPPARCOS_SHA256,
    HIPPARCOS_SOURCES,
    HIPPARCOS_URL,
    _download,  # pyright: ignore[reportPrivateUsage]
    _number,  # pyright: ignore[reportPrivateUsage]
    _star,  # pyright: ignore[reportPrivateUsage]
)

if TYPE_CHECKING:
    from pathlib import Path

#: The credit, in words: the catalogue's paper is linked from the site's registry of sources.
CREDIT = "ESA: the Hipparcos main catalogue, published by ESA in 1997, via NASA's HEASARC"
#: A parallax at least this many times its error: the distance known to 20% or better.
MIN_PARALLAX_OVER_ERROR = 5.0
ACCESSED = "2026-12-13"
CHANGES = (
    "Only the stars whose parallax is at least five times its error, each moved from the "
    "catalogue's epoch (J1991.25) to J2000 by its proper motion, brightest first, rounded; the "
    "day given as accessed is the day this file was last written"
)
UNITS = {
    "ra": "degrees",
    "dec": "degrees",
    "parallax": "milliarcseconds",
    "vmag": "magnitudes",
    "bv": "magnitudes",
}


@dataclass(frozen=True)
class NearStar:
    """A star placed in space: J2000 degrees, parallax in mas, V and B-V in magnitudes."""

    hip: int
    ra: float
    dec: float
    parallax: float
    vmag: float
    bv: float | None


def _near(row: dict[str, str]) -> NearStar | None:
    star = _star(row)
    error = _number(row.get("parallax_error", ""))
    if star is None or star.parallax is None or error is None or error <= 0:
        return None
    if star.parallax / error < MIN_PARALLAX_OVER_ERROR:
        return None
    bv = _number(row.get("bv_color", ""))
    return NearStar(star.hip, star.ra, star.dec, star.parallax, star.vmag, bv)


def parse_near(lines: list[str]) -> list[NearStar]:
    """Read the well-measured stars in HEASARC's Hipparcos table, brightest first."""
    fields: list[str] = []
    found: list[NearStar] = []
    in_data = False
    for line in lines:
        if line.startswith("line[1] = "):
            fields = line.removeprefix("line[1] = ").split()
        elif line.startswith("<DATA>"):
            in_data = True
        elif line.startswith("<END>"):
            break
        elif in_data and line.strip():
            star = _near(dict(zip(fields, line.split("|"), strict=False)))
            if star is not None:
                found.append(star)
    return sorted(found, key=lambda star: (star.vmag, star.hip))


#: A star as served: right ascension, declination, parallax, V and B-V (null if unmeasured).
Row = tuple[float, float, float, float, float | None]


class Manifest(TypedDict):
    """``nearby-stars.json``: a row per star, brightest first."""

    schemaVersion: int
    sources: list[str]
    credit: str
    licence: str
    accessed: str
    changes: str
    units: dict[str, str]
    epoch: int
    minParallaxOverError: float
    columns: list[str]
    stars: list[Row]


def manifest(stars: list[NearStar]) -> Manifest:
    """Describe the stars as served: positions to 0.001° (3.6"), enough to place them in 3D."""
    return {
        "schemaVersion": 1,
        "sources": list(HIPPARCOS_SOURCES),
        "credit": CREDIT,
        "licence": HIPPARCOS_LICENCE,
        "accessed": ACCESSED,
        "changes": CHANGES,
        "units": UNITS,
        "epoch": 2000,
        "minParallaxOverError": MIN_PARALLAX_OVER_ERROR,
        "columns": list(UNITS),
        "stars": [
            (
                round(star.ra, 3),
                round(star.dec, 3),
                round(star.parallax, 2),
                round(star.vmag, 2),
                None if star.bv is None else round(star.bv, 2),
            )
            for star in stars
        ],
    }


def fetch_nearby_stars(public: Path, cache: Path) -> Manifest:  # pragma: no cover - needs network
    """Fetch the Hipparcos table (kept in ``cache``) and write ``nearby-stars.json``."""
    cache.mkdir(parents=True, exist_ok=True)
    kept = cache / "heasarc_hipparcos.tdat.gz"
    if not kept.exists():
        _ = kept.write_bytes(_download(HIPPARCOS_URL))
    table = verified(kept.read_bytes(), HIPPARCOS_SHA256, "Hipparcos")
    stars = parse_near(gzip.decompress(table).decode("latin-1").splitlines())
    result = manifest(stars)
    path = public / "data" / "nearby-stars.json"
    _ = path.write_text(json.dumps(result, separators=(",", ":"), ensure_ascii=False) + "\n")
    return result
