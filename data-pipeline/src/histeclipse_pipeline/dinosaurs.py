"""The dinosaurs: from their first kin to the impact, find by find, and where each lay.

The story of #1767.

Like Flight's (`flight.py`), the finds are a hand-kept list, each read in its paper's full text
(or in a later paper that stands in for an unreadable first description), its words and sources
kept on the site's side (``src/features/dinosaurs/finds.ts``). Here only where each was found and
its age.

A place is the one its paper prints (the Buriol and Marchezan sites', Saturnalia's, the
Eodromaeus type locality's, the Courtedoux tracksite's, and Borealopelta's, converted from the
paper's UTM), the Paleobiology Database collection it is entered under (col:N), or
OpenStreetMap's for the county its paper names (Carter County, Montana); places are to a hundredth
of a degree or so, and the cards say which. The Senckenberg Psittacosaurus keeps the place and age
the Feathered animals story gives it (`feathers.py`), under the same id.

An age is its paper's in millions of years where one is given; otherwise the middle of the range
it states, or of the stage it names on the ICS chart (v2026/06), or the middle of the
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
    "The dinosaurs: the finds compiled for this site from the papers each find's card cites, "
    "placed where the paper, the Paleobiology Database or OpenStreetMap gives; places when they "
    "lived from the PALEOMAP model (Scotese) by the GPlates Web Service (EarthByte)"
)

#: Where the places then come from, by `reconstruct_points`.
SOURCE = "https://gws.gplates.org"

#: The middle of the Anisian on the ICS chart, 247.0 to 241.464 Ma: the Manda Beds' finds.
ANISIAN_MA = 244.23

#: The middle of the Scaphonyx-Exaeretodon-Herrerasaurus biozone, 231.5 to 229 Ma (Martinez 2011).
ISCHIGUALASTO_BIOZONE_MA = 230.25

#: The middle of the Paleobiology Database's Norian, 227.3 to 205.7 Ma.
NORIAN_MA = 216.5

#: The middle of the Upper Elliot Formation's 202 to 197 Ma (Sereno 2012, p. 11).
UPPER_ELLIOT_MA = 199.5

#: The middle of the Paleobiology Database's Campanian ranges, 83.6 to 72.2 Ma.
CAMPANIAN_MA = 77.9

#: The middle of the Maastrichtian, 72.2 to 66.0 Ma, on the ICS chart and in the database.
MAASTRICHTIAN_MA = 69.1

#: The Cretaceous-Paleogene boundary on the ICS chart, Ma.
K_PG_MA = 66.0

#: Cancha de Bochas, northeast edge (col:24877): Eoraptor's, and a Herrerasaurus collection's.
CANCHA_DE_BOCHAS = (-31.10, -68.90)

#: Carter County, Montana: OpenStreetMap's point for the county (relation 1739799).
CARTER_COUNTY = (45.48, -104.56)

#: Tanis, Bowman County, North Dakota (col:227364).
TANIS = (46.19, -103.40)

SITES: tuple[Site, ...] = (
    Site(
        "prorotodactylus-tracks",
        "Stryczowice, Holy Cross Mountains, Poland",
        50.87,
        21.32,
        250.0,
    ),  # col:175800
    Site(
        "teleocrater", "Manda Beds, Ruhuhu Basin, Tanzania", -10.36, 34.91, ANISIAN_MA
    ),  # col:185533
    Site(
        "asilisaurus", "Litumba Ndyosi, Manda Beds, Tanzania", -10.30, 35.13, ANISIAN_MA
    ),  # col:94651
    Site(
        "nyasasaurus", "Parrington's locality B36, Manda Beds, Tanzania", -10.28, 35.23, ANISIAN_MA
    ),  # col:136890
    Site(
        "carnian-pluvial-tracks", "Monte Pelmetto, Dolomites, Italy", 46.42, 12.11, 234.0
    ),  # col:68833
    Site(
        "gnathovorax",
        "Marchezan site, São João do Polêsine, Brazil",
        -29.63,
        -53.45,
        233.23,
    ),
    Site("saturnalia", "Cerro da Alemoa, Santa Maria, Brazil", -29.67, -53.75, 233.0),
    Site(
        "silesaurus-coprolite", "Krasiejów, Upper Silesia, Poland", 50.67, 18.25, 230.45
    ),  # col:61449
    Site(
        "ischigualasto-fauna",
        "Ischigualasto Provincial Park, San Juan, Argentina",
        -30.07,
        -67.94,
        ISCHIGUALASTO_BIOZONE_MA,
    ),
    Site(
        "eoraptor",
        "Cancha de Bochas, Ischigualasto, Argentina",
        *CANCHA_DE_BOCHAS,
        ISCHIGUALASTO_BIOZONE_MA,
    ),
    Site(
        "herrerasaurus",
        "Cancha de Bochas, Ischigualasto, Argentina",
        *CANCHA_DE_BOCHAS,
        ISCHIGUALASTO_BIOZONE_MA,
    ),
    Site("eodromaeus", "Valle de la Luna, Ischigualasto, Argentina", -30.07, -67.94, 230.0),
    Site("buriolestes", "Buriol ravine, São João do Polêsine, Brazil", -29.66, -53.44, 230.0),
    Site(
        "pisanosaurus", "Ischigualasto Formation, La Rioja, Argentina", -30.0, -68.0, 228.0
    ),  # col:26452
    Site(
        "plateosaurus-trossingen", "Obere Mühle, Trossingen, Germany", 48.07, 8.65, NORIAN_MA
    ),  # col:22683
    Site(
        "lessemsaurus-ingentia",
        "Balde de Leyes, San Juan, Argentina",
        -31.60,
        -67.40,
        NORIAN_MA,
    ),  # col:176414
    Site(
        "coelophysis-ghost-ranch", "Ghost Ranch, New Mexico, United States", 36.33, -106.47, 210.0
    ),  # col:48422
    Site(
        "heterodontosaurus", "Voyizane, Eastern Cape, South Africa", -30.57, 27.43, UPPER_ELLIOT_MA
    ),  # col:85486
    Site(
        "lesothosaurus", "Likhoele Mountain, Mafeteng, Lesotho", -29.85, 27.25, UPPER_ELLIOT_MA
    ),  # col:28570
    Site(
        "dilophosaurus-kayenta",
        "Moenave, Navajo Nation, Arizona, United States",
        36.15,
        -110.32,
        191.85,
    ),  # col:13409
    Site(
        "courtedoux-sauropod-trackways",
        "Courtedoux-Tchâfouè, Jura, Switzerland",
        47.40,
        7.02,
        150.7,
    ),
    Site(
        "brachiosaurus-altithorax",
        "Riggs Quarry 13, Fruita, Colorado, United States",
        39.07,
        -108.65,
        150.55,
    ),  # col:56683
    # As the Feathered animals story places the same specimen (`feathers.py`).
    Site("psittacosaurus", "western Liaoning, China", 41.80, 120.73, 122.7),  # col:25835
    Site("borealopelta", "Suncor Millennium Mine, Alberta, Canada", 56.98, -111.36, 113.2),
    Site("patagotitan", "La Flecha ranch, Chubut, Argentina", -43.84, -68.58, 101.62),  # col:187736
    Site("spinosaurus-kem-kem", "Zrigat, near Erfoud, Morocco", 31.62, -4.27, 97.0),  # col:205828
    Site(
        "auca-mahuevo", "Auca Mahuevo, Neuquén, Argentina", -37.88, -68.52, CAMPANIAN_MA
    ),  # col:22637
    Site(
        "maiasaura-nestlings",
        "Willow Creek Anticline, Montana, United States",
        47.77,
        -112.29,
        CAMPANIAN_MA,
    ),  # col:26775
    Site(
        "dreadnoughtus", "Cerro Fortaleza, Santa Cruz, Argentina", -49.88, -71.98, 75.0
    ),  # col:161337
    Site(
        "triceratops-hell-creek",
        "Trumbo Ranch, Garfield County, Montana, United States",
        47.54,
        -107.02,
        MAASTRICHTIAN_MA,
    ),  # col:173842
    Site(
        "tyrannosaurus-hell-creek-juveniles",
        "Carter County, Montana, United States",
        *CARTER_COUNTY,
        MAASTRICHTIAN_MA,
    ),
    Site(
        "carnotaurus-skin",
        "Estancia Pocho Sastre, Chubut, Argentina",
        -43.0,
        -67.55,
        MAASTRICHTIAN_MA,
    ),  # col:25534
    Site(
        "edmontosaurus-dakota-mummy",
        "Slope County, North Dakota, United States",
        46.29,
        -103.95,
        K_PG_MA,
    ),  # col:84455
    Site(
        "hell-creek-last-horn",
        "southeastern Montana, United States",
        *CARTER_COUNTY,
        K_PG_MA,
    ),
    Site("tanis-spring", "Tanis, North Dakota, United States", *TANIS, K_PG_MA),
    Site("tanis-event-deposit", "Tanis, North Dakota, United States", *TANIS, 65.76),
)


def fetch_dinosaurs(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time and write the site's file."""
    then = positions_then(SITES, reconstruct_points)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed, CREDIT)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
