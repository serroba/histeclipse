"""Place 2MASS stars on the nebulae's release images, for the views' field stars (#1933).

The sources are ``2mass-psc`` (one catalogue query per field) and ``nasa-images`` (the release
images, whose embedded AVM tags give their sky projection) in the nebula store. Each star inside
its image becomes five bytes: two unsigned 16-bit image coordinates, top-left origin, and Ks in
tenths of a magnitude. The named reference stars come first, then the rest in catalogue order.
The site reads ``src/features/nebulae/sources.json``. See docs/nebulae.md.
"""

import base64
import csv
import io
import json
import re
import struct
from dataclasses import dataclass
from typing import TYPE_CHECKING

import numpy as np
import numpy.typing as npt

from histeclipse_pipeline.nebula_store import holds, load

if TYPE_CHECKING:
    from pathlib import Path

#: The store's sources this filter reads.
CATALOGUE = "2mass-psc"
IMAGES = "nasa-images"

Floats = npt.NDArray[np.float64]


@dataclass(frozen=True)
class Field:
    """One nebula's field: its release image and the stars named as its references."""

    id: str
    image: str
    references: tuple[str, ...] = ()


#: Carina's reference is near HD 92206 in NGC 3324; the Lagoon's are near Herschel 36.
FIELDS = (
    Field("carina", "carina.jpg", ("10372226-5837229", "10372707-5844000")),
    Field("lagoon", "lagoon.png", ("18034033-2422427", "18034510-2422053")),
    Field("pillars", "pillars.png"),
)
#: The Pillars: a similarity fit to 58 Webb point sources, in top-left pixel coordinates.
PILLARS_CENTRE = (274.7, -13.81)
PILLARS_FIT = (complex(-4.564882, -0.204509), complex(1090.83226, 333.57088))
PILLARS_SIZE = (1155, 2000)
#: The Hubble crop of the Lagoon sits this many image heights off its AVM tags.
LAGOON_SHIFT = 0.13227


@dataclass(frozen=True)
class Star:
    """A catalogue row: direction in degrees, 2MASS designation and Ks magnitude."""

    ra: float
    dec: float
    designation: str
    k: float


def stars(text: str) -> list[Star]:
    """Read the rows of an IRSA TAP CSV with ra, dec, designation and k_m columns."""
    return [
        Star(float(row["ra"]), float(row["dec"]), row["designation"], float(row["k_m"]))
        for row in csv.DictReader(io.StringIO(text))
    ]


def avm(image: bytes, tag: str) -> Floats:
    """Read the numbers in an image's ``avm:Spatial.<tag>`` XMP field."""
    found = re.search(
        rb"<avm:Spatial\." + tag.encode() + rb">(.*?)</avm:Spatial\." + tag.encode() + rb">",
        image,
        re.DOTALL,
    )
    if found is None:
        message = f"the image has no avm:Spatial.{tag}"
        raise ValueError(message)
    return np.array(re.sub(rb"<[^>]+>", b" ", found[1]).split(), dtype=np.float64)


def tangent_plane(image: bytes, ra: Floats, dec: Floats) -> tuple[Floats, Floats]:
    """Image coordinates (0 to 1, top-left origin) through the image's AVM gnomonic projection."""
    # The reference as one-element arrays, so numpy computes it as the stars broadcast.
    reference: Floats = np.radians(avm(image, "ReferenceValue"))
    a0, d0 = reference[0:1], reference[1:2]
    a, d = np.radians(ra), np.radians(dec)
    k = np.sin(d0) * np.sin(d) + np.cos(d0) * np.cos(d) * np.cos(a - a0)
    xi: Floats = np.degrees(np.cos(d) * np.sin(a - a0)) / k
    eta: Floats = np.degrees(np.cos(d0) * np.sin(d) - np.sin(d0) * np.cos(d) * np.cos(a - a0)) / k
    pixels: Floats = np.linalg.solve(avm(image, "CDMatrix").reshape(2, 2), np.array([xi, eta])).T
    uv: Floats = (
        (pixels + avm(image, "ReferencePixel") - 0.5) / avm(image, "ReferenceDimension")
    ).T
    return uv[0], uv[1]


def webb(ra: Floats, dec: Floats) -> tuple[Floats, Floats]:
    """Where each direction falls on Webb's Pillars release, by the similarity fit to its stars.

    Across from the left edge and up from the bottom edge, as fractions of the picture: the frame
    the views' ``position`` reads. Directions beyond the picture land outside 0 to 1.
    """
    squeeze: Floats = np.cos(np.radians(np.array([PILLARS_CENTRE[1]])))
    arcsec: npt.NDArray[np.complex128] = (
        (ra - PILLARS_CENTRE[0]) * squeeze + 1j * (dec - PILLARS_CENTRE[1])
    ) * 3600
    p: npt.NDArray[np.complex128] = PILLARS_FIT[0] * arcsec + PILLARS_FIT[1]
    return (p.real + 0.5) / PILLARS_SIZE[0], 1 - (p.imag + 0.5) / PILLARS_SIZE[1]


def project(field: Field, image: bytes, ra: Floats, dec: Floats) -> tuple[Floats, Floats]:
    """Where each direction falls in the field's image, 0 to 1 from its top-left corner."""
    if field.id == "pillars":
        return webb(ra, dec)
    u, v = tangent_plane(image, ra, dec)
    return (u, v + LAGOON_SHIFT) if field.id == "lagoon" else (u, v)


def packed(field: Field, image: bytes, rows: list[Star]) -> bytes:
    """Pack the field's stars inside its image, five bytes each, its references first."""
    ra = np.array([row.ra for row in rows], dtype=np.float64)
    dec = np.array([row.dec for row in rows], dtype=np.float64)
    u, v = project(field, image, ra, dec)
    named: dict[str, bytes] = {}
    rest = bytearray()
    across: list[float] = u.tolist()  # pyright: ignore[reportAny]
    down: list[float] = v.tolist()  # pyright: ignore[reportAny]
    for x, y, row in zip(across, down, rows, strict=True):
        if 0 <= x <= 1 and 0 <= y <= 1:
            record = struct.pack(">HHB", round(x * 65535), round(y * 65535), round(row.k * 10))
            if row.designation in field.references:
                named[row.designation] = record
            else:
                rest.extend(record)
    missing = [each for each in field.references if each not in named]
    if missing:
        message = f"{field.id}: reference stars outside the image: {', '.join(missing)}"
        raise ValueError(message)
    return b"".join(named[each] for each in field.references) + bytes(rest)


def stars_json(images: Path, catalogue: Path) -> tuple[str, dict[str, int]]:
    """Make the file the site reads from the cached sources; count each field's stars."""
    image_source, catalogue_source = load(IMAGES), load(CATALOGUE)
    fields: dict[str, str] = {}
    counts: dict[str, int] = {}
    for field in FIELDS:
        table = f"{field.id}-2mass.csv"
        for folder, source, name in (
            (images, image_source, field.image),
            (catalogue, catalogue_source, table),
        ):
            if not holds(folder / name, source.raw(name)):
                message = f"{folder / name} is not the pinned {source.id} file"
                raise ValueError(message)
        data = packed(
            field, (images / field.image).read_bytes(), stars((catalogue / table).read_text())
        )
        fields[field.id] = base64.b64encode(data).decode()
        counts[field.id] = len(data) // 5
    return json.dumps(fields, indent=2) + "\n", counts
