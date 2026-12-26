# /// script
# requires-python = ">=3.12"
# dependencies = ["astropy==8.0.3", "numpy==2.5.5", "pillow==13.0.0", "scipy==1.18.1"]
# ///
"""Make Andromeda's old stars, young stars and dust as maps seen face on (#2038).

Run uv run scripts/andromeda.py <inputs directory> <releases directory>. The inputs are three
public domain maps from NASA's SkyView and ESA/Hubble's picture heic1112f; docs/andromeda.md
says how to fetch them, describes the result and how it is published. It uses no network and
takes about a minute.

It follows the model of Viaene et al. (2017): the bulge is taken out of the infrared light, and
what is left of each map is turned face on by the disc's tilt. Colours, and how deep the dust
is, are fitted so that the model seen from Earth looks like the picture.
"""

import hashlib
import io
import json
import sys
from pathlib import Path

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from PIL import Image
from scipy import ndimage
from scipy.optimize import nnls

KPC = 776.2  # neighbours.ts
CENTRE = (10.684708, 41.26875)
TILT = np.deg2rad(77.5)  # Viaene et al. 2017
ANGLE = np.deg2rad(37.7)  # Corbelli et al. 2010
EINASTO = {"radius": 1.155, "n": 2.7, "q": 0.72}  # Tamm et al. 2012, as Viaene et al. use it
BULGE_SHARE = 1.53 / (1.53 + 2.86)  # of the old stars' light, Viaene et al. 2017
HEIGHTS = {"old": 0.538, "young": 0.1, "dust": 0.1}
M32 = (10.67458, 40.86528)
UV_STAR = (1221, 317, 110)  # a bright star at the edge of the ultraviolet map: x, y, radius
# The picture on the sky: its published centre and scale; its turn fitted to the infrared map.
PICTURE = {"ra": 10.7523331, "dec": 41.2596417, "width": 21716.06, "turn": 1.92}
DUST_DEPTH = 0.46  # in green light, through the ring face on: Draine et al. 2014
YOUNG_SHARE = 0.35  # of the outer disc's green light before dust: our choice
BULGE_LIGHT = 0.9  # its brightest, face on, where 1 is white: our choice
REDDENING = (0.8, 1.0, 1.3)  # red, green, blue: the Milky Way's dust, Cardelli et al. 1989
SIZE, EXTENT = 768, 22.0  # texels a side, and half the maps' width, kpc
FADE = 13.0  # where the maps start to fade to their edge, kpc
QUALITY = 90
RELEASE, BEFORE = "closeup-1.1.0", "closeup-1.0.0"
PALEST = {"old": 1.25, "young": 2.4, "dust": 5.0}  # what a map's white stands for


def to_linear(srgb):
    return np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)


class Sky:
    """Where each pixel of the maps lies along and across the disc, in kpc."""

    def __init__(self, wcs, shape):
        self.wcs = wcs
        self.y, self.x = np.mgrid[0 : shape[0], 0 : shape[1]]
        self.x0, self.y0 = wcs.all_world2pix(*CENTRE, 0)
        self.pixel = abs(wcs.wcs.cdelt[0]) * np.pi / 180 * KPC
        east = (self.x0 - self.x) * self.pixel
        north = (self.y - self.y0) * self.pixel
        self.along = east * np.sin(ANGLE) + north * np.cos(ANGLE)
        self.across = east * np.cos(ANGLE) - north * np.sin(ANGLE)
        self.radius = np.hypot(self.along, self.across / np.cos(TILT))

    def pixels(self, along, across):
        east = along * np.sin(ANGLE) + across * np.cos(ANGLE)
        north = along * np.cos(ANGLE) - across * np.sin(ANGLE)
        return np.array([self.y0 + north / self.pixel, self.x0 - east / self.pixel])

    def near(self, place, degrees):
        x, y = self.wcs.all_world2pix(*place, 0)
        return np.hypot(self.x - x, self.y - y) * abs(self.wcs.wcs.cdelt[0]) < degrees


def read(path):
    hdu = fits.open(path)[0]
    return hdu.data.astype(np.float64), WCS(hdu.header).celestial


def without_background(field, sky):
    """Less the plane that fits what lies outside the disc."""
    out = (sky.radius > 26) & (field != 0)
    out &= field < np.percentile(field[out], 80)
    plane = np.c_[sky.x[out], sky.y[out], np.ones(out.sum())]
    fit = np.linalg.lstsq(plane, field[out], rcond=None)[0]
    return field - (fit[0] * sky.x + fit[1] * sky.y + fit[2])


def filled(field, mask):
    """What is masked, from round about: from as near as there is enough."""
    out, done, known = field.copy(), ~mask, (~mask).astype(float)
    for size in (2, 4, 8, 16, 32, 64, 128):
        weight = ndimage.gaussian_filter(known, size)
        near = ndimage.gaussian_filter(field * known, size) / np.maximum(weight, 1e-9)
        now = ~done & (weight > 0.2)
        out[now] = near[now]
        done |= now
    return out


def without_stars(field, sky, size, spike, holes, even=False):
    """The Milky Way's stars, in front, and M32 (`holes`) taken out. `even`: also what is much
    brighter than the same place on the galaxy's other side, for its old stars' even light."""
    middle = ndimage.median_filter(field, size=size)
    spread = 1.4826 * np.median(np.abs(field - middle)[sky.radius > 24])
    scatter = np.maximum(spread, 0.04 * np.abs(middle))
    mask = field - middle > spike * scatter
    if even:
        across = [2 * sky.y0 - sky.y, 2 * sky.x0 - sky.x]
        other = ndimage.map_coordinates(middle, across, order=1, mode="nearest")
        mask |= field > 1.35 * np.maximum(other, 0) + 5 * spread
    mask &= np.hypot(sky.along, sky.across) > 1.2
    return filled(field, ndimage.binary_dilation(mask, iterations=2) | holes)


def bulge_gaussians():
    """The bulge's light in space as Gaussians, their whole light 1 together."""
    n, radius, q = EINASTO["n"], EINASTO["radius"], EINASTO["q"]
    d = 3 * n - 1 / 3 + 0.0079 / n
    a = np.geomspace(0.01, 12, 160)
    density = np.exp(-d * ((a / radius) ** (1 / n) - 1))
    sigmas = np.geomspace(0.015, 6, 16)
    basis = np.exp(-(a[:, None] ** 2) / (2 * sigmas**2)) / density[:, None]
    peaks = nnls(basis, np.ones(len(a)))[0]
    light = peaks * (2 * np.pi) ** 1.5 * sigmas**3 * q
    keep = light > 1e-6 * light.sum()
    return sigmas[keep], light[keep] / light.sum()


def dimmed(bulge, brightest):
    """The bulge, seen face on, no brighter than `brightest`: as it is where faint, held back the
    more the brighter it is, as a photograph is developed. Its middle is far brighter than a
    screen can show, and would hide everything near it in white."""
    sigmas, light = bulge
    r = np.geomspace(0.01, 10, 160)
    each = np.exp(-(r[:, None] ** 2) / (2 * sigmas**2)) / (2 * np.pi * sigmas**2)
    held = brightest * -np.expm1(-(each @ light) / brightest)
    weight = 1 / (held + 1e-3 * brightest)
    return sigmas, nnls(each * weight[:, None], held * weight)[0]


def bulge_on_sky(sky, sigmas, light):
    seen = np.sqrt(np.cos(TILT) ** 2 + (EINASTO["q"] * np.sin(TILT)) ** 2)
    r2 = sky.along**2 + (sky.across / seen) ** 2
    return sum(
        part / (2 * np.pi * s * s * seen) * np.exp(-r2 / (2 * s * s))
        for s, part in zip(sigmas, light, strict=True)
    )


def face_on(field, sky, soften=0.0):
    """The disc's light per square kpc, turned face on; x along its long axis to the north-east,
    y away from Earth. `soften`: along the long axis, where the maps are sharper, in kpc."""
    texel = 2 * EXTENT / SIZE
    side = (np.arange(SIZE) + 0.5) * texel - EXTENT
    x, y = np.meshgrid(side, side)
    seen = ndimage.map_coordinates(field, sky.pixels(x, y * np.cos(TILT)), order=1)
    if soften > 0:
        seen = ndimage.gaussian_filter1d(seen, soften / texel, axis=1)
    fade = np.clip((EXTENT - 0.5 - np.hypot(x, y)) / (EXTENT - 0.5 - FADE), 0, 1)
    return np.maximum(seen, 0) * np.cos(TILT) * fade * fade * (3 - 2 * fade)


def below(height, z):
    fall = 0.5 * np.exp(-np.abs(z) / height)
    return np.where(z < 0, fall, 1 - fall)


def seen_from(maps, bulge, dust_scale, along, across, tilt=TILT, turn=0.0, steps=140):
    """The light of old stars, bulge and young stars on the sky, each dimmed by the dust in front
    of it, in red, green and blue: the disc tilted by `tilt` and turned `turn` in its plane."""
    sigmas, light = bulge
    ends = np.sinh(np.linspace(-1, 1, steps + 1) * np.arcsinh(24 / 0.4)) * 0.4
    c, s = np.cos(tilt), np.sin(tilt)
    middle = -across * c * s + across * s * c  # the ray's nearest point to the centre
    out = np.zeros((3, 3, *along.shape))
    through = np.ones((3, *along.shape))
    q = EINASTO["q"]

    def look(name, x, y):
        at = [(v + EXTENT) / (2 * EXTENT) * SIZE - 0.5 for v in (y, x)]
        return ndimage.map_coordinates(maps[name], at, order=1)

    for start, end in zip(ends[:-1], ends[1:], strict=True):
        t0, t1 = middle + start, middle + end
        t, length = (t0 + t1) / 2, end - start
        x, y, z = along, across * c + t * s, across * s - t * c
        if turn:
            x, y = x * np.cos(turn) - y * np.sin(turn), x * np.sin(turn) + y * np.cos(turn)
        z0, z1 = across * s - t0 * c, across * s - t1 * c

        def share(height, z=z, z0=z0, z1=z1, length=length):
            if c < 1e-3:
                return np.exp(-np.abs(z) / height) / (2 * height) * length
            return (below(height, z0) - below(height, z1)) / c

        r2 = x * x + y * y + (z / q) ** 2
        given = [
            look("old", x, y) * share(HEIGHTS["old"]),
            sum(
                part / ((2 * np.pi) ** 1.5 * w**3 * q) * np.exp(-r2 / (2 * w * w))
                for w, part in zip(sigmas, light, strict=True)
            )
            * length,
            look("young", x, y) * share(HEIGHTS["young"]),
        ]
        dust = look("dust", x, y) * share(HEIGHTS["dust"]) * dust_scale
        for k, red in enumerate(REDDENING):
            tau = dust * red
            escape = np.where(tau > 1e-6, -np.expm1(-tau) / np.maximum(tau, 1e-9), 1)
            for part, value in enumerate(given):
                out[part, k] += through[k] * value * escape
            through[k] *= np.exp(-tau)
    return out


def picture_light(path, sky, along, across):
    """The picture's light at these places on the sky."""
    srgb = np.asarray(Image.open(path).convert("RGB"), np.float64) / 255
    height, width, _ = srgb.shape
    light = to_linear(srgb)
    scale = PICTURE["width"] / width / 3600
    c, s = np.cos(np.deg2rad(PICTURE["turn"])), np.sin(np.deg2rad(PICTURE["turn"]))
    wcs = WCS(naxis=2)
    wcs.wcs.ctype = ["RA---TAN", "DEC--TAN"]
    wcs.wcs.crval = [PICTURE["ra"], PICTURE["dec"]]
    wcs.wcs.crpix = [width / 2 + 0.5, height / 2 + 0.5]
    wcs.wcs.cd = np.array([[-c, s], [-s, -c]]) * scale
    y, x = sky.pixels(along, across)
    px, py = wcs.all_world2pix(*sky.wcs.all_pix2world(x, y, 0), 0)
    soft = [ndimage.median_filter(light[..., k], size=7) for k in range(3)]
    return np.stack([ndimage.map_coordinates(f, [py, px], order=1) for f in soft])


def colours_of(maps, bulge, target, along, across):
    """The light of a unit of old disc, bulge and young stars, in red, green and blue. Their hues
    are the picture's: near the bulge, between the inner arms, and in the brightest clouds of
    young stars. Its brightness was stretched to be looked at, so only the disc's level is taken
    from it: the bulge is as much brighter than the disc as in infrared light."""
    parts = seen_from(maps, bulge, DUST_DEPTH, along, across)
    radius = np.hypot(along, across / np.cos(TILT))
    knots = ndimage.gaussian_filter(parts[2, 1], 1)
    far = across > 0  # the side whose dust lies behind most of its stars

    def hue(where):
        light = np.median(target[:, where], axis=1)
        return light / light[1]

    near = np.hypot(along, across / 0.65)
    bulge_hue = hue(far & (near > 1.6) & (near < 2.4))
    inner = far & (radius > 4) & (radius < 8)
    old_hue = hue(inner)
    outer = (radius > 10) & (radius < 16)
    clouds = outer & (knots > np.percentile(knots[outer], 98))
    # Undo the dust in front of them.
    young_hue = hue(clouds) * [parts[2, 1][clouds].sum() / parts[2, k][clouds].sum() for k in range(3)]
    old = np.median(target[1][inner] / parts[0, 1][inner])
    side = (np.arange(SIZE) + 0.5) * 2 * EXTENT / SIZE - EXTENT
    ring = np.abs(np.hypot(*np.meshgrid(side, side)) - 13) < 3
    share = YOUNG_SHARE / (1 - YOUNG_SHARE)
    young = old * share * maps["old"][ring].sum() / maps["young"][ring].sum()
    return np.array([old * old_hue, old * bulge_hue, young * young_hue])


def without_grain(field, sky):
    """Less the grain left where there is no disc."""
    out = (sky.radius > 23) & (sky.radius < 26) & (field != 0)
    return np.maximum(field - np.percentile(field[out], 70), 0)


def smooth_disc(disc, sky):
    """The old stars' disc, near the light usual at each distance from its centre. The bulge is
    not quite a flattened ball, and what is left of it would turn into a bar face on, so what is
    usual is measured near the long axis; the middle is the disc's own fall-off carried in."""
    step = 0.25
    ring = np.minimum((sky.radius / step).astype(int), 119)
    ends = np.abs(sky.across / np.cos(TILT)) < 0.7 * np.abs(sky.along)
    rings = np.arange(120)
    usual = ndimage.gaussian_filter1d(ndimage.median(disc[ends], ring[ends], rings), 1)
    at = (rings + 0.5) * step
    fitted = (at > 4) & (at < 9)
    slope, start = np.polyfit(at[fitted], np.log(usual[fitted]), 1)
    carried = np.exp(start + slope * at)
    inner = np.clip((6 - at) / 2, 0, 1)
    usual = np.maximum(inner * carried + (1 - inner) * usual, 0)
    level = np.interp(sky.radius, at, usual)
    # Free to differ near the long axis; near the short one the bulge is in front of it.
    free = np.clip(1.6 * np.abs(sky.along) / np.maximum(sky.radius, 1e-6) - 0.3, 0, 1)
    within = np.clip(disc, (1 - 0.25 * free) * level, (1 + 0.35 * free) * level)
    share = np.clip((6 - sky.radius) / 2, 0, 1)
    return share * level + (1 - share) * within, level


def layers(inputs):
    old, wcs = read(inputs / "wise34/w1.fits")
    sky = Sky(wcs, old.shape)
    warm, _ = read(inputs / "wise12/w3.fits")
    young, _ = read(inputs / "galexfuv/fuv.fits")
    companion = sky.near(M32, 0.075)
    old = without_stars(without_background(old, sky), sky, 15, 4, companion, even=True)
    small = sky.near(M32, 0.02)
    warm = without_stars(without_background(warm, sky), sky, 9, 12, small)
    x, y, reach = UV_STAR
    star = np.hypot(sky.x - x, sky.y - y) < reach
    young = without_stars(without_background(young, sky), sky, 7, 30, small | star)
    # Old stars shine a little at 12 microns and in the ultraviolet too: as much as empties the
    # middle, where there are few young stars and little dust.
    middle = np.hypot(sky.along, sky.across) < 0.5
    for field in (warm, young):
        field -= np.median(field[middle] / old[middle]) * old
    sigmas, light = bulge_gaussians()
    whole = old[sky.radius < 20].sum() * sky.pixel**2
    light = light * whole * BULGE_SHARE
    disc, level = smooth_disc(old - bulge_on_sky(sky, sigmas, light), sky)
    # Dust shines at 12 microns by the starlight that falls on it, mostly old stars' (Viaene et
    # al. 2017): the same dust shines more nearer the middle. As bright as at the ring, at most
    # half as dim again.
    ring = np.median(level[(sky.radius > 10.5) & (sky.radius < 12)])
    warm = warm / np.maximum(level / ring, 0.67)
    return sky, {
        "old": ndimage.gaussian_filter(face_on(disc, sky), 0.2 * SIZE / (2 * EXTENT)),
        "young": face_on(without_grain(young, sky), sky, 0.11),
        "dust": face_on(without_grain(warm, sky), sky, 0.11),
    }, (sigmas, light)


def unit_scaled(maps, bulge):
    """The maps in plain units: old and young light 1 where they are brightest but for a few
    texels, dust 1 at the ring's usual depth."""
    side = (np.arange(SIZE) + 0.5) * 2 * EXTENT / SIZE - EXTENT
    radius = np.hypot(*np.meshgrid(side, side))
    ring = (radius > 10.5) & (radius < 12)
    old = np.percentile(maps["old"], 99.8)
    young = np.percentile(maps["young"], 99.8)
    dust = np.median(maps["dust"][ring])
    sigmas, light = bulge
    return {
        "old": maps["old"] / old,
        "young": maps["young"] / young,
        "dust": maps["dust"] / dust,
    }, (sigmas, light / old)


def written(path, record):
    """Saves `record` as the release reader expects it; gives its manifest entry."""
    text = json.dumps(record, separators=(",", ":"), ensure_ascii=False) + "\n"
    path.write_bytes(text.encode())
    return listed(path)


def listed(path):
    body = path.read_bytes()
    entry = {"id": path.stem, "file": path.name, "bytes": len(body)}
    return entry | {"sha256": hashlib.sha256(body).hexdigest()}


def image_of(maps):
    """The maps side by side, each as the square root of its share of its white."""
    sheets = [np.sqrt(np.clip(maps[name] / white, 0, 1)) for name, white in PALEST.items()]
    atlas = (np.concatenate(sheets, axis=1) * 255 + 0.5).astype(np.uint8)
    saved = io.BytesIO()
    Image.fromarray(atlas).convert("RGB").save(saved, "WEBP", quality=QUALITY, method=6)
    return saved.getvalue()


def main(inputs, releases):
    sky, maps, bulge = layers(inputs)
    maps, (sigmas, light) = unit_scaled(maps, bulge)
    along, across = np.meshgrid(np.linspace(-20, 20, 320), np.linspace(-6, 6, 96))
    target = picture_light(inputs / "picture/heic1112f.jpg", sky, along, across)
    colours = colours_of(maps, (sigmas, light), target, along, across)
    sigmas, light = dimmed((sigmas, light), BULGE_LIGHT / colours[1][1])
    sigmas, light = sigmas[light > 0], light[light > 0]
    body = image_of(maps)
    digest = hashlib.sha256(body).hexdigest()
    release, objects = releases / RELEASE, releases / "objects"
    release.mkdir(parents=True, exist_ok=True)
    objects.mkdir(exist_ok=True)
    (objects / f"{digest}.webp").write_bytes(body)

    def rounded(values, digits=5):
        return [float(f"{value:.{digits}g}") for value in values]

    entry = written(
        release / "andromeda.json",
        {
            "schemaVersion": 1,
            "sources": ["allWise", "galexMast", "esaHubblePictures"],
            "credit": "WISE: NASA/JPL-Caltech/UCLA. GALEX: NASA/JPL-Caltech, MAST. Both from "
            "NASA's SkyView. Colours: ESA/Hubble & Digitized Sky Survey 2. Acknowledgment: "
            "Davide De Martin (ESA/Hubble), https://esahubble.org/images/heic1112f/",
            "licence": "Maps: public domain. Colours: CC BY 4.0, "
            "https://creativecommons.org/licenses/by/4.0/, from the Digitized Sky Survey, free to "
            "use for scientific, educational and other non-profit purposes",
            "accessed": "2026-12-26",
            "changes": "Foreground stars and the companion M32 taken out and filled in, the "
            "bulge taken out as a flattened ball, and each map turned face on by the disc's "
            "tilt and faded to its edge. Dust is 12 micron light over the starlight that warms "
            "it. The bulge's middle is dimmed, as it is too bright to show. How bright the young "
            "stars are beside the old is our choice.",
            "id": "andromeda",
            "tilt": float(round(np.rad2deg(TILT), 1)),
            "angle": float(round(np.rad2deg(ANGLE), 1)),
            "extent": EXTENT,
            "heights": HEIGHTS,
            "dustDepth": DUST_DEPTH,
            "reddening": REDDENING,
            "light": {
                name: rounded(colour)
                for name, colour in zip(("old", "bulge", "young"), colours, strict=True)
            },
            "bulge": {
                "flattening": EINASTO["q"],
                "sigmas": rounded(sigmas),
                "shares": rounded(light),
            },
            "image": {
                "sha256": digest,
                "bytes": len(body),
                "width": SIZE * len(PALEST),
                "height": SIZE,
            },
            "maps": [
                {"id": name, "x": SIZE * index, "white": white}
                for index, (name, white) in enumerate(PALEST.items())
            ],
        },
    )
    # The earlier close-up goes on being served by the release the viewer reads.
    earlier = release / "stephans-quintet.json"
    earlier.write_bytes((releases / BEFORE / earlier.name).read_bytes())
    manifest = written(
        release / "manifest.json",
        {
            "schemaVersion": 1,
            "source": "universe",
            "release": RELEASE,
            "datasets": [entry, listed(earlier)],
        },
    )
    print(f"{len(body):,} bytes of maps; manifest {manifest['sha256']}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
