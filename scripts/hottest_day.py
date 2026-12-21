"""Build the native 2.5° annual hottest-day maps from IPCC AR6 WGI Figure 11.11.

Run data-pipeline/.venv/bin/python scripts/hottest_day.py public/data/hottest-day
from the repository root. Add --inputs DIR to read the three original NetCDF files
offline. The CEDA citation version is v20220117, the file directory v20220622.
The published panels cover 1.5, 2 and 4°C. Never interpolate a missing warming level.

Licence and filenames
https://catalogue.ceda.ac.uk/uuid/3f415b44b4334725bfcc572c9246aa60/
https://data.ceda.ac.uk/badc/ar6_wg1/data/ch_11/ch11_fig11/v20220622

The authors' processing notebook specifies the ensemble median
https://github.com/IPCC-WG1/Chapter-11/blob/main/code/Figure_11.11_TXx_map.ipynb
"""

import argparse
import io
import json
from pathlib import Path
from urllib.request import urlopen

import h5py
import numpy as np
from histeclipse_pipeline.raster import categories, image, nodes, raster
from histeclipse_pipeline.sky import verified
from PIL import Image

BASE = "https://dap.ceda.ac.uk/badc/ar6_wg1/data/ch_11/ch11_fig11/v20220622/"
PANELS = (
    (1.5, "a", "181c30950a1340b64bf72b237038e01c1ffaf9b0eb1a900fd2999cf183563ea8"),
    (2, "b", "8bfffa2f8aa6aa601068887afe96ae3ea4333bf0b36c33b5fca900e0b2d8dd34"),
    (4, "c", "b0303574c3ff50e3292ba80dc353e4ebcb8fe27374a3d59ef050f91534f089a5"),
)
COLUMNS, ROWS = 144, 72
STEP = 0.04
GRID = nodes(rows=ROWS, columns=COLUMNS, north=88.75, west=-178.75, step=2.5)
SOURCE = "https://doi.org/10.5285/3f415b44b4334725bfcc572c9246aa60"
CREDIT = (
    "Hauser, M. (2023), Chapter 11 of the Working Group I Contribution to the IPCC Sixth "
    "Assessment Report – data for Figure 11.11 (v20220117), NERC EDS Centre for Environmental "
    "Data Analysis, doi:10.5285/3f415b44b4334725bfcc572c9246aa60, CC BY 4.0. "
    "Seneviratne, S.I., X. Zhang, M. Adnan, W. Badi, C. Dereczynski, A. Di Luca, S. Ghosh, "
    "I. Iskandar, J. Kossin, S. Lewis, F. Otto, I. Pinto, M. Satoh, S.M. Vicente-Serrano, "
    "M. Wehner and B. Zhou (2021), Weather and Climate Extreme Events in a Changing Climate, "
    "in Climate Change 2021: The Physical Science Basis, IPCC AR6 WGI, Chapter 11, Cambridge "
    "University Press, pp. 1513–1766, doi:10.1017/9781009157896.013."
)
RASTER = raster(
    image(
        "<file>",
        GRID,
        [
            {
                "channel": "L",
                "holds": "CMIP6 median change in the year's highest daily maximum temperature (TXx)",
                "units": "°C",
                "pieces": [{"bytes": [1, 255], "from": 0, "to": 254 * STEP}],
            }
        ],
        of="levels",
        no_data={"channel": "L", "bytes": [0]},
    ),
    image(
        "<agreement>",
        GRID,
        [
            categories(
                "L", "model agreement on the sign of change", {0: "under 80%", 255: "at least 80%"}
            )
        ],
        of="levels",
        no_data=None,
    ),
)


def panel_bytes(level, letter, digest, inputs):
    """Read from the pinned CEDA download or an unmodified local copy."""
    tag = f"{level:.1f}".replace(".", "_")
    name = f"Figure_11_11{letter}_cmip6_TXx_change_at_{tag}C.nc"
    if inputs is None:
        with urlopen(BASE + name, timeout=90) as response:
            data = response.read()
    else:
        data = (inputs / name).read_bytes()
    return verified(data, digest, name)


def orient(values):
    """Put north first and move the longitude seam from 0° to 180° without resampling."""
    if values.shape != (ROWS, COLUMNS):
        raise ValueError("Unexpected grid shape")
    return np.roll(values[::-1], COLUMNS // 2, axis=1)


def write_panel(output, data, level):
    """Validate both layers and reject any change outside the common byte scale."""
    with h5py.File(io.BytesIO(data)) as ds:
        np.testing.assert_array_equal(ds["lat"][:], np.arange(-88.75, 90, 2.5))
        np.testing.assert_array_equal(ds["lon"][:], np.arange(1.25, 360, 2.5))
        if ds.attrs["warming_level"].item() != f"{level:.1f}°C":
            raise ValueError("Wrong global warming level")
        heat = orient(ds["TXx"][:])
        agreement = orient(ds["consistent_change"][:])
        if ds["consistent_change"].attrs["threshold"].item() != 0.8:
            raise ValueError("Unexpected agreement threshold")
        simulations = int(ds.attrs["n_models"].item())
        models = len(set(ds.attrs["model"]))

    # All three panels cover every cell, including ocean. Byte 0 is reserved for missing TXx.
    if not np.isfinite(heat).all() or heat.min() < 0 or heat.max() > 254 * STEP:
        raise ValueError("Missing TXx or a value outside the encoding range")
    if not np.isin(agreement, [0, 1]).all():
        raise ValueError("Unexpected agreement code")
    packed = (1 + np.rint(heat / STEP)).astype(np.uint8)
    decoded = (packed.astype(float) - 1) * STEP
    np.testing.assert_allclose(decoded, heat, rtol=0, atol=STEP / 2)
    name = f"txx-{level:g}.png"
    mask = f"txx-{level:g}-agreement.png"
    Image.fromarray(packed).save(output / name, optimize=True)
    Image.fromarray((agreement * 255).astype(np.uint8)).save(output / mask, optimize=True)
    return {
        "level": level,
        "file": name,
        "agreement": mask,
        "simulations": simulations,
        "models": models,
    }


def build(output, inputs=None):
    """Write three pairs of images and their machine-readable provenance."""
    output.mkdir(parents=True, exist_ok=True)
    levels = [
        write_panel(output, panel_bytes(level, letter, digest, inputs), level)
        for level, letter, digest in PANELS
    ]
    index = {
        "schemaVersion": 1,
        "sources": ["ar6Heat", "seneviratne2021"],
        "credit": CREDIT,
        "licence": "CC BY 4.0",
        "accessed": "2026-12-21",
        "changes": (
            "Panels a–c retain the CMIP6 median change in annual hottest-day temperature at "
            "each warming level. We turned the native 2.5° cells north up, shifted the seam to "
            "180° and rounded to 0.04°C. The separate mask retains the source's 80% threshold "
            "for agreement on the direction of change."
        ),
        "source": SOURCE,
        "baseline": "1850–1900",
        "units": "°C",
        "columns": COLUMNS,
        "rows": ROWS,
        "step": STEP,
        "levels": levels,
        "raster": RASTER,
    }
    (output / "index.json").write_text(
        json.dumps(index, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--inputs", type=Path)
    args = parser.parse_args()
    build(args.output, args.inputs)
