"""The flood lavas' skin close up (#1577): photographed lava, as the snowball ice has (#1573).

Two CC0 1.0 material sets from ambientCG, each tileable, each pinned by checksum:

- **Lava002**: dark, ropy crust with little glow, for cooled basalt behind the fronts;
- **Lava001**: crust split by glowing cracks, for the fronts and vents still flowing.

As with the ice, only their shading is kept, so the site keeps its own palette, packed into two
textures the lava shell samples:

- ``lava-skin-detail.webp``: red the basalt's shading and blue the hot crust's, 128 their mean;
  green where the hot set glows, 0 dark crust to 255 its brightest cracks;
- ``lava-skin-normals.webp``: the basalt's and the hot crust's normal maps, x and y, in red-green
  and blue-alpha, at half the side.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

import numpy as np
from PIL import Image

from histeclipse_pipeline.ice_skin import brightness, detail, from_zip, packed, webp
from histeclipse_pipeline.planet_maps import checked, download

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.arrays import FloatArray

BASALT = "https://ambientcg.com/get?file=Lava002_1K-PNG.zip"
BASALT_SHA256 = "b9466ef623d846c10b661c1245f11adf488010af76945b3dd71da95aea71601a"
HOT = "https://ambientcg.com/get?file=Lava001_1K-PNG.zip"
HOT_SHA256 = "b48a692fe2e020a34c6394d14939b4317f050e434b3cc7d7646e589eec364af7"
#: The share of the hot set's pixels drawn fully glowing, and of those drawn dark.
GLOW_TOP = 0.98
GLOW_BOTTOM = 0.35


def glow(rgb: FloatArray) -> FloatArray:
    """Map how brightly a lava map glows, 0 where its crust is darkest to 255 in its cracks."""
    light = brightness(rgb)
    low = float(np.quantile(light, GLOW_BOTTOM))
    high = float(np.quantile(light, GLOW_TOP))
    return np.clip((light - low) / max(high - low, 1.0), 0.0, 1.0) * 255.0


def lava_skin(
    basalt: FloatArray, basalt_normal: FloatArray, hot: FloatArray, hot_normal: FloatArray
) -> tuple[Image.Image, Image.Image]:
    """Make the detail and normals textures from the two sets' maps."""
    details = packed([detail(basalt), glow(hot), detail(hot)])
    normals = packed(
        [basalt_normal[..., 0], basalt_normal[..., 1], hot_normal[..., 0], hot_normal[..., 1]]
    )
    return details, normals


def fetch_lava_skin(folder: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Download the two sets once into ``cache``; write the two textures into ``folder``."""
    basalt_zip = cache / "Lava002_1K-PNG.zip"
    hot_zip = cache / "Lava001_1K-PNG.zip"
    for url, path, sha256 in ((BASALT, basalt_zip, BASALT_SHA256), (HOT, hot_zip, HOT_SHA256)):
        if not path.exists():
            download(url, path)
        _ = checked(path, sha256)
    details, normals = lava_skin(
        from_zip(basalt_zip, "_Color.png"),
        from_zip(basalt_zip, "_NormalGL.png"),
        from_zip(hot_zip, "_Color.png"),
        from_zip(hot_zip, "_NormalGL.png"),
    )
    folder.mkdir(parents=True, exist_ok=True)
    _ = (folder / "lava-skin-detail.webp").write_bytes(webp(details))
    # Half the side: the bumps read at a glance, and the file is a quarter the size.
    half = normals.resize((normals.width // 2, normals.height // 2), Image.Resampling.LANCZOS)
    _ = (folder / "lava-skin-normals.webp").write_bytes(webp(half))
    return details.width
