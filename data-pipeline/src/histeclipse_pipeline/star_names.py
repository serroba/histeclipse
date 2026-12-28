"""The names the IAU has given stars, for the stars round the Sun the app draws.

The IAU's Working Group on Star Names (WGSN) keeps the Catalog of Star Names: one approved
proper name a star, "Sirius", "Vega", "Rigil Kentaurus", listed with the star's Hipparcos number
and its Bayer designation at https://exopla.net/star-names/modern-iau-star-names/. The page says
the names "are free to use and not subject to copyright or intellectual property licensing": they
are standards, in the public domain. The stories of the names on the same page are the Working
Group's own writing (CC BY) and are not taken.

Only the stars the app already has are kept: those of ``nearby-stars.json``, the Hipparcos stars
with a well-measured parallax. Each is given by its row in that file, which lists the stars
brightest first with no Hipparcos number, and by that number, so the row can be checked. Write
``nearby-stars.json`` again and this file must be written again too.
"""

import gzip
import json
from html.parser import HTMLParser
from typing import TYPE_CHECKING, TypedDict, final, override

from histeclipse_pipeline.nearby_stars import parse_near
from histeclipse_pipeline.sky import verified
from histeclipse_pipeline.skycultures import (
    HIPPARCOS_SHA256,
    HIPPARCOS_URL,
    _download,  # pyright: ignore[reportPrivateUsage]
)

if TYPE_CHECKING:
    from pathlib import Path

SOURCE_URL = "https://exopla.net/star-names/modern-iau-star-names/"
#: The page as read on the day accessed. It is kept up to date in place, so a later download
#: differs: read the new names, then pin the page again by hand, with the day.
SOURCE_SHA256 = "3ab14da1591a14096a59d6548c1da6f08a1b5f37056532f2228e51c0695fc7e4"
#: Its id in the site's registry of sources (``src/sources/sources.json``).
SOURCES = ("iauStarNames", "esaHipparcosCatalogue", "hipparcos")
CREDIT = (
    "IAU Working Group on Star Names: the IAU Catalog of Star Names, "
    "https://exopla.net/star-names/modern-iau-star-names/; "
    "the stars are those of ESA's Hipparcos catalogue (1997)"
)
LICENCE = (
    "CC BY-NC 3.0 IGO for the stars' Hipparcos numbers and their order, which are ESA's; "
    "the names are in the public domain: the IAU's Working Group on Star Names says they are "
    "free to use and not subject to copyright"
)
ACCESSED = "2026-12-27"
CHANGES = (
    "Only each star's approved name, Hipparcos number and Bayer designation are taken, and only "
    "for the stars in nearby-stars.json, each given by its row there; of two named stars under one "
    "Hipparcos number the brighter one's name is kept; the stories of the names "
    "are left out; the day given as accessed is the day the list was read"
)
#: The columns read from the Working Group's table, by their headings.
NAME, HIP, BAYER = "proper names", "HIP", "Bayer ID"

#: A named star as served: its row in ``nearby-stars.json``, Hipparcos number, name, designation.
Row = tuple[int, int, str, str | None]


class Manifest(TypedDict):
    """``star-names.json``: a row per named star, in the order of ``nearby-stars.json``."""

    schemaVersion: int
    sources: list[str]
    credit: str
    licence: str
    accessed: str
    changes: str
    of: int
    columns: list[str]
    stars: list[Row]


@final
class _Table(HTMLParser):
    """The cells of the first table of a page, row by row."""

    def __init__(self) -> None:
        super().__init__()
        self.rows: list[list[str]] = []
        self._tables: int = 0
        self._cell: list[str] | None = None

    @override
    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "table":
            self._tables += 1
        elif self._tables != 1:
            return
        elif tag == "tr":
            self.rows.append([])
        elif tag in {"td", "th"}:
            self._cell = []

    @override
    def handle_endtag(self, tag: str) -> None:
        if tag in {"td", "th"} and self._cell is not None and self._tables == 1:
            self.rows[-1].append(" ".join("".join(self._cell).split()))
            self._cell = None

    @override
    def handle_data(self, data: str) -> None:
        if self._cell is not None:
            self._cell.append(data)


def _companion(star: tuple[str, str | None]) -> bool:
    """Whether the name is of a star's companion ("ε Boo B"), not of its brightest star."""
    return star[1] is not None and star[1][-2:-1] == " " and star[1][-1] in "BCDEFGH"


def parse_names(page: str) -> dict[int, tuple[str, str | None]]:
    """Read each named star with a Hipparcos number: its name and its Bayer designation.

    Where one Hipparcos number is two named stars, a pair too close for Hipparcos to part, the
    name kept is the brighter one's: Izar (ε Boo), not Pulcherrima (ε Boo B).
    """
    table = _Table()
    table.feed(page)
    rows = [row for row in table.rows if row]
    if not rows or not {NAME, HIP, BAYER} <= set(rows[0]):
        msg = "the page has no table of names with the columns expected"
        raise ValueError(msg)
    name, hip, bayer = (rows[0].index(column) for column in (NAME, HIP, BAYER))
    found: dict[int, tuple[str, str | None]] = {}
    for row in rows[1:]:
        if len(row) <= max(name, hip, bayer) or not row[hip].isdigit() or not row[name]:
            continue
        star = (row[name], row[bayer] or None)
        other = found.get(int(row[hip]))
        if other is not None and _companion(star) == _companion(other):
            msg = f"two names for HIP {row[hip]}"
            raise ValueError(msg)
        if other is None or _companion(other):
            found[int(row[hip])] = star
    return found


def manifest(names: dict[int, tuple[str, str | None]], hips: list[int]) -> Manifest:
    """Describe the named stars among ``hips``, the stars of ``nearby-stars.json`` in its order."""
    return {
        "schemaVersion": 1,
        "sources": list(SOURCES),
        "credit": CREDIT,
        "licence": LICENCE,
        "accessed": ACCESSED,
        "changes": CHANGES,
        "of": len(hips),
        "columns": ["index", "hip", "name", "bayer"],
        "stars": [(index, hip, *names[hip]) for index, hip in enumerate(hips) if hip in names],
    }


def fetch_star_names(public: Path, cache: Path) -> Manifest:  # pragma: no cover - needs network
    """Read the names (kept in ``cache``) and the Hipparcos table, and write ``star-names.json``."""
    kept = cache / "star-names" / "modern-iau-star-names.html"
    kept.parent.mkdir(parents=True, exist_ok=True)
    if not kept.exists():
        _ = kept.write_bytes(_download(SOURCE_URL))
    table = cache / "hipparcos" / "heasarc_hipparcos.tdat.gz"
    table.parent.mkdir(parents=True, exist_ok=True)
    if not table.exists():
        _ = table.write_bytes(_download(HIPPARCOS_URL))
    stars = parse_near(
        gzip.decompress(verified(table.read_bytes(), HIPPARCOS_SHA256, "Hipparcos"))
        .decode("latin-1")
        .splitlines()
    )
    file = json.loads((public / "data" / "nearby-stars.json").read_text())  # pyright: ignore[reportAny]
    served: list[object] = file["stars"]  # pyright: ignore[reportAny]
    if len(served) != len(stars):
        msg = f"nearby-stars.json has {len(served)} stars, the table gives {len(stars)}"
        raise ValueError(msg)
    page = verified(kept.read_bytes(), SOURCE_SHA256, "the IAU's star names")
    names = parse_names(page.decode("utf-8"))
    result = manifest(names, [star.hip for star in stars])
    path = public / "data" / "star-names.json"
    _ = path.write_text(json.dumps(result, separators=(",", ":"), ensure_ascii=False) + "\n")
    return result
