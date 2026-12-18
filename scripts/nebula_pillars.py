"""Sample STScI's four-pillar print model. See docs/nebulae.md."""

import base64
import hashlib
import sys
from pathlib import Path

import numpy as np

source = Path(sys.argv[1]).read_bytes()
if hashlib.sha256(source).hexdigest() != (
    "d6c9f77a9b5f9a9c7c60a1f8ed7d2dc875d70ba205ae4896bad4f98da594f522"
):
    raise ValueError("Expected the full STScI four-pillar binary STL")

# Remove the broad print base. STL axes X, Z, -Y become screen right, up, near.
faces = np.frombuffer(source, dtype="3f4,(3,3)f4,u2", offset=84)["f1"]
faces = faces[faces[:, :, 2].min(axis=1) > 19]
a, b, c = faces.transpose(1, 0, 2).astype(float)
normals = np.cross(b - a, c - a)
weights = np.linalg.norm(normals, axis=1)
rng = np.random.default_rng(1876)
indices = rng.choice(len(a), size=64000, p=weights / weights.sum())
u, v = rng.random((2, len(indices), 1))
u, v = np.where(u + v > 1, [1 - u, 1 - v], [u, v])
points = a[indices] + (b - a)[indices] * u + (c - a)[indices] * v
x, y, z = points.T
light = (normals[indices] @ [0.48, -0.36, 0.8]) / weights[indices]
# One byte per axis over a common 160-unit span and one for diffuse lighting.
rows = np.column_stack([x - 7, z - 61, -y - 5, light * 80])
packed = np.rint((rows / 160 + 0.5) * 255).clip(0, 255).astype("u1")
Path("src/features/nebulae/pillars.b64").write_bytes(base64.b64encode(packed.tobytes()) + b"\n")
