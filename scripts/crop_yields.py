"""Build crop yield tiles in the archive from verified ISIMIP3b files."""

import hashlib
import sys
import zlib
from array import array
from pathlib import Path

CROPS = ("mai", "ri1", "soy", "swh", "wwh")
WATER = ("noirr", "firr")
PATHS = ("historical", "ssp126", "ssp585")
GAP = 65535
SIDE = 20


def inputs():
    for crop in CROPS:
        for water in WATER:
            for scenario in PATHS:
                variable = f"yield-{crop}-{water}"
                span = "1850_2014" if scenario == "historical" else "2015_2100"
                name = f"pdssat_gfdl-esm4_w5e5_{scenario}_2015soc_default_{variable}_global_annual-gs_{span}.nc"
                yield Path("raw") / name, variable, scenario


def seasons(scenario):
    if scenario == "historical":
        return range(1850, 2015), [1995]
    return range(2015, 2101), [2020, 2040, 2060, 2080]


def average(read, start, fill):
    """Require all 20 seasons. Preserve reported zeros and round only the mean."""
    first = read(start)
    totals = {i: v for i, v in enumerate(first) if v != fill}
    for year in range(start, start + 20):
        frame = first if year == start else read(year)
        for i in list(totals):
            value = frame[i]
            if value == fill:
                del totals[i]
            elif not 0 <= value < GAP / 100:
                raise ValueError("Invalid yield")
            elif year != start:
                totals[i] += value
    result = array("H", [GAP]) * len(first)
    for i, total in totals.items():
        result[i] = round(total * 5)
        if result[i] == GAP:
            raise ValueError("Yield overflow")
    if sys.byteorder == "big":
        result.byteswap()
    return result.tobytes()


def write_tiles(fields, out, width=720, height=360):
    out.mkdir(parents=True, exist_ok=True)
    for row in range(height // SIDE):
        for col in range(width // SIDE):
            tile = bytearray()
            for field in fields:
                for y in range(row * SIDE, (row + 1) * SIDE):
                    i = 2 * (y * width + col * SIDE)
                    tile.extend(field[i : i + 2 * SIDE])
            (out / f"{row}-{col}.bin").write_bytes(zlib.compress(tile, 9))


def source(path, variable, scenario):
    import h5py

    years, starts = seasons(scenario)
    with h5py.File(path) as f:
        data = f[variable]
        if (
            data.shape != (len(years), 360, 720)
            or data.attrs["units"]
            not in (b"dry matter (t ha-1)", "dry matter (t ha-1)")
            or list(f["lat"][:]) != [89.75 - i / 2 for i in range(360)]
            or list(f["lon"][:]) != [-179.75 + i / 2 for i in range(720)]
            or list(f["time"][:]) != [year - 1601 for year in years]
            or "growing seasons since 1601" not in str(f["time"].attrs["units"])
        ):
            raise ValueError("Unexpected crop grid")
        for start in starts:
            yield average(
                lambda i: data[i].ravel().tolist(),
                start - years.start,
                data.attrs["_FillValue"].item(),
            )


def build():
    hashes = dict(
        line.split()[::-1]
        for line in Path(__file__).with_suffix(".sha512").read_text().splitlines()
    )
    fields = []
    for path, variable, scenario in inputs():
        digest = hashlib.sha512()
        with path.open("rb") as f:
            for chunk in iter(lambda: f.read(524288), b""):
                digest.update(chunk)
        if digest.hexdigest() != hashes[path.name]:
            raise ValueError(path.name)
        fields.extend(source(path, variable, scenario))
    write_tiles(fields, Path("tiles"))


if __name__ == "__main__":
    build()
