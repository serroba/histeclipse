"""Make FishMIP location tiles alongside the archived, original BOATS files."""

import hashlib
import sys
import zlib
from array import array
from pathlib import Path

MODELS = ("gfdl-esm4", "ipsl-cm6a-lr")
PATHS = ("historical", "ssp126", "ssp585")
SIDE = 20


def inputs():
    for model in MODELS:
        for scenario in PATHS:
            past = scenario == "historical"
            span = "1950_2014" if past else "2015_2100"
            fishing = "histsoc" if past else "2015soc-from-histsoc"
            name = f"boats_{model}_nobasd_{scenario}_{fishing}_default_tc_global_monthly_{span}.nc"
            yield Path("raw") / name, past


def axes(past, lat, lon, months):
    first, end = (1950, 2015) if past else (2015, 2101)
    if (
        list(lat) != [89.5 - i for i in range(180)]
        or list(lon) != [i - 179.5 for i in range(360)]
        or list(months) != list(range(12 * (first - 1601), 12 * (end - 1601)))
    ):
        raise ValueError("Unexpected catch grid or calendar")
    for start in [1995] if past else [2020, 2040, 2060, 2080]:
        yield start, (start - first) * 12


def mean(read, offset, fill):
    """Average all 240 months in a window. A missing month invalidates that cell."""
    totals = list(read(offset))
    if any(v != fill and not 0 <= v < 1e10 for v in totals):
        raise ValueError("Invalid monthly catch")
    live = [i for i, v in enumerate(totals) if v != fill]
    for month in range(1, 240):
        frame = read(offset + month)
        for i in live:
            value = frame[i]
            if value == fill:
                totals[i] = fill
            elif not 0 <= value < 1e10:
                raise ValueError("Invalid monthly catch")
            elif totals[i] != fill:
                totals[i] += value
    result = array("f", (-1 if v == fill else v / 240 for v in totals))
    if sys.byteorder == "big":
        result.byteswap()
    return result.tobytes()


def write_tiles(fields, out, width=360, height=180):
    out.mkdir(parents=True, exist_ok=True)
    for row in range(height // SIDE):
        for col in range(width // SIDE):
            tile = bytearray()
            for plane in fields:
                for y in range(row * SIDE, (row + 1) * SIDE):
                    i = 4 * (y * width + col * SIDE)
                    tile.extend(plane[i : i + 4 * SIDE])
            (out / f"{row}-{col}.bin").write_bytes(zlib.compress(tile, 9))


def source(path, past):
    import h5py

    with h5py.File(path) as f:
        data = f["tc"]
        if (
            data.shape != (len(f["time"]), 180, 360)
            or data.attrs["units"] not in ("g m-2", b"g m-2")
            or "months since 1601-01-01" not in str(f["time"].attrs["units"])
            or "360_day" not in str(f["time"].attrs["calendar"])
        ):
            raise ValueError("Unexpected catch units or dimensions")
        for _, offset in axes(past, f["lat"][:], f["lon"][:], f["time"][:]):
            yield mean(
                lambda i: data[i].ravel().tolist(),
                offset,
                data.attrs["_FillValue"].item(),
            )


def build():
    manifest = Path(__file__).with_suffix(".sha512")
    hashes = dict(line.split()[::-1] for line in manifest.read_text().splitlines())
    fields = []
    for path, past in inputs():
        h = hashlib.sha512()
        with path.open("rb") as f:
            for chunk in iter(lambda: f.read(524288), b""):
                h.update(chunk)
        if h.hexdigest() != hashes[path.name]:
            raise ValueError(path.name)
        fields.extend(source(path, past))
    write_tiles(fields, Path("tiles"))


if __name__ == "__main__":
    build()
