"""The heliosphere's edges (#1329): where the Voyagers crossed them, from JPL Horizons.

The Sun's wind blows out until, slowed by the gas between the stars, it drops below the speed of
sound at the termination shock, and the heliopause beyond is where the Sun's wind ends and the
interstellar medium begins. Both are known where the two Voyagers crossed them, each date from
the papers that reported it: Voyager 1 the shock on 16 December 2004 (Stone and others 2005) and
the heliopause on 25 August 2012 (Stone and others 2013); Voyager 2 the shock on 30 August 2007
(Stone and others 2008) and the heliopause on 5 November 2018 (Stone and others 2019).

This takes where each craft was then from Horizons (Voyager 1 is -31, Voyager 2 -32), from the
Sun, and writes them with the direction the interstellar wind comes from, as IBEX measured it
(McComas and others 2015: ecliptic longitude 255.7 degrees, latitude 5.1, J2000).
"""

from __future__ import annotations

import json
import math
from dataclasses import dataclass
from typing import TYPE_CHECKING

from histeclipse_pipeline.comets import KM_PER_AU, cached
from histeclipse_pipeline.julian_day import Calendar, CalendarDate, julian_day
from histeclipse_pipeline.moon_orbits import parse_states
from histeclipse_pipeline.planets import horizons_url

if TYPE_CHECKING:
    from pathlib import Path

#: Where the interstellar wind comes from: ecliptic longitude and latitude, J2000, degrees.
UPWIND = (255.7, 5.1)


@dataclass(frozen=True)
class Crossing:
    """A Voyager's crossing of an edge: which craft, which edge, when, and who reported it."""

    craft: str
    command: str
    boundary: str
    date: tuple[int, int, int]
    source: str


CROSSINGS = (
    Crossing("Voyager 1", "-31", "termination-shock", (2004, 12, 16), "stone2005"),
    Crossing("Voyager 2", "-32", "termination-shock", (2007, 8, 30), "stone2008"),
    Crossing("Voyager 1", "-31", "heliopause", (2012, 8, 25), "stone2013"),
    Crossing("Voyager 2", "-32", "heliopause", (2018, 11, 5), "stone2019"),
)


def crossing_day(crossing: Crossing) -> float:
    """Give the crossing's day, noon, as a TT Julian Day (its hour is not known closer)."""
    year, month, day = crossing.date
    return julian_day(CalendarDate(year, month, day + 0.5, Calendar.GREGORIAN))


def crossing_json(crossing: Crossing, km: tuple[float, float, float]) -> dict[str, object]:
    """Write a crossing as the site reads it: its place from the Sun, ICRF km, and its distance."""
    return {
        "craft": crossing.craft,
        "boundary": crossing.boundary,
        "date": "-".join(f"{part:02d}" for part in crossing.date),
        "jdTT": crossing_day(crossing),
        "km": [round(x) for x in km],
        "distanceAu": round(math.hypot(*km) / KM_PER_AU, 1),
        "source": crossing.source,
    }


def fetch_heliosphere(path: Path, cache: Path) -> list[str]:  # pragma: no cover - network
    """Take each crossing's place from Horizons and write the edges' file to ``path``."""
    written: list[dict[str, object]] = []
    report: list[str] = []
    for crossing in CROSSINGS:
        url = horizons_url(
            crossing.command, [crossing_day(crossing)], "500@10", table="2", csv=False
        )
        state = parse_states(cached(url, cache))[0]
        entry = crossing_json(crossing, state.r)
        written.append(entry)
        report.append(f"{crossing.craft} {crossing.boundary}: {entry['distanceAu']} AU")
    data = {
        "schemaVersion": 1,
        "sources": ["jplHorizonsCraft"],
        "credit": "JPL Horizons, NASA/JPL",
        "licence": "NASA/JPL, public domain",
        "accessed": "2026-11-29",
        "changes": (
            "Where each Voyager was on the day it crossed each edge, from Horizons; the dates and "
            "the wind's direction are from the papers each crossing names; the day given as "
            "accessed is the day this file was last written"
        ),
        "source": "https://ssd.jpl.nasa.gov/horizons/",
        "upwind": {"longitude": UPWIND[0], "latitude": UPWIND[1], "source": "mccomas2015"},
        "crossings": written,
    }
    _ = path.write_text(json.dumps(data, indent=2) + "\n")
    return report
