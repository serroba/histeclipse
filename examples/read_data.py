"""Read histeclipse's data with nothing but its files: a table and a map, in numbers.

    pip install numpy pillow
    python read_data.py                      # from the site
    python read_data.py --site path/to/dist  # from a copy on disk

Every step uses only what the files say of themselves:

1. ``data/catalog.json`` lists the datasets and whether each may be reused.
2. Each file's contract (a JSON Schema under ``schemas/``) names the columns of its rows.
3. Each index of images says, under ``raster``, how the images hold their numbers.

See docs/data.md in the repository for the rules this follows. Credit the sources each file
names, not the site.
"""

from __future__ import annotations

import argparse
import io
import json
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from PIL import Image

SITE = "https://histeclipse.limits.world/"


class Site:
    """Where the files are: the site's address, or a folder holding a copy of it."""

    def __init__(self, base: str) -> None:
        self.web = base.startswith(("https://", "http://"))
        self.base = base.rstrip("/") if self.web else str(Path(base))

    def read(self, path: str) -> bytes:
        if self.web:
            # Only http(s) addresses get here, so urlopen opens no local file.
            with urlopen(self.base + "/" + path) as response:  # noqa: S310
                return response.read()
        return (Path(self.base) / path).read_bytes()

    def json(self, path: str):
        return json.loads(self.read(path))


def open_datasets(catalogue: dict) -> list[str]:
    """The datasets whose terms let anyone reuse them, with the credit they ask."""
    return [dataset["id"] for dataset in catalogue["datasets"] if dataset["reuse"] == "open"]


def contract_of(catalogue: dict, file: str) -> str:
    """The address of a served file's contract, as the catalogue names it."""
    for dataset in catalogue["datasets"]:
        for part in dataset["parts"]:
            folder = dataset["path"].removeprefix("data/")
            served = folder + part["file"] if folder.endswith("/") else part["file"]
            if served == file:
                return part["contract"]
    raise KeyError(file)


def columns(contract: dict, *path: str) -> list[str]:
    """The names of a positional row's columns: each item's title, in order."""
    node = contract
    for step in path[:-1]:
        node = node["properties"][step]["items"]
    row = node["properties"][path[-1]]["items"]
    return [item["title"] for item in row["items"]]


def number(bound, *places: dict) -> float:
    """A piece's end: a number, or a name on the entry, what holds it or the index; - negates."""
    if not isinstance(bound, str):
        return float(bound)
    name = bound.lstrip("-")
    value = next(place[name] for place in places if name in place)
    return -float(value) if bound.startswith("-") else float(value)


def decode(data: bytes, kind: dict, *places: dict) -> dict[str, np.ndarray]:
    """Turn an image into numbers, one array a channel, NaN where there is no value."""
    image = Image.open(io.BytesIO(data))
    pixels = np.asarray(image)
    bands = (
        {"L": pixels}
        if image.mode == "L"
        else dict(zip(image.mode, np.moveaxis(pixels, -1, 0), strict=True))
    )
    gone = np.zeros(pixels.shape[:2], dtype=bool)
    if "noData" in kind:
        gone = np.isin(bands[kind["noData"]["channel"]], kind["noData"]["bytes"])
    values = {}
    for channel in kind["channels"]:
        if "pieces" not in channel:
            continue
        found = bands[channel["channel"]].astype(float)
        read = np.full(found.shape, np.nan)
        for piece in channel["pieces"]:
            first, last = piece["bytes"]
            low, high = number(piece["from"], *places), number(piece["to"], *places)
            inside = (found >= first) & (found <= last)
            read[inside] = low + (high - low) * (found[inside] - first) / (last - first)
        mine = gone
        if "noData" in channel:
            mine = gone | np.isin(bands[channel["noData"]["channel"]], channel["noData"]["bytes"])
        read[mine] = np.nan
        values[channel["channel"]] = read
    return values


def places_of(grid: dict) -> tuple[np.ndarray, np.ndarray]:
    """The latitude of each row and the longitude of each column of a grid of nodes."""
    rows = grid["north"] - grid["step"] * np.arange(grid["rows"])
    columns = grid["west"] + grid["step"] * np.arange(grid["columns"])
    return rows, columns


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--site", default=SITE, help="the site's address, or a folder copy")
    site = Site(parser.parse_args().site)

    catalogue = site.json("data/catalog.json")
    reusable = open_datasets(catalogue)
    print(f"{len(catalogue['datasets'])} datasets, {len(reusable)} open to reuse")

    # A table: carbon dioxide in Antarctic ice, each row named by the file's contract.
    atmosphere = site.json("data/atmosphere.json")
    contract = site.json(contract_of(catalogue, "atmosphere.json"))
    names = columns(contract, "gases", "points")
    co2 = next(gas for gas in atmosphere["gases"] if gas["id"] == "co2")
    rows = [dict(zip(names, row, strict=True)) for row in co2["points"]]
    oldest = rows[-1]
    print(f"columns: {', '.join(names)}; {co2['name']} in {co2['unit']}")
    print(f"oldest: {oldest['ka']} thousand years ago, {oldest['value']} {co2['unit']}")

    # A map: the latest measured warming, by its index's description alone.
    index = site.json("data/warming/index.json")
    kind = index["raster"]["images"][0]
    frame = index["frames"][-1]
    read = decode(site.read("data/warming/" + frame["file"]), kind, frame, index)
    latitudes, longitudes = places_of(kind["grid"])
    row = int(np.abs(latitudes - 51.5).argmin())
    column = int(np.abs(longitudes - -0.1).argmin())
    change = read["R"][row, column] - read["G"][row, column]
    print(
        f"warming in the {index['years']} years to {frame['year']} at "
        f"{latitudes[row]:.0f}°N {longitudes[column]:.0f}°E: {change:.2f} °C "
        f"against {index['baseline']}"
    )


if __name__ == "__main__":
    main()
