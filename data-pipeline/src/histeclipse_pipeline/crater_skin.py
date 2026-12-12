"""Chicxulub's crater close up (#1583): photographed rock and ground, as games texture terrain.

Three CC0 1.0 material sets from Poly Haven, each tileable, each pinned by checksum, chosen by eye:

- **Dark Rock 02**: smooth dark rock split by cracks, for the impact-melt sheet over the crater's
  floor, cooled to glassy rock;
- **Gray Rocks**: angular blocks, for the broken rock (breccia) of the rim and the thick blanket
  near it;
- **Dry Ground Rocks**: fine ground strewn with pebbles, for the ejecta blanket thinning outward.

Only their shading is kept, each colour map's brightness about its mean, so the site keeps its own
palette. Packed into two textures the crater's shell samples:

- ``crater-skin-detail.webp``: red, green and blue the melt's, the breccia's and the ejecta's
  brightness, 128 their mean;
- ``crater-skin-normals.webp``: the breccia's and the ejecta's normal maps, x and y, in red-green
  and blue-alpha (the melt sheet is smooth; its cracks are in its brightness), at half side.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from PIL import Image

from histeclipse_pipeline.ice_skin import detail, opened, packed, webp
from histeclipse_pipeline.planet_maps import checked, download

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.arrays import FloatArray

POLY_HAVEN = "https://dl.polyhaven.org/file/ph-assets/Textures/png/1k"
#: Each set's maps by name, with their checksums.
FILES: dict[str, str] = {
    "dark_rock_02_diff_1k.png": "4249c88b9d6855860322a1c5a2589f2c456439b9191a226858fc351be9d4d669",
    "gray_rocks_diff_1k.png": "1ee89bde82c397cdb098f0fb68bec3b25d206608e5e7fb46e61263a20128a728",
    "gray_rocks_nor_gl_1k.png": "2568c3a25cf0a9b890405bc01aa5c6a4a7d883133ed6d6568d96f710f5096fd2",
    "dry_ground_rocks_diff_1k.png": (
        "cdd2d7a65ddb048329147596b97dcca5ea9508d3458a1c62400906c24c9eea31"
    ),
    "dry_ground_rocks_nor_gl_1k.png": (
        "8de38381d101458e6500366d5e509d2c4abf5a79c2ff3353dc120554186a7a2e"
    ),
}


def url(name: str) -> str:
    """Where a map is on Poly Haven: its set's folder, then its file."""
    folder = name.rsplit("_", 2)[0].removesuffix("_nor").removesuffix("_diff")
    return f"{POLY_HAVEN}/{folder}/{name}"


def crater_skin(
    melt: FloatArray,
    breccia: FloatArray,
    breccia_normal: FloatArray,
    ejecta: FloatArray,
    ejecta_normal: FloatArray,
) -> tuple[Image.Image, Image.Image]:
    """Make the detail and normals textures from the three sets' maps."""
    details = packed([detail(melt), detail(breccia), detail(ejecta)])
    normals = packed(
        [
            breccia_normal[..., 0],
            breccia_normal[..., 1],
            ejecta_normal[..., 0],
            ejecta_normal[..., 1],
        ]
    )
    return details, normals


def fetch_crater_skin(folder: Path, cache: Path) -> int:  # pragma: no cover - needs network access
    """Download the three sets once into ``cache``; write the two textures into ``folder``."""
    maps: dict[str, FloatArray] = {}
    for name, sha256 in FILES.items():
        path = cache / name
        if not path.exists():
            download(url(name), path)
        maps[name] = opened(checked(path, sha256).read_bytes())
    details, normals = crater_skin(
        maps["dark_rock_02_diff_1k.png"],
        maps["gray_rocks_diff_1k.png"],
        maps["gray_rocks_nor_gl_1k.png"],
        maps["dry_ground_rocks_diff_1k.png"],
        maps["dry_ground_rocks_nor_gl_1k.png"],
    )
    folder.mkdir(parents=True, exist_ok=True)
    _ = (folder / "crater-skin-detail.webp").write_bytes(webp(details))
    # Half the side: the bumps read at a glance, and the file is a quarter the size.
    half = normals.resize((normals.width // 2, normals.height // 2), Image.Resampling.LANCZOS)
    _ = (folder / "crater-skin-normals.webp").write_bytes(webp(half))
    return details.width
