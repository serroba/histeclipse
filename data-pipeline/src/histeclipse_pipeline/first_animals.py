"""First animals: from the Ediacaran to the Cambrian explosion, and where each find lay (#1757).

Like Back to the water's (`sea_returns.py`), the finds are a hand-kept list, each read in its
paper's full text (or in a later paper that stands in for an unreadable first description), its
words and sources kept on the site's side (``src/features/firstAnimals/finds.ts``). Here only
where each was found and its age.

A place is the one its paper gives (Driedoornvlagte near Rietoog, Farm Arimas, Wuhe, Bayan Gorge,
Sirius Passet, the Jianshan section and the Miaobanpo Quarry), the one a later paper gives for the
same place (Fortune Head, from Gougeon and others 2025, doi:10.1016/j.dib.2024.111258), or the
Paleobiology Database collection it is entered under (col:N). Some PBDB points are a region's,
and the cards say so.

An age is its paper's in millions of years where one is given; otherwise the middle of the range
it states, or of the Paleobiology Database's range for the collection where no paper read gives
one; each card says which. The Ediacara Member's ages are estimates, not radiometric dates. The
base of the Cambrian at Fortune Head takes the ICS chart's 538.8 Ma, the site's clock.

Each place is carried back every 5 million years on PALEOMAP by the GPlates Web Service, as the
other stories' are. PALEOMAP there reaches back to 600 Ma for these places, and the globe draws
its elevation maps only to 540 Ma: past them, the plates package's
``histeclipse-first-animals-before-maps`` carries each place on the model the globe draws its
continents with there (the Cao 2024 plate model), so a mark sits on its continent as drawn.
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
    "First animals' finds compiled for this site from the papers each find's card cites, placed "
    "where the paper, a later paper or the Paleobiology Database gives; places when they lived "
    "from the PALEOMAP model (Scotese) by the GPlates Web Service (EarthByte), and before the "
    "elevation maps (540 Ma) from the Cao 2024 plate model, doi:10.1016/j.gsf.2024.101922"
)

#: Where the places then come from, by `reconstruct_points`.
SOURCE = "https://gws.gplates.org"

#: Bed B, North Quarry, Charnwood Forest (col:228457): Charnia's and Auroralumina's.
CHARNWOOD = (52.731, -1.228)

#: Wuhe, Yangtze Gorges, 30°47'23.1"N 111°3'22.9"E, as doi:10.1126/sciadv.aao6691 gives it.
WUHE = (30.7898, 111.0564)

#: Haikou, Yunnan (col:68083), Fuxianhuia's Ercaicun.
HAIKOU = (24.807, 102.585)

#: The Qingjiang biota at the Jinyangkou section, Changyang (col:219687).
QINGJIANG = (30.503, 111.16)

#: The Emu Bay Shale, Kangaroo Island (col:187498).
EMU_BAY = (-35.583, 137.5)

#: The Marble Canyon collection, Kootenay National Park (col:171308).
MARBLE_CANYON = (51.175, -116.083)

#: The Ediacara Member's age, Ma: the middle of ~559-550 Ma (doi:10.1038/s41598-026-53857-x).
EDIACARA_MEMBER = 554.5

#: The Qingjiang and Chengjiang biotas, Cambrian Stage 3, "ca 518 Ma".
STAGE_3 = 518.0

#: The Emu Bay Shale: the middle of PBDB's 516-512.1 Ma for col:187498.
EMU_BAY_MA = 514.1

#: Marble Canyon: the middle of PBDB's 506.5-497 Ma for col:171308.
MARBLE_CANYON_MA = 501.8

SITES: tuple[Site, ...] = (
    Site("weng-an-embryos", "Weng'an, Guizhou, China", 27.071, 107.479, 609.0),  # col:10710
    Site("mistaken-point-e-surface", "Mistaken Point, Newfoundland", 46.617, -53.167, 565.0),
    Site("haootia", "Back Cove, Bonavista Peninsula, Newfoundland", 48.497, -53.062, 560.0),
    Site("charnia-masoni", "Charnwood Forest, Leicestershire, England", *CHARNWOOD, 559.5),
    Site("auroralumina", "Charnwood Forest, Leicestershire, England", *CHARNWOOD, 559.5),
    Site("dickinsonia-white-sea-steroids", "Lyamtsa, White Sea, Russia", 64.44, 37.065, 558.0),
    Site("dickinsonia-nilpena", "Nilpena, South Australia", -30.967, 138.183, EDIACARA_MEMBER),
    Site("kimberella", "Ediacara Range, South Australia", -30.85, 138.133, EDIACARA_MEMBER),
    Site("spriggina", "Nilpena, South Australia", -30.981, 138.212, EDIACARA_MEMBER),  # 278318
    Site("cloudina-reefs-nama", "Driedoornvlagte, near Rietoog, Namibia", -23.858, 16.656, 548.0),
    Site("namacalathus-nama", "Zwartmodder, Namibia", -24.895, 16.325, 547.3),  # col:216946
    Site("shibantan-biota", "Wuhe, Yangtze Gorges, China", *WUHE, 546.0),
    Site("shibantan-trackways", "Wuhe, Yangtze Gorges, China", *WUHE, 546.0),
    Site("cloudinomorph-guts-wood-canyon", "Montgomery Mountains, Nevada", 36.4, -116.104, 544.5),
    Site("cloudina-boreholes-tamengo", "Corumbá, Brazil", -19.017, -57.683, 543.0),  # 237530
    Site("himatiichnus-arimas", "Farm Arimas, Namibia", -27.6934, 17.0307, 539.78),
    Site("fortune-head-gssp", "Fortune Head, Newfoundland", 47.0756, -55.8553, 538.8),
    Site("saccorhytus-kuanchuanpu", "Zhangjiagou, Shaanxi, China", 32.936, 107.704, 534.1),
    Site("nomgoliella-bayan-gorge", "Bayan Gorge, Zavkhan, Mongolia", 46.7031, 96.3124, 534.0),
    Site("boundary-dating-spring-mountains", "Spring Mountains, Nevada", 36.34, -115.902, 532.8),
    Site("chengjiang-fuxianhuia-brain", "Haikou, Yunnan, China", *HAIKOU, STAGE_3),
    Site("chengjiang-myllokunmingiid", "Jianshan, Haikou, China", 24.7704, 102.5788, STAGE_3),
    Site("qingjiang-isoxys-minor", "Changyang, Hubei, China", *QINGJIANG, STAGE_3),
    Site("qingjiang-sanshapentella", "Changyang, Hubei, China", *QINGJIANG, STAGE_3),
    Site("sirius-passet-kerygmachela", "Sirius Passet, Greenland", 82.7932, -42.2257, 516.5),
    Site("emu-bay-anomalocaris-eye", "Emu Bay, Kangaroo Island, Australia", *EMU_BAY, EMU_BAY_MA),
    Site("emu-bay-briggsi-eye", "Emu Bay, Kangaroo Island, Australia", *EMU_BAY, EMU_BAY_MA),
    Site("burgess-opabinia", "Walcott Quarry, British Columbia", 51.4385, -116.4722, 507.5),
    Site("kaili-wiwaxia-microfossils", "Miaobanpo, Guizhou, China", 26.75, 108.4167, 505.5),
    Site("marble-canyon-metaspriggina", "Marble Canyon, Canada", *MARBLE_CANYON, MARBLE_CANYON_MA),
    Site("marble-canyon-mollisonia", "Marble Canyon, Canada", *MARBLE_CANYON, MARBLE_CANYON_MA),
)


def fetch_first_animals(path: Path) -> int:  # pragma: no cover - needs network access
    """Carry each find back through time on PALEOMAP and write the site's file."""
    then = positions_then(SITES, reconstruct_points)
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    data = finds_file(SITES, then, accessed, CREDIT)
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(SITES)
