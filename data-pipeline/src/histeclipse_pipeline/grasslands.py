"""Grasses and grasslands: when and where grasses, then grasslands, spread, find by find.

The story of #1781.

Like the horses' (`horses.py`), the finds are a hand-kept list, each read in its paper's full text
(or in a later paper that stands in for an unreadable first description), its words and sources
kept on the site's side (``src/features/grasslands/finds.ts``). Here only where each was found and
its age.

A place is the one its paper prints (the John Day sections, the Yaodian Section, Site U1445, ODP
Site 1146, the Anatolian sections), a drilling site's position as PANGAEA lists it (DSDP Site 235,
ODP Site 763A), a point read off its paper's map (Cañadón Vaca), the Paleobiology Database
collection it is entered under (col:N), or Wikidata's point for the region its paper names where it
prints none: Kansas for the central Great Plains; those are approximate, and the cards say so.

An age is its paper's in millions of years where one is given; otherwise the middle of the range
it states, or the middle of the Paleobiology Database's range for the collection; each card says
which. The last find spans the last glaciation to today: 0.01 Ma.

Each place is carried back every 5 million years on PALEOMAP by the GPlates Web Service, as the
other stories' are. The four drilling sites lie on ocean floor that the model does not carry, so
each is carried with the coast its plant waxes wash from (`CARRIERS`): a point on that land, chosen
for this, is reconstructed, and the site keeps its offset from it.
"""

import datetime as dt
import json
from typing import TYPE_CHECKING

from histeclipse_pipeline.extinctions import positions_then
from histeclipse_pipeline.feathers import Site, finds_file
from histeclipse_pipeline.impacts import Position, reconstruct_points

if TYPE_CHECKING:
    from pathlib import Path

CREDIT = (
    "Grasses and grasslands: the finds compiled for this site from the papers each find's card "
    "cites, placed where the paper, PANGAEA, the Paleobiology Database or Wikidata gives; "
    "places when they lived from the PALEOMAP model (Scotese) by the GPlates Web Service "
    "(EarthByte)"
)

#: Where the places then come from, by `reconstruct_points`.
SOURCE = "https://gws.gplates.org"

SITES: tuple[Site, ...] = (
    Site(
        "mazongshan-equijubus-grass",
        "Mazongshan area, Gongpoquan Basin, Gansu, China",
        41.583332,
        97.583336,
        107.0,
    ),  # col:45413; the middle of the Albian, 113-101 Ma (Wu 2018)
    Site(
        "lameta-coprolite-grass",
        "Pisdura, Lameta Formation, Maharashtra, India",
        20.350834,
        79.051941,
        66.0,
    ),  # col:26370; the middle of 67-65 Ma (Prasad 2011)
    Site(
        "canadon-vaca-eocene-savanna",
        "Cañadón Vaca, Chubut, Argentina",
        -45.3,
        -68.116667,
        43.5,
    ),  # read off Bellosi & Krause 2014 Fig. 1; the middle of the member's ~45-42 Ma
    Site(
        "gran-barranca-phytoliths",
        "Gran Barranca, Lago Colhué Huapí, Chubut, Argentina",
        -45.674721,
        -68.709167,
        38.0,
    ),  # col:141368; ~38 Ma, the precocious hypsodonty the record tests (Strömberg 2013)
    Site(
        "tinguiririca-mesowear",
        "Near Termas del Flaco, Tinguiririca valley, Chile",
        -34.983334,
        -70.433334,
        31.75,
    ),  # col:38072; the middle of ~32-31.5 Ma (Wilson 2026)
    Site(
        "john-day-bunch-to-sod-grassland",
        "Badlands west of Longview Ranch, John Day Formation, Oregon, United States",
        44.663814,
        -119.66659,
        30.0,
    ),  # Retallack 2004 Fig. 3, printed "E"; "as old as" 30 Ma
    Site(
        "nebraska-phytoliths-bamboo-to-pooid",
        "Monroe Creek Canyon, Sioux County, Nebraska, United States",
        42.75,
        -103.93,
        23.5,
    ),  # Hermans 2026 Table S2, NE17 and NE19; one level of ~23-24 Ma
    Site(
        "patagonia-coastal-pollen",
        "Cerro Antena, near Comodoro Rivadavia, Chubut, Argentina",
        -45.851944,
        -67.503059,
        21.0,
    ),  # col:241015, a name match only; the middle of the older cluster, 26-16 Ma
    Site(
        "moroto-early-miocene-c4",
        "Moroto, Karamoja, Uganda",
        2.533333,
        34.75,
        19.0,
    ),  # col:21722 "Moroto II"; the middle of ~21-17 Ma for the site set (Peppe 2023)
    Site(
        "junggar-halamagai-open-c3",
        "Halamagai, northern Junggar Basin, Xinjiang, China",
        46.966667,
        87.466667,
        16.2,
    ),  # col:42246; 16.2 Ma (Li 2025)
    Site(
        "tugen-hills-mosaic",
        "Muruyur beds, Tugen Hills, Baringo, Kenya",
        0.8417,
        35.8167,
        15.3,
    ),  # col:22303; the oldest samples, 15.3-15.2 Ma (Kingston 1994)
    Site(
        "somali-basin-plant-waxes",
        "DSDP Site 235, Somali Basin, Indian Ocean",
        3.2343,
        52.694,
        10.0,
    ),  # PANGAEA; the onset at ~10 Ma (Uno 2016)
    Site(
        "tianshui-yaodian-pollen",
        "Yaodian Section, Tianshui Basin, Gansu, China",
        34.633333,
        105.916667,
        7.4,
    ),  # 105°55'E, 34°38'N (Liu 2016); the step at ~7.4 Ma
    Site(
        "potwar-siwalik-fire-and-waxes",
        "Potwar Plateau, Punjab, Pakistan",
        33.633331,
        72.51667,
        7.25,
    ),  # col:13474, the Dhok Pathan type area; the middle of 8-6.5 Ma (Karp 2018)
    Site(
        "pikermi-c4-phytoliths",
        "Pikermi, Attica, Greece",
        38.0,
        23.951668,
        7.24,
    ),  # col:202631 "Pikermi Valley-3"; the middle of 7.37-7.11 Ma (Böhme 2017)
    Site(
        "central-anatolia-c4-floodplains",
        "Orta Tepe S, Cappadocia, Türkiye",
        38.47325,
        34.95856,
        7.05,
    ),  # Meijers 2026 Table 1; 7.05 ± 0.15 Ma
    Site(
        "ellis-county-berriochloa-anthoecia",
        "Ellis County, Kansas, United States",
        39.016666,
        -99.51667,
        7.05,
    ),  # col:79633 "Joseph R Thomasson Site 9a"; the middle of its Hemphillian, 9.4-4.7 Ma
    Site(
        "optima-horses-eat-c4",
        "Optima, near Guymon, Oklahoma, United States",
        36.700001,
        -101.400002,
        6.6,
    ),  # col:18304; 6.6 Ma (Frederickson 2022)
    Site(
        "awash-turkana-woody-cover",
        "Aramis, Middle Awash, Afar, Ethiopia",
        10.5167,
        40.466702,
        5.05,
    ),  # col:230941; the middle of ~5.7-4.4 Ma in the Middle Awash (Cerling 2011)
    Site(
        "meade-basin-c4-soils-and-waxes",
        "Meade Basin, Meade County, Kansas, United States",
        37.200001,
        -100.300003,
        4.32,
    ),  # col:19932 "Keefe Canyon", a shared rounded point; Keefe Quarry 4.32 Ma (Fox 2015)
    Site(
        "bay-of-bengal-u1445-indian-peninsula",
        "IODP Site U1445, Bay of Bengal, off the Mahanadi River",
        17.745333,
        84.7875,
        3.5,
    ),  # 17°44.72'N, 84°47.25'E (Dunlea 2020); the second step's start, ~3.5 Ma
    Site(
        "odp-763-northwest-australia",
        "ODP Site 763A, Exmouth Plateau, off northwest Australia",
        -20.587,
        112.2083,
        3.5,
    ),  # PANGAEA; the step at ~3.5 Ma (Gallagher 2024)
    Site(
        "chinchilla-marsupial-enamel",
        "Chinchilla Rifle Range, Queensland, Australia",
        -26.75,
        150.633331,
        3.4,
    ),  # col:13318; approximately 3.4 Ma (Montanari 2013)
    Site(
        "south-china-sea-1146-c4-late",
        "ODP Site 1146, northern South China Sea",
        19.456667,
        116.273333,
        1.0,
    ),  # 19°27.4'N, 116°16.4'E (Zhou 2017); the rise from ~1 Ma
    Site(
        "bison-mammoth-c4-since-lgm",
        "The central Great Plains, Kansas, United States",
        38.5,
        -98.0,
        0.01,
    ),  # Wikidata's Kansas (Q1558), a point for the region; the last glaciation to today
)


#: For each drilling site, a point on the coast it lies off, its plant waxes' land (latitude,
#: longitude): the Somali coast at Mogadishu, the Mahanadi's mouth at Paradip, North West Cape by
#: Exmouth, and Hong Kong on the South China coast. Chosen for this; only their plates matter.
CARRIERS: dict[str, tuple[float, float]] = {
    "somali-basin-plant-waxes": (2.04, 45.34),
    "bay-of-bengal-u1445-indian-peninsula": (20.26, 86.67),
    "odp-763-northwest-australia": (-21.93, 114.13),
    "south-china-sea-1146-c4-late": (22.3, 114.17),
}


def carried(site: Site, carrier: list[Position]) -> list[Position]:
    """Give a drilling site's places then: its own today, then its carrier's moves added to it."""
    first = carrier[0]
    if first is None:
        return [None for _ in carrier]
    return [
        None
        if step is None
        else (site.latitude + step[0] - first[0], site.longitude + step[1] - first[1])
        for step in carrier
    ]


def carriers(sites: tuple[Site, ...]) -> tuple[Site, ...]:
    """Swap each drilling site for its carrier on land, for the reconstruction."""
    return tuple(
        site if site.id not in CARRIERS else Site(site.id, site.name, *CARRIERS[site.id], site.ma)
        for site in sites
    )


def fetch_grasslands(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time and write the site's file."""
    moved = positions_then(carriers(SITES), reconstruct_points)
    then = {
        site.id: carried(site, moved[site.id]) if site.id in CARRIERS else moved[site.id]
        for site in SITES
    }
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed, CREDIT)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
