"""Fossils with feathers, or with evidence of them, and where each lay at its time (#1575).

Feathers are not in the Paleobiology Database, so the finds are a hand-kept list: each read in
its describing paper's full text, its words and sources kept on the site's side
(``src/features/feathers/finds.ts``). Here only where each was found and its age: a locality
the paper gives, or the Paleobiology Database collection the find is entered under, to a tenth of
a degree or so, enough to mark it on a globe, not to find it in the field. A find from two places
is two sites.

Each place is carried back to where it lay every 5 million years, to the step past its age, on
the PALEOMAP reconstruction (Scotese), the model behind the deep-time surface maps, by the
GPlates Web Service (EarthByte, https://gws.gplates.org), as the extinctions' places are.
"""

import datetime as dt
import json
from dataclasses import dataclass
from typing import TYPE_CHECKING

from histeclipse_pipeline.extinctions import AROUND_MA, positions_then
from histeclipse_pipeline.impacts import STEP_MA, Position, reconstruct_points

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

CREDIT = (
    "Finds compiled for this site from the papers and museum records each find's card cites, "
    "placed at the locality the paper, museum record or the Paleobiology Database gives; "
    "places when they lived from the "
    "PALEOMAP model (Scotese) by the GPlates Web Service (EarthByte)"
)
SOURCE = "https://gws.gplates.org"


@dataclass(frozen=True)
class Site:
    """Where a feathered find was made: its id, as the site's finds name it, place and age."""

    id: str
    name: str
    latitude: float
    longitude: float
    #: When it lived, Ma: the age its paper gives, or the middle of its rocks' range.
    ma: float


#: Each with the paper's locality or its Paleobiology Database collection (col:N).
SITES: tuple[Site, ...] = (
    Site("kulindadromeus", "Kulinda, Chita Region, Russia", 52.52, 116.72, 167.2),  # col:159014
    Site("anurognathid-mutoudeng", "Mutoudeng, Hebei, China", 40.48, 119.37, 162.5),  # col:91265
    Site("anurognathid-daohugou", "Daohugou, Inner Mongolia, China", 41.32, 119.24, 162.5),
    Site("caihong", "Gangou, Qinglong, Hebei, China", 40.50, 119.51, 161.0),  # col:194581
    Site("anchiornis", "Daxishan, Jianchang, Liaoning, China", 40.92, 119.65, 160.0),  # col:91487
    Site("eosinopteryx", "Yaolugou, Jianchang, Liaoning, China", 40.59, 119.43, 160.0),
    Site("aurornis", "Yaolugou, Jianchang, Liaoning, China", 40.59, 119.43, 160.0),  # col:106306
    Site("xiaotingia", "Linglongta, Jianchang, Liaoning, China", 40.87, 119.99, 160.0),
    Site("epidexipteryx", "Daohugou, Inner Mongolia, China", 41.32, 119.24, 160.0),  # col:27891
    Site("sciurumimus", "Painten, Bavaria, Germany", 49.01, 11.83, 150.7),  # col:130048
    Site("archaeopteryx-feather", "Solnhofen, Bavaria, Germany", 48.89, 10.96, 150.0),
    Site("archaeopteryx-berlin", "Blumenberg, Eichstätt, Germany", 48.99, 11.20, 147.1),
    Site("eoconfuciusornis", "Fengning, Hebei, China", 41.66, 116.40, 130.0),  # col:85261
    Site("sinosauropteryx", "Dawangzhangzi, Lingyuan, China", 41.37, 121.42, 125.0),
    Site("changyuraptor", "Xijianchang, Liaoning, China", 40.64, 119.64, 125.0),  # col:158243
    Site("confuciusornis", "Sihetun, Beipiao, Liaoning, China", 41.60, 120.87, 124.0),
    Site("beipiaosaurus", "Jianchang, Liaoning, China", 40.81, 119.80, 122.7),  # col:87417
    Site("zhenyuanlong", "Sihedang, Jianchang, Liaoning, China", 40.65, 119.68, 122.7),
    Site("jianianhualong", "Baicai Gou, Yixian, Liaoning, China", 41.13, 121.14, 122.7),
    # The Senckenberg specimen's exact provenance is unknown (Mayr et al. 2016): western Liaoning.
    Site("psittacosaurus", "western Liaoning, China", 41.80, 120.73, 122.7),  # col:25835
    Site("microraptor", "Qianyang, Liaoning, China", 41.50, 121.22, 117.3),  # col:55426
    Site("jeholornis", "Dapingfang, Chaoyang, Liaoning, China", 41.42, 120.18, 117.3),
    # Approximate town location, not a field collecting coordinate (Museums Victoria P 250624).
    Site("koonwarra", "Koonwarra, Victoria, Australia", -38.55, 145.95, 118.0),
    Site("tupandactylus", "Crato Formation, Ceará, Brazil", -7.13, -39.70, 116.4),
    Site("amber-wings", "Hukawng Valley, Kachin, Myanmar", 26.36, 96.72, 98.8),  # col:111688
    # Approximate Gulgong area: the fossil site is on private property (McCurry et al. 2022).
    Site("mcgraths-flat", "McGraths Flat, near Gulgong, NSW, Australia", -32.25, 149.53, 13.5),
    Site("shuvuuia", "Ukhaa Tolgod, Gobi, Mongolia", 43.66, 100.90, 78.0),  # col:37184
    Site("citipati", "Ukhaa Tolgod, Gobi, Mongolia", 43.66, 100.90, 75.0),  # col:37211
    # The paper gives the place itself: 43°52' N, 100°00' E (Barsbold et al. 2000).
    Site("nomingia", "Bugin Tsav, Gobi, Mongolia", 43.87, 100.01, 71.0),
)


def _flat(position: Position) -> Json:
    if position is None:
        return None
    return [round(position[0] * 100), round(position[1] * 100)]


def finds_file(
    sites: tuple[Site, ...],
    then: dict[str, list[Position]],
    accessed: str,
    credit: str = CREDIT,
) -> dict[str, Json]:
    """Build a story's file of finds: each find's place and its places then, x 100.

    The flowers' story (#1599) writes its finds the same way, with its own credit.
    """
    return {
        "schemaVersion": 1,
        "sources": ["gplates", "paleodem", "pbdb"],
        "credit": credit,
        "source": SOURCE,
        "accessed": accessed,
        "licence": "none stated (GPlates Web Service); CC BY 4.0 (PALEOMAP; PBDB)",
        "changes": (
            "Finds' places compiled for this site from their papers and the Paleobiology "
            "Database; where each was when it lived worked out by the GPlates Web Service"
        ),
        "stepMa": STEP_MA,
        "aroundMa": AROUND_MA,
        "scale": 100,
        "sites": [
            {
                "id": site.id,
                "name": site.name,
                "ma": site.ma,
                "then": [_flat(position) for position in then[site.id]],
            }
            for site in sites
        ],
    }


def fetch_feathers(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time and write the site's file."""
    then = positions_then(SITES, reconstruct_points)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed)
    data["sources"] = [
        "gplates",
        "paleodem",
        "pbdb",
        "mvKoonwarraSpecimen",
        "uuPolarFeathers",
        "mccurry2022",
    ]
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
