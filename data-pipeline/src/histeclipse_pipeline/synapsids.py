"""The road to mammals: the synapsids, find by find, and where each lay (#1759).

Like the four-limbed animals' (`tetrapods.py`), the finds are a hand-kept list, each read in its
paper's full text (or in a later paper or thesis that stands in for an unreadable first
description), its words and sources kept on the site's side (``src/features/synapsids/finds.ts``).
Here only where each was found and its age.

A place is the one its paper gives (the Lystrosaurus specimen BP/1/9332's GPS, Linha São Luiz's
coordinates), or the Paleobiology Database collection it is entered under (col:N), or, where
neither gives a point, the town its paper names, from OpenStreetMap (Dapingfang, Metangula).
Places are to a hundredth of a degree or so; some are a farm's, a quarry's or a town's, and the
cards say which. The Lystrosaurus embryo's farm has no published coordinates, so it takes those
of BP/1/9332, its paper's other small Lystrosaurus, in the same district; its card says so.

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
    "The road to mammals' finds compiled for this site from the papers each find's card cites, "
    "placed where the paper, the Paleobiology Database or OpenStreetMap gives; places when they "
    "lived from the PALEOMAP model (Scotese) by the GPlates Web Service (EarthByte)"
)

#: Where the places then come from, by `reconstruct_points`.
SOURCE = "https://gws.gplates.org"

#: Dominion Coal Co. strip mine No. 7, Florence, Nova Scotia (col:80111).
FLORENCE = (46.29, -60.27)

#: Richards Spur, Oklahoma (col:67862).
RICHARDS_SPUR = (34.78, -98.41)

#: Kotelnich, Vyatka River (col:28854, "estimated from map").
KOTELNICH = (58.15, 48.35)

#: BP/1/9332's GPS, S 30° 20' 12.8" E 25° 55' 41.5" (Benoit et al. 2026, p. 5).
NOOITGEDACHT = (-30.337, 25.928)

#: Linha São Luiz, 29°33'29" S, 53°26'55" W (Soares et al. 2011, p. 332).
LINHA_SAO_LUIZ = (-29.558, -53.449)

#: Pontalun Quarry, Glamorgan (col:46118).
PONTALUN = (51.48, -3.59)

#: The middle of the Kungurian (283.3 to 274.4 Ma), as the PBDB collections give it.
KUNGURIAN_MA = 278.85

#: The middle of the Artinskian (290.1 to 283.3 Ma), as the PBDB collections give it.
ARTINSKIAN_MA = 286.7

#: The middle of the Induan (251.902 to 250.8 Ma) on the ICS chart.
INDUAN_MA = 251.35

#: The middle of the Aptian (121.4 to 113.2 Ma) on the ICS chart and in the PBDB.
APTIAN_MA = 117.3

SITES: tuple[Site, ...] = (
    Site("archaeothyris-florensis", "Florence, Cape Breton, Nova Scotia, Canada", *FLORENCE, 311.0),
    Site(
        "echinerpeton-intermedium", "Florence, Cape Breton, Nova Scotia, Canada", *FLORENCE, 311.0
    ),
    Site(
        "melanedaphodon-hovaneci", "Linton, Ohio, United States", 40.57, -80.67, 308.6
    ),  # col:85292
    Site("eocasea-martini", "Hamilton Quarry, Kansas, United States", 37.99, -96.11, 301.3),
    Site("mesenosaurus-efremovi", "Richards Spur, Oklahoma, United States", *RICHARDS_SPUR, 289.0),
    Site("varanops-richards-spur", "Richards Spur, Oklahoma, United States", *RICHARDS_SPUR, 289.0),
    Site(
        "ophiacodon-fast-growth",
        "Rattlesnake Canyon, Archer County, Texas, United States",
        33.64,
        -98.90,
        ARTINSKIAN_MA,
    ),  # col:84716
    Site(
        "dimetrodon-teeth",
        "Briar Creek, Archer County, Texas, United States",
        33.62,
        -98.86,
        ARTINSKIAN_MA,
    ),  # col:13080
    Site("cotylorhynchus-romeri", "Navina, Oklahoma, United States", 35.80, -97.48, KUNGURIAN_MA),
    Site(
        "tetraceratops-insignis",
        "Coffee Creek, Baylor County, Texas, United States",
        33.77,
        -99.22,
        KUNGURIAN_MA,
    ),  # col:28256
    Site("anteosaurus-bp1-7074", "Buffelsvlei, Beaufort West, South Africa", -32.74, 21.51, 262.5),
    Site("viatkogorgon-kotelnich", "Kotelnich, Kirov Region, Russia", *KOTELNICH, 262.07),
    Site("nochnitsa-kpm310", "Kotelnich, Kirov Region, Russia", *KOTELNICH, 262.07),
    Site(
        "euchambersia-venom", "Vanwyksfontein, Norvalspont, South Africa", -30.63, 25.38, 257.0
    ),  # col:196819
    Site("rubidgina-rc55", "Wellwood, Graaff-Reinet, South Africa", -31.96, 24.57, 256.0),
    Site("inostrancevia-africana", "Metangula, Niassa, Mozambique", -12.70, 34.82, 253.02),  # OSM
    Site(
        "lystrosaurus-across-ptb", "Nooitgedacht 68, Free State, South Africa", *NOOITGEDACHT, 251.9
    ),
    Site(
        "lystrosaurus-embryo",
        "Xhariep District, Free State, South Africa",
        *NOOITGEDACHT,
        INDUAN_MA,
    ),
    Site(
        "thrinaxodon-burrow",
        "Admiralty Estates, Oliviershoek Pass, South Africa",
        -28.55,
        29.08,
        INDUAN_MA,
    ),  # col:34815
    Site(
        "lystrosaurus-antarctic-torpor",
        "Collinson Ridge, Shackleton Glacier, Antarctica",
        -85.22,
        -175.50,
        249.45,
    ),  # col:87414
    Site("brasilodon", "Linha São Luiz, Faxinal do Soturno, Brazil", *LINHA_SAO_LUIZ, 225.42),
    Site("riograndia", "Linha São Luiz, Faxinal do Soturno, Brazil", *LINHA_SAO_LUIZ, 225.42),
    Site("morganucodon", "Pontalun Quarry, Glamorgan, Wales", *PONTALUN, 200.0),
    Site("kuehneotherium", "Pontalun Quarry, Glamorgan, Wales", *PONTALUN, 200.0),
    Site("hadrocodium", "Lufeng, Yunnan, China", 25.15, 102.06, 195.0),  # col:137354
    Site("arboroharamiya", "Mutoudeng, Qinglong, Hebei, China", 40.48, 119.37, 160.2),  # col:91265
    Site("liaoconodon", "Lamadong, Jianchang, Liaoning, China", 40.65, 119.68, APTIAN_MA),
    Site("sinobaatar-pani", "Dapingfang, Chaoyang, Liaoning, China", 41.43, 120.16, APTIAN_MA),
    Site("teinolophos", "Flat Rocks, Inverloch, Victoria, Australia", -38.66, 145.68, APTIAN_MA),
)


def fetch_synapsids(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time and write the site's file."""
    then = positions_then(SITES, reconstruct_points)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed, CREDIT)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
