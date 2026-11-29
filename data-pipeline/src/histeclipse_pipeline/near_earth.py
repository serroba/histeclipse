"""Near-Earth asteroids no steady orbit holds (#1329): Apophis, Bennu, Ryugu, piece by piece.

The asteroids' file fits each body one mean orbit (`asteroids.py`). For these three it cannot
hold: each passes near Earth now and then, and each pass turns its orbit, so one mean orbit strays
10 to 80 degrees from JPL's place within 1900 to 2100. Here each is instead given a run of short
orbits: the osculating orbit JPL Horizons has at the middle of each piece of time, held for that
piece. A piece starts two years long and is halved until its orbit, checked against Horizons at
moments across it, is within ``WITHIN`` degrees of JPL's place, seen from the Sun; the pieces are
shortest about a close pass, such as Apophis's of 13 April 2029, some 38,000 km from Earth.

The orbits are written as the comets' are (`comets.py`): heliocentric, on the ecliptic of J2000.
"""

from __future__ import annotations

import json
import random
from dataclasses import dataclass
from typing import TYPE_CHECKING

from histeclipse_pipeline.comets import (
    KM_PER_AU,
    Elements,
    angle_off,
    cached,
    elements_row,
    elements_url,
    position,
)
from histeclipse_pipeline.moon_orbits import State, parse_states
from histeclipse_pipeline.planets import horizons_url

if TYPE_CHECKING:
    from pathlib import Path

#: 1900 January 1 to 2100 January 1 (TT Julian Days), as the asteroids' near-Earth fits.
YEARS = (2415020.5, 2488069.5)
#: A piece's first length, days.
FIRST = 730.5
#: A piece is halved until its orbit is this near JPL's place, degrees, seen from the Sun...
WITHIN = 0.2
#: ...or until it is this short, days.
SHORTEST = 4.0
#: Moments a piece is checked at.
CHECKS = 12
CHECK_SEED = 1329


@dataclass(frozen=True)
class Body:
    """A near-Earth asteroid drawn piece by piece: its number, name, size and whose size it is."""

    number: str
    name: str
    diameter: float
    sized: str


BODIES = (
    # Sizes from JPL's Small-Body Database, which credits Brozovic and others (2018) for
    # Apophis's, Daly and others (2020) for Bennu's, Watanabe and others (2019) for Ryugu's.
    Body("99942", "Apophis", 0.34, "jplSbdb"),
    Body("101955", "Bennu", 0.484, "jplSbdb"),
    Body("162173", "Ryugu", 0.896, "jplSbdb"),
)


@dataclass(frozen=True)
class Piece:
    """A piece of time and the orbit held for it, with its worst error, degrees."""

    start: float
    stop: float
    elements: Elements
    off: float


def check_moments(start: float, stop: float) -> list[float]:
    """Moments across a piece to check its orbit at: the same each run."""
    picker = random.Random(f"{CHECK_SEED}-{start:.3f}-{stop:.3f}")  # noqa: S311 - reproducible
    return sorted(round(picker.uniform(start, stop), 5) for _ in range(CHECKS))


def first_pieces(
    years: tuple[float, float] = YEARS, length: float = FIRST
) -> list[tuple[float, float]]:
    """Cut the years into pieces of ``length`` days, the last shorter if need be."""
    start, stop = years
    pieces: list[tuple[float, float]] = []
    while start < stop:
        pieces.append((start, min(start + length, stop)))
        start += length
    return pieces


def worst_off(elements: Elements, truth: list[State]) -> float:
    """Give how far an orbit strays from Horizons' places at worst, seen from the Sun, degrees."""
    return max(
        angle_off(
            position(elements, s.jd), (s.r[0] / KM_PER_AU, s.r[1] / KM_PER_AU, s.r[2] / KM_PER_AU)
        )
        for s in truth
    )


def piece_json(piece: Piece) -> dict[str, object]:
    """Write a piece as the site reads it."""
    e = piece.elements
    return {
        "fromJdTT": round(piece.start, 3),
        "toJdTT": round(piece.stop, 3),
        "perihelionJdTT": round(e.perihelion, 5),
        "qAu": round(e.q, 10),
        "eccentricity": round(e.e, 10),
        "inclination": round(e.i, 7),
        "node": round(e.node, 7),
        "pericentre": round(e.peri, 7),
        "offDegrees": round(piece.off, 3),
    }


def fit_piece(  # pragma: no cover - needs network access
    number: str, start: float, stop: float, cache: Path
) -> list[Piece]:
    """Give the pieces that hold from ``start`` to ``stop``: this one, or its halves, and so on."""
    middle = (start + stop) / 2
    elements = elements_row(cached(elements_url(f"{number};", middle), cache))
    url = horizons_url(f"{number};", check_moments(start, stop), "500@10", table="2", csv=False)
    off = worst_off(elements, parse_states(cached(url, cache)))
    if off <= WITHIN or stop - start <= SHORTEST:
        return [Piece(start, stop, elements, off)]
    return [*fit_piece(number, start, middle, cache), *fit_piece(number, middle, stop, cache)]


def fetch_near_earth(path: Path, checks: Path, cache: Path) -> list[str]:  # pragma: no cover
    """Fit each body's pieces to Horizons, write them to ``path`` and test places to ``checks``.

    Returns a line a body: how many pieces, and the worst of them.
    """
    bodies: dict[str, object] = {}
    vectors: dict[str, object] = {}
    report: list[str] = []
    for body in BODIES:
        pieces = [
            piece
            for start, stop in first_pieces()
            for piece in fit_piece(body.number, start, stop, cache)
        ]
        bodies[body.number] = {
            "name": body.name,
            "diameterKm": body.diameter,
            "sized": body.sized,
            "segments": [piece_json(piece) for piece in pieces],
        }
        picker = random.Random(body.number)  # noqa: S311 - reproducible sampling
        moments = sorted(round(picker.uniform(*YEARS), 5) for _ in range(24))
        url = horizons_url(f"{body.number};", moments, "500@10", table="2", csv=False)
        truth = parse_states(cached(url, cache))
        vectors[body.number] = [
            {"jdTT": s.jd, "x": round(s.r[0]), "y": round(s.r[1]), "z": round(s.r[2])}
            for s in truth
        ]
        worst = max(piece.off for piece in pieces)
        report.append(f"{body.name}: {len(pieces)} pieces, at worst {worst:.2f} degrees off")
    data = {
        "schemaVersion": 1,
        "sources": ["jplHorizonsAsteroids", "jplSbdb"],
        "credit": "JPL Horizons and JPL's Small-Body Database, NASA/JPL",
        "licence": "NASA/JPL, public domain",
        "accessed": "2026-11-29",
        "changes": (
            "Each body's osculating orbit from Horizons at the middle of each piece of time, held "
            "for that piece and checked against Horizons for this site; the day given as accessed "
            "is the day this file was last written"
        ),
        "source": "https://ssd.jpl.nasa.gov/horizons/",
        "epochFrame": "J2000 ecliptic, heliocentric",
        "bodies": bodies,
    }
    _ = path.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    body_text = {
        "description": (
            "Positions of Apophis, Bennu and Ryugu from the Sun, ICRF, km, geometric, from JPL "
            "Horizons, at moments from 1900 to 2100."
        ),
        "bodies": vectors,
    }
    _ = checks.write_text(json.dumps(body_text, indent=2) + "\n")
    return report
