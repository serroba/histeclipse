"""Sample STScI's four-pillar print model into the points the Pillars view draws (#1933).

The source is ``stsci-pillars-model`` in the nebula store (``nebula_store``). The filter drops
the broad print base, samples points by triangle area with a fixed seed, and packs each into one
32-bit word: three 9-bit coordinates and 5 bits of diffuse light. The site reads the result as
``src/features/nebulae/pillars.b64`` only when the Pillars open. See docs/nebulae.md.
"""

import base64
from typing import TYPE_CHECKING

import numpy as np
import numpy.typing as npt

from histeclipse_pipeline.nebula_store import holds, load

if TYPE_CHECKING:
    from pathlib import Path

#: The store's source and file this filter reads.
SOURCE = "stsci-pillars-model"
MODEL = "pillars-full.stl"
#: How many points, and the seed that picks them.
POINTS = 192_000
SEED = 1876
#: Faces lower than this (STL Z) belong to the print's base.
BASE_TOP = 20.0
#: The light's direction in STL axes, and the cube the points are packed in.
LIGHT = (0.48, -0.36, 0.8)
SPAN = 160.0
CENTRE = (7.0, 61.0, 5.0)

Floats = npt.NDArray[np.float64]
Words = npt.NDArray[np.uint32]


def faces(stl: bytes) -> Floats:
    """Read a binary STL's triangles, ``(n, 3 corners, xyz)``, without the print's base."""
    record = np.dtype([("normal", "<f4", (3,)), ("corners", "<f4", (3, 3)), ("extra", "<u2")])
    corners = np.frombuffer(stl, dtype=record, offset=84)["corners"].astype(np.float64)
    shaped: Floats = corners.reshape(-1, 3, 3)
    return shaped[shaped[:, :, 2].min(axis=1) > BASE_TOP]


def sample(triangles: Floats, count: int = POINTS, seed: int = SEED) -> tuple[Floats, Floats]:
    """Points spread over the surface by area, and the diffuse light on each (-1 to 1)."""
    a, b, c = triangles[:, 0], triangles[:, 1], triangles[:, 2]
    normals: Floats = np.cross(b - a, c - a)
    weights: Floats = np.linalg.norm(normals, axis=1)
    rng = np.random.default_rng(seed)
    picked = rng.choice(len(a), size=count, p=weights / weights.sum())
    # One draw after the other, as a single (2, count, 1) draw would fill them.
    u: Floats = rng.random((count, 1))
    v: Floats = rng.random((count, 1))
    folded = u + v > 1
    u, v = np.where(folded, 1 - u, u), np.where(folded, 1 - v, v)
    points: Floats = a[picked] + (b - a)[picked] * u + (c - a)[picked] * v
    light: Floats = (normals[picked] @ np.array(LIGHT)) / weights[picked]
    return points, light


def pack(points: Floats, light: Floats) -> Words:
    """One word per point. STL axes X, Z, -Y become the view's right, up and near."""
    x, y, z = points[:, 0], points[:, 1], points[:, 2]
    rows = np.column_stack([x - CENTRE[0], z - CENTRE[1], -y - CENTRE[2]])
    nine: Words = np.rint((rows / SPAN + 0.5) * 511).clip(0, 511).astype("<u4")
    shade: Words = np.rint((light + 1) * 15.5).clip(0, 31).astype("<u4")
    words = nine[:, 0] | (nine[:, 1] << 9) | (nine[:, 2] << 18) | (shade << 27)
    return words.astype(np.uint32)


def pillar_points(stl: bytes) -> bytes:
    """Make the file the site reads: base64 of the packed words, little-endian, and a newline."""
    words = pack(*sample(faces(stl)))
    return base64.b64encode(words.astype("<u4").tobytes()) + b"\n"


def write_pillars(folder: Path, out: Path) -> int:
    """Filter the cached model in ``folder`` into ``out``; return how many points it holds."""
    path = folder / MODEL
    if not holds(path, load(SOURCE).raw(MODEL)):
        message = f"{path} is not the pinned STScI four-pillar model"
        raise ValueError(message)
    _ = out.write_bytes(pillar_points(path.read_bytes()))
    return POINTS
