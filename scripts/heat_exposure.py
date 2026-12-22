"""World Bank Climate Change Knowledge Portal CMIP6 annual land samples.

From the project root, run data-pipeline/.venv/bin/python scripts/heat_exposure.py.
Only the compact outputs belong on the site. Verify the complete pinned input
digest before writing any tile. To check a new release, inspect the changed
metadata, units, processing and rights before updating the digest.
"""

import hashlib
import json
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import h5py
import numpy as np
from histeclipse_pipeline.netcdf3 import read_netcdf3

CACHE = Path("data-pipeline/.cache/heat2053")
OUT = Path("public/data/heat-exposure")
URL = "https://wbg-cckp.s3.amazonaws.com/data/cmip6-x0.25/"
DOI = "https://doi.org/10.57966/b54h-7s87"
DIGEST = "542f14f325ba5ab87aaddcaebf4555e8c3621f1c06328b5ff6645b07df768935"
METRICS = ("hd35", "hd40", "tr", "hi35", "hwnum", "hwlenavg")
SCENARIOS = ("SSP1-1.9", "SSP1-2.6", "SSP2-4.5", "SSP3-7.0", "SSP5-8.5")
PERIODS = (2020, 2040, 2060, 2080)
STATS = ("median", "p10", "p90")
MISSING = 65535
SIDE = 20


def paths(metrics=METRICS):
    for run in [
        "historical",
        *(s.lower().replace("-", "").replace(".", "") for s in SCENARIOS),
    ]:
        for year in [1995] if run == "historical" else PERIODS:
            for metric in metrics:
                var, mod = ("ehf2", metric) if metric.startswith("hw") else (metric, "")
                model = "ensemble-all-" + run
                for stat in STATS:
                    yield (
                        f"{var}/{model}/climatology{mod}-{var}-annual-mean_"
                        f"cmip6-x0.25_{model}_climatology_{stat}_{year}-{year + 19}.nc"
                    )


def fetch(path, cache=CACHE):
    local = cache / Path(path).name
    if not local.exists():
        with urllib.request.urlopen(URL + path, timeout=90) as response:
            data = response.read()
        local.write_bytes(data)
    return local


def sample(path, expected_units=None, maximum=366):
    """Read the 1° nodes common to the NetCDF-3 and HDF5 products, south to north."""
    name, _, model, _, stat, period = path.stem.split("_")
    if h5py.is_hdf5(path):
        with h5py.File(path) as file:
            field = file[name]
            values = field[0, :-1:4, ::4].astype(float)
            lat, lon = file["lat"][:], file["lon"][:]
            info = {
                k: v.decode() for k, v in file.attrs.items() if isinstance(v, bytes)
            }
            units = field.attrs["units"].decode()
            fill = float(field.attrs["_FillValue"][0])
    else:
        fields, info = read_netcdf3(path.read_bytes())
        field = fields[name]
        values = field.values[0, :-1:4, ::4].copy()
        lat, lon = fields["lat"].values, fields["lon"].values
        units = field.attributes["units"]
        fill = field.number("_FillValue")
    expected = {
        "scenario": model.removeprefix("ensemble-all-"),
        "period": period,
        "percentile": stat,
        "variable": name.split("-")[1],
        "product": name.split("-")[0],
    }
    if (
        any(info["wb_" + key + "_label"] != v for key, v in expected.items())
        or units != (expected_units or ("count" if "hwnum" in name else "days"))
        or not np.array_equal(lat, np.arange(-360, 361) / 4)
        or not np.array_equal(lon, np.arange(-720, 720) / 4)
        or fill is None
    ):
        raise ValueError(f"Unexpected grid or metadata in {path}")
    values[values == fill] = np.nan
    if np.nanmin(values) < 0 or np.nanmax(values) > maximum:
        raise ValueError(f"Out of range in {path}")
    return values


def encode(samples):
    # Only expose sites covered by the hot-season product in the historical period.
    # Keep a missing duration distinct from a zero event count.
    land = np.isfinite(samples[0, METRICS.index("hwnum"), 0])
    samples[:, :, :, ~land] = np.nan
    return pack(samples)


def pack(samples):
    median, low, high = np.moveaxis(samples, 2, 0)
    if np.any(low > median) or np.any(high < median):
        raise ValueError("Inconsistent percentile order")
    return np.where(np.isfinite(samples), np.rint(samples * 10), MISSING).astype("<u2")


def tiles(data):
    # Separate low and high bytes so that long runs of high bytes compress well.
    for y in range(0, 180, SIDE):
        for x in range(0, 360, SIDE):
            block = data[..., y : y + SIDE, x : x + SIDE].copy()
            raw = block.view("u1").reshape(-1, 2).T.tobytes()
            yield f"{y // SIDE}-{x // SIDE}.bin", zlib.compress(raw, 9)


def verified(cache, metrics, digest_pin):
    cache.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=5) as pool:
        files = list(pool.map(lambda path: fetch(path, cache), paths(metrics)))
    digest = hashlib.sha256()
    for file in files:
        digest.update(file.name.encode() + b"\0" + file.read_bytes())
    if digest.hexdigest() != digest_pin:
        raise ValueError("Unexpected CMIP6 input digest " + digest.hexdigest())
    return files


def main():
    files = verified(CACHE, METRICS, DIGEST)
    samples = np.stack([sample(file) for file in files]).reshape(-1, 6, 3, 180, 360)
    data = encode(samples)
    publish(
        OUT,
        data,
        METRICS,
        ["days", "days", "nights", "days", "events", "days"],
        "Sampled whole-degree nodes with historical heatwave counts. "
        "Annual means for daily highs >=35 and >=40°C, lows >20°C and heat index >=35°C. "
        "EHF2 event count and mean event duration use the local hottest 120 days. ",
    )


def publish(out, data, metrics, units, changes):
    dest = out / "tiles"
    dest.mkdir(parents=True, exist_ok=True)
    for name, encoded in tiles(data):
        (dest / name).write_bytes(encoded)
    header = {
        "schemaVersion": 1,
        "sources": ["worldBankHeat"],
        "credit": (
            "World Bank Climate Change Knowledge Portal, CMIP6 0.25-Degree. "
            "Thanks to WCRP, WGCM, CMIP6 modelling groups, ESGF and their funders. "
            "World Bank catalogue CC BY 4.0. Model files state CC BY-SA 4.0. "
            "Adapted tiles under https://creativecommons.org/licenses/by-sa/4.0/."
        ),
        "licence": "CC BY-SA 4.0",
        "accessed": "2026-12-22",
        "source": DOI,
        "changes": (
            changes
            + "Each tiles/<row>-<column>.bin covers 20 by 20 nodes from the southwest, "
            "latitude -90 to 89 and longitude -180 to 179. Inflate zlib, then combine the "
            "low byte plane with the high byte plane as unsigned integers in tenths. "
            "65535 means missing. Historical first, then scenario and start year in listed order, "
            "then metric, statistic, latitude and finally longitude varying fastest."
        ),
        "baseline": "1995–2014",
        "scenarios": SCENARIOS,
        "starts": PERIODS,
        "metrics": metrics,
        "statistics": STATS,
        "units": units,
    }
    (out / "index.json").write_text(
        json.dumps(header, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )


if __name__ == "__main__":
    main()
