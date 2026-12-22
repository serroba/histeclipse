# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.5.5", "pillow==13.0.0"]
# ///
"""Rebuild the M51 rendering assets from the repository's credited Hubble mosaic.

Run uv run scripts/m51.py after a model change. No network data, no browser fitting.
These are light tracers. Only the locations and colours on the sky are observed.
The depths, allocation of overlapping light and subpixel clusters are illustrative.
"""

import gzip
import struct
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src/features/milkyWay/m51"
# nearbyPictures.ts (heic0506a), neighbours.ts and galaxyVolumes.ts (WHIRLPOOL).
KPC = 8580 * np.deg2rad(573.7 / 3600) / 1280
PRIMARY = (498, 429)
COMPANION = (1069, 298)
UP = 91.91
SEPARATION = 20  # kpc between nuclei, model assumption
SCALE = 1024  # signed position units per kpc


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def blur(field, radius):
    """Separable approximation to a Gaussian, in source pixels."""
    for axis in (0, 1):
        field = np.swapaxes(field, 0, axis)
        for _ in range(3):
            bordered = np.pad(field, ((radius + 1, radius), (0, 0)), mode="edge")
            c = bordered.cumsum(axis=0, dtype=np.float64)
            field = (c[2 * radius + 1 :] - c[: -2 * radius - 1]) / (2 * radius + 1)
        field = np.swapaxes(field, 0, axis)
    return field


def clouds(rng, shape, scales):
    field = 0
    for radius, weight in scales:
        noise = blur(rng.standard_normal(shape), radius)
        field += noise * (weight / noise.std())
    return field


def disc(x, y, centre, tilt, angle):
    # Image right is UP minus 90 degrees east of north. Line of sight is +Z toward us.
    theta = np.deg2rad(angle + 90 - (UP - 90))
    dx = (x - centre[0]) * KPC
    dy = (centre[1] - y) * KPC
    z = -(dx * np.cos(theta) + dy * np.sin(theta)) * np.tan(np.deg2rad(tilt))
    return z, np.sqrt(dx * dx + dy * dy + z * z)


def pack(position, colour, size):
    """SoA: three int16 coordinates then sqrt(energy) and kernel sigma / 16."""
    assert np.abs(position).max() * SCALE < 32767
    xyz = np.rint(position * SCALE).astype("<i2")
    rgb = np.sqrt(np.clip(colour, 0, 1))
    rgba = np.column_stack((rgb * 255, np.broadcast_to(size, len(xyz)) * 16))
    return xyz.tobytes() + np.rint(np.clip(rgba, 0, 255)).astype("u1").tobytes()


def generate():
    rng = np.random.default_rng(5105195)
    image = np.asarray(
        Image.open(ROOT / "public/pictures/hubble/heic0506a.webp").convert("RGB")
    )
    h, w, _ = image.shape
    assert (w, h) == (1280, 888)
    y, x = np.indices((h, w), dtype=float) + 0.5
    z1, r = disc(x, y, PRIMARY, 32.6, 309.1)
    z2, rc = disc(x, y, COMPANION, 40.5, 14.3)
    behind = np.sqrt(
        SEPARATION**2 - (np.linalg.norm(np.subtract(COMPANION, PRIMARY)) * KPC) ** 2
    )
    z2 -= behind
    # The warm core is behind the blue arm. Split the transition probabilistically
    # between discs, rather than stretching an illuminated wall across their gap.
    red, green, blue = image.astype(float).transpose(2, 0, 1)
    # A broad transition along the arm where it runs into the satellite. Masking
    # a circle around the nucleus would leave a hole when we orbit the pair.
    second = smooth((x - 825 + 0.27 * (390 - y)) / 175)
    second = np.maximum(second, smooth((x - 920) / 90))
    envelope = smooth(np.minimum.reduce((x, w - x, y, h - y)) / 90)
    envelope *= np.maximum(1 - smooth((r - 8) / 4.5), 1 - smooth((rc - 3) / 3.8))
    light = np.clip((image.astype(float) - [8, 15, 17]) / [238, 232, 229], 0, 1)
    lum = light.mean(2)
    mid = blur(lum, 10)
    envelope *= smooth((mid - 0.012) / 0.085)
    sharp = lum - blur(lum, 2)
    # Dust follows dark, red filaments inside light-bearing arms. Estimate the
    # missing flux conservatively. The renderer applies extinction along the view.
    deficit = np.maximum(0, (mid - lum) / (0.08 + mid))
    tau = np.clip(
        deficit * 2.9 + np.maximum(0, (red - blue) / 255 - 0.10) * 0.65, 0, 1.8
    )
    tau *= smooth((mid - 0.05) / 0.16) * envelope
    tau *= np.clip(1 + clouds(rng, lum.shape, [(3, 0.19), (1, 0.18)]), 0.3, 2)
    warp = clouds(rng, lum.shape, [(30, 0.122), (9, 0.065), (3, 0.032)]) * smooth(r / 2)
    # Narrow young associations, a warmer thick disc, and spheroidal nuclei.
    burst = smooth((red - (blue + green) * 0.5 - 24) / 77) * smooth((red - 113) / 87)
    knot = np.maximum(burst, smooth((sharp - 0.01) / 0.13))
    narrow = np.maximum(knot, smooth((blue - red + 12) / 45))

    def sites(iy, ix, dust=False):
        select = (iy, ix)
        far = rng.random(len(ix)) < second[select]
        local = np.where(far, rc[select], r[select])
        bulge = 1 - smooth(local / 2.85)
        midplane = np.where(far, z2[select], z1[select]) + warp[select]
        # A spheroidal old population rounds the nuclei independently of the discs.
        width = 0.225 - 0.16 * narrow[select]
        rounded = rng.random(len(ix)) < bulge * 0.82
        if not dust:
            midplane[rounded] = np.where(far[rounded], -behind, 0)
            width[rounded] = 0.34 + 0.09 * local[rounded]
        if dust:
            width = 0.045 + 0.015 * bulge
        depth = midplane + width * rng.normal(size=len(ix)) * 1.23
        return np.column_stack(
            ((x[select] - w / 2) * KPC, (h / 2 - y[select]) * KPC, depth)
        )

    # Stratified sampling keeps angular detail at 1x. Each tracer is a small
    # stellar population, with independent depth and an unresolved soft component.
    yy, xx = np.indices((h // 2, w // 2)) * 2
    keep = (mid[::2, ::2] * np.sqrt(envelope[::2, ::2]) > 0.012) | (
        lum[::2, ::2] > 0.27
    )
    yy, xx = yy[keep], xx[keep]
    iy = yy + rng.integers(2, size=len(yy))
    ix = xx + rng.integers(2, size=len(xx))
    # Spend three times the sampling budget near the bright nuclei. Divide
    # their flux between independent depths, retaining the projected brightness.
    core = np.minimum(r[iy, ix], rc[iy, ix]) < 2.25
    repeats = 1 + 2 * core
    divisor = np.repeat(repeats, repeats)
    iy, ix = np.repeat(iy, repeats), np.repeat(ix, repeats)
    at = (iy, ix)
    pos = sites(iy, ix)
    # Subpixel jitter, plus a small colour and contrast boost in the arms.
    pos[:, :2] += rng.uniform(-0.5, 0.5, (len(ix), 2)) * KPC
    rgb = light[at]
    base = lum[at][:, None]
    rgb = np.clip(base + (rgb - base) * 1.33, 0, 1)
    energy = rgb**2 * (envelope[at] * np.exp(0.32 * tau[at]) / divisor)[:, None]
    sigma = (
        3.5
        - 1.8 * narrow[at]
        + 2.4 * (1 - smooth(mid[at] / 0.32))
        + 0.8 * (divisor > 1)
    )
    # Sample the full-resolution positive residuals for bright knots and hot cores.
    ky, kx = np.where((knot * envelope > 0.12) & (lum > 0.15))
    hot = sites(ky, kx)
    hot_energy = light[ky, kx] ** 2 * (knot[ky, kx] * envelope[ky, kx])[:, None]
    # Include a sparse bright tail even in smooth old populations.
    tail = rng.choice(len(pos), size=len(pos) // 13, replace=False)
    hot = np.vstack((hot, pos[tail]))
    hot_energy = np.vstack(
        (hot_energy, energy[tail] * rng.power(0.29, len(tail))[:, None])
    )
    # Dust sampled at source resolution along narrow lanes, with inverse
    # probability weighting for the sparsely sampled low-extinction outskirts.
    prob = np.minimum(1, 0.9 * tau + 0.04)
    dy, dx = np.where((rng.random(tau.shape) < prob) & (tau > 0.055))
    dust = sites(dy, dx, True)
    opacity = tau[dy, dx] / prob[dy, dx] / 4
    payload = (
        struct.pack("<4sIII", b"M51S", len(pos), len(hot), len(dust))
        + pack(pos, energy, sigma)
        + pack(hot, hot_energy, rng.uniform(0.4, 1.45, len(hot)))
        + pack(dust, np.repeat(opacity[:, None], 3, axis=1), 2.35)
    )
    yield "field", payload
    print("Diffuse populations, luminous knots, dust", len(pos), len(hot), len(dust))
    # Each child is quantised relative to its parent (1/1024 kpc). Order is
    # progressive, with identical parent locations and independent samples.
    spread = np.column_stack((sigma, sigma, sigma * 1.5)) * KPC * SCALE
    spread *= (0.83 - 0.50 * knot[at])[:, None]
    for level, count in (("stars", 3), ("deep", 7)):
        children = []
        for _ in range(count):
            offset = np.clip(
                np.rint(rng.standard_normal(pos.shape) * spread), -127, 127
            )
            children.append(offset.astype("i1").tobytes())
        yield level, b"".join(children)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True, parents=True)
    for name, raw in generate():
        data = gzip.compress(raw, compresslevel=4, mtime=0)
        (OUT / f"{name}.bin").write_bytes(data)
        print(name, len(raw), len(data))
