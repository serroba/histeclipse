"""Sample ISIMIP3b WaterGAP2-2e / GFDL-ESM4, preserving one model across periods."""

import hashlib
import json
import subprocess
import zlib
from pathlib import Path

import h5py
import numpy as np

CACHE = Path("data-pipeline/.cache/water2056")
OUT = Path("public/data/watergap")
BASE = (
    "https://files.isimip.org/ISIMIP3b/OutputData/water_global/WaterGAP2-2e/gfdl-esm4"
)
FILES = dict(
    line.split()[::-1]
    for line in Path(__file__).with_suffix(".sha512").read_text().splitlines()
)
DAYS = np.array([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])
PATHS = ["historical", "ssp126", "ssp370", "ssp585"]
UNITS = {
    "dis": b"m3 s-1",
    "qtot": b"kg m-2 s-1",
    "soilmoist": b"kg m-2",
    "qr": b"kg m-2 s-1",
}
SEASONS = [list(range(12)), [11, 0, 1], [2, 3, 4], [5, 6, 7], [8, 9, 10]]
STARTS = [2021, 2041, 2061, 2081]
PEAKS = [2041, 2081]
SIDE = 20


def source(name):
    path = CACHE / name
    if not path.exists():
        period = "historical" if "_historical_" in name else "future"
        subprocess.run(
            [
                "curl",
                "-fsSL",
                "--retry",
                "3",
                "-o",
                str(path),
                f"{BASE}/{period}/{name}",
            ],
            check=True,
        )
    with path.open("rb") as f:
        if hashlib.file_digest(f, "sha512").hexdigest() != FILES[name]:
            raise ValueError(
                f"Check ISIMIP release 20231122 or retry partial file {name}"
            )
    return h5py.File(path)


def check(h, variable, first, last, daily):
    """Time is month or day start on a no-leap calendar, in days from 1601."""
    t = h["time"]
    a = h[variable]
    expected = np.arange((first - 1601) * 365, (last - 1600) * 365)
    if not daily:
        expected = expected[::365, None] + np.cumsum(DAYS) - DAYS
    if (
        t.attrs["calendar"] != b"365_day"
        or not np.array_equal(t[:], expected.ravel())
        or not np.array_equal(h["lon"][:], np.arange(-179.75, 180, 0.5))
        or not np.array_equal(h["lat"][:], np.arange(89.75, -90, -0.5))
        or a.attrs["units"] != UNITS[variable]
        or a.shape[0] != expected.size
    ):
        raise ValueError(h.filename)
    return a


def frames(a, start, length):
    # Read a month of daily fields at a time. Keep native centres, never average rivers.
    for offset in range(start, start + length, 30):
        n = min(30, start + length - offset)
        block = a[offset : offset + n].reshape(n, 360, 720)[:, 1::2, ::2].astype(float)
        block[block == a.attrs["_FillValue"].item()] = np.nan
        yield block


def monthly(path, metric, windows):
    (name,) = [
        n for n in FILES if f"_{path}_" in n and f"_{metric}_global_monthly_" in n
    ]
    first, last = int(name[-12:-8]), int(name[-7:-3])
    with source(name) as h:
        a = check(h, metric, first, last, False)
        for start in windows:
            months = np.concatenate(list(frames(a, 12 * (start - first), 240)))
            means = months.reshape(20, 12, *months.shape[1:]).mean(axis=0)
            for season in SEASONS:
                total = np.einsum("ijk,i->jk", means[season], DAYS[season])
                if metric in ("qr", "qtot"):
                    yield total * 86400
                else:
                    yield total / DAYS[season].sum()


def annual_maxima(path, start):
    years = {}
    for name in FILES:
        if f"_{path}_" not in name or "_dis_global_daily_" not in name:
            continue
        first, last = int(name[-12:-8]), int(name[-7:-3])
        if first >= start + 20 or last < start:
            continue
        with source(name) as h:
            a = check(h, "dis", first, last, True)
            for year in range(max(first, start), last + 1):
                chunks = frames(a, (year - first) * 365, 365)
                years[year] = np.maximum.reduce([x.max(axis=0) for x in chunks])
    return np.stack([years[y] for y in range(start, start + 20)])


def encode(field):
    # Signed, monotonic companding. Preserve zero and reserve 65535 for missing.
    scaled = np.rint(1000 * np.arcsinh(field)) + 32767
    if np.any((scaled < 0) | (scaled >= 65535)):
        raise ValueError("Out of range")
    return np.where(np.isnan(field), 65535, scaled).astype("<u2")


def seasonal():
    for path in PATHS:
        windows = STARTS if path != "historical" else [1995]
        metrics = [monthly(path, k, windows) for k in UNITS]
        for values in zip(*metrics, strict=True):
            for field in values:
                yield encode(field)


def extremes():
    baseline = annual_maxima("historical", 1995)
    threshold = np.quantile(baseline, 0.9, axis=0)
    yield encode(threshold)
    for path in PATHS:
        for start in PEAKS if path != "historical" else [1995]:
            peaks = baseline if start == 1995 else annual_maxima(path, start)
            mean = peaks.mean(axis=0)
            yield encode(mean)
            count = (peaks > threshold).sum(axis=0)
            valid = np.isfinite(mean) & np.isfinite(threshold) & (threshold > 0)
            yield np.where(valid, count, 65535).astype("<u2")


def main():
    CACHE.mkdir(exist_ok=True, parents=True)
    maps = np.stack([*seasonal(), *extremes()])
    if maps.shape != (275, 180, 360):
        raise ValueError(maps.shape)
    tiles = OUT / "tiles"
    tiles.mkdir(exist_ok=True, parents=True)
    for y in range(0, 180, SIDE):
        for x in range(0, 360, SIDE):
            tile = maps[:, y : y + SIDE, x : x + SIDE]
            split = (tile & 255).astype("u1").tobytes() + (tile >> 8).astype(
                "u1"
            ).tobytes()
            (tiles / f"{y // SIDE}-{x // SIDE}.bin").write_bytes(
                zlib.compress(split, 9)
            )
    header = {
        "schemaVersion": 1,
        "sources": ["gosling2026"],
        "credit": "Gosling and colleagues (2026). ISIMIP3b Simulation Data from the Global Water Sector v1.10, ISIMIP Repository, doi:10.48364/ISIMIP.230418.10. WaterGAP2-2e with GFDL-ESM4 W5E5. CC BY 4.0 https://creativecommons.org/licenses/by/4.0/",
        "source": "https://doi.org/10.48364/ISIMIP.230418.10",
        "licence": "CC BY 4.0",
        "accessed": "2026-12-22",
        "changes": (
            "One native 0.5 degree cell every degree from 89.25 N, 179.75 W. "
            "Tiles of 20 by 20 samples, row-column.bin from north west. Inflate zlib. "
            "Combine low then high byte planes as uint16. 65535 missing, otherwise sinh((code-32767)/1000) except raw counts. "
            "First 260 fields in historical then scenario/start order, then season and metric. "
            "Mean flow and soil water weighted by days, runoff and recharge totals averaged over 20 years, no leap days. December grouped with January and February within the window. "
            "Then historical 90th percentile of annual peak daily means, then mean annual peak and count of years exceeding that historical threshold for historical then scenario/peak start order. "
            "Linear quantile interpolation. No counts for nonpositive thresholds. Within each field latitude runs southward and longitude eastward fastest."
        ),
        "model": "WaterGAP2-2e / GFDL-ESM4 / W5E5",
        "experiment": "histsoc / 2015soc-from-histsoc",
        "baseline": "1995–2014",
        "scenarios": ["SSP1-2.6", "SSP3-7.0", "SSP5-8.5"],
        "starts": STARTS,
        "peakStarts": PEAKS,
        "seasons": ["Annual", "Dec–Feb", "Mar–May", "Jun–Aug", "Sep–Nov"],
        "metrics": list(UNITS),
        "units": {
            "dis": "m³/s",
            "qtot": "mm",
            "soilmoist": "mm",
            "qr": "mm",
            "peak": "m³/s",
            "count": "years",
        },
    }
    (OUT / "index.json").write_text(
        json.dumps(header, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )


if __name__ == "__main__":
    main()
