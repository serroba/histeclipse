"""World Bank CCKP annual rainfall indices on the same footprint as heat."""

import zlib
from pathlib import Path

import numpy as np
from heat_exposure import OUT, SIDE, pack, publish, sample, verified

CACHE = Path("data-pipeline/.cache/rain2054")
DIGEST = "b09d5c4152b57c6e44829bbd2883725c6b845d52a890f016ca1f19c915568b9f"
METRICS = ("rx1day", "rx5day", "r20mm", "cdd")
UNITS = ["mm", "mm", "days", "days"]


def land_nodes():
    """Historical hot-season coverage. Use only the mask, never the projected values."""
    mask = np.empty((180, 360), dtype=bool)
    for y in range(9):
        for x in range(18):
            data = zlib.decompress((OUT / "tiles" / f"{y}-{x}.bin").read_bytes())
            block = np.frombuffer(data, dtype="u1").reshape(2, 21, 6, 3, SIDE, SIDE)
            mask[y * SIDE : (y + 1) * SIDE, x * SIDE : (x + 1) * SIDE] = (
                block[:, 0, 4, 0] != 255
            ).any(axis=0)
    if mask.sum() != 17148:
        raise ValueError("Rebuild heat exposure first")
    return mask


def main():
    files = verified(CACHE, METRICS, DIGEST)
    values = []
    for i, file in enumerate(files):
        units = UNITS[i // 3 % len(METRICS)]
        values.append(sample(file, units, 6553 if units == "mm" else 366))
    samples = np.stack(values).reshape(-1, 4, 3, 180, 360)
    samples[:, :, :, ~land_nodes()] = np.nan
    if np.any(samples[:, 0] > samples[:, 1] + 0.01):
        raise ValueError("One-day maximum exceeds five-day maximum")
    publish(
        Path("public/data/rain-extremes"),
        pack(samples),
        METRICS,
        UNITS,
        "Whole-degree nodes covered by the historical World Bank heatwave product. "
        "Annual mean wettest one and five days in mm of water, days >=20 mm and "
        "longest run below 1 mm per day within each year. Includes snow as water. ",
    )


if __name__ == "__main__":
    main()
