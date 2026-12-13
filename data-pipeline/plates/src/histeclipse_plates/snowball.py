"""Where the snowball glaciations are recorded, and where each place lay at the time (#1547).

The Cryogenian's two snowballs, the Sturtian (717-659 Ma) and the Marinoan (650-635 Ma), are
marked where the evidence for them is read: the volcanic province erupting as the Sturtian began,
and the sections that date them, show their cap carbonates, or put their ice near the equator by
its magnetism. Places are approximate, the region of each section or province: enough to mark it
on a globe, not to find it in the field.

Each place is carried back every 5 million years, to past the Sturtian's start, on the same plate
model as the continents the globe draws before the maps reach, Cao et al. (2024, Geoscience
Frontiers 15, 101922; Zenodo doi:10.5281/zenodo.13628813, CC BY 4.0), in its paleomagnetic frame,
so a mark sits on its continent as drawn.

pyGPlates (GPL-2) runs here, to read the model; it is not part of the site.
"""

import io
import json
import sys
import tempfile
import urllib.request
import zipfile
from dataclasses import dataclass
from pathlib import Path

from histeclipse_plates.masks import ARCHIVE_SHA256, ARCHIVE_URL, FOLDER, SOURCE, Json, verified
from histeclipse_plates.motion import Carry, model_carry

STEP_MA = 5
#: The oldest step: past the Sturtian's start, 717.5 Ma (Hoffman et al. 2017).
OLDEST_MA = 725
SCALE = 100
CREDIT = (
    "Places compiled for this site from the studies each glaciation's card cites; where each lay "
    "from Cao et al. (2024), Geoscience Frontiers 15, 101922, doi:10.1016/j.gsf.2024.101922, 1.8 "
    "Ga plate model; Zenodo, "
    "CC BY 4.0; carried back with pyGPlates, in the model's paleomagnetic frame"
)


@dataclass(frozen=True)
class Site:
    """A place a snowball glaciation is marked."""

    id: str
    #: The glaciations it records, by id.
    glaciations: tuple[str, ...]
    name: str
    #: ``cause``: what is argued to have set it off; ``record``: where it is read in the rocks.
    role: str
    latitude: float
    longitude: float


SITES: tuple[Site, ...] = (
    # The Franklin large igneous province, erupting as the Sturtian began (Macdonald et al. 2010).
    Site("franklin", ("sturtian",), "Franklin province, Victoria Island", "cause", 71.5, -113.5),
    # The Windermere Supergroup's Re-Os ages for the Sturtian's start and end (Rooney et al. 2014,
    # 2015) and the Marinoan's end (Rooney et al. 2015).
    Site(
        "mackenzie-mountains",
        ("sturtian", "marinoan"),
        "Mackenzie Mountains, Canada",
        "record",
        64.5,
        -130.0,
    ),
    # The Otavi Group: the Chuos and Ghaub glacial deposits and their cap carbonates (Hoffman et
    # al. 1998), an ash bed inside the Ghaub (Prave et al. 2016).
    Site("otavi", ("sturtian", "marinoan"), "Otavi Mountains, Namibia", "record", -19.6, 17.3),
    # The Doushantuo cap carbonate's ash, dating the Marinoan's end (Condon et al. 2005).
    Site("three-gorges", ("marinoan",), "Yangtze Gorges, China", "record", 30.8, 111.1),
    # The Elatina glacial deposits, laid down near the equator by their magnetism (Evans 2000).
    Site("elatina", ("marinoan",), "Flinders Ranges, South Australia", "record", -31.5, 138.6),
)


def snowball_file(carry: Carry, accessed: str) -> dict[str, Json]:
    """Build the site's file: each place, and where it lay every step back, x 100."""
    steps = range(0, OLDEST_MA + 1, STEP_MA)

    def then(site: Site) -> list[Json]:
        placed = (carry(site.latitude, site.longitude, ma) for ma in steps)
        return [[round(lat * SCALE), round(lon * SCALE)] for lat, lon in placed]

    return {
        "schemaVersion": 1,
        "sources": ["cao2024"],
        "credit": CREDIT,
        "licence": "CC BY 4.0",
        "accessed": accessed,
        "changes": (
            "Places compiled for this site from the studies each glaciation's card cites; where "
            "each lay carried back with pyGPlates"
        ),
        "source": SOURCE,
        "stepMa": STEP_MA,
        "scale": SCALE,
        "sites": [
            {
                "id": site.id,
                "glaciations": list(site.glaciations),
                "name": site.name,
                "role": site.role,
                "then": then(site),
            }
            for site in SITES
        ],
    }


def main(argv: list[str] | None = None) -> int:  # pragma: no cover - needs network access
    """Download the model (checked against its checksum) and write where each site lay."""
    import datetime as dt  # noqa: PLC0415

    arguments = sys.argv[1:] if argv is None else argv
    path = Path(arguments[0])
    request = urllib.request.Request(ARCHIVE_URL, headers={"User-Agent": "histeclipse-pipeline"})  # noqa: S310
    with urllib.request.urlopen(request, timeout=300) as response:  # noqa: S310  # pyright: ignore[reportAny]
        body: object = response.read()  # pyright: ignore[reportAny]
    if not isinstance(body, bytes):
        msg = f"{ARCHIVE_URL}: expected bytes"
        raise TypeError(msg)
    archive = verified(body, ARCHIVE_SHA256, "the Cao 2024 plate model")
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    with tempfile.TemporaryDirectory() as unpacked:
        with zipfile.ZipFile(io.BytesIO(archive)) as zipped:
            zipped.extractall(unpacked)
        data = snowball_file(model_carry(Path(unpacked) / FOLDER), accessed)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    print(f"wrote {len(SITES)} snowball sites to {path}")  # noqa: T201
    return 0
