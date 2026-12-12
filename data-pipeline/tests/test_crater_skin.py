"""Chicxulub's crater skin: three photographed sets' shading and normals (#1583)."""

from __future__ import annotations

from typing import TYPE_CHECKING

import numpy as np

from histeclipse_pipeline.crater_skin import FILES, crater_skin, url
from histeclipse_pipeline.ice_skin import detail

if TYPE_CHECKING:
    from histeclipse_pipeline.arrays import FloatArray


def test_each_map_is_fetched_from_its_sets_folder() -> None:
    assert url("gray_rocks_nor_gl_1k.png").endswith("/1k/gray_rocks/gray_rocks_nor_gl_1k.png")
    assert url("dark_rock_02_diff_1k.png").endswith("/1k/dark_rock_02/dark_rock_02_diff_1k.png")
    assert all(len(sha256) == 64 for sha256 in FILES.values())  # noqa: PLR2004


def test_three_sets_pack_into_a_detail_and_a_normals_texture() -> None:
    rng = np.random.default_rng(3)
    melt, breccia, breccia_normal, ejecta, ejecta_normal = (
        rng.uniform(0.0, 255.0, (4, 4, 3)) for _ in range(5)
    )
    details, normals = crater_skin(melt, breccia, breccia_normal, ejecta, ejecta_normal)
    assert details.mode == "RGB"
    assert normals.mode == "RGBA"
    shading: FloatArray = np.asarray(details, dtype=np.float64)
    assert np.allclose(shading[..., 0], detail(melt).round())
    assert np.allclose(shading[..., 2], detail(ejecta).round())
    bumps: FloatArray = np.asarray(normals, dtype=np.float64)
    assert np.allclose(bumps[..., 1], breccia_normal[..., 1].round())
    assert np.allclose(bumps[..., 3], ejecta_normal[..., 1].round())
