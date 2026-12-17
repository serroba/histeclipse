"""Reef builders: the reefs from the Cambrian to today, find by find, and where each lay.

The story of #1770.

Like the dinosaurs' (`dinosaurs.py`), the finds are a hand-kept list, each read in its paper's
full text, its words and sources kept on the site's side (``src/features/reefs/finds.ts``). Here
only where each was found and its age.

A place is the one its paper prints (the Fisk and Rummu quarries, Laolongdong, Kuh-e Hambast,
Rock Canyon, the Rötelwand, Le Perthus read as decimal minutes, Saiwan, the Maiella's VTG4 and
Aldabra's site 15J), the Paleobiology Database collection it is entered under (col:N), or
OpenStreetMap's for the place its paper names (Holliday Drive, Oistins, the Great Barrier Reef);
several are approximate, and the cards say which.

An age is its paper's in millions of years where one is given; otherwise the middle of the
range it states, or of the stage it names on the ICS chart (v2026/06); each card says which.

Each place is carried back every 5 million years on PALEOMAP by the GPlates Web Service, as the
other stories' are; the oldest, about 520 Ma, is younger than the elevation maps' 540 Ma.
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
    "Reef builders: the finds compiled for this site from the papers each find's card cites, "
    "placed where the paper, the Paleobiology Database or OpenStreetMap gives; places when they "
    "lived from the PALEOMAP model (Scotese) by the GPlates Web Service (EarthByte)"
)

#: Where the places then come from, by `reconstruct_points`.
SOURCE = "https://gws.gplates.org"

#: The middle of the Anisian on the ICS chart, 247.0 to 241.464 Ma.
ANISIAN_MA = 244.23

SITES: tuple[Site, ...] = (
    Site(
        "siberia-archaeocyath-reefs",
        "Oy-Muran reef massif, middle Lena River, Yakutia, Russia",
        61.02,
        126.15,
        520.0,
    ),  # col:81194; the middle of the massif's ~521-519 Ma
    Site(
        "chazy-reefs",
        "Fisk Quarry, Isle La Motte, Vermont, United States",
        44.8461,
        -73.3619,
        460.0,
    ),  # 44°50'46"N 73°21'43"W (Kröger 2017)
    Site("vasalemma-reefs", "Rummu quarry, Harju County, Estonia", 59.2289, 24.2358, 449.0),
    Site("hogklint-patch-reefs", "Irevik, Gotland, Sweden", 57.83, 18.58, 430.0),  # col:169877
    Site(
        "canning-reef-complex",
        "Windjana Gorge, Canning Basin, Western Australia",
        -17.40,
        124.95,
        377.23,
    ),  # col:83974; the Frasnian's middle
    Site(
        "kansas-algal-mounds",
        "Holliday Drive, Kansas City, Kansas, United States",
        39.05,
        -94.76,
        302.95,
    ),  # OpenStreetMap; the Upper Pennsylvanian's middle
    Site(
        "bianping-coral-reef",
        "Bianping, Ziyun County, Guizhou, China",
        25.57,
        106.13,
        301.3,
    ),  # col:106534; the Gzhelian's middle
    Site(
        "capitan-reef",
        "McKittrick Canyon, Guadalupe Mountains, Texas, United States",
        31.99,
        -104.76,
        262.07,
    ),  # col:106043; the Capitanian's middle
    Site("jablonna-reef", "Jabłonna boreholes, western Poland", 52.17, 16.17, 258.0),  # col:188310
    Site(
        "ptb-microbialites",
        "Laolongdong, near Beibei, Chongqing, China",
        29.8907,
        106.5135,
        251.9,
    ),  # 29°53'26.45"N 106°30'48.55"E (Kershaw 2021)
    Site(
        "iran-sponge-microbial-buildups",
        "Kuh-e Hambast, near Abadeh, Iran",
        30.9149,
        53.2178,
        251.35,
    ),  # 30°54'53.65"N 53°13'3.94"E (Baud 2021); the Induan's middle
    Site(
        "rock-canyon-sponge-microbial",
        "Rock Canyon, Mohave County, Arizona, United States",
        36.9758,
        -113.2620,
        249.4,
    ),  # 36°58'32.77"N 113°15'43.13"W (Olivier 2025)
    Site(
        "gbg-reef",
        "Bianyang, Great Bank of Guizhou, China",
        25.63,
        106.63,
        ANISIAN_MA,
    ),  # col:95180, approximate
    Site(
        "silesia-anisian-bioherms",
        "Tarnów Opolski, Upper Silesia, Poland",
        50.58,
        18.20,
        ANISIAN_MA,
    ),  # col:25129
    Site(
        "alpe-di-specie-patch-reefs",
        "Alpe di Specie, Dolomites, Italy",
        46.65,
        12.20,
        232.15,
    ),  # col:155179; the Carnian's middle
    Site(
        "dachstein-reef-margin",
        "Gosaukamm, Dachstein, Austria",
        47.53,
        13.51,
        216.5,
    ),  # col:145142; the Norian's middle
    Site(
        "rotelwand-reef",
        "Rötelwand, Gaissau, near Hallein, Austria",
        47.6973,
        13.2482,
        203.55,
    ),  # 47°41'50.2"N 13°14'53.6"E (Nützel 2023); the Rhaetian's middle
    Site(
        "le-perthus-patch-reef",
        "Le Perthus, Lodève, Hérault, France",
        43.7775,
        3.2550,
        196.2,
    ),  # 43°46.650'N 3°15.302'E read as decimal minutes; the Sinemurian's middle
    Site(
        "swabian-sponge-reefs",
        "Lochen, Swabian Alb, Germany",
        48.22,
        8.85,
        158.15,
    ),  # col:74044; the Oxfordian's middle
    Site(
        "sardinia-coral-reefs",
        "Urzulei Supramonte, eastern Sardinia, Italy",
        40.10,
        9.52,
        152.0,
    ),  # col:218103; the Kimmeridgian's middle
    Site("saiwan-rudist-biostromes", "Saiwan, Huqf, Oman", 20.65, 57.5167, 75.0),
    Site(
        "cardenas-coral-rudist-reefs",
        "Arroyo de la Atarjea, Cárdenas, San Luis Potosí, Mexico",
        22.02,
        -99.63,
        69.1,
    ),  # col:38870; the Maastrichtian's middle
    Site(
        "maiella-rudists-to-corals",
        "Vallone delle Tre Grotte, Pennapiedimonte, Maiella, Italy",
        42.1542,
        14.1862,
        63.83,
    ),  # VTG4 (Coletti 2025); the Danian's middle
    Site(
        "galala-patch-reef",
        "South Galala Mountains, Egypt",
        28.90,
        32.32,
        57.55,
    ),  # col:215920, approximate; the middle of SBZ3, 58.9-56.2 Ma
    Site(
        "murdjadjo-fringing-reef",
        "Djebel Murdjadjo, Oran, Algeria",
        35.70,
        -0.75,
        6.25,
    ),  # col:70786; the middle of the Messinian's 7.2-5.3 Ma
    Site(
        "aldabra-limestone",
        "Palm Beach, Polymnie, Aldabra, Seychelles",
        -9.3744,
        46.2678,
        0.127,
    ),  # site 15J (Braithwaite 2020); the middle of 136-118 ka
    Site(
        "huon-reef-terraces",
        "Huon Peninsula, Papua New Guinea",
        -6.25,
        147.68,
        0.122,
    ),  # col:34474; the Last Interglacial crest, 122 ka
    Site(
        "gbr-fossil-reefs",
        "Hydrographer's Passage, Great Barrier Reef, Australia",
        -19.69,
        149.68,
        0.0206,
    ),  # col:222382 (HYD-01C); the last glacial low stand, about 20.6 ka
    Site(
        "barbados-acropora-cores",
        "Oistins Bay, Barbados",
        13.06,
        -59.54,
        0.0118,
    ),  # OpenStreetMap, approximate; the middle of 14.6-9.0 ka
    Site("fourth-global-bleaching", "Great Barrier Reef, Australia", -16.35, 145.90, 0.0),
)


def fetch_reefs(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time and write the site's file."""
    then = positions_then(SITES, reconstruct_points)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed, CREDIT)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
