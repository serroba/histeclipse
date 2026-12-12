"""The snowball ice's skin close up (#1573): photographed snow and ice, as games texture terrain.

Three CC0 1.0 material sets, each tileable, each pinned by checksum:

- **Snow014** (ambientCG): wind-sculpted snow, for the snow that covers most of a snowball;
- **Ice004** (ambientCG): cracked ice, for the bare marine ice of the inner tropics, where
  sublimation exceeds snowfall (Hoffman et al. 2017);
- **Snow 02** (Poly Haven): fine powdery grain, the closest scale.

Only their shading is kept: each colour map becomes its brightness about its mean, so the site
keeps its own palette (the snow set has moss in it, wrong before there were land plants). Packed
into two textures the ice shell samples, so it costs two samplers, not six:

- ``ice-skin-detail.webp``: red, green and blue the three sets' brightness, 128 their mean;
- ``ice-skin-normals.webp``: the snow's and the ice's normal maps, x and y, in red-green and
  blue-alpha (the grain's normal is left out; its brightness carries it close up).
"""

from __future__ import annotations

import io
import zipfile
from typing import TYPE_CHECKING

import numpy as np
from PIL import Image

from histeclipse_pipeline.planet_maps import checked, download

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.arrays import FloatArray

SNOW = "https://ambientcg.com/get?file=Snow014_1K-PNG.zip"
SNOW_SHA256 = "21d1153fe3e4d34cb988a4ce5812f3f7c953a915f709c69f8e727f9140f2483d"
ICE = "https://ambientcg.com/get?file=Ice004_1K-PNG.zip"
ICE_SHA256 = "c6f3eed4bbfdc953cd7daa7e637cc8d3c5a662e05d768ba7c7dcb042b69e37f3"
GRAIN = "https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/snow_02/snow_02_diff_1k.png"
GRAIN_SHA256 = "ee88b16789c81886635734f2fd0d79781ea82ebc06ea3da99f3c99f8ccf81e70"
#: The textures' side, pixels.
SIDE = 1024
#: How far from its mean one standard deviation of brightness is drawn, of 128.
SPREAD = 40.0
#: WebP quality: high, since normals show their artefacts in the light.
QUALITY = 90


def brightness(rgb: FloatArray) -> FloatArray:
    """Weigh an RGB array to relative luminance (Rec. 709 weights), 0-255."""
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def detail(rgb: FloatArray) -> FloatArray:
    """Keep a colour map's shading alone: its brightness about its mean, 128, SPREAD a deviation."""
    light = brightness(rgb)
    deviation = float(light.std()) or 1.0
    return np.clip(128.0 + (light - float(light.mean())) * (SPREAD / deviation), 0.0, 255.0)


def packed(channels: list[FloatArray]) -> Image.Image:
    """Equal-sized single channels as one RGB or RGBA image."""
    stacked = np.stack(channels, axis=-1).round().astype(np.uint8)
    return Image.fromarray(stacked, "RGBA" if len(channels) == 4 else "RGB")  # noqa: PLR2004


def webp(image: Image.Image) -> bytes:
    """Encode an image as WebP bytes."""
    buffer = io.BytesIO()
    image.save(buffer, "WEBP", quality=QUALITY, method=6)
    return buffer.getvalue()


def opened(data: bytes) -> FloatArray:
    """Decode an image's bytes as RGB floats, SIDE square."""
    with Image.open(io.BytesIO(data)) as image:
        sized = image.convert("RGB").resize((SIDE, SIDE), Image.Resampling.LANCZOS)
        return np.asarray(sized, dtype=np.float64)


def from_zip(archive: Path, ending: str) -> FloatArray:
    """Read the map in a material's zip whose name ends with ``ending``."""
    with zipfile.ZipFile(archive) as bundle:
        name = next(each for each in bundle.namelist() if each.endswith(ending))
        return opened(bundle.read(name))


def skin(
    snow: FloatArray,
    snow_normal: FloatArray,
    ice: FloatArray,
    ice_normal: FloatArray,
    grain: FloatArray,
) -> tuple[Image.Image, Image.Image]:
    """Make the detail and normals textures from the three sets' maps."""
    details = packed([detail(snow), detail(ice), detail(grain)])
    normals = packed(
        [snow_normal[..., 0], snow_normal[..., 1], ice_normal[..., 0], ice_normal[..., 1]]
    )
    return details, normals


def fetch_ice_skin(folder: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Download the three sets once into ``cache``; write the two textures into ``folder``."""
    paths = {
        "snow": (SNOW, cache / "Snow014_1K-PNG.zip", SNOW_SHA256),
        "ice": (ICE, cache / "Ice004_1K-PNG.zip", ICE_SHA256),
        "grain": (GRAIN, cache / "snow_02_diff_1k.png", GRAIN_SHA256),
    }
    for url, path, sha256 in paths.values():
        if not path.exists():
            download(url, path)
        _ = checked(path, sha256)
    snow_zip, ice_zip = paths["snow"][1], paths["ice"][1]
    details, normals = skin(
        from_zip(snow_zip, "_Color.png"),
        from_zip(snow_zip, "_NormalGL.png"),
        from_zip(ice_zip, "_Color.png"),
        from_zip(ice_zip, "_NormalGL.png"),
        opened(paths["grain"][1].read_bytes()),
    )
    folder.mkdir(parents=True, exist_ok=True)
    _ = (folder / "ice-skin-detail.webp").write_bytes(webp(details))
    _ = (folder / "ice-skin-normals.webp").write_bytes(webp(normals))
    return SIDE
