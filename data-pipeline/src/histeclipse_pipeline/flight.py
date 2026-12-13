"""Flight, four times: insects, pterosaurs, birds and bats, find by find, and where each lay.

The story of #1763.

Like the road to mammals' (`synapsids.py`), the finds are a hand-kept list, each read in its
paper's full text (or in a later paper that stands in for an unreadable first description), its
words and sources kept on the site's side (``src/features/flight/finds.ts``). Here only where each
was found and its age.

A place is the one its paper gives (the American Fossil Quarry's coordinates, for the Green River
bats), or the Paleobiology Database collection it is entered under (col:N). Places are to a
hundredth of a degree or so; some are a quarry's, a borehole's nearest landmark or a formation's,
and the cards say which. Three bird finds keep the places the Feathered animals story gives them
(`feathers.py`), Microraptor under the same id.

An age is its paper's in millions of years where one is given; otherwise the middle of the
range it states, or of the stage it names on the ICS chart (v2026/06), or the middle of the
Paleobiology Database's range for the collection, where the paper gives no age; each card says
which.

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
    "Flight, four times: the finds compiled for this site from the papers each find's card "
    "cites, placed where the paper or the Paleobiology Database gives; places when they lived "
    "from the PALEOMAP model (Scotese) by the GPlates Web Service (EarthByte)"
)

#: Where the places then come from, by `reconstruct_points`.
SOURCE = "https://gws.gplates.org"

#: Commentry, Allier (col:103635 and col:121979, "based on nearby landmark").
COMMENTRY = (46.29, 2.75)

#: Mazon Creek, Illinois (col:124839 and col:122493).
MAZON_CREEK = (41.22, -88.21)

#: The American Fossil Quarry, N41°51.872' W110°40.491' (Rietbergen et al. 2023, p. 5).
AMERICAN_FOSSIL_QUARRY = (41.8645, -110.6749)

#: Solnhofen, Bavaria (col:29012), the formation's point, not a specimen's quarry.
SOLNHOFEN = (48.90, 11.17)

#: Mutoudeng, Qinglong, Hebei (col:91265 and col:168798).
MUTOUDENG = (40.48, 119.37)

#: The middle of the Paleobiology Database's Westphalian D, 309.8 to 307.4 Ma.
WESTPHALIAN_D_MA = 308.6

#: The middle of the Paleobiology Database's Early Tithonian, 149.2 to 145.06 Ma.
EARLY_TITHONIAN_MA = 147.1

#: The middle of the Callovian and the Oxfordian together, 165.3 to 154.8 Ma, on the ICS chart.
CALLOVIAN_OXFORDIAN_MA = 160.05

SITES: tuple[Site, ...] = (
    Site("rhyniognatha-hirsti", "Rhynie, Aberdeenshire, Scotland", 57.34, -2.85, 408.0),
    Site(
        "delitzschala-bitterfeldensis",
        "a borehole near Bitterfeld, Saxony-Anhalt, Germany",
        51.60,
        12.24,
        325.25,
    ),  # col:132797
    Site("haidilaozhen-cuiae", "Xiaheyan, Ningxia, China", 37.44, 105.04, 315.0),  # col:231946
    Site("srokalarva-berthei", "Mazon Creek, Illinois, United States", *MAZON_CREEK, 311.0),
    Site(
        "mischoptera-douglassi-larva",
        "Mazon Creek, Illinois, United States",
        *MAZON_CREEK,
        WESTPHALIAN_D_MA,
    ),
    Site(
        "katosaxoniapteron-brauneri",
        "Piesberg quarry, Osnabrück, Germany",
        52.32,
        8.01,
        WESTPHALIAN_D_MA,
    ),  # col:122518
    Site("meganeura-monyi", "Commentry, Allier, France", *COMMENTRY, 300.0),
    Site("meganeurites-gracilipes", "Commentry, Allier, France", *COMMENTRY, 300.0),
    Site("coleopsis-archaica", "Grügelborn, Saarland, Germany", 49.51, 7.21, 293.52),
    Site(
        "lagerpetids-pterosaur-kin",
        "Chañares River, La Rioja, Argentina",
        -29.82,
        -67.82,
        237.0,
    ),  # col:13271
    Site("seazzadactylus-venieri", "Seazza Brook, Friuli, Italy", 46.40, 12.86, 216.5),
    Site(
        "jeholopterus-wing-membrane",
        "Daohugou, Ningcheng, Inner Mongolia, China",
        41.32,
        119.24,
        163.4,
    ),  # col:27891
    Site("anurognathid-pycnofibres", "Mutoudeng, Qinglong, Hebei, China", *MUTOUDENG, 162.5),
    Site(
        "darwinopterus-modularis",
        "Linglengta, Jianchang, Liaoning, China",
        40.87,
        119.99,
        160.2,
    ),  # col:92421
    Site("yi-qi", "Mutoudeng, Qinglong, Hebei, China", *MUTOUDENG, CALLOVIAN_OXFORDIAN_MA),
    Site("ambopteryx", "Wubaiding, Liaoning, China", 41.23, 119.40, 152.3),  # col:103743
    Site("archaeopteryx-flight", "Solnhofen, Bavaria, Germany", *SOLNHOFEN, 150.0),
    Site(
        "rhamphorhynchus-dark-wing",
        "Solnhofen, Bavaria, Germany",
        *SOLNHOFEN,
        EARLY_TITHONIAN_MA,
    ),
    Site(
        "crayssac-landing-trackway",
        "Crayssac, southwestern France",
        44.50,
        1.32,
        EARLY_TITHONIAN_MA,
    ),
    Site(
        "hamipterus-eggs-embryos", "Turpan-Hami Basin, Xinjiang, China", 42.82, 93.52, 134.8
    ),  # col:58103
    # As the Feathered animals story places them (`feathers.py`).
    Site("confuciusornis-flight", "Sihetun, Beipiao, Liaoning, China", 41.60, 120.87, 124.0),
    Site("microraptor", "Qianyang, Liaoning, China", 41.50, 121.22, 117.3),  # col:55426
    Site("prosphex-anthophilos", "Hukawng Valley, Kachin, Myanmar", 26.36, 96.72, 100.0),
    Site(
        "quetzalcoatlus-giants-launch",
        "Tornillo Flat, Brewster County, Texas, United States",
        29.44,
        -103.16,
        69.1,
    ),  # col:85190
    Site("alcione-elainus", "Sidi Daoui, Khouribga, Morocco", 32.88, -6.62, 66.5),  # col:193774
    Site(
        "onychonycteris-finneyi",
        "American Fossil Quarry, Wyoming, United States",
        *AMERICAN_FOSSIL_QUARRY,
        52.0,
    ),
    Site(
        "icaronycteris-gunnelli",
        "American Fossil Quarry, Wyoming, United States",
        *AMERICAN_FOSSIL_QUARRY,
        51.98,
    ),
    Site(
        "icaronycteris-index",
        "Fossil Butte Member, Wyoming, United States",
        *AMERICAN_FOSSIL_QUARRY,
        51.98,
    ),
    Site("vielasia-sigei", "Vielase, Quercy, France", 44.17, 1.73, 49.5),  # col:183396
    Site("palaeochiropteryx", "Messel, Hesse, Germany", 49.93, 8.73, 47.64),  # col:22701
)


def fetch_flight(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time and write the site's file."""
    then = positions_then(SITES, reconstruct_points)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed, CREDIT)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
