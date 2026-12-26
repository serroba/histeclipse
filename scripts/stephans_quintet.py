# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.5.5", "pillow==13.0.0", "scipy==1.18.1"]
# ///
"""Separate Webb's picture of Stephan's Quintet into one layer for each galaxy (#2038).

Run uv run scripts/stephans_quintet.py <releases directory>. It reads the picture the site
already shows, uses no network, and takes about ten seconds. docs/stephans-quintet.md
describes the result and how it is published.

The light and where it lies on the sky are Webb's. Which galaxy overlapping light belongs to,
and what lies behind NGC 7320 and NGC 7318A, are estimates.
"""

import hashlib
import io
import json
import sys
from itertools import pairwise
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
PICTURE = ROOT / "public/pictures/famous/stephans-quintet.webp"
# famousPictures.ts: where the picture lies on the sky, from its file's own coordinates.
SKY = {"ra": 338.99763, "dec": 33.9605, "width": 380.2, "height": 364.5, "up": 62.02}
UP = np.deg2rad(SKY["up"])
# Nuclei on the picture, from their J2000 positions in NED, moved to the brightest pixel near.
NUCLEI = {
    "ngc7317": (778, 1227),
    "ngc7318a": (935, 855),
    "ngc7318b": (900, 776),
    "ngc7319": (903, 469),
    "ngc7320": (537, 672),
}
# Outlines on the sky: axis ratio and position angle, degrees east of north.
FOREGROUND = (np.cos(np.deg2rad(48)), -51)  # Williams et al. 2002, from its hydrogen
INTRUDER = (0.615, 24)  # Sulentic et al. 2001
# The older tail drawn out of the group, by eye along its middle, picture pixels.
TAIL = [
    (440, 140),
    (455, 230),
    (475, 310),
    (530, 360),
    (600, 400),
    (680, 450),
    (760, 520),
]
QUALITY = 90
RELEASE = "closeup-1.0.0"


def smooth(low, high, x):
    t = np.clip((x - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def to_linear(srgb):
    return np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)


def to_bytes(light):
    v = np.clip(light, 0, 1)
    srgb = np.where(v <= 0.0031308, 12.92 * v, 1.055 * v ** (1 / 2.4) - 0.055)
    return (srgb * 255 + 0.5).astype(np.uint8)


class Sky:
    """Distances on the sky, in arcseconds, across the picture's pixels."""

    def __init__(self, height, width):
        self.pixel = SKY["width"] / width
        self.y, self.x = np.mgrid[0:height, 0:width].astype(np.float32)

    def radius(self, centre, ratio=1.0, angle=0.0):
        """Along the long axis of ellipses of this axis ratio and position angle."""
        dx = (self.x - centre[0]) * self.pixel
        dy = (centre[1] - self.y) * self.pixel
        north = dy * np.cos(UP) + dx * np.sin(UP)
        east = dy * np.sin(UP) - dx * np.cos(UP)
        turn = np.deg2rad(angle)
        along = north * np.cos(turn) + east * np.sin(turn)
        across = east * np.cos(turn) - north * np.sin(turn)
        return np.hypot(along, across / ratio)


def background_and_stars(light, sky):
    """Mask the Milky Way's stars, with their spikes, and galaxies far beyond the group."""
    height, width, _ = light.shape
    lum = light @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    soft = ndimage.gaussian_filter(lum, 1.0)
    half = ndimage.median_filter(lum[::2, ::2], size=17)
    around = np.kron(half, np.ones((2, 2), np.float32))[:height, :width]
    red, green, blue = (
        np.maximum(1e-4, ndimage.gaussian_filter(light[..., c], 1.5)) for c in range(3)
    )
    white = blue / red > 0.72
    top = soft == ndimage.maximum_filter(soft, 9)
    # Yellow specks inside the group are its own star clusters: only those outside it go.
    outside = (
        (sky.radius(NUCLEI["ngc7320"], *FOREGROUND) > 66)
        & (sky.radius((890, 440), 0.8, 70) > 42)
        & ~(
            (sky.radius(NUCLEI["ngc7318b"], *INTRUDER) < 80)
            & (sky.y < 960)
            & (sky.x > 770)
        )
    )
    star = top & (soft - around > 0.10) & white
    speck = top & (soft - around > 0.035) & (green / red > 0.38) & outside
    above = lum - around
    mask = np.zeros((height, width), bool)
    for y, x in zip(*np.nonzero(star | speck), strict=True):
        if any(np.hypot(x - cx, y - cy) < 22 for cx, cy in NUCLEI.values()):
            continue
        # How far its glare reaches along its upright spike.
        down = above[y : y + 240, x]
        up = above[max(0, y - 239) : y + 1, x][::-1]
        n = max(len(down), len(up))
        glare = np.maximum(
            np.pad(down, (0, n - len(down))), np.pad(up, (0, n - len(up)))
        )
        faint = np.nonzero(glare[3:] <= 0.03)[0]
        reach = 3 + (int(faint[0]) if len(faint) else n)
        core = (
            np.clip(0.32 * reach + 3, 4, 34)
            if white[y, x]
            else np.clip(0.8 * reach + 4, 6, 16)
        )
        size = int(max(core, 1.25 * reach + 4)) + 1
        window = (
            slice(max(0, y - size), min(height, y + size + 1)),
            slice(max(0, x - size), min(width, x + size + 1)),
        )
        dx, dy = sky.x[window] - x, sky.y[window] - y
        shape = dx * dx + dy * dy < core**2
        if reach > 9 and white[y, x]:
            for turn in np.deg2rad([90, 30, 150]):
                along = dx * np.cos(turn) + dy * np.sin(turn)
                across = dy * np.cos(turn) - dx * np.sin(turn)
                shape |= (np.abs(across) < 3.4) & (np.abs(along) < 1.25 * reach + 4)
            shape |= (np.abs(dy) < 1.6) & (np.abs(dx) < 0.5 * reach)
        mask[window] |= shape
    return mask


def fill(light, mask):
    """What is masked, taken from round about: from as near as there is enough."""
    height, width, _ = light.shape
    out = light.copy()
    known = (~mask).astype(np.float32)
    done = ~mask
    for size in (3, 6, 12, 24, 48):
        step = 1 if size < 6 else 4

        def soft(field, size=size, step=step):
            if step == 1:
                return ndimage.gaussian_filter(field, size)
            small = ndimage.gaussian_filter(
                ndimage.zoom(field, 1 / step, order=1), size / step
            )
            factor = (height / small.shape[0], width / small.shape[1])
            return ndimage.zoom(small, factor, order=1)[:height, :width]

        weight = soft(known)
        for c in range(3):
            near = soft(light[..., c] * known) / np.maximum(weight, 1e-6)
            out[..., c] = np.where(~done & (weight > 0.12), near, out[..., c])
        done |= weight > 0.12
    return out


def across_hole(light, mask):
    """The smoothest light across `mask` that meets the light all round its edge."""
    ys, xs = np.nonzero(mask)
    window = (slice(ys.min() - 6, ys.max() + 7), slice(xs.min() - 6, xs.max() + 7))
    hole = mask[window]
    field = ndimage.gaussian_filter(light[window], (2, 2, 0))
    field[hole] = np.median(field[~hole], axis=0)
    rows, columns = np.indices(hole.shape)
    red = (rows + columns) % 2 == 0
    relax = 2 / (1 + np.sin(np.pi / max(hole.shape)))
    for _ in range(max(260, 2 * max(hole.shape))):
        for colour in (hole & red, hole & ~red):
            mean = (
                np.roll(field, 1, 0)
                + np.roll(field, -1, 0)
                + np.roll(field, 1, 1)
                + np.roll(field, -1, 1)
            ) / 4
            field[colour] += relax * (mean[colour] - field[colour])
    out = light.copy()
    out[window][hole] = field[hole]
    return out


def rounded(light, mask, radius, reach):
    """A round galaxy: the median light round each ellipse, never brighter further out."""
    edges = np.r_[0, np.geomspace(0.4, reach, 46)]
    middles, values = [], []
    for low, high in pairwise(edges):
        ring = (radius >= low) & (radius < high) & ~mask
        if ring.sum() < 4:
            continue
        middles.append((low + high) / 2)
        values.append(np.median(light[ring], axis=0))
    values = np.minimum.accumulate(np.array(values), axis=0)
    values = np.clip(values - values[-1], 0, None)
    return np.stack(
        [np.interp(radius, middles, values[:, c], right=0) for c in range(3)], axis=-1
    ).astype(np.float32)


def without_specks(light, share):
    """A layer's diffuse light: spread through a deep tail, each speck would show as a streak."""
    rows, columns = np.nonzero(share.max(axis=1))[0], np.nonzero(share.max(axis=0))[0]
    window = (slice(rows[0], rows[-1] + 1), slice(columns[0], columns[-1] + 1))
    out = np.zeros_like(light)
    out[window] = ndimage.median_filter(light[window], size=(13, 13, 1))
    return out * share[..., None]


def separate(light, sky):
    mask = background_and_stars(light, sky)
    clean = fill(light, mask)
    round_7317 = rounded(clean, mask, sky.radius(NUCLEI["ngc7317"], 0.93, 110), 42)
    # NGC 7318A is what stands above its neighbour's light, carried across it.
    from_a = sky.radius(NUCLEI["ngc7318a"], 0.92, 20)
    hole = from_a < 19
    under = across_hole(clean, hole)
    above = np.where(hole[..., None], np.clip(clean - under, 0, None), 0)
    # One colour throughout, its own between 3 and 8 arcseconds out: its core is burnt out white
    # in the picture, and its rim is tinted by its neighbour's dust.
    colour = np.median(clean[(from_a > 3) & (from_a < 8) & ~mask], axis=0)
    green = rounded(above, mask, from_a, 18)[..., 1:2]
    round_7318a = green * colour / colour[1]
    rest = np.where(hole[..., None], np.minimum(clean, under), clean)
    rest = np.clip(rest - round_7317, 0, None)

    from_foreground = sky.radius(NUCLEI["ngc7320"], *FOREGROUND)
    from_b = sky.radius(NUCLEI["ngc7318b"], *INTRUDER)
    from_7319 = sky.radius((890, 440), 0.8, 70)
    foreground = 1 - smooth(58, 70, from_foreground)
    claim_7319 = np.clip(1.25 - from_7319 / 50, 0, None) ** 2
    claim_b = np.clip(1.15 - from_b / 80, 0, None) ** 2
    claim_b *= smooth(470, 680, sky.y + 0.15 * (900 - sky.x)) * smooth(
        40, 56, from_7319
    )
    total = np.maximum(claim_7319 + claim_b, 0.012)
    of_7319 = claim_7319 / total * (1 - smooth(48, 58, from_7319))
    of_b = claim_b / total * (1 - smooth(50, 88, from_b))

    path = np.array(TAIL, float)
    off = np.full(light.shape[:2], 1e9, np.float32)
    for a, b in pairwise(path):
        ab = b - a
        t = np.clip(((sky.x - a[0]) * ab[0] + (sky.y - a[1]) * ab[1]) / (ab @ ab), 0, 1)
        off = np.minimum(
            off, np.hypot(sky.x - a[0] - t * ab[0], sky.y - a[1] - t * ab[1])
        )
    of_tail = (1 - np.clip(of_7319 + of_b, 0, 1)) * (1 - smooth(35, 75, off))

    seen = (1 - foreground)[..., None]
    behind = foreground[..., None]
    intruder = rest * of_b[..., None] * seen
    # NGC 7320 hides part of NGC 7318B: the light by its edge is carried on behind it, so that
    # no hole opens as the view turns off our line of sight.
    # Only its diffuse light: the knots along the edge are not carried on.
    diffuse = rest * of_b[..., None]
    diffuse = np.stack(
        [
            np.kron(
                ndimage.percentile_filter(diffuse[::4, ::4, c], 25, size=9),
                np.ones((4, 4), np.float32),
            )[: light.shape[0], : light.shape[1]]
            for c in range(3)
        ],
        axis=-1,
    )
    hidden = across_hole(diffuse, (foreground > 0.02) & (from_b < 90))
    intruder = intruder + hidden * behind
    return {
        "ngc7319": rest * of_7319[..., None] * seen,
        "ngc7318b": intruder,
        "ngc7320": rest * behind,
        "tail": without_specks(rest, of_tail) * seen,
        "ngc7317": round_7317,
        "ngc7318a": round_7318a,
    }


def crop(pixels):
    """The part of a layer with any light, and a dark border that the reader fades across."""
    height, width, _ = pixels.shape
    lit = pixels.max(axis=2) > 3
    rows, columns = np.nonzero(lit.any(axis=1))[0], np.nonzero(lit.any(axis=0))[0]
    margin = int(0.07 * max(rows[-1] - rows[0], columns[-1] - columns[0])) + 2
    top, left = max(0, rows[0] - margin), max(0, columns[0] - margin)
    bottom = min(height, rows[-1] + margin + 1)
    right = min(width, columns[-1] + margin + 1)
    return int(left), int(top), int(right - left), int(bottom - top)


def pack(layers):
    """The layers side by side on shelves in one picture, and where each came from."""
    sheets = {name: to_bytes(light) for name, light in layers.items()}
    boxes = {name: crop(pixels) for name, pixels in sheets.items()}
    order = sorted(boxes, key=lambda name: -boxes[name][3])
    full = max(1200, max(box[2] for box in boxes.values()))
    places, x, y, shelf = {}, 0, 0, 0
    for name in order:
        _, _, w, h = boxes[name]
        if x + w > full:
            x, y, shelf = 0, y + shelf, 0
        places[name] = (x, y)
        x, shelf = x + w, max(shelf, h)
    atlas = np.zeros((y + shelf, full, 3), np.uint8)
    rows = []
    for name in layers:
        left, top, w, h = boxes[name]
        x, y = places[name]
        atlas[y : y + h, x : x + w] = sheets[name][top : top + h, left : left + w]
        rows.append(
            {
                "id": name,
                "x": x,
                "y": y,
                "width": w,
                "height": h,
                "left": left,
                "top": top,
            }
        )
    return atlas, rows


def written(path, record):
    """Saves `record` as the release reader expects it; gives its manifest entry."""
    body = (
        json.dumps(record, separators=(",", ":"), ensure_ascii=False) + "\n"
    ).encode()
    path.write_bytes(body)
    return {"bytes": len(body), "sha256": hashlib.sha256(body).hexdigest()}


def main(releases):
    srgb = np.asarray(Image.open(PICTURE).convert("RGB"), np.float32) / 255
    light = to_linear(srgb)
    floor = np.quantile(light, 0.05, axis=(0, 1))
    light = np.clip(light - floor, 0, None).astype(np.float32)
    height, width, _ = light.shape
    atlas, rows = pack(separate(light, Sky(height, width)))
    release, objects = releases / RELEASE, releases / "objects"
    release.mkdir(parents=True, exist_ok=True)
    objects.mkdir(exist_ok=True)
    saved = io.BytesIO()
    Image.fromarray(atlas).save(saved, "WEBP", quality=QUALITY, method=6)
    body = saved.getvalue()
    digest = hashlib.sha256(body).hexdigest()
    (objects / f"{digest}.webp").write_bytes(body)
    entry = written(
        release / "stephans-quintet.json",
        {
            "schemaVersion": 1,
            "sources": ["esaWebbPictures"],
            "credit": "NASA, ESA, CSA, and STScI: weic2208a, "
            "https://esawebb.org/images/weic2208a/",
            "licence": "CC BY 4.0, https://creativecommons.org/licenses/by/4.0/",
            "accessed": "2026-12-21",
            "changes": "Cropped and made smaller, stars and distant galaxies taken out and "
            "filled in from round about, and the light separated into a layer for each galaxy "
            "and one for the tail. Which galaxy overlapping light belongs to, and what lies "
            "behind NGC 7320 and NGC 7318A, are estimates.",
            "id": "stephans-quintet",
            "picture": {"width": width, "height": height},
            "image": {
                "sha256": digest,
                "bytes": len(body),
                "width": atlas.shape[1],
                "height": atlas.shape[0],
            },
            "layers": rows,
        },
    )
    dataset = {"id": "stephans-quintet", "file": "stephans-quintet.json", **entry}
    manifest = written(
        release / "manifest.json",
        {
            "schemaVersion": 1,
            "source": "universe",
            "release": RELEASE,
            "datasets": [dataset],
        },
    )
    print(f"{len(body):,} bytes of layers; manifest {manifest['sha256']}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
