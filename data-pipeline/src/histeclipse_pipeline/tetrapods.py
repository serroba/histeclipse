"""Four-limbed animals: how fish came onto land, find by find, and where each lay (#1728).

Like the trees' (`trees.py`), the finds are a hand-kept list, each read in its paper's full text,
its words and sources kept on the site's side (``src/features/tetrapods/finds.ts``). Here only
where each was found and its age.

A place is the one its paper gives (Tiktaalik's and Qikiqtania's sites, the Ujazd quarry,
Wardie, Burnmouth's grid reference NT964606), or the Paleobiology Database collection it is
entered under (col:N), or, where that collection lies away from the place the paper names, the
place itself from OpenStreetMap (Stensiö Bjerg, Sederholm Bjerg, Zachełmie, Becco) or from a
geotagged Commons photograph of the site (the Lode quarry). Places are to a hundredth of a
degree or so; Zachełmie's is the village's, approximate.

An age is its paper's in millions of years where one is given; otherwise the middle of the range
it states, or of the stage it names on the ICS chart (v2026/06), or, where it says early, middle
or late in a stage, of that third of it. The finds of the Tweed basin, which their papers date
only by stage, take the CM palynozone's 348 to 347.6 Ma, which Smithson et al. 2012 give for
most of those sites.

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
    "Four-limbed animals' finds compiled for this site from the papers each find's card cites, "
    "placed where the paper, the Paleobiology Database or OpenStreetMap gives; places when they "
    "lived from the PALEOMAP model (Scotese) by the GPlates Web Service (EarthByte)"
)

#: Where the places then come from, by `reconstruct_points`.
SOURCE = "https://gws.gplates.org"

#: Burnmouth's Ross cliffs, grid reference NT964606 (Smithson et al. 2024), the square's centre.
BURNMOUTH = (55.84, -2.06)

#: Willie's Hole, Whiteadder Water, the tetrapod bed (col:194781).
WILLIES_HOLE = (55.79, -2.20)

#: Stensiö Bjerg, Gauss Halvø (OpenStreetMap; PBDB col:208696 lies ~80 km away).
STENSIO_BJERG = (73.44, -23.16)

#: The CM palynozone, "348 to 347.6 Ma" (Smithson et al. 2012): its middle.
CM_ZONE_MA = 347.8

SITES: tuple[Site, ...] = (
    Site("tungsenia", "Zhaotong, Yunnan, China", 27.40, 103.80, 409.0),  # col:196858
    Site("ujazd-trackway", "Ujazd, Holy Cross Mountains, Poland", 50.71, 21.32, 399.2),
    Site("zachelmie", "Zachełmie, Holy Cross Mountains, Poland", 50.97, 20.70, 390.0),  # OSM
    Site("panderichthys", "Lode, Latvia", 57.39, 25.40, 385.0),  # the site photo's geotag
    Site(
        "tinirau",
        "Red Hill I, Simpson Park Mountains, Nevada, United States",
        40.10,
        -116.40,
        383.3,
    ),
    Site("qikiqtania", "Bird Fiord, Ellesmere Island, Nunavut, Canada", 77.17, -86.19, 380.6),
    Site("tiktaalik", "Bird Fiord, Ellesmere Island, Nunavut, Canada", 77.17, -86.27, 380.6),
    Site("eusthenopteron", "Miguasha, Québec, Canada", 48.11, -66.40, 379.5),  # col:179176
    Site("parmastega", "Sosnogorsk, Komi Republic, Russia", 63.60, 53.95, 369.9),  # col:205829
    Site("ichthyostega", "Sederholm Bjerg, East Greenland", 73.52, -23.30, 362.5),  # OSM
    Site("acanthostega", "Stensiö Bjerg, East Greenland", *STENSIO_BJERG, 361.1),
    Site("brittagnathus", "Stensiö Bjerg, East Greenland", *STENSIO_BJERG, 361.1),
    Site("ventastega", "Pavāri, Kurzeme, Latvia", 56.70, 22.13, 361.1),  # col:176220
    Site("strud", "Strud, Gesves, Namur, Belgium", 50.45, 5.06, 361.1),  # col:131916
    Site("becco", "Becco, Theux, Liège, Belgium", 50.50, 5.79, 361.1),  # OSM
    Site("blue-beach", "Blue Beach, Hantsport, Nova Scotia, Canada", 45.11, -64.22, 352.8),
    Site("burnmouth-foot", "Burnmouth, Scottish Borders, Scotland", *BURNMOUTH, CM_ZONE_MA),
    Site("ossirarus", "Burnmouth, Scottish Borders, Scotland", *BURNMOUTH, CM_ZONE_MA),
    Site("aytonerpeton", "Burnmouth, Scottish Borders, Scotland", *BURNMOUTH, CM_ZONE_MA),
    Site("diploradus", "Burnmouth, Scottish Borders, Scotland", *BURNMOUTH, CM_ZONE_MA),
    Site("perittodus", "Willie's Hole, Chirnside, Scotland", *WILLIES_HOLE, CM_ZONE_MA),
    Site("koilops", "Willie's Hole, Chirnside, Scotland", *WILLIES_HOLE, CM_ZONE_MA),
    Site("rhizodus", "Wardie, Edinburgh, Scotland", 55.98, -3.21, 337.7),  # the paper's
    Site("termonerpeton", "East Kirkton, Bathgate, Scotland", 55.91, -3.62, 336.0),  # col:174420
    Site("crassigyrinus", "Gilmerton, Edinburgh, Scotland", 55.83, -3.13, 330.3),  # col:175821
    Site("acherontiscus", "Loanhead, Midlothian, Scotland", 55.88, -3.15, 329.2),  # col:174421
    Site("hylonomus", "Joggins, Nova Scotia, Canada", 45.70, -64.45, 317.6),  # col:28069
)


def fetch_tetrapods(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time and write the site's file."""
    then = positions_then(SITES, reconstruct_points)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed, CREDIT)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
