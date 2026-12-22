"""Aggregate annual ETH CMIP6 Fire Weather Index diagnostics on their native grid."""

import hashlib
import json
import zlib
from pathlib import Path

import h5py
import numpy as np
from fire_members import RUNS, inputs
from heat_exposure import PERIODS, SCENARIOS, STATS, pack
from rain_extremes import land_nodes

DIGEST = "14a492e0944a12a73226f6f34ef4fe4c68d2957cbb38c91423c6ad6c9c25673a"
OUT = Path("public/data/fire-weather")
METRICS = ("fwixd", "fwils")
SIDE = 12


def periods(file):
    """Require complete annual sequences and the archive's actual 1850–1899 thresholds."""
    metric, _, model, experiment, member, _ = file.name.split("_")
    first, last = (1850, 2014) if experiment == "historical" else (2015, 2100)
    with h5py.File(file) as h:
        years = h["time"]
        field = h[metric]
        reference = field.attrs["ref_period"].decode()
        expected = {
            "source_id": model,
            "experiment_id": experiment,
            "variant_label": member,
            "variable_id": metric,
        }
        if (
            any(h.attrs[key].decode() != v for key, v in expected.items())
            or field.attrs["units"] != b"day"
            or not reference.startswith("1850-01-01")
            or " - 1899-12-" not in reference
            or not np.array_equal(h["lat"][:], np.arange(-88.75, 90, 2.5))
            or not np.array_equal(h["lon"][:], np.arange(1.25, 360, 2.5))
            or not years.attrs["units"].decode().startswith(f"days since {first}-07-01")
            or len(years) != last - first + 1
            or years[0] != 0
            or not np.isin(np.diff(years[:]), [360, 365, 366]).all()
        ):
            raise ValueError(f"Unexpected coordinates or thresholds in {file}")
        data = field[:]
        if data.shape == (72, 144, len(years)):
            data = np.moveaxis(data, -1, 0)
        if data.shape != (len(years), 72, 144) or data.min() < 0 or data.max() > 366:
            raise ValueError(f"Unexpected fire-weather counts in {file}")
    # North to south, longitude -180 to 180. Retain each model's own year length.
    series = np.roll(data[:, ::-1, :], 72, axis=2)
    starts = [1995] if experiment == "historical" else PERIODS
    return np.stack([series[y - first : y - first + 20].mean(axis=0) for y in starts])


def summarize(files):
    rows = []
    counts = []
    for exp in RUNS:
        selected = sorted(p for p in files if f"_{exp}_" in p.name)
        fields = [[p for p in selected if p.name.startswith(m + "_")] for m in METRICS]
        if [f.name[5:] for f in fields[0]] != [f.name[5:] for f in fields[1]] or len(
            fields[0]
        ) < 2:
            raise ValueError(f"Unpaired metrics for {exp}")
        counts.append(len(fields[0]))
        stats = [
            np.percentile(np.stack([periods(f) for f in group]), [50, 10, 90], axis=0)
            for group in fields
        ]
        rows.append(np.stack(stats).transpose(2, 0, 1, 3, 4))
    values = np.concatenate(rows)
    # Suppress cells with no whole-degree land node in the viewer's common footprint.
    lat, lon = np.nonzero(land_nodes())
    mask = np.zeros((72, 144), dtype=bool)
    mask[np.minimum(71, ((180 - lat) / 2.5).astype(int)), (lon / 2.5).astype(int)] = (
        True
    )
    values[:, :, :, ~mask] = np.nan
    return pack(values), counts


def main():
    files = inputs()
    digest = hashlib.sha256()
    for f in files:
        digest.update(f.name.encode() + b"\0" + f.read_bytes())
    if digest.hexdigest() != DIGEST:
        raise ValueError("Unexpected input digest " + digest.hexdigest())
    data, counts = summarize(files)
    dest = OUT / "tiles"
    dest.mkdir(exist_ok=True, parents=True)
    for y in range(0, 72, SIDE):
        for x in range(0, 144, SIDE):
            block = data[..., y : y + SIDE, x : x + SIDE].copy()
            raw = block.view("u1").reshape(-1, 2).T.tobytes()
            (dest / f"{y // SIDE}-{x // SIDE}.bin").write_bytes(zlib.compress(raw, 9))
    header = {
        "schemaVersion": 1,
        "sources": ["quilcaille2023", "worldBankHeat"],
        "credit": "Quilcaille et al., ETH Zürich, CMIP6 Fire Weather Index (hurs), doi:10.3929/ethz-b-000583391 (CC BY 4.0). Methods doi:10.5194/essd-15-2153-2023. Thanks to WCRP, WGCM, CMIP6 groups and ESGF. Land coverage from World Bank CCKP CMIP6, doi:10.57966/b54h-7s87. Adapted tiles under https://creativecommons.org/licenses/by-sa/4.0/.",
        "source": "https://doi.org/10.3929/ethz-b-000583391",
        "licence": "CC BY-SA 4.0",
        "accessed": "2026-12-22",
        "changes": (
            "Annual days above the local 95th percentile and above the midpoint of local minimum and maximum FWI (1850–1899 per archive metadata). "
            "Average 20 model years, one historical member per model selected for widest scenario coverage. Model counts follow historical then scenario order. "
            "Only cells containing a World Bank land sample. Tiles of 12 by 12 native 2.5° cells from 90°N, 180°W, row-column.bin. Inflate zlib and combine low then high byte planes as unsigned tenths. 65535 missing. "
            "Historical then each scenario by start year, then metric, statistic, latitude southward and longitude eastward fastest."
        ),
        "baseline": "1995–2014",
        "starts": PERIODS,
        "scenarios": SCENARIOS,
        "metrics": METRICS,
        "statistics": STATS,
        "models": counts,
        "units": "days",
    }
    (OUT / "index.json").write_text(
        json.dumps(header, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )


if __name__ == "__main__":
    main()
