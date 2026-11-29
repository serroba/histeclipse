"""Comets by apparition (#1329): an orbit for each return, as JPL Horizons has them.

A comet's orbit changes from one return to the next: the planets pull it, and the gas it boils
off near the Sun pushes it. One orbit cannot place Halley's comet in 1066 and in 1986. JPL keeps
a separate solution for each return it has observations of (Horizons' records: thirty for
Halley's, back to 240 BCE, from Yeomans and Kiang's work on the ancient records), and one for
each great comet seen once.

For each solution this takes its osculating elements at its perihelion (the moment the comet is
nearest the Sun) and holds them for half a lap either side, no further than halfway to the next
return's perihelion. A long-period comet's one orbit is held for ten years either side. Each is
then checked against where Horizons, integrating that same solution with the planets' pull, puts
the comet at moments across those years, seen from the Sun: the worst is kept with it, as the
asteroids' fits are (`asteroids.py`). A two-body orbit is good near perihelion, where the comet is
bright, and strays further out, most for comets that pass near Jupiter.

After a periodic comet's newest solution its returns to come, to 2200, are taken from that same
solution, integrated forward by Horizons: each marked as predicted. Where JPL has no solution for
a return (Encke's before 1786), the comet is not drawn.

All elements are heliocentric, on the ecliptic and equinox of J2000, in AU, days and degrees.
"""

from __future__ import annotations

import json
import math
import random
import re
import urllib.parse
from dataclasses import dataclass
from typing import TYPE_CHECKING

from histeclipse_pipeline.julian_day import Calendar, CalendarDate, julian_day
from histeclipse_pipeline.moon_orbits import State, parse_states
from histeclipse_pipeline.planets import HORIZONS_API, horizons_url

if TYPE_CHECKING:
    from collections.abc import Callable
    from pathlib import Path

#: The Sun's GM, AU³/day² (Horizons' Keplerian GM for heliocentric elements).
GM_SUN = 2.9591220828411951e-4
KM_PER_AU = 149_597_870.7
DAYS_PER_YEAR = 365.25
#: A long-period comet's orbit is held this long either side of its perihelion.
SINGLE_YEARS = 10
#: Returns to come are predicted until then (TT Julian Day, 2200 January 1).
PREDICT_UNTIL = 2524593.5
#: Moments an apparition is checked at against Horizons.
CHECKS = 24
CHECK_SEED = 1329
#: An orbit this near a parabola (in eccentricity) is solved as one.
PARABOLIC = 1e-9
#: The ecliptic's obliquity at J2000 (IAU 1976, as Horizons' ecliptic frame), degrees.
OBLIQUITY = 23.4392911


@dataclass(frozen=True)
class Comet:
    """A comet drawn: its key, name, designation, how to find it, and whether it returns."""

    key: str
    name: str
    designation: str
    #: Horizons' lookup: ``DES=1P;`` lists a periodic comet's solutions; a record number picks one.
    query: str
    periodic: bool
    #: Whether its returns to come are predicted (not for a comet that broke up and was lost).
    predict: bool = True


COMETS = (
    Comet("halley", "Halley", "1P/Halley", "DES=1P;", periodic=True),
    Comet("encke", "Encke", "2P/Encke", "DES=2P;", periodic=True),
    Comet("biela", "Biela", "3D/Biela", "DES=3D;", periodic=True, predict=False),
    Comet("tempel-1", "Tempel 1", "9P/Tempel 1", "DES=9P;", periodic=True),
    Comet("pons-brooks", "Pons-Brooks", "12P/Pons-Brooks", "DES=12P;", periodic=True),
    Comet(
        "giacobini-zinner", "Giacobini-Zinner", "21P/Giacobini-Zinner", "DES=21P;", periodic=True
    ),
    Comet("tempel-tuttle", "Tempel-Tuttle", "55P/Tempel-Tuttle", "DES=55P;", periodic=True),
    Comet(
        "churyumov-gerasimenko",
        "Churyumov-Gerasimenko",
        "67P/Churyumov-Gerasimenko",
        "DES=67P;",
        periodic=True,
    ),
    Comet("wild-2", "Wild 2", "81P/Wild 2", "DES=81P;", periodic=True),
    Comet("swift-tuttle", "Swift-Tuttle", "109P/Swift-Tuttle", "DES=109P;", periodic=True),
    Comet("tycho", "Great Comet of 1577", "C/1577 V1", "DES=C/1577 V1;", periodic=False),
    Comet("kirch", "Great Comet of 1680", "C/1680 V1", "DES=C/1680 V1;", periodic=False),
    Comet("flaugergues", "Great Comet of 1811", "C/1811 F1", "DES=C/1811 F1;", periodic=False),
    Comet(
        "great-march-1843",
        "Great March Comet of 1843",
        "C/1843 D1",
        "DES=C/1843 D1;",
        periodic=False,
    ),
    Comet("donati", "Donati", "C/1858 L1", "DES=C/1858 L1;", periodic=False),
    # The brightest of its fragments, A, as Horizons has it.
    Comet(
        "great-september-1882",
        "Great September Comet of 1882",
        "C/1882 R1",
        "90001802;",
        periodic=False,
    ),
    Comet(
        "great-january-1910",
        "Great January Comet of 1910",
        "C/1910 A1",
        "DES=C/1910 A1;",
        periodic=False,
    ),
    Comet("ikeya-seki", "Ikeya-Seki", "C/1965 S1", "90002042;", periodic=False),
    Comet("kohoutek", "Kohoutek", "C/1973 E1", "DES=C/1973 E1;", periodic=False),
    Comet("hyakutake", "Hyakutake", "C/1996 B2", "DES=C/1996 B2;", periodic=False),
    Comet("hale-bopp", "Hale-Bopp", "C/1995 O1", "DES=C/1995 O1;", periodic=False),
    Comet("mcnaught", "McNaught", "C/2006 P1", "DES=C/2006 P1;", periodic=False),
    Comet("neowise", "NEOWISE", "C/2020 F3", "DES=C/2020 F3;", periodic=False),
    Comet("tsuchinshan-atlas", "Tsuchinshan-ATLAS", "C/2023 A3", "DES=C/2023 A3;", periodic=False),
)


@dataclass(frozen=True)
class Elements:
    """Osculating elements at perihelion: AU, degrees; the perihelion's TDB Julian Day."""

    perihelion: float
    q: float
    e: float
    i: float
    node: float
    peri: float

    def period_days(self) -> float | None:
        """Give a lap's length, days, if it is an ellipse."""
        if self.e >= 1:
            return None
        a = self.q / (1 - self.e)
        return 2 * math.pi * math.sqrt(a**3 / GM_SUN)


@dataclass(frozen=True)
class Apparition:
    """One return's orbit, the years it is held for, and which solution it is from."""

    elements: Elements
    start: float
    stop: float
    record: str
    predicted: bool


RECORD = re.compile(r"^\s+(9\d{7})\s+(-?\d+)\s", re.MULTILINE)
FIELD = r"{name}=\s*(-?[\d.]+(?:E[-+]?\d+)?)"


def records(text: str) -> list[str]:
    """Horizons' list of a comet's solutions, oldest first: their record numbers."""
    return [match[1] for match in RECORD.finditer(text)]


def header_field(text: str, name: str) -> float:
    """Read a number from Horizons' elements header: ``EC= .96``; the first, for TP."""
    match = re.search(FIELD.format(name=name), text)
    if match is None:
        msg = f"Horizons header has no {name}"
        raise ValueError(msg)
    return float(match[1])


def elements_row(text: str) -> Elements:
    """Read the first row of Horizons' elements table (comma-separated, AU and days)."""
    if "$$SOE" not in text:
        msg = "Horizons answer has no data block"
        raise ValueError(msg)
    row = text.split("$$SOE", 1)[1].split("$$EOE", 1)[0].strip().splitlines()[0]
    fields = [field.strip() for field in row.split(",")]
    # JDTDB, date, EC, QR, IN, OM, W, Tp, N, MA, TA, A, AD, PR
    e, q, i, node, peri, tp = (float(fields[k]) for k in (2, 3, 4, 5, 6, 7))
    return Elements(perihelion=tp, q=q, e=e, i=i, node=node, peri=peri)


def position(elements: Elements, jd: float) -> tuple[float, float, float]:
    """Where a two-body orbit puts the comet at ``jd``: AU from the Sun, ICRF (as the site)."""
    q, e = elements.q, elements.e
    t = jd - elements.perihelion
    if abs(e - 1) < PARABOLIC:
        # Barker's equation for a parabola: s³ + 3s = W, s the tangent of half the true anomaly.
        w = 3 * math.sqrt(GM_SUN / (2 * q**3)) * t
        y = math.cbrt(w / 2 + math.sqrt(w**2 / 4 + 1))
        s = y - 1 / y
        nu = 2 * math.atan(s)
        r = q * (1 + s * s)
    elif e < 1:
        a = q / (1 - e)
        mean = math.remainder(math.sqrt(GM_SUN / a**3) * t, 2 * math.pi)

        def kepler(x: float) -> float:
            return x - e * math.sin(x) - mean

        anomaly = solve(kepler, -math.pi, math.pi)
        r = a * (1 - e * math.cos(anomaly))
        nu = 2 * math.atan2(
            math.sqrt(1 + e) * math.sin(anomaly / 2), math.sqrt(1 - e) * math.cos(anomaly / 2)
        )
    else:
        a = q / (e - 1)
        mean = math.sqrt(GM_SUN / a**3) * t
        bound = math.asinh(abs(mean) / e) + 2 + abs(math.log1p(abs(mean)))

        def hyperbolic(x: float) -> float:
            return e * math.sinh(x) - x - mean

        anomaly = solve(hyperbolic, -bound - 50, bound + 50)
        r = a * (e * math.cosh(anomaly) - 1)
        nu = 2 * math.atan(math.sqrt((e + 1) / (e - 1)) * math.tanh(anomaly / 2))
    return ecliptic_to_icrf(orbit_to_ecliptic(r, nu, elements))


def solve(function: Callable[[float], float], low: float, high: float) -> float:
    """Find where a rising function crosses 0 between ``low`` and ``high``, by bisection."""
    lo, hi = low, high
    for _ in range(200):
        mid = (lo + hi) / 2
        value = function(mid)
        if value == 0:
            return mid
        if value < 0:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def orbit_to_ecliptic(r: float, nu: float, elements: Elements) -> tuple[float, float, float]:
    """Turn a place on the orbit (distance, true anomaly) into J2000 ecliptic coordinates."""
    node, peri, i = (math.radians(angle) for angle in (elements.node, elements.peri, elements.i))
    u = peri + nu
    x = r * (math.cos(node) * math.cos(u) - math.sin(node) * math.sin(u) * math.cos(i))
    y = r * (math.sin(node) * math.cos(u) + math.cos(node) * math.sin(u) * math.cos(i))
    z = r * math.sin(u) * math.sin(i)
    return x, y, z


def ecliptic_to_icrf(point: tuple[float, float, float]) -> tuple[float, float, float]:
    """Turn J2000 ecliptic coordinates into equatorial (ICRF) ones."""
    x, y, z = point
    eps = math.radians(OBLIQUITY)
    return x, y * math.cos(eps) - z * math.sin(eps), y * math.sin(eps) + z * math.cos(eps)


def windows(found: list[Elements], *, periodic: bool) -> list[tuple[float, float]]:
    """Give the years each orbit is held for: half a lap either side, short of its neighbours'.

    A long-period comet's, ``SINGLE_YEARS`` either side of its perihelion.
    """
    held: list[tuple[float, float]] = []
    for k, elements in enumerate(found):
        lap = elements.period_days()
        half = lap / 2 if periodic and lap is not None else SINGLE_YEARS * DAYS_PER_YEAR
        start, stop = elements.perihelion - half, elements.perihelion + half
        if k > 0:
            start = max(start, (found[k - 1].perihelion + elements.perihelion) / 2)
        if k + 1 < len(found):
            stop = min(stop, (elements.perihelion + found[k + 1].perihelion) / 2)
        held.append((start, stop))
    return held


def check_moments(start: float, stop: float, seed: str) -> list[float]:
    """Moments across an apparition's years to check its orbit at: the same each run."""
    picker = random.Random(f"{CHECK_SEED}-{seed}")  # noqa: S311 - reproducible sampling
    return sorted(round(picker.uniform(start, stop), 5) for _ in range(CHECKS))


def angle_off(a: tuple[float, float, float], b: tuple[float, float, float]) -> float:
    """Give the angle between two directions from the Sun, degrees."""
    dot = sum(x * y for x, y in zip(a, b, strict=True))
    size = math.hypot(*a) * math.hypot(*b)
    return math.degrees(math.acos(max(-1.0, min(1.0, dot / size))))


SPAN = re.compile(
    r"No ephemeris for target .* (prior to|after) (A\.D\.|B\.C\.) "  # noqa: ISC003
    + r"(\d+)-([A-Z]{3})-(\d+) (\d+):(\d+)"
)
MONTHS = ("JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC")
#: The first day of Horizons' Gregorian calendar, 1582 October 15: before it, the Julian.
GREGORIAN_FROM = (1582, 10, 15)


def span_limit(text: str) -> tuple[str, float] | None:
    """Read where a solution's integration ends, if Horizons says the moments fall outside it.

    Returns which side (``prior to`` or ``after``) and the limit's Julian Day (TT).
    """
    match = SPAN.search(text)
    if match is None:
        return None
    side, era, year, month, day, hour, minute = match.groups()
    astronomical = int(year) if era == "A.D." else 1 - int(year)
    fraction = int(day) + (int(hour) + int(minute) / 60) / 24
    number = MONTHS.index(month) + 1
    gregorian = (astronomical, number, int(day)) >= GREGORIAN_FROM
    calendar = Calendar.GREGORIAN if gregorian else Calendar.JULIAN
    jd = julian_day(CalendarDate(astronomical, number, fraction, calendar))
    return side, jd


def clipped(start: float, stop: float, limit: tuple[str, float]) -> tuple[float, float]:
    """Clip an apparition's years to its solution's span: a day inside the limit."""
    side, jd = limit
    return (max(start, jd + 1), stop) if side == "prior to" else (start, min(stop, jd - 1))


def apparition_json(apparition: Apparition, worst: float) -> dict[str, object]:
    """Write an apparition as the site reads it."""
    e = apparition.elements
    return {
        "fromJdTT": round(apparition.start, 3),
        "toJdTT": round(apparition.stop, 3),
        "perihelionJdTT": round(e.perihelion, 5),
        "qAu": round(e.q, 9),
        "eccentricity": round(e.e, 9),
        "inclination": round(e.i, 6),
        "node": round(e.node, 6),
        "pericentre": round(e.peri, 6),
        "record": apparition.record,
        **({"predicted": True} if apparition.predicted else {}),
        "offDegrees": round(worst, 2),
    }


def horizons(command: str, **settings: str) -> str:
    """Build a Horizons query: ``command`` and its settings, each quoted as Horizons wants."""
    query = {"format": "text", "COMMAND": f"'{command}'"}
    query.update({key: f"'{value}'" for key, value in settings.items()})
    return f"{HORIZONS_API}?{urllib.parse.urlencode(query)}"


def elements_url(record: str, jd_tdb: float) -> str:
    """Ask Horizons for a solution's heliocentric ecliptic elements at a moment (TDB)."""
    return horizons(
        record,
        EPHEM_TYPE="ELEMENTS",
        CENTER="500@10",
        REF_PLANE="ECLIPTIC",
        REF_SYSTEM="ICRF",
        OUT_UNITS="AU-D",
        CSV_FORMAT="YES",
        TIME_TYPE="TDB",
        TLIST_TYPE="JD",
        TLIST=f"{jd_tdb:.6f}",
    )


def cached(url: str, cache: Path) -> str:  # pragma: no cover - needs network access
    """Fetch a Horizons answer once, keeping it in ``cache``."""
    import hashlib  # noqa: PLC0415

    from histeclipse_pipeline.asteroids import fetch_text  # noqa: PLC0415

    cache.mkdir(parents=True, exist_ok=True)
    file = cache / f"{hashlib.sha256(url.encode()).hexdigest()[:16]}.txt"
    if not file.exists():
        _ = file.write_text(fetch_text(url))
    return file.read_text()


def at_perihelion(record: str, guess: float, cache: Path) -> Elements:  # pragma: no cover
    """Give a solution's elements at the perihelion nearest ``guess``: asked once, then at it."""
    near = elements_row(cached(elements_url(record, guess), cache))
    return elements_row(cached(elements_url(record, near.perihelion), cache))


def solutions(comet: Comet, cache: Path) -> list[tuple[str, Elements]]:  # pragma: no cover
    """Each solution JPL has for the comet: its record, and its elements at its perihelion."""
    listing = cached(horizons(comet.query, OBJ_DATA="YES", MAKE_EPHEM="NO"), cache)
    found = records(listing) if comet.query.startswith("DES=") else []
    picked = found or [comet.query.rstrip(";")]
    out: list[tuple[str, Elements]] = []
    for record in picked:
        command = f"{record};"
        header = cached(horizons(command, OBJ_DATA="YES", MAKE_EPHEM="NO"), cache)
        tp = header_field(header, "TP")
        rec = re.search(r"Rec #:\s*(\d+)", header)
        number = rec[1] if rec is not None else record
        out.append((number, at_perihelion(f"{number};", tp, cache)))
    return out


def predicted(record: str, last: Elements, cache: Path) -> list[Elements]:  # pragma: no cover
    """Give the returns to come after ``last``, to 2200, from the same solution integrated on."""
    found: list[Elements] = []
    current = last
    while True:
        lap = current.period_days()
        if lap is None or current.perihelion + lap > PREDICT_UNTIL:
            return found
        current = at_perihelion(f"{record};", current.perihelion + lap, cache)
        if current.perihelion > PREDICT_UNTIL:
            return found
        found.append(current)


def checked_states(  # pragma: no cover - needs network access
    record: str, start: float, stop: float, seed: str, cache: Path
) -> tuple[float, float, list[State]]:
    """Where Horizons puts the comet at moments across its years, clipped to its solution's span.

    Returns the years as clipped, and the states.
    """
    for _ in range(3):
        moments = check_moments(start, stop, seed)
        url = horizons_url(f"{record};", moments, "500@10", table="2", csv=False)
        text = cached(url, cache)
        limit = span_limit(text)
        if limit is None:
            return start, stop, parse_states(text)
        start, stop = clipped(start, stop, limit)
    msg = f"{record}: no span inside {start}..{stop}"
    raise ValueError(msg)


def fetch_comets(path: Path, checks: Path, cache: Path) -> list[str]:  # pragma: no cover
    """Take each comet's orbits from Horizons, check them, and write them to ``path``.

    Writes reference positions (the first and last moments checked of each apparition) to
    ``checks``. Returns a line a comet: its apparitions and the worst of them.
    """
    comets: dict[str, object] = {}
    vectors: dict[str, object] = {}
    report: list[str] = []
    for comet in COMETS:
        found = solutions(comet, cache)
        found.sort(key=lambda pair: pair[1].perihelion)
        apparitions = [(record, elements, False) for record, elements in found]
        if comet.periodic and comet.predict:
            last_record, last = found[-1]
            apparitions += [(last_record, e, True) for e in predicted(last_record, last, cache)]
        held = windows([e for _, e, _ in apparitions], periodic=comet.periodic)
        written: list[dict[str, object]] = []
        tested: list[dict[str, float]] = []
        for (record, elements, guessed), years in zip(apparitions, held, strict=True):
            seed = f"{comet.key}-{elements.perihelion:.1f}"
            start, stop, truth = checked_states(record, *years, seed, cache)
            apparition = Apparition(elements, start, stop, record, guessed)
            worst = max(
                angle_off(position(elements, s.jd), (s.r[0], s.r[1], s.r[2])) for s in truth
            )
            written.append(apparition_json(apparition, worst))
            tested += [
                {"jdTT": s.jd, "x": round(s.r[0]), "y": round(s.r[1]), "z": round(s.r[2])}
                for s in (truth[0], truth[-1])
            ]
        comets[comet.key] = {
            "name": comet.name,
            "designation": comet.designation,
            "periodic": comet.periodic,
            "apparitions": written,
        }
        vectors[comet.key] = tested
        worst_of = max(float(str(a["offDegrees"])) for a in written)
        report.append(f"{comet.key}: {len(written)} apparitions, at worst {worst_of} degrees off")
    data = {
        "schemaVersion": 1,
        "sources": ["jplHorizonsComets"],
        "credit": "JPL Horizons, NASA/JPL",
        "licence": "NASA/JPL, public domain",
        "accessed": "2026-11-29",
        "changes": (
            "Each comet's osculating elements at the perihelion of each return, from JPL "
            "Horizons' solution for it, held for the years given and checked against Horizons "
            "for this site; the day given as accessed is the day this file was last written"
        ),
        "source": "https://ssd.jpl.nasa.gov/horizons/",
        "epochFrame": "J2000 ecliptic, heliocentric",
        "comets": comets,
    }
    _ = path.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    body = {
        "description": (
            "Positions of comets from the Sun, ICRF, km, geometric, from JPL Horizons: each "
            "apparition's solution, at the first and last moments it is checked at."
        ),
        "comets": vectors,
    }
    _ = checks.write_text(json.dumps(body, indent=2) + "\n")
    return report
