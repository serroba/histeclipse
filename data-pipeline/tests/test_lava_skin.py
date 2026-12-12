"""The flood lavas' skin: two photographed lava sets' shading, glow and normals (#1577)."""

from __future__ import annotations

from typing import TYPE_CHECKING

import numpy as np

from histeclipse_pipeline.ice_skin import detail
from histeclipse_pipeline.lava_skin import glow, lava_skin

if TYPE_CHECKING:
    from histeclipse_pipeline.arrays import FloatArray


def test_glow_runs_from_the_darkest_crust_to_the_brightest_cracks() -> None:
    rgb = np.stack([np.linspace(0.0, 255.0, 100).reshape(10, 10)] * 3, axis=-1)
    shown = glow(rgb)
    assert float(shown.min()) == 0.0
    assert float(shown.max()) == 255.0
    # Most of the crust is dark; only the brightest few hundredths glow fully.
    assert float(np.quantile(shown, 0.3)) == 0.0
    assert float(np.quantile(shown, 0.95)) < 255.0


def test_two_sets_pack_into_a_detail_and_a_normals_texture() -> None:
    rng = np.random.default_rng(2)
    basalt, basalt_normal, hot, hot_normal = (rng.uniform(0.0, 255.0, (4, 4, 3)) for _ in range(4))
    details, normals = lava_skin(basalt, basalt_normal, hot, hot_normal)
    assert details.mode == "RGB"
    assert normals.mode == "RGBA"
    shading: FloatArray = np.asarray(details, dtype=np.float64)
    assert np.allclose(shading[..., 0], detail(basalt).round())
    assert np.allclose(shading[..., 1], glow(hot).round())
    bumps: FloatArray = np.asarray(normals, dtype=np.float64)
    assert np.allclose(bumps[..., 2], hot_normal[..., 0].round())
