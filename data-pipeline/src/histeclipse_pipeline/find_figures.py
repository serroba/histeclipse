"""The pictures on the find stories' cards (#1685): each Wikimedia Commons file a find names.

A find in a story of finds (the feathered animals', the flowers', the trees', the four-limbed
animals', the animals that went back to the sea, the first animals, the road to mammals, flight,
four times, first life, the dinosaurs, the reef builders, the horses, the grasslands, the apes
before Homo) names the picture its card shows, chosen by hand: a Commons file
(``commons: 'Sinosauropteryx GMV 2124.jpg'``), or a figure of its own paper, cropped into the
repository when the paper is open (CC BY). For each Commons file named, this looks up its
thumbnail, size, author, licence and file page, and writes them beside the stories' code
(``src/features/findFigures.json``), which the cards import.
A file without a free licence is left out, and the card shows none.
"""

import datetime as dt
import json
import re
import urllib.parse
from typing import TYPE_CHECKING, cast

from histeclipse_pipeline.pictures import PICTURES_LICENCE, _meta, _without_query  # pyright: ignore[reportPrivateUsage]

if TYPE_CHECKING:
    from collections.abc import Callable, Iterable
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

#: A card's picture is drawn up to about 320 CSS pixels wide: twice that, for sharp screens.
WIDTH = 640
COMMONS = (
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo"
    "&iiprop=url|extmetadata&iiurlwidth={width}&titles={file}"
)
#: How a find names its Commons file in a story's code.
NAMED = re.compile(r"commons:\s*'([^']+)'")
#: The stories of finds whose cards show pictures.
STORIES = (
    "feathers",
    "flowers",
    "trees",
    "tetrapods",
    "seaReturns",
    "firstAnimals",
    "synapsids",
    "flight",
    "firstLife",
    "dinosaurs",
    "reefs",
    "horses",
    "grasslands",
    "apes",
)

type Fetch = Callable[[str], object]


def named_files(texts: Iterable[str]) -> list[str]:
    """Every Commons file the stories' code names, once each, in order."""
    found: list[str] = []
    for text in texts:
        for name in cast("list[str]", NAMED.findall(text)):
            if name not in found:
                found.append(name)
    return found


def commons_figure(name: str, fetch: Fetch) -> dict[str, Json] | None:
    """Look a Commons file up: its thumbnail and credit, if it has a free licence."""
    query = cast(
        "dict[str, dict[str, dict[str, dict[str, object]]]]",
        fetch(COMMONS.format(width=WIDTH, file=urllib.parse.quote(f"File:{name}"))),
    )
    pages = list(query.get("query", {}).get("pages", {}).values())
    infos = cast("list[dict[str, object]]", pages[0].get("imageinfo", [])) if pages else []
    if not infos:
        return None
    info = infos[0]
    metadata = cast("dict[str, object]", info.get("extmetadata", {}))
    licence = _meta(metadata, "LicenseShortName")
    if licence is None or "fair use" in licence.lower() or "non-free" in licence.lower():
        return None
    return {
        "src": _without_query(cast("str", info["thumburl"])),
        "width": cast("int", info["thumbwidth"]),
        "height": cast("int", info["thumbheight"]),
        "artist": _meta(metadata, "Artist") or "unknown author",
        "licence": licence,
        "licenceUrl": _meta(metadata, "LicenseUrl"),
        "filePage": cast("str", info["descriptionurl"]),
    }


def figures_file(found: dict[str, dict[str, Json]], made: str) -> dict[str, Json]:
    """Build the file the cards import: each named Commons file that has a free licence."""
    return {
        "schemaVersion": 1,
        "sources": ["wikimediaCommons"],
        "credit": "Wikimedia Commons; each picture by its author, under its licence",
        "licence": PICTURES_LICENCE,
        "accessed": made,
        "changes": (
            "Nothing of the pictures is copied: each file's thumbnail address at "
            f"{WIDTH} pixels, its size, author, licence and file page; a file without a free "
            "licence is left out"
        ),
        "files": cast("Json", dict(sorted(found.items()))),
    }


def as_prettier(value: Json) -> str:
    """Write JSON as Prettier does, so the file in ``src`` passes its check as written.

    Two-space indents, and an array of a few short strings on one line.
    """
    text = json.dumps(value, indent=2, ensure_ascii=False)
    return re.sub(r"\[\s+(\"[^\"\n]*\")\s+\]", r"[\1]", text) + "\n"


def write_find_figures(features: Path, out: Path, fetch: Fetch) -> int:  # pragma: no cover
    """Look up every Commons file the stories name and write the file; count those kept."""
    texts = [
        path.read_text()
        for story in STORIES
        for path in sorted((features / story).glob("*.ts"))
        if not path.name.endswith(".test.ts")
    ]
    found = {
        name: figure
        for name in named_files(texts)
        if (figure := commons_figure(name, fetch)) is not None
    }
    made = dt.datetime.now(tz=dt.UTC).date().isoformat()
    _ = out.write_text(as_prettier(figures_file(found, made)))
    return len(found)
