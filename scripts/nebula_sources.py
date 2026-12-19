"""Register NASA/IPAC 2MASS directions to release images. See docs/nebulae.md."""

import base64
import csv
import json
import re
import struct
import sys
from pathlib import Path

import numpy as np


def project(f, ra, dec):
    if f.stem == "pillars":
        # Similarity fit to 58 Webb point sources, in top-left pixel coordinates.
        arcsec = ((ra - 274.7) * np.cos(np.radians(-13.81)) + 1j * (dec + 13.81)) * 3600
        p = (-4.564882 - 0.204509j) * arcsec + 1090.83226 + 333.57088j
        return (p.real + 0.5) / 1155, 1 - (p.imag + 0.5) / 2000

    b = f.read_bytes()

    def values(tag):
        value = re.search(
            rb"<avm:Spatial\." + tag + rb">(.*?)</avm:Spatial\." + tag + rb">",
            b,
            re.DOTALL,
        )[1]
        return np.array(re.sub(rb"<[^>]+>", b" ", value).split(), dtype=float)

    a0, d0 = np.radians(values(b"ReferenceValue"))
    a, d = np.radians([ra, dec])
    k = np.sin(d0) * np.sin(d) + np.cos(d0) * np.cos(d) * np.cos(a - a0)
    xy = (
        np.degrees(
            [
                np.cos(d) * np.sin(a - a0),
                np.cos(d0) * np.sin(d) - np.sin(d0) * np.cos(d) * np.cos(a - a0),
            ]
        )
        / k
    )
    uv = (
        (
            np.linalg.solve(values(b"CDMatrix").reshape(2, 2), xy).T
            + values(b"ReferencePixel")
            - 0.5
        )
        / values(b"ReferenceDimension")
    ).T

    if f.stem == "lagoon":
        # Correct the vertical offset against stars in the published Hubble crop.
        uv[1] += 0.13227
    return uv


def field(f, *references):
    with f.with_name(f.stem + "-2mass.csv").open() as stream:
        rows = list(csv.DictReader(stream))
    ra, dec = np.array([(float(row["ra"]), float(row["dec"])) for row in rows]).T
    u, v = project(f, ra, dec)
    packed = bytearray()
    named = {}
    for x, y, row in zip(u, v, rows, strict=True):
        if 0 <= x <= 1 and 0 <= y <= 1:
            record = struct.pack(
                ">HHB",
                round(x * 65535),
                round(y * 65535),
                round(float(row["k_m"]) * 10),
            )
            if row["designation"] in references:
                named[row["designation"]] = record
            else:
                packed.extend(record)
    packed[:0] = b"".join(named[key] for key in references)
    print(f.stem, len(packed) // 5, file=sys.stderr)
    return base64.b64encode(packed).decode()


root = Path(sys.argv[1])
print(
    json.dumps(
        {
            "carina": field(
                root / "carina.jpg", "10372226-5837229", "10372707-5844000"
            ),
            "lagoon": field(
                root / "lagoon.png", "18034033-2422427", "18034510-2422053"
            ),
            "pillars": field(root / "pillars.png"),
        },
        indent=2,
    )
)
