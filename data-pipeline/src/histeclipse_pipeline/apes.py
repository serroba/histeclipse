"""Our ape ancestors before Homo: how they walked, find by find, about 7 to 2.5 Ma.

The story of #1786.

Like the grasslands' (`grasslands.py`), the finds are a hand-kept list, each read in its paper's
full text (or in a later paper that stands in for an unreadable first description), its words and
sources kept on the site's side (``src/features/apes/finds.ts``). Here only where each was found and
its age.

A place is the one [Smith & Reynolds 2026](doi:10.5334/joad.239) audit from its papers (Kapsomin, Aramis ARA-VP-6), the one
its field leader gives inside the range its describers published (TM 266, Beauvilain 2008, as
Macchiarelli et al. 2020 cite it), a point converted from its paper's UTM grid (the Burtele foot),
the Paleobiology Database collection it is entered under (col:N), or, for the Taung child, the
point of the World Heritage component for its site, which agrees with Kuhn et al. 2016's map; the
Paleobiology Database's Taung point is 294 km off and is not used. Sterkfontein's three finds share
the Member 4 collection's point and Laetoli's three that of Locality 8; those are approximate, and
the cards say so.

An age is its paper's in millions of years where one is given; where two dating camps disagree
(Sterkfontein, Taung), the radiometric one, each card giving the other. Danuvius, an ape outside
the hominins, is the oldest, about 12 Ma; *Australopithecus sediba*, about 1.98 Ma, closes the story
past its end.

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
    "Our ape ancestors before Homo: the finds compiled for this site from the papers each find's "
    "card cites, placed where an audited dataset of hominin localities, the papers, the "
    "Paleobiology Database or the "
    "World Heritage list give; places when they lived from the PALEOMAP model (Scotese) by the "
    "GPlates Web Service (EarthByte)"
)

#: Where the places then come from, by `reconstruct_points`.
SOURCE = "https://gws.gplates.org"

#: The Paleobiology Database's point for Sterkfontein Member 4 (col:21791), which holds the
#: Silberberg Grotto, and for Laetoli Locality 8 (col:21800).
STERKFONTEIN = (-26.0167, 27.7333)
LAETOLI = (-3.0125, 35.2028)

SITES: tuple[Site, ...] = (
    Site(
        "danuvius-hammerschmiede",
        "Hammerschmiede clay pit, Allgäu, Bavaria, Germany",
        47.923,
        10.588,
        12.0,
    ),  # col:34256, "stated in text"; "12 Ma Danuvius" (Williams 2026)
    Site(
        "toumai-tm266",
        "Toros-Menalla, locality TM 266, Djurab desert, Chad",
        16.2533,
        17.4914,
        7.0,
    ),  # 16°15'12"N 17°29'29"E (Beauvilain; Macchiarelli 2020); "circa 7 Ma" (Daver 2022)
    Site(
        "tm266-femur-ulnae",
        "Toros-Menalla, locality TM 266, Djurab desert, Chad",
        16.2533,
        17.4914,
        7.0,
    ),  # the same locality
    Site(
        "orrorin-bar-1002",
        "Kapsomin, Lukeino Formation, Tugen Hills, Kenya",
        0.752917,
        35.874972,
        5.9,
    ),  # the audited dataset, row 14d; 5.83 or 5.89 Ma (Pickford 2002)
    Site(
        "ardi-aramis",
        "Aramis, locality ARA-VP-6, Middle Awash, Afar, Ethiopia",
        10.479,
        40.43767,
        4.4,
    ),  # the audited dataset, row 4b; 4.4 Ma
    Site(
        "little-foot",
        "Silberberg Grotto, Sterkfontein, South Africa",
        *STERKFONTEIN,
        3.67,
    ),  # col:21791; 3.67 ± 0.16 Ma, cosmogenic (Granger 2022), or about 2.8 to 2.2
    Site(
        "laetoli-g",
        "Laetoli Site G, Locality 8, Tanzania",
        *LAETOLI,
        3.66,
    ),  # col:21800; 3.66 Ma (Masao 2016)
    Site(
        "laetoli-s",
        "Laetoli Site S, Locality 8, Tanzania",
        *LAETOLI,
        3.66,
    ),  # about 150 m south of Site G (Masao 2016)
    Site(
        "laetoli-a",
        "Laetoli Site A, Locality 7, Tanzania",
        *LAETOLI,
        3.66,
    ),  # Locality 7 has no collection: Locality 8's point, approximate
    Site(
        "stw-431",
        "Sterkfontein Member 4, South Africa",
        *STERKFONTEIN,
        3.41,
    ),  # 3.41 ± 0.11 Ma, cosmogenic (Granger 2022), or 2.6 to 2.0
    Site(
        "sts-14",
        "Sterkfontein Member 4, South Africa",
        *STERKFONTEIN,
        3.4,
    ),  # the bulk of Member 4 near 3.4 Ma (Granger 2022), or 2.6 to 2.0
    Site(
        "burtele-foot",
        "Burtele, locality BRT-VP-2, Woranso-Mille, Afar, Ethiopia",
        11.4735,
        40.5422,
        3.4,
    ),  # UTM 37P 668218 E, 1268787 N (Haile-Selassie 2012); about 3.4 Ma
    Site(
        "selam-dikika",
        "Dikika, locality DIK-1, Afar, Ethiopia",
        11.0667,
        40.7667,
        3.32,
    ),  # col:69088, "estimated from map"; 3.32 Ma (DeSilva 2018)
    Site(
        "lucy-hadar",
        "Hadar, locality A.L. 288, Afar, Ethiopia",
        11.1403,
        40.6028,
        3.18,
    ),  # col:21784; 3.18 Ma (DeSilva & Throckmorton 2010)
    Site(
        "taung-child",
        "Buxton Limeworks, near Taung, South Africa",
        -27.619,
        24.633,
        3.0,
    ),  # World Heritage component 915-003 (Wikidata Q17134054); 2.96-3.03 Ma (Macho 2026)
    Site(
        "sediba-malapa",
        "Malapa, Cradle of Humankind, South Africa",
        -25.866667,
        27.783333,
        1.98,
    ),  # col:95150, "based on nearby landmark"; 1.977 Ma (Du & Alemseged 2019)
)


def fetch_apes(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time and write the site's file."""
    then = positions_then(SITES, reconstruct_points)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed, CREDIT)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
