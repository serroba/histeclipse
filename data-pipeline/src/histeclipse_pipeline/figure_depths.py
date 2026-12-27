"""How far away each constellation's stars are, so the figures can be drawn in 3D.

The sky view draws the figures on the sky, every star as if at the same distance. In space they
are not: a figure's stars may lie tens or thousands of light-years apart. This gives every star
the figures use, the modern ones (``sky.json``, by Bright Star number) and every sky culture's
(``public/skycultures``, by Hipparcos number), its Hipparcos parallax and that parallax's error,
from the table NASA's HEASARC serves at https://heasarc.gsfc.nasa.gov, pinned in
``skycultures``. The error is kept so the app can say which distances are sure and which are
not: a star far off has a parallax hardly bigger than its error.
"""

import gzip
import json
from dataclasses import dataclass
from typing import TYPE_CHECKING, TypedDict, cast

from histeclipse_pipeline.nearby_stars import CREDIT
from histeclipse_pipeline.sky import Json, verified
from histeclipse_pipeline.skycultures import (
    CULTURES,
    HIPPARCOS_LICENCE,
    HIPPARCOS_SHA256,
    HIPPARCOS_SOURCES,
    HIPPARCOS_URL,
    HipStar,
    _download,  # pyright: ignore[reportPrivateUsage]
    _number,  # pyright: ignore[reportPrivateUsage]
    _star,  # pyright: ignore[reportPrivateUsage]
    match_catalogue,
    referenced_stars,
)

if TYPE_CHECKING:
    from pathlib import Path

ACCESSED = "2026-12-13"
CHANGES = (
    "Only the stars the constellation figures use, the modern ones matched to the Bright Star "
    "Catalogue by position and brightness, each with its parallax and that parallax's standard "
    "error as the catalogue gives them; the day given as accessed is the day this file was last "
    "written"
)
UNITS = {
    "ra": "degrees",
    "dec": "degrees",
    "vmag": "magnitudes",
    "parallax": "milliarcseconds",
    "parallaxError": "milliarcseconds",
}
#: Fainter than this, a Hipparcos star is not in the Bright Star Catalogue, so is not matched.
MATCH_FAINTEST = 7.2


@dataclass(frozen=True)
class Measured:
    """A Hipparcos star with its parallax's standard error (mas), if it has one."""

    star: HipStar
    error: float | None


def parse_measured(lines: list[str]) -> dict[int, Measured]:
    """Read HEASARC's Hipparcos table (``tdat``), each star with its parallax's error."""
    fields: list[str] = []
    found: dict[int, Measured] = {}
    in_data = False
    for line in lines:
        if line.startswith("line[1] = "):
            fields = line.removeprefix("line[1] = ").split()
        elif line.startswith("<DATA>"):
            in_data = True
        elif line.startswith("<END>"):
            break
        elif in_data and line.strip():
            row = dict(zip(fields, line.split("|"), strict=False))
            star = _star(row)
            if star is not None:
                error = _number(row.get("parallax_error", ""))
                found[star.hip] = Measured(star, error if error is not None and error > 0 else None)
    return found


def modern_figure_stars(sky: Json) -> set[int]:
    """Collect the Bright Star numbers the modern figures in ``sky.json`` use."""
    body = cast("dict[str, Json]", sky)
    hr = cast("list[int]", cast("dict[str, Json]", body["stars"])["hr"])
    used: set[int] = set()
    for figure in cast("list[dict[str, Json]]", body["constellations"]):
        for run in cast("list[list[int]]", figure["lines"]):
            used.update(hr[index] for index in run)
    return used


#: A star as served: Hipparcos and Bright Star (or null) numbers, J2000 degrees, V, and its
#: parallax and that parallax's error in mas (null where the catalogue has none).
Row = tuple[int, int | None, float, float, float, float | None, float | None]


class Manifest(TypedDict):
    """``figure-depths.json``: a row per star the figures use, in Hipparcos order."""

    schemaVersion: int
    sources: list[str]
    credit: str
    licence: str
    accessed: str
    changes: str
    units: dict[str, str]
    columns: list[str]
    stars: list[Row]


def depth_rows(measured: dict[int, Measured], sky: Json, cultures: set[int]) -> list[Row]:
    """Every star the figures use: the cultures' by number, the modern ones by their match."""
    bright = {
        hip: entry.star for hip, entry in measured.items() if entry.star.vmag <= MATCH_FAINTEST
    }
    to_hr = match_catalogue(bright, sky)
    modern = modern_figure_stars(sky)
    wanted = set(cultures) | {hip for hip, hr in to_hr.items() if hr in modern}
    rows: list[Row] = []
    for hip in sorted(wanted):
        entry = measured.get(hip)
        if entry is None:
            continue
        parallax = entry.star.parallax
        rows.append(
            (
                hip,
                to_hr.get(hip),
                round(entry.star.ra, 3),
                round(entry.star.dec, 3),
                round(entry.star.vmag, 2),
                None if parallax is None else round(parallax, 2),
                None if entry.error is None else round(entry.error, 2),
            )
        )
    return rows


def manifest(rows: list[Row]) -> Manifest:
    """Describe the stars as served."""
    return {
        "schemaVersion": 1,
        "sources": list(HIPPARCOS_SOURCES),
        "credit": CREDIT,
        "licence": HIPPARCOS_LICENCE,
        "accessed": ACCESSED,
        "changes": CHANGES,
        "units": UNITS,
        "columns": ["hip", "hr", *UNITS],
        "stars": rows,
    }


def fetch_figure_depths(public: Path, cache: Path) -> Manifest:  # pragma: no cover - needs network
    """Read the Hipparcos table (kept in ``cache``) and write ``figure-depths.json``."""
    cache.mkdir(parents=True, exist_ok=True)
    kept = cache / "heasarc_hipparcos.tdat.gz"
    if not kept.exists():
        _ = kept.write_bytes(_download(HIPPARCOS_URL))
    table = verified(kept.read_bytes(), HIPPARCOS_SHA256, "Hipparcos")
    measured = parse_measured(gzip.decompress(table).decode("latin-1").splitlines())
    sky = cast("Json", json.loads((public / "data" / "sky.json").read_text()))
    cultures: set[int] = set()
    for culture, files in CULTURES.items():
        index = verified(
            (public / "skycultures" / culture / "index.json").read_bytes(),
            files["index.json"],
            f"the {culture} sky culture",
        )
        cultures |= referenced_stars(cast("Json", json.loads(index)))
    result = manifest(depth_rows(measured, sky, cultures))
    path = public / "data" / "figure-depths.json"
    _ = path.write_text(json.dumps(result, separators=(",", ":"), ensure_ascii=False) + "\n")
    return result
