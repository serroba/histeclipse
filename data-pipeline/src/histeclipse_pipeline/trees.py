"""Fossil forests, trunks, woods and living trees of old branches, and where each lay (#1602).

Like the feathered animals' and the flowers' (`feathers.py`, `flowers.py`), the finds are a
hand-kept list, each read in its paper's full text, its words and sources kept on the site's side
(``src/features/trees/finds.ts``). Here only where each was found and its age: the place its
paper gives, or the Paleobiology Database collection it is entered under, or where a paper gives
none, the town it names (Xinhang, Wikidata Q11082951), or for the Wollemi pine, whose place is
withheld, Sydney (Wikidata Q3130). Ages are the paper's, or the middle of the range it gives, or
of the stage it names. Places are to a tenth of a degree or so.

Each place is carried back every 5 million years on PALEOMAP by the GPlates Web Service.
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
    "Trees' finds compiled for this site from the papers each find's card cites, placed where "
    "the paper or the Paleobiology Database gives; places when they lived from the PALEOMAP model "
    "(Scotese) by the GPlates Web Service (EarthByte)"
)

#: Where the places then come from, by `reconstruct_points`.
SOURCE = "https://gws.gplates.org"

SITES: tuple[Site, ...] = (
    Site("hangman", "Culver Cliff, Somerset, England", 51.22, -3.49, 390.5),  # the paper's
    Site("cairo", "Cairo, New York, United States", 42.32, -74.04, 385.0),  # the paper's
    Site("xinicaulis", "Hoxtolgay, Xinjiang, China", 46.75, 86.14, 374.0),  # the paper's
    Site("xinhang", "Xinhang, Guangde, Anhui, China", 31.07, 119.56, 365.5),  # the town's
    Site("joggins", "Joggins, Nova Scotia, Canada", 45.70, -64.45, 315.0),  # col:28069
    Site("cottage-grove", "Cottage Grove, Illinois, United States", 37.77, -88.42, 311.0),
    Site("wuda", "Wuda, Inner Mongolia, China", 39.52, 106.64, 298.3),  # the paper's
    Site("chemnitz", "Chemnitz, Saxony, Germany", 50.85, 12.95, 291.0),  # the paper's
    Site("lamping-peak", "Lamping Peak, Antarctica", -84.21, 164.68, 255.0),  # the paper's
    Site("collinson-ridge", "Collinson Ridge, Antarctica", -85.33, -175.47, 252.0),
    Site("fremouw", "Fremouw Peak, Antarctica", -84.29, 164.36, 245.0),  # the paper's
    Site("petrified-forest", "Petrified Forest, Arizona, United States", 34.86, -109.78, 220.0),
    Site("la-elcha", "La Elcha, Mendoza, Argentina", -33.06, -69.16, 205.0),  # the paper's
    Site("la-matilde", "Bosques Petrificados, Santa Cruz, Argentina", -47.96, -68.0, 159.5),
    Site("ginkgo-wood", "Beipiao, Liaoning, China", 41.75, 121.08, 159.0),  # the paper's
    Site("ferron-log", "Ferron Sandstone, Utah, United States", 38.2, -110.8, 90.7),
    Site("dilwynites", "Río Zeballos, Santa Cruz, Argentina", -46.84, -71.87, 52.0),
    Site("axel-heiberg", "Axel Heiberg Island, Nunavut, Canada", 79.92, -88.97, 43.0),
    Site("wollemi", "near Sydney, Australia", -33.87, 151.21, 0.0),  # withheld: Sydney
)


def fetch_trees(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time and write the site's file."""
    then = positions_then(SITES, reconstruct_points)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed, CREDIT)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
