"""Back to the water: four-limbed animals that returned to the sea, and where each lay (#1753).

Like the four-limbed animals' (`tetrapods.py`), the finds are a hand-kept list, each read in its
paper's full text (or in a later paper that stands in for an unreadable first description), its
words and sources kept on the site's side (``src/features/seaReturns/finds.ts``). Here only where
each was found and its age.

A place is the one its paper gives (Flowerdalen, Cape Zhitkov, Doniford Bay's foreshore, the
whales of Kachchh, Kunvit, Playa Media Luna, Wadi Al Hitan, Seymour Island, Murdock Creek, Big
Creek and the Haughton crater), or the Paleobiology Database collection it is entered under
(col:N), or, for Fucaia, whose paper keeps its place with the museum, the point midway between
Shipwreck Point and Neah Bay, the two places its paper names, from OpenStreetMap. Marmierfjellet's
foetal centra take Flowerdalen's point, on the same mountain, since their paper gives none.
Places are to a hundredth of a degree or so; some PBDB points are a village's or a county's, and
the cards say so.

An age is its paper's in millions of years where one is given; otherwise the middle of the range
it states, or of the stage it names on the ICS chart (v2026/06), or, where it says early, middle
or late in a stage, of that third of it, or the middle of the Paleobiology Database's range for
the collection, where the paper gives no age; each card says which.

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
    "Back to the water's finds compiled for this site from the papers each find's card cites, "
    "placed where the paper, the Paleobiology Database or OpenStreetMap gives; places when they "
    "lived from the PALEOMAP model (Scotese) by the GPlates Web Service (EarthByte)"
)

#: Where the places then come from, by `reconstruct_points`.
SOURCE = "https://gws.gplates.org"

#: South Majiashan quarry, Chaohu (col:155584), Cartorhynchus's and Sclerocormus's.
MAJIASHAN_SOUTH = (31.62, 117.82)

#: Flowerdalen, Marmierfjellet, as Kear et al. 2026 give it (p. 680), in decimal degrees.
FLOWERDALEN = (78.3246, 16.5436)

#: Dawazi, Luoping (col:189035 and col:97946, the same point).
DAWAZI = (24.78, 104.33)

#: Holzmaden, the village (col:91595, col:132865), Stenopterygius MH 432's and plesiosaur MH 7's.
HOLZMADEN = (48.633, 9.518)

#: Playa Media Luna, Pisco Basin, Peru: each find's own coordinates, 220 m apart.
PEREGOCETUS = (-14.6041, -75.9135)
MYSTACODON = (-14.6020, -75.9133)

SITES: tuple[Site, ...] = (
    Site("flowerdalen", "Flowerdalen, Marmierfjellet, Spitsbergen", *FLOWERDALEN, 249.9),
    Site("marmierfjellet", "Marmierfjellet, Spitsbergen", *FLOWERDALEN, 249.0),
    Site("cape-zhitkov", "Cape Zhitkov, Russky Island, Russia", 43.0227, 131.9344, 248.9),
    Site("cartorhynchus", "Majiashan, Chaohu, Anhui, China", *MAJIASHAN_SOUTH, 248.5),
    Site("hupehsuchus", "Yuan'an County, Hubei, China", 31.16, 111.57, 248.2),  # col:195201
    Site("lariosaurus", "Yingzishan, Yuan'an County, Hubei, China", 31.05, 111.63, 248.2),
    Site("chaohusaurus", "Majiashan, Chaohu, Anhui, China", 31.62, 117.82, 248.0),  # col:188665
    Site("sclerocormus", "Majiashan, Chaohu, Anhui, China", *MAJIASHAN_SOUTH, 248.0),
    Site("cymbospondylus", "Favret Canyon, Nevada, United States", 40.06, -117.56, 246.0),
    Site("dinocephalosaurus", "Dawazi, Luoping, Yunnan, China", *DAWAZI, 244.5),
    Site("mixosaurus", "Panzhou, Guizhou, China", 25.70, 104.47, 244.2),  # col:88049
    Site("atopodentatus", "Dawazi, Luoping, Yunnan, China", *DAWAZI, 244.2),
    Site("odontochelys", "Guanling, Guizhou, China", 25.90, 105.42, 235.4),  # col:85166
    Site("shonisaurus", "West Union Canyon, Nevada, United States", 38.88, -117.59, 228.9),
    Site("ichthyosaurus-doniford", "Doniford Bay, Somerset, England", 51.182, -3.314, 201.1),
    Site("stenopterygius", "Holzmaden, Baden-Württemberg, Germany", *HOLZMADEN, 183.6),
    Site("plesiosaur-mh7", "Holzmaden, Baden-Württemberg, Germany", *HOLZMADEN, 183.0),
    Site("metriorhynchid", "Painten, Bavaria, Germany", 49.008, 11.826, 150.1),  # col:130048
    Site("dallasaurus", "Cedar Hill, Texas, United States", 32.589, -96.956, 92.0),  # col:80888
    Site("platecarpus", "Logan County, Kansas, United States", 38.769, -100.928, 84.7),
    Site("parahesperornis", "Graham County, Kansas, United States", 39.35, -99.883, 84.5),
    Site("elasmosaurus", "McAllaster Butte, Kansas, United States", 39.013, -101.374, 81.7),
    Site("polycotylus", "Logan County, Kansas, United States", 38.883, -101.2, 77.9),
    Site("leviathanochelys", "Cal Torrades, Coll de Nargó, Catalonia, Spain", 42.145, 1.186, 77.9),
    Site("archelon", "Cheyenne River, South Dakota, United States", 43.16, -103.615, 74.8),
    Site("prognathodon", "Harrana, Jordan", 31.56, 36.51, 69.1),  # col:170239, a map estimate
    Site("kumimanu", "Hampden Beach, Otago, New Zealand", -45.317, 170.817, 57.5),  # col:190583
    Site("pakicetus", "Kala Chitta Hills, Punjab, Pakistan", 33.633, 72.189, 50.0),  # col:45586
    Site("ambulocetus", "Kala Chitta Hills, Punjab, Pakistan", 33.658, 72.2, 49.0),  # col:45527
    Site("pezosiren", "Seven Rivers, St. James, Jamaica", 18.333, -77.917, 48.0),  # col:5241
    Site("rodhocetus", "Kunvit, Balochistan, Pakistan", 30.089, 69.794, 47.5),  # col:28981
    Site("maiacetus", "Kunvit, Balochistan, Pakistan", 30.0963, 69.7908, 47.5),
    Site("indohyus", "Sindkhatuti, Jammu and Kashmir, India", 33.242, 74.374, 47.0),  # col:77524
    Site("kutchicetus", "Godhatad, Kachchh, Gujarat, India", 23.65, 68.658, 44.6),
    Site("peregocetus", "Playa Media Luna, Pisco Basin, Peru", *PEREGOCETUS, 42.6),
    Site("aegicetus", "Wadi Al Hitan, Fayum, Egypt", 29.3177, 30.16994, 38.0),
    Site("basilosaurus", "Wadi Al Hitan, Fayum, Egypt", 29.3603, 30.15621, 37.5),
    Site("dorudon", "Wadi Al Hitan, Fayum, Egypt", 29.282, 30.042, 36.5),  # col:13102
    Site("mystacodon", "Playa Media Luna, Pisco Basin, Peru", *MYSTACODON, 36.4),
    Site("llanocetus", "Seymour Island, Antarctica", -64.2475, -56.6254, 34.2),
    Site(
        "fucaia",
        "Between Shipwreck Point and Neah Bay, Washington, United States",
        48.34,
        -124.53,
        32.1,
    ),
    Site("olympicetus", "Murdock Creek, Washington, United States", 48.1575, -123.8714, 28.5),
    Site("puijila", "Haughton crater, Devon Island, Nunavut, Canada", 75.367, -89.667, 23.4),
    Site("enaliarctos", "Big Creek, Lincoln County, Oregon, United States", 44.655, -124.078, 21.5),
    Site("desmostylus", "Utanobori, Hokkaido, Japan", 44.718, 142.609, 12.7),  # col:72262
    Site("thalassocnus", "Sud Sacaco, Arequipa, Peru", -15.551, -74.799, 7.0),  # col:46084
)


def fetch_sea_returns(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time and write the site's file."""
    then = positions_then(SITES, reconstruct_points)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed, CREDIT)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
