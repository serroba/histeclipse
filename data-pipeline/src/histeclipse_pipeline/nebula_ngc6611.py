"""The O stars of NGC 6611 that light the Pillars of Creation (#1927).

Evans et al. (2005, Table 11) list the cluster's thirteen O stars with their spectral types and
positions. Martins, Schaerer & Hillier (2005) give how many hydrogen-ionising photons a star of
each type and luminosity class emits a second; their observational scale (Tables 4 and 5) is
read here. Gaia DR3 gives each star's position, its source picked by Evans's position and
checked against it here. Each star is then placed on Webb's picture of the Pillars by the
similarity fit ``nebula_stars`` places the 2MASS stars with, so the view can light the Pillars
from where the stars are (``src/features/nebulae/light.ts``).

The served file, ``public/data/nebulae/ngc6611-stars.json``, is small; the Gaia query it is made
from lives in the nebula store (``nebula_manifests/gaia-dr3-ngc6611.json``).
"""

import csv
import io
import json
import math
from dataclasses import dataclass
from typing import TYPE_CHECKING

import numpy as np

from histeclipse_pipeline.header import cited, header
from histeclipse_pipeline.nebula_stars import webb

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

#: The nebula store's source the positions come from.
SOURCE = "gaia-dr3-ngc6611"
#: Its one file: the Gaia DR3 rows of the thirteen stars.
TABLE = "ngc6611-o-stars.csv"

#: Farthest a Gaia position may lie from Evans's, in arcseconds; the thirteen lie within 0.8.
MATCH = 1.0


@dataclass(frozen=True)
class OStar:
    """One O star as Evans et al. (2005, Table 11) give it, and its Gaia DR3 source."""

    name: str
    #: The spectral type as Evans et al. give it.
    type: str
    #: The row of Martins et al.'s tables its ionising output is read from.
    row: str
    #: Its position as Evans et al. give it: hours, minutes, seconds; degrees, minutes, seconds.
    ra: str
    dec: str
    gaia: int


#: The thirteen, in Evans et al.'s order. ``row`` reads O6-7 as O6.5, O9.7 as O9.5 (the tables
#: stop there) and class II as III (the tables have no class II), and leaves companions out.
STARS = (
    OStar("W205", "O4 V((f+))", "O4 V", "18 18 36.44", "-13 48 03.1", 4146599132529067520),
    OStar("W197", "O6-7 V((f))+B0:", "O6.5 V", "18 18 36.06", "-13 47 36.3", 4146599166888812032),
    OStar("W401", "O8.5 V", "O8.5 V", "18 18 56.21", "-13 48 31.0", 4146599682284818176),
    OStar("HD 168504", "O8 III", "O8 III", "18 20 34.10", "-13 57 15.8", 4152407474508172160),
    OStar("W367", "O9.7 IIIp", "O9.5 III", "18 18 52.70", "-13 49 42.6", 4146599476126383872),
    OStar("W246", "O7 II(f)", "O7 III", "18 18 40.11", "-13 45 18.5", 4146612494169472256),
    OStar("W314", "O9 V", "O9 V", "18 18 45.86", "-13 46 30.8", 4146600781797073920),
    OStar("W175", "O5 V((f+))+late-O", "O5 V", "18 18 32.75", "-13 45 11.9", 4146612670266023040),
    OStar("W280", "O9.5 Vn", "O9.5 V", "18 18 42.79", "-13 46 50.9", 4146600678717290624),
    OStar("W166", "O9 V", "O9 V", "18 18 32.24", "-13 48 48.0", 4146599029451913984),
    OStar("W161", "O8.5 V", "O8.5 V", "18 18 30.97", "-13 43 08.2", 4146613632338722432),
    OStar("W584", "O9 V", "O9 V", "18 18 23.64", "-13 36 28.2", 4146617819936287488),
    OStar("W222", "O7 V((f))", "O7 V", "18 18 37.52", "-13 43 39.4", 4146612872133107584),
)

#: Martins et al. (2005), log Q0 in photons a second on the observational scale: Table 4 for
#: class V, Table 5 for class III, by spectral subtype.
LOG_Q0 = {
    "V": {
        "O3": 49.64, "O4": 49.44, "O5": 49.22, "O5.5": 49.10, "O6": 48.99, "O6.5": 48.88,
        "O7": 48.75, "O7.5": 48.61, "O8": 48.44, "O8.5": 48.27, "O9": 48.06, "O9.5": 47.88,
    },
    "III": {
        "O3": 49.77, "O4": 49.64, "O5": 49.48, "O5.5": 49.40, "O6": 49.32, "O6.5": 49.23,
        "O7": 49.13, "O7.5": 49.01, "O8": 48.88, "O8.5": 48.75, "O9": 48.65, "O9.5": 48.42,
    },
}  # fmt: skip


def log_q0(row: str) -> float:
    """Give the ionising photons a second, as their log, of a star of ``row`` ("O6.5 V")."""
    subtype, luminosity = row.split(" ")
    return LOG_Q0[luminosity][subtype]


def degrees(text: str, *, hours: bool) -> float:
    """Read a sexagesimal position as degrees: "18 18 36.44" in hours, or "-13 48 03.1"."""
    parts = [float(part) for part in text.split(" ")]
    sign = -1.0 if text.startswith("-") else 1.0
    whole = abs(parts[0]) + parts[1] / 60 + parts[2] / 3600
    return sign * whole * (15 if hours else 1)


def separation(ra1: float, dec1: float, ra2: float, dec2: float) -> float:
    """Measure the angle between two directions, in arcseconds (small angles)."""
    across = (ra1 - ra2) * math.cos(math.radians((dec1 + dec2) / 2))
    return math.hypot(across, dec1 - dec2) * 3600


@dataclass(frozen=True)
class Placed:
    """A star with its Gaia position, its ionising output and its place on Webb's picture."""

    star: OStar
    ra: float
    dec: float
    log_q: float
    #: Across from the picture's left edge and up from its bottom edge, as fractions.
    u: float
    v: float


def placed(text: str) -> list[Placed]:
    """Read the Gaia rows, check each against Evans's position, and place the thirteen."""
    rows = {int(row["source_id"]): row for row in csv.DictReader(io.StringIO(text))}
    found: list[Placed] = []
    for star in STARS:
        row = rows.get(star.gaia)
        if row is None:
            message = f"{star.name}: Gaia DR3 {star.gaia} is not in the table"
            raise ValueError(message)
        ra, dec = float(row["ra"]), float(row["dec"])
        off = separation(ra, dec, degrees(star.ra, hours=True), degrees(star.dec, hours=False))
        if off > MATCH:
            message = f"{star.name}: Gaia DR3 {star.gaia} lies {off:.1f} arcsec from its position"
            raise ValueError(message)
        u, v = webb(np.array([ra]), np.array([dec]))
        across: list[float] = u.tolist()  # pyright: ignore[reportAny]
        up: list[float] = v.tolist()  # pyright: ignore[reportAny]
        found.append(Placed(star, ra, dec, log_q0(star.row), across[0], up[0]))
    return found


def total(stars: list[Placed]) -> float:
    """Sum the cluster's ionising photons a second, as their log."""
    return math.log10(sum(10**each.log_q for each in stars))


ACCESSED = "2026-12-24"

#: The Gaia data release, as its credit names it.
GAIA = cited("Gaia Collaboration, Vallenari et al. 2023", "gaiaDr3")

CHANGES = (
    "The thirteen O stars of NGC 6611 as [Evans et al. 2005](evans2005Flames) type them in their "
    "Table 11, each with the position of its Gaia DR3 source, which lies within 1 arcsecond of "
    "theirs. `logQ` is the hydrogen-ionising photons a second of a star of its type and class on "
    "the observational scale of [Martins et al. 2005](martins2005), read at `row`: O6-7 as "
    "O6.5, O9.7 as O9.5, class II as III, companions left out. `u` and `v` place each star on "
    "Webb's 2022 picture of the Pillars by this site's fit to the picture's stars, across from "
    "its left edge and up from its bottom edge; a star beyond the picture falls outside 0 to 1."
)


def stars_json(table: Path) -> tuple[str, list[Placed]]:
    """Write the served file, ``nebulae/ngc6611-stars.json``, from the store's folder."""
    stars = placed((table / TABLE).read_text())
    made: dict[str, Json] = header(
        version=1,
        sources=["evans2005Flames", "martins2005", "gaiaDr3"],
        credit=(
            f"Spectral types: {cited('Evans et al. 2005', 'evans2005Flames')}. Ionising outputs: "
            f"{cited('Martins, Schaerer & Hillier 2005', 'martins2005')}. Positions: "
            f"ESA/Gaia/DPAC, Gaia DR3 ({GAIA})."
        ),
        licence=(
            "CC BY-NC 3.0 IGO (Gaia DR3 positions); none stated (spectral types and ionising "
            "outputs, read from the papers)"
        ),
        accessed=ACCESSED,
        changes=CHANGES,
        units={
            "ra": "degrees, ICRS at epoch 2016.0",
            "dec": "degrees, ICRS at epoch 2016.0",
            "logQ": "log10 of hydrogen-ionising photons a second",
            "u": "fraction of the picture's width",
            "v": "fraction of the picture's height",
        },
    )
    made["stars"] = [
        {
            "name": each.star.name,
            "type": each.star.type,
            "row": each.star.row,
            "gaia": str(each.star.gaia),
            "ra": round(each.ra, 6),
            "dec": round(each.dec, 6),
            "logQ": each.log_q,
            "u": round(each.u, 4),
            "v": round(each.v, 4),
        }
        for each in stars
    ]
    return json.dumps(made, indent=2, ensure_ascii=False) + "\n", stars
