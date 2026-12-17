"""A story's finds before the elevation maps reach, on the continents the globe draws there (#1757).

The stories of finds are carried back on PALEOMAP by the main pipeline, the model of the
elevation maps the globe draws back to 540 Ma. Older than that, the globe draws the continents
of the Cao 2024 plate model (Geoscience Frontiers 15, 101922, doi:10.1016/j.gsf.2024.101922;
Zenodo, CC BY 4.0) instead, as the snowball glaciations' places are (``snowball.py``). The
first animals' finds reach back past 540 Ma, to the Ediacaran: this rewrites their file's steps
older than the maps, each find's place today carried back on the Cao 2024 model, in its
paleomagnetic frame, so a mark sits on its continent as drawn on either side of 540 Ma. The steps
from 540 Ma on stay PALEOMAP's.

pyGPlates (GPL-2) runs here, to read the model; it is not part of the site.
"""

import io
import json
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path

from histeclipse_plates.masks import ARCHIVE_SHA256, ARCHIVE_URL, FOLDER, Json, verified
from histeclipse_plates.motion import Carry, model_carry

#: How far back the elevation maps reach, Ma: older, the globe draws the Cao 2024 continents.
MAPS_REACH_MA = 540

#: The registry id of the Cao 2024 model, added to the file's sources.
CAO = "cao2024"


def _number(value: Json, what: str) -> float:
    if isinstance(value, bool) or not isinstance(value, int | float):
        msg = f"expected a number for {what}"
        raise TypeError(msg)
    return float(value)


def before_maps(data: dict[str, Json], carry: Carry) -> dict[str, Json]:
    """Carry each find's steps older than the maps on `carry`, x the file's scale.

    A find's place today is its first step, as the file keeps it.
    """
    step = _number(data["stepMa"], "stepMa")
    scale = _number(data["scale"], "scale")
    sites = data["sites"]
    if not isinstance(sites, list):
        msg = "expected a list of sites"
        raise TypeError(msg)
    for site in sites:
        if not isinstance(site, dict) or not isinstance(then := site["then"], list):
            msg = "expected each site's places then"
            raise TypeError(msg)
        today = then[0]
        if not isinstance(today, list) or len(today) != 2:  # noqa: PLR2004 - latitude, longitude
            msg = f"expected {site['id']}'s place today"
            raise TypeError(msg)
        latitude, longitude = (_number(each, "a place") / scale for each in today)
        for index in range(len(then)):
            ma = index * step
            if ma > MAPS_REACH_MA:
                lat, lon = carry(latitude, longitude, ma)
                then[index] = [round(lat * scale), round(lon * scale)]
    sources = data["sources"]
    if isinstance(sources, list) and CAO not in sources:
        sources.append(CAO)
        data["licence"] = (
            f"{data['licence']}; CC BY 4.0 (Cao 2024 plate model, doi:10.1016/j.gsf.2024.101922)"
        )
        data["changes"] = (
            f"{data['changes']}; places older than the elevation maps ({MAPS_REACH_MA} Ma) "
            "carried back with pyGPlates on the Cao 2024 plate model, in its paleomagnetic frame"
        )
    return data


def main(argv: list[str] | None = None) -> int:  # pragma: no cover - needs network access
    """Download the model (checked against its checksum) and rewrite the file's oldest places."""
    arguments = sys.argv[1:] if argv is None else argv
    path = Path(arguments[0])
    data = json.loads(path.read_text())  # pyright: ignore[reportAny]
    if not isinstance(data, dict):
        msg = f"{path}: expected a story's finds"
        raise TypeError(msg)
    request = urllib.request.Request(ARCHIVE_URL, headers={"User-Agent": "histeclipse-pipeline"})  # noqa: S310
    with urllib.request.urlopen(request, timeout=300) as response:  # noqa: S310  # pyright: ignore[reportAny]
        body: object = response.read()  # pyright: ignore[reportAny]
    if not isinstance(body, bytes):
        msg = f"{ARCHIVE_URL}: expected bytes"
        raise TypeError(msg)
    archive = verified(body, ARCHIVE_SHA256, "the Cao 2024 plate model")
    with tempfile.TemporaryDirectory() as unpacked:
        with zipfile.ZipFile(io.BytesIO(archive)) as zipped:
            zipped.extractall(unpacked)
        written = before_maps(data, model_carry(Path(unpacked) / FOLDER))  # pyright: ignore[reportUnknownArgumentType]
    _ = path.write_text(json.dumps(written, separators=(",", ":"), ensure_ascii=False) + "\n")
    print(f"carried the places older than {MAPS_REACH_MA} Ma in {path} on the Cao 2024 model")  # noqa: T201
    return 0
