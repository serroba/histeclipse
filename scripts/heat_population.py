"""Build the heat comparison in the archive, beside the three verified raw files."""

import hashlib
import struct
import zlib
from pathlib import Path


def verified(folder):
    for line in Path(__file__).with_suffix(".sha512").read_text().splitlines():
        digest, name = line.split()
        path = folder / name
        checksum = hashlib.sha512()
        with path.open("rb") as src:
            for chunk in iter(lambda: src.read(524288), b""):
                checksum.update(chunk)
        if checksum.hexdigest() != digest:
            raise ValueError(name)
        yield path


def windows(read, fill):
    """Pool reported land cells around integer centres. Wrap at 180°."""
    base = read(5)
    covered = [i for i, v in enumerate(base) if v != fill]
    sites = {}
    for i in covered:
        row, col = divmod(i, 720)
        y = (360 - row) // 2
        if 0 < y < 180:
            site = y * 360 + ((col + 1) // 2) % 360
            sites.setdefault(site, []).append(i)

    def counts(totals, years):
        result = [-1] * (180 * 360)
        for site, cells in sites.items():
            result[site] = round(sum(totals[i] for i in cells) / years)
        return result

    yield counts(base, 1)
    for start in (5, 25, 45, 65):
        totals = [0.0] * len(base)
        for year in range(start, start + 20):
            frame = read(year)
            for i in covered:
                if not 0 <= frame[i] < 1e9:
                    raise ValueError("Invalid resident count or changed land mask")
                totals[i] += frame[i]
        yield counts(totals, 20)


def build(source, out):
    planes = []
    for path in verified(Path("raw")):
        planes.extend(source(path))
    if len(planes) != 15:
        raise ValueError("Expected three population scenarios")
    out.mkdir(parents=True, exist_ok=True)
    pack = struct.Struct("<15i").pack
    for row in range(6):
        for col in range(12):
            tile = bytearray()
            for y in range(row * 30, row * 30 + 30):
                for x in range(col * 30, col * 30 + 30):
                    tile.extend(pack(*(p[y * 360 + x] for p in planes)))
            (out / f"{row}-{col}.bin").write_bytes(zlib.compress(tile, 9))


def source(path):
    import h5py

    with h5py.File(path) as f:
        data = f["total-population"]
        if (
            data.shape != (86, 360, 720)
            or data.attrs["units"] not in (b"1", "1")
            or list(f["lat"][:]) != [89.75 - i / 2 for i in range(360)]
            or list(f["lon"][:]) != [-179.75 + i / 2 for i in range(720)]
            or list(f["time"][:]) != list(range(86))
            or "years since 2015" not in str(f["time"].attrs["units"])
        ):
            raise ValueError("Unexpected population grid")
        yield from windows(
            lambda i: data[i].ravel().tolist(), data.attrs["_FillValue"].item()
        )


if __name__ == "__main__":
    build(source, Path("tiles"))
