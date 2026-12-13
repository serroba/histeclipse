"""First life: the earliest traces of life, about 4.1 to 2.5 billion years ago (#1765).

Like the first animals' (`first_animals.py`), the finds are a hand-kept list, each read in its
paper's full text (or in a later paper that stands in for an unreadable first description), its
words and sources kept on the site's side (``src/features/firstLife/finds.ts``). Here only where
each was found and its age.

A place is the one its paper prints (Akilia's, the BASE 2A drill hole's, the WRL-1 and ABDP-9
cores'), the one a paper on the same rocks prints (Isua, from an Author Correction,
doi:10.1038/s41586-018-0759-x), the Paleobiology Database collection the find or its rocks are entered under (col:N),
the middle of a map's frame (the White Mfolozi inlier, from a thesis's Fig. 1), or, where none
gives a point, the place its paper names, from OpenStreetMap (Jack Hills, Inukjuak, Saglek Bay,
Barberton, Kubuta, Meentheena, Boetsap). Some are a region's or a town's, and the cards say which.

An age is its paper's in millions of years: for the Nuvvuagittuq finds, the belt's minimum; for
the Akilia and Saglek graphite, the age claimed; for the Roy Hill biomarkers, the older of the
two ages given for their shale. Each card says which, and gives the others.

No plate model reaches this far back: PALEOMAP stops at 750 Ma on the GPlates Web Service, and
the Cao 2024 model, the oldest the globe draws, at 1,800 Ma (asked at 1,850, 2,000 or 3,500 Ma,
it returns a place unmoved). So each find is marked where it lies today, at every step: the file
keeps the stories' contract, its places unmoved, and says so in its header.
"""

import datetime as dt
import json
import math
from typing import TYPE_CHECKING

from histeclipse_pipeline.feathers import Site
from histeclipse_pipeline.fossils import SOURCE as PBDB

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

CREDIT = (
    "First life's finds compiled for this site from the papers each find's card cites, placed "
    "where the paper, a paper on the same rocks, the Paleobiology Database or OpenStreetMap "
    "gives; each where it lies today, since no plate model reaches this far back"
)

#: The Paleobiology Database, where most of the Pilbara's points come from; nothing is fetched.
SOURCE = PBDB

#: A step, Ma: places do not move, so a coarse step keeps the file small.
STEP_MA = 50

#: How far from its age, Ma, a find is marked: the story plays fast through 2 billion years.
AROUND_MA = 30

#: Strelley Pool, near (col:175541): the type area's point, not Allwood's outcrops.
STRELLEY_POOL = (-21.153734, 118.987663)

#: North Pole Dome, locality A (col:227837), Dresser Formation.
DRESSER = (-21.066999, 119.411003)

#: Inukjuak, Québec (OpenStreetMap relation 9390720): the town of the belt's domain.
INUKJUAK = (58.4537, -78.1124)

#: The middle of the White Mfolozi inlier map's frame, 28°11'-28°21' S, 31°04'-31°12' E.
WHITE_MFOLOZI = (-28.2667, 31.1333)

#: Meentheena (OpenStreetMap way 150938561), the Tumbiana's Meentheena Member.
MEENTHEENA = (-21.2471, 120.4586)

SITES: tuple[Site, ...] = (
    Site("jack-hills-zircon-graphite", "Jack Hills, Western Australia", -26.0463, 117.2396, 4100),
    Site("saglek-graphite", "Saglek Block, Labrador, Canada", 58.5429, -62.8661, 3950),
    Site("akilia-apatite-graphite", "Akilia island, Greenland", 63.9278, -51.6917, 3850),
    Site("isua-turbidite-graphite", "Isua belt, Greenland", 65.179169, -49.804169, 3779),
    Site("nuvvuagittuq-haematite-tubes", "Nuvvuagittuq belt, Québec", *INUKJUAK, 3770),
    Site("nuvvuagittuq-pectinate-filaments", "Nuvvuagittuq belt, Québec", *INUKJUAK, 3750),
    Site("isua-stromatolites", "Isua belt, Greenland", 65.1792, -49.8042, 3700),
    Site("dresser-stromatolites-drill-core", "North Pole Dome, Pilbara", *DRESSER, 3481),
    Site("dresser-microbial-mat-structures", "North Pole Dome, Pilbara", *DRESSER, 3481),
    Site("dresser-hot-spring-deposits", "North Pole Dome, Pilbara", *DRESSER, 3480),
    Site("apex-chert-microfossils", "Chinaman Creek, Pilbara", -21.18639, 119.711388, 3465),
    Site("strelley-pool-stromatolites", "Strelley Pool, Pilbara", *STRELLEY_POOL, 3430),
    Site("strelley-pool-sandstone-cells", "Strelley Pool, Pilbara", *STRELLEY_POOL, 3430),
    Site("hooggenoeg-pillow-lava-tubes", "Barberton, South Africa", -25.7822, 31.0475, 3342),
    Site("moodies-land-mats", "Dycedale Syncline, Barberton", -25.793817, 31.083763, 3220),
    Site(
        "pongola-chobeni-stromatolites", "White Mfolozi inlier, South Africa", *WHITE_MFOLOZI, 3000
    ),
    Site("pongola-sinqeni-manganese", "White Mfolozi inlier, South Africa", *WHITE_MFOLOZI, 2950),
    Site("pongola-nconga-oncoids", "Kubuta, Eswatini", -26.8326, 31.4565, 2900),
    Site("tumbiana-stromatolites", "Meentheena, Pilbara", *MEENTHEENA, 2719),
    Site("tumbiana-light-carbon", "Meentheena, Pilbara", *MEENTHEENA, 2719),
    Site("tumbiana-heavy-nitrogen", "Meentheena, Pilbara", *MEENTHEENA, 2719),
    Site("roy-hill-biomarkers", "Wittenoom, Pilbara (core WRL-1)", -22.195, 118.21, 2690),
    Site("campbellrand-malmani-reefs", "Boetsap, South Africa", -27.9665, 24.4484, 2540),
    Site("mount-mcrae-whiff", "Mount McRae Shale, Pilbara (core ABDP-9)", -21.9915, 117.4205, 2495),
)


def steps_needed(site: Site) -> int:
    """How many steps back its place is kept: to the step past when it is marked."""
    return math.ceil((site.ma + AROUND_MA) / STEP_MA) + 1


def first_life_file(sites: tuple[Site, ...], accessed: str) -> dict[str, Json]:
    """Build the file: each find's place today, x 100, unmoved at every step back."""
    return {
        "schemaVersion": 1,
        "sources": ["pbdb", "openStreetMap"],
        "credit": CREDIT,
        "source": SOURCE,
        "accessed": accessed,
        "licence": "CC BY 4.0 (PBDB); ODbL 1.0 (OpenStreetMap)",
        "changes": (
            "Finds' places compiled for this site from their papers, the Paleobiology Database "
            "and OpenStreetMap; each kept where it lies today at every step back, since no plate "
            "model reaches this far back (PALEOMAP to 750 Ma, Cao 2024 to 1,800 Ma)"
        ),
        "stepMa": STEP_MA,
        "aroundMa": AROUND_MA,
        "scale": 100,
        "sites": [
            {
                "id": site.id,
                "name": site.name,
                "ma": site.ma,
                "then": [
                    [round(site.latitude * 100), round(site.longitude * 100)]
                    for _ in range(steps_needed(site))
                ],
            }
            for site in sites
        ],
    }


def write_first_life(path: Path) -> int:
    """Write the site's file: no network, since the places are today's."""
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = first_life_file(SITES, accessed)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
