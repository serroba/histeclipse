"""Horses, not a straight line: the horse family from the PETM to today, find by find.

The story of #1772.

Like the dinosaurs' (`dinosaurs.py`), the finds are a hand-kept list, each read in its paper's
full text (or in a later paper that stands in for an unreadable first description), its words and
sources kept on the site's side (``src/features/horses/finds.ts``). Here only where each was found
and its age.

A place is the one its paper prints (the WT section's base in the McCullough Peaks, Ashfall's,
Stevens Village's), the Paleobiology Database collection it is entered under (col:N), or
OpenStreetMap's for the place its paper names where it prints none (Rancho Mission Viejo, Linxia,
Wharton County, the Klondike goldfields by Hunker Creek, the village of Botai, Volgograd for the
lower Volga-Don, American Falls Reservoir); those are approximate, and the cards say so.

An age is its paper's in millions of years where one is given; otherwise the middle of the range
it states, or the middle of the Paleobiology Database's range for the collection; each card says
which. The last finds are thousands of years old, written in millions: Botai, about 3500 BCE, is
0.0055 Ma.

Each place is carried back every 5 million years on PALEOMAP by the GPlates Web Service, as the
other stories' are.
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
    "Horses, not a straight line: the finds compiled for this site from the papers each find's "
    "card cites, placed where the paper, the Paleobiology Database or OpenStreetMap gives; places "
    "when they lived from the PALEOMAP model (Scotese) by the GPlates Web Service (EarthByte)"
)

#: Where the places then come from, by `reconstruct_points`.
SOURCE = "https://gws.gplates.org"

#: Messel's maar lake, 48.06 to at least 47.22 Ma (Smith et al. 2024): the middle.
MESSEL_MA = 47.64

#: Ashfall's zircon age, 11.86 ± 0.13 Ma (Smith et al. 2018), a maximum depositional age.
ASHFALL_MA = 11.86

SITES: tuple[Site, ...] = (
    Site(
        "sifrhippus-sandrae-petm",
        "Sand Creek Divide, Bighorn Basin, Wyoming, United States",
        44.156109,
        -107.870003,
        56.0,
    ),  # col:154251 "WW-71"; the PETM, about 56 Ma (D'Ambrosia 2017)
    Site(
        "arenahippus-etm2-dwarfing",
        "McCullough Peaks, Bighorn Basin, Wyoming, United States",
        44.5297712,
        -108.6757226,
        53.7,
    ),  # the WT section's base (D'Ambrosia 2017, p. 6); ETM2, about 53.7 Ma
    Site(
        "hyracotherium-leporinum",
        "Mutigny quarry, Marne, France",
        49.05,
        4.0,
        52.04,
    ),  # col:35533; the middle of the database's Ypresian, 56-48.07 Ma
    Site(
        "eurohippus-messel-fetus",
        "Grube Messel, near Darmstadt, Germany",
        49.9333,
        8.7333,
        MESSEL_MA,
    ),  # col:22701
    Site(
        "propalaeotherium-hassiacum-messel",
        "Grube Messel, near Darmstadt, Germany",
        49.9333,
        8.7333,
        MESSEL_MA,
    ),  # col:22701
    Site(
        "epihippus-rancho-mission-viejo",
        "Rancho Mission Viejo, Orange County, California, United States",
        33.5178,
        -117.578,
        47.0,
    ),  # OpenStreetMap, approximate; the Bridgerian-Uintan transition, about 47 Ma
    Site(
        "propalaeotherium-sudrei-aumelas",
        "Aumelas, Hérault, France",
        43.616669,
        3.616667,
        43.4,
    ),  # col:31717; the older view's 43.4 Ma, argued older (Remy 2019)
    Site(
        "miohippus-annectens-turtle-cove",
        "Turtle Cove Member, John Day Formation, Grant County, Oregon, United States",
        44.6,
        -119.617,
        28.35,
    ),  # col:17349 "John Day Unit A"; the middle of 30.8-25.9 Ma (Famoso 2017)
    Site(
        "parahippus-leonensis-thomas-farm",
        "Thomas Farm, Gilchrist County, Florida, United States",
        29.700001,
        -82.599998,
        18.5,
    ),  # col:18597; the middle of 19-18 Ma (Hulbert & MacFadden 1991)
    Site(
        "merychippus-primus-sheep-creek",
        "Greenside Quarry, Sioux County, Nebraska, United States",
        42.400002,
        -103.800003,
        17.0,
    ),  # col:17920; the middle of 17.5-16.5 Ma (Hulbert & MacFadden 1991)
    Site(
        "anchitherium-carpetana",
        "Carpetana, Madrid, Spain",
        40.392704,
        -3.740994,
        13.8,
    ),  # col:235631; ca. 13.8 Ma (Calderón 2026)
    Site(
        "ashfall-fossil-beds",
        "Ashfall Fossil Beds, Antelope County, Nebraska, United States",
        42.42,
        -98.156,
        ASHFALL_MA,
    ),  # Smith 2018, p. 6
    Site(
        "pliohippus-pernix-ashfall",
        "Ashfall Fossil Beds, Antelope County, Nebraska, United States",
        42.42,
        -98.156,
        ASHFALL_MA,
    ),  # Smith 2018, p. 6
    Site(
        "hippotherium-weihoense-linxia",
        "Linxia, Gansu, China",
        35.578,
        103.1871,
        11.5,
    ),  # OpenStreetMap, approximate; the Guonigou Fauna's lower boundary, 11.5 Ma (Sun 2022)
    Site(
        "hippotherium-primigenium-howenegg",
        "Höwenegg, Hegau, Germany",
        47.919998,
        8.73,
        10.3,
    ),  # col:22681; ca. 10.3 Ma (Swisher 1996, via Wolf 2012)
    Site(
        "dinohippus-mexicanus-rancho-el-ocote",
        "Rancho El Ocote, Guanajuato, Mexico",
        21.083332,
        -100.666664,
        4.8,
    ),  # col:18737; the Rhino layer's 4.8 ± 0.2 Ma (Carranza 2019)
    Site(
        "laetoli-hipparion-trackway",
        "Laetoli, Tanzania",
        -3.0125,
        35.202801,
        3.66,
    ),  # col:21800, a point at Laetoli only; trackway B, about 3.66 Ma (Vincelette 2023)
    Site(
        "equus-simplicidens-hagerman",
        "Hagerman Horse Quarry, Twin Falls County, Idaho, United States",
        42.818733,
        -114.943474,
        3.25,
    ),  # col:19808; about 3.2-3.3 Ma (Bernor 2019)
    Site(
        "equus-datum-montopoli",
        "Montopoli, Lower Valdarno, Tuscany, Italy",
        43.666668,
        10.75,
        2.6,
    ),  # col:44089; ca. 2.6 Ma (Bernor 2019)
    Site(
        "haringtonhippus-stilt-legged",
        "Wharton County, Texas, United States",
        29.2455,
        -96.2291,
        0.4525,
    ),  # OpenStreetMap, approximate; the middle of the holotype's ~125-780 ka (Heintzman 2017)
    Site(
        "klondike-sedadna",
        "Klondike goldfields, by Hunker Creek, Yukon, Canada",
        64.0347,
        -139.2085,
        0.0092,
    ),  # OpenStreetMap, approximate; ~9,200 cal BP (Murchie 2021)
    Site(
        "stevens-village-sedadna",
        "Near Stevens Village, Yukon Flats, Alaska, United States",
        65.9833,
        -148.95,
        0.00905,
    ),  # 65° 59'N, 148° 57'W (Haile 2009); the middle of ~10,500-7,600 years BP
    Site(
        "botai-przewalski-horses",
        "Botai, North Kazakhstan, Kazakhstan",
        53.3042,
        67.6472,
        0.0055,
    ),  # OpenStreetMap's village, approximate; ~3500 BCE (Gaunitz 2018)
    Site(
        "dom2-lower-volga-don",
        "Lower Volga-Don, near Volgograd, Russia",
        48.7082,
        44.5153,
        0.0042,
    ),  # OpenStreetMap's Volgograd, a point for the region; about 2200 BCE (Librado 2024)
    Site(
        "plains-horses-17th-century",
        "American Falls Reservoir, Idaho, United States",
        42.9198,
        -112.7417,
        0.0004,
    ),  # OpenStreetMap, approximate; the first half of the 17th century CE (Taylor 2023)
)


def fetch_horses(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time and write the site's file."""
    then = positions_then(SITES, reconstruct_points)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed, CREDIT)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
