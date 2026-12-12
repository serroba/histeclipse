"""Flowering plants' finds, and claims of them, and where each lay at its time (#1599).

Like the feathered animals' (`feathers.py`), the finds are a hand-kept list, each read in its
paper's full text, its words and sources kept on the site's side
(``src/features/flowers/finds.ts``). Here only where each was found and its age: the place its
paper gives, or the Paleobiology Database collection it is entered under, or, for the Kingsclere
borehole, which its paper names without a place, the village of Kingsclere (Wikidata Q1215907).
Places are to a tenth of a degree or so: enough to mark a find on a globe, not to find it.

Each place is carried back every 5 million years on PALEOMAP by the GPlates Web Service, as the
feathered finds' are.
"""

import datetime as dt
import json
from typing import TYPE_CHECKING

from histeclipse_pipeline.extinctions import positions_then
from histeclipse_pipeline.feathers import Site, finds_file
from histeclipse_pipeline.impacts import reconstruct_points

if TYPE_CHECKING:
    from pathlib import Path

CREDIT = (
    "Flowering plants' finds compiled for this site from the papers each find's card cites, "
    "placed where the paper or the Paleobiology Database gives; places when they lived from the "
    "PALEOMAP model (Scotese) by the GPlates Web Service (EarthByte)"
)

#: Where the places then come from, by `reconstruct_points`.
SOURCE = "https://gws.gplates.org"

SITES: tuple[Site, ...] = (
    # Claimed Jurassic flowers, argued.
    Site("nanjinganthus", "Wugui Hill, Nanjing, China", 32.14, 118.97, 174.0),  # the paper's
    Site("schmeissneria", "Sanjiaocheng, Jinxi, Liaoning, China", 40.97, 120.35, 170.0),
    Site("juraherba", "Daohugou, Inner Mongolia, China", 41.32, 119.24, 165.0),  # the paper's
    Site("euanthus", "Sanjiaocheng, Huludao, Liaoning, China", 40.97, 120.37, 164.0),
    # Early Cretaceous.
    Site("kingsclere-pollen", "Kingsclere borehole, Hampshire, England", 51.33, -1.24, 129.0),
    Site("montsechia", "Las Hoyas, Cuenca, Spain", 40.06, -1.88, 127.5),  # col:28006
    Site("archaefructus", "Huangbanjigou, Beipiao, Liaoning, China", 41.62, 120.84, 124.0),
    Site("tricolpate-portugal", "Ericeira, Portugal", 38.96, -9.42, 123.0),  # the paper's
    Site("torres-vedras", "Torres Vedras, Portugal", 39.10, -9.25, 122.0),  # the paper's
    Site("canrightiopsis", "Famalicão, Portugal", 39.70, -8.77, 117.0),  # the paper's
    Site("gastonispermum", "Famalicão, Portugal", 39.70, -8.77, 113.0),  # the paper's
    Site("cratosmilax", "Crato Formation, Ceará, Brazil", -7.13, -39.70, 113.0),
    Site("thrips-penacerrada", "Peñacerrada, Álava, Spain", 42.64, -2.72, 107.5),
    Site("darwinylus", "Peñacerrada, Álava, Spain", 42.64, -2.72, 105.0),  # col:108769
    Site("angimordella", "Hukawng Valley, Kachin, Myanmar", 26.36, 96.72, 98.8),  # col:161726
    Site("kateretid-nymphaeales", "Hukawng Valley, Kachin, Myanmar", 26.36, 96.72, 99.0),
    Site("seymour-wood", "Seymour Island, Antarctica", -64.26, -56.75, 69.0),  # col:34284
    Site("grass-phytoliths", "Pisdura, Maharashtra, India", 20.35, 79.05, 66.5),  # col:26370
)


def fetch_flowers(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time and write the site's file."""
    then = positions_then(SITES, reconstruct_points)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed, CREDIT)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
