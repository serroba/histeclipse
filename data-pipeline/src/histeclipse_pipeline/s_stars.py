"""The stars seen going round Sagittarius A*, the black hole at the Galaxy's centre.

For 25 years the Max Planck Institute for Extraterrestrial Physics followed the stars nearest
the centre, the S-stars, with the telescopes of ESO in Chile, and fitted each one's path with an
orbit about one point: 40 of them. Gillessen et al. (2017, ApJ 837, 30,
doi:10.3847/1538-4357/aa5c41) list each orbit's elements, with their errors, in a table,
"Orbital elements for the stellar orbits". This takes
that table as the authors' own LaTeX gives it, from the source arXiv serves of the paper
(arXiv:1611.09144), pinned by its SHA-256, and writes ``s-stars.json`` for the app to move the
stars by. The numbers are the paper's; nothing is fitted again here.

The orbits are Kepler's: the paper fits them in the potential of one point mass, the black hole,
of 4.28 million Suns at 8.32 kiloparsecs, which are given here with them. S111's orbit is not
closed: its semi-major axis is negative, its eccentricity over 1, and it has no period.
"""

import io
import re
import tarfile
from typing import TYPE_CHECKING, TypedDict

from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from pathlib import Path

#: The paper's source as arXiv serves it: LaTeX and figures, gzipped tar.
SOURCE_URL = "https://arxiv.org/e-print/1611.09144"
SOURCE_SHA256 = "b0fa83df09dfb6f0923bc6ee9dd2e26fcec2a8401517d74e379d5b7ec820f852"
#: Its id in the site's registry of sources (``src/sources/sources.json``).
SOURCES = ("gillessen2017",)
CREDIT = (
    "Gillessen, S. et al. (2017), An Update on Monitoring Stellar Orbits in the Galactic Center, "
    "ApJ 837, 30, doi:10.3847/1538-4357/aa5c41"
)
ACCESSED = "2026-12-13"
CHANGES = (
    "The table of orbital elements read from the paper's LaTeX source, each value and its error "
    "as printed; the spectral type left out where the paper gives none; S111's period, which the "
    "paper does not give, written as null"
)
#: The black hole's mass (millions of Suns) and distance (kpc), the paper's best fit of 17 stars.
MASS_MILLION_SUNS = 4.28
DISTANCE_KPC = 8.32
UNITS = {
    "a": "arcseconds",
    "aError": "arcseconds",
    "e": "none",
    "eError": "none",
    "i": "degrees",
    "node": "degrees",
    "periapsis": "degrees",
    "tP": "years",
    "tPError": "years",
    "period": "years",
    "type": "e (early) or l (late)",
    "mK": "magnitudes",
}

Row = tuple[
    str,
    float,
    float,
    float,
    float,
    float,
    float,
    float,
    float,
    float,
    float | None,
    str | None,
    float,
]

#: A value as the table prints it: ``$0.1255\\pm0.0009$``, ``$108.\\pm1.2$``, ``$N.A..$``.
VALUE = re.compile(r"^\$(-?[\d.]+)\\pm([\d.]+)\$$")


class Manifest(TypedDict):
    """``s-stars.json``: the black hole's mass and distance, and a row per star's orbit."""

    schemaVersion: int
    sources: list[str]
    credit: str
    licence: str
    accessed: str
    changes: str
    massMillionSuns: float
    distanceKpc: float
    units: dict[str, str]
    columns: list[str]
    stars: list[Row]


def _value(cell: str) -> tuple[float, float]:
    match = VALUE.match(cell.strip())
    if match is None:
        msg = f"expected a value and its error, such as $0.1255\\pm0.0009$, not {cell!r}"
        raise ValueError(msg)
    return float(match[1]), float(match[2])


def _row(line: str) -> Row:
    cells = line.removesuffix("\\\\").split("&")
    if len(cells) != 11:  # noqa: PLR2004 - the table's columns
        msg = f"expected 11 columns, not {len(cells)}: {line!r}"
        raise ValueError(msg)
    name, a, e, i, node, periapsis, t_p, period, kind, m_k, _scale = (c.strip() for c in cells)
    a_value, a_error = _value(a)
    e_value, e_error = _value(e)
    t_p_value, t_p_error = _value(t_p)
    open_orbit = period == "$N.A..$"
    if open_orbit != (e_value >= 1):
        msg = f"{name}: a period is given only for a closed orbit"
        raise ValueError(msg)
    return (
        name,
        a_value,
        a_error,
        e_value,
        e_error,
        _value(i)[0],
        _value(node)[0],
        _value(periapsis)[0],
        t_p_value,
        t_p_error,
        None if open_orbit else _value(period)[0],
        kind if kind in {"e", "l"} else None,
        float(m_k),
    )


def parse_orbits(tex: str) -> list[Row]:
    """Read the rows of the paper's table of orbits (``orbitsTable``), in its order."""
    start = tex.index("\\label{orbitsTable}")
    body = tex[tex.index("\\hline", start) + len("\\hline") : tex.index("\\end{tabular}", start)]
    return [_row(line.strip()) for line in body.splitlines() if line.strip()]


def paper_tex(archive: bytes) -> str:
    """Read the paper's LaTeX from arXiv's gzipped tar, unpacking nothing to disk."""
    with tarfile.open(fileobj=io.BytesIO(archive), mode="r:gz") as tar:
        member = tar.extractfile("paper.tex")
        if member is None:
            msg = "the paper's source has no paper.tex"
            raise ValueError(msg)
        return member.read().decode("utf-8")


def manifest(rows: list[Row]) -> Manifest:
    """Describe the orbits as served."""
    return {
        "schemaVersion": 1,
        "sources": list(SOURCES),
        "credit": CREDIT,
        "licence": "facts from a published table; the paper's source is under arXiv's licence",
        "accessed": ACCESSED,
        "changes": CHANGES,
        "massMillionSuns": MASS_MILLION_SUNS,
        "distanceKpc": DISTANCE_KPC,
        "units": UNITS,
        "columns": ["star", *UNITS],
        "stars": rows,
    }


def fetch_s_stars(public: Path, cache: Path) -> Manifest:  # pragma: no cover - needs network
    """Read the paper's source (kept in ``cache``) and write ``s-stars.json``."""
    import json  # noqa: PLC0415

    from histeclipse_pipeline.skycultures import (  # noqa: PLC0415
        _download,  # pyright: ignore[reportPrivateUsage]
    )

    cache.mkdir(parents=True, exist_ok=True)
    kept = cache / "arxiv-1611.09144.tar.gz"
    if not kept.exists():
        _ = kept.write_bytes(_download(SOURCE_URL))
    archive = verified(kept.read_bytes(), SOURCE_SHA256, "the S-stars paper's source")
    result = manifest(parse_orbits(paper_tex(archive)))
    path = public / "data" / "s-stars.json"
    _ = path.write_text(json.dumps(result, separators=(",", ":"), ensure_ascii=False) + "\n")
    return result
