"""Every craft sent beyond Earth orbit, and those that set out but never left (#350).

The record is Jonathan McDowell's General Catalog of Artificial Space Objects (GCAT,
planet4589.org, CC BY 4.0: credited wherever it is shown), cross-checked against NASA NSSDCA's
Chronology of Lunar and Planetary Exploration (public domain):

- GCAT's Deep Space Catalog lists every object that left Earth orbit. Its payloads are the
  craft kept here (not rocket stages, covers or other parts), each with its phases: one for
  each stretch about one central body (Earth, the Sun, the Moon, a planet), with when it
  began and ended, the event that ended it (escape to another body's sphere, landing,
  impact, still in orbit…) and where it went next. The phases come from the Deep Space
  Catalog and GCAT's lunar-planetary and heliocentric registers; a landing's place, from its
  lander catalog. Craft that stayed far out in Earth orbit (Vela, IMP, Spektr-R) are left out.
- NSSDCA's chronology gives each lunar and planetary mission's objective and outcome in a
  phrase ("Mars Flyby (Contact Lost)"), kept with the craft it names. Its entries that never
  left Earth orbit (failures at launch, probes stranded in parking orbit) are kept too: they
  set out, and the record would be poorer without them.

GCAT's dates are kept as it writes them, to the minute where it knows them, a "?" where it
is unsure. Both sources change over time, so each is pinned by checksum and kept in the cache:
a fresh download needs fresh pins.
"""

from __future__ import annotations

import csv
import html
import io
import json
import re
from dataclasses import dataclass
from datetime import date
from typing import TYPE_CHECKING

from histeclipse_pipeline.planet_maps import checked, download

if TYPE_CHECKING:
    from pathlib import Path

GCAT = "https://planet4589.org/space/gcat/tsv/cat"
#: GCAT's files used, pinned as downloaded on 2026-11-29.
GCAT_FILES = {
    "deepcat.tsv": "94ccba88ab8da21c213fc4734a8d5840982a53d1f7ed397bb4b7b5ec10b51bb2",
    "lprcat.tsv": "70e1557578bb065441bb71ddb39eafa10d47d0841d12167ea4ba152caf61c39b",
    "hcocat.tsv": "e4f2ba46055441c30ebdcceb327cf05adb170659b18832995b3f0020624001e8",
    "landercat.tsv": "a84a09e6c3fbfd30860b62db5387ed031bbaa2cc5c8b9910c773ebe3c1a592ba",
}
CHRONOLOGY = "https://nssdc.gsfc.nasa.gov/planetary/chronology.html"
#: The chronology as it read until NSSDCA redesigned it in November 2026: the new page builds its
#: list in the browser from ``chronology.xml``, which has no outcome phrase ("Launch Failure"),
#: and the never-left missions are read from those phrases. The Internet Archive's copy of
#: 7 October 2026 is the very file pinned on 2026-11-09, and an archived copy does not change.
CHRONOLOGY_ARCHIVE = (
    "https://web.archive.org/web/20261007070208id_/"
    "https://nssdc.gsfc.nasa.gov/planetary/chronology.html"
)
CHRONOLOGY_SHA256 = "13aa1307faa5bdb15c09224fbe944041ca49d3563f128f6cd69ae1988279f0c7"
#: Where a craft that left Earth orbit was bound: GCAT's destinations beyond it.
BEYOND = {"Luna", "HCO", "SEL1", "SEL2", "EML1", "EML2"}
MONTHS = {
    name: index + 1
    for index, name in enumerate(
        ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    )
}
LONG_MONTHS = {
    name: index + 1
    for index, name in enumerate(
        [
            "January",
            "February",
            "March",
            "April",
            "May",
            "June",
            "July",
            "August",
            "September",
            "October",
            "November",
            "December",
        ]
    )
}
#: Crewed flights neither source marks so: GCAT types Artemis II's Orion as any payload, and
#: NSSDCA's chronology ends before its flight (crewed, round the Moon, April 2026).
CREWED = {"2026-069A"}
#: Characters of an ISO date to the day: "1977-08-20".
ISO_DAY = 10
#: A launch's tag, the start of each of its pieces' designations: "1969-059".
LAUNCH_TAG = 8
#: An outcome that means the craft never left Earth orbit: failed at launch, or "Attempted"
#: and found among no craft that left.
NEVER_LEFT = re.compile(r"launch failure|^attempted", re.IGNORECASE)
#: The chronology's Earth orbiters (Sputnik 1, Hubble), which are not ours.
EARTH_ORBITER = re.compile(r"earth orbit", re.IGNORECASE)
#: A COSPAR designation as NSSDCA files craft under it: "1977-076A". GCAT writes the early ones
#: the old way ("1959 MU 1"), and its parts without the letter ("1969-059"); NSSDCA has neither.
NSSDCA_DESIGNATION = re.compile(r"^\d{4}-\d{3}[A-Z]+$")
#: NSSDCA's identifiers for early craft its chronology of the Moon and planets leaves out.
NSSDCA_IDS = {"1960 ALP 1": "1960-001A"}  # Pioneer 5, round the Sun


# The craft in the layer that never left Earth orbit (#795), each a named exception, entered by
# hand from its row in GCAT's satellite catalogue (satcat.tsv, as updated 2026-11-15; the
# telescopes after Hubble as updated 2026-11-18, #849): set free on its SDate, its orbit as first
# measured (ODate, Perigee, Apogee, Inc). Hubble first; then the space telescopes in Earth orbit
# the Telescopes layer shows (#849), each ending, where it has, when its science did (the site's
# telescope record, public/data/telescopes.json), not when it fell.
ABOUT_EARTH: list[dict[str, object]] = [
    {
        "id": "S20580",
        "name": "Hubble Space Telescope",
        "cospar": "1990-037B",
        "nssdc": "1990-037B",
        "launchTag": "1990-037",
        "launch": "1990-04-24",
        "owner": "GSFC",
        "state": "US",
        "crewed": False,
        "part": False,
        "parent": None,
        "phases": [["Earth", "1990-04-25T12:49?", None, "O", "-"]],
        "orbit": {
            "perigeeKm": 611,
            "apogeeKm": 620,
            "inclinationDeg": 28.47,
            "measured": "1990-05-24",
        },
    },
    {
        "id": "S13777",
        "name": "IRAS",
        "cospar": "1983-004A",
        "nssdc": "1983-004A",
        "launchTag": "1983-004",
        "launch": "1983-01-26",
        "owner": "JPL/NIVR",
        "state": "US",
        "crewed": False,
        "part": False,
        "parent": None,
        "phases": [["Earth", "1983-01-26T03:19", "1983-11-21", "O", "-"]],
        "orbit": {
            "perigeeKm": 893,
            "apogeeKm": 911,
            "inclinationDeg": 99.11,
            "measured": "1983-03-04",
        },
    },
    {
        "id": "S20169",
        "name": "Hipparcos",
        "cospar": "1989-062B",
        "nssdc": "1989-062B",
        "launchTag": "1989-062",
        "launch": "1989-08-08",
        "owner": "ESA",
        "state": "I-ESA",
        "crewed": False,
        "part": False,
        "parent": None,
        "phases": [["Earth", "1989-08-08T23:50", "1993-08-15", "O", "-"]],
        "orbit": {
            "perigeeKm": 514,
            "apogeeKm": 35890,
            "inclinationDeg": 7.33,
            "measured": "1990-08-07",
        },
    },
    {
        "id": "S20322",
        "name": "COBE",
        "cospar": "1989-089A",
        "nssdc": "1989-089A",
        "launchTag": "1989-089",
        "launch": "1989-11-18",
        "owner": "GSFC",
        "state": "US",
        "crewed": False,
        "part": False,
        "parent": None,
        "phases": [["Earth", "1989-11-18T15:35", "1993-12-23", "O", "-"]],
        "orbit": {
            "perigeeKm": 886,
            "apogeeKm": 896,
            "inclinationDeg": 99.02,
            "measured": "1989-12-19",
        },
    },
    {
        "id": "S21225",
        "name": "Compton Gamma Ray Observatory",
        "cospar": "1991-027B",
        "nssdc": "1991-027B",
        "launchTag": "1991-027",
        "launch": "1991-04-05",
        "owner": "GSFC",
        "state": "US",
        "crewed": False,
        "part": False,
        "parent": None,
        "phases": [["Earth", "1991-04-07T11:57", "2000-06-04", "O", "-"]],
        "orbit": {
            "perigeeKm": 441,
            "apogeeKm": 455,
            "inclinationDeg": 28.47,
            "measured": "1991-05-05",
        },
    },
    {
        "id": "S25867",
        "name": "Chandra X-ray Observatory",
        "cospar": "1999-040B",
        "nssdc": "1999-040B",
        "launchTag": "1999-040",
        "launch": "1999-07-23",
        "owner": "MSFC",
        "state": "US",
        "crewed": False,
        "part": False,
        "parent": None,
        "phases": [["Earth", "1999-07-23T13:49", None, "O", "-"]],
        "orbit": {
            "perigeeKm": 9999,
            "apogeeKm": 138826,
            "inclinationDeg": 28.56,
            "measured": "1999-08-27",
        },
    },
    {
        "id": "S25989",
        "name": "XMM-Newton",
        "cospar": "1999-066A",
        "nssdc": "1999-066A",
        "launchTag": "1999-066",
        "launch": "1999-12-10",
        "owner": "ESA",
        "state": "I-ESA",
        "crewed": False,
        "part": False,
        "parent": None,
        "phases": [["Earth", "1999-12-10T15:01", None, "O", "-"]],
        "orbit": {
            "perigeeKm": 7079,
            "apogeeKm": 114028,
            "inclinationDeg": 38.49,
            "measured": "2000-01-09",
        },
    },
    {
        "id": "S28485",
        "name": "Neil Gehrels Swift Observatory",
        "cospar": "2004-047A",
        "nssdc": "2004-047A",
        "launchTag": "2004-047",
        "launch": "2004-11-20",
        "owner": "GSFC",
        "state": "US",
        "crewed": False,
        "part": False,
        "parent": None,
        "phases": [["Earth", "2004-11-20T18:36", "2026-10-20", "O", "-"]],
        "orbit": {
            "perigeeKm": 584,
            "apogeeKm": 604,
            "inclinationDeg": 20.56,
            "measured": "2004-11-21",
        },
    },
    {
        "id": "S33053",
        "name": "Fermi Gamma-ray Space Telescope",
        "cospar": "2008-029A",
        "nssdc": "2008-029A",
        "launchTag": "2008-029",
        "launch": "2008-06-11",
        "owner": "GSFC",
        "state": "US",
        "crewed": False,
        "part": False,
        "parent": None,
        "phases": [["Earth", "2008-06-11T17:20", None, "O", "-"]],
        "orbit": {
            "perigeeKm": 542,
            "apogeeKm": 561,
            "inclinationDeg": 25.58,
            "measured": "2008-06-19",
        },
    },
    {
        "id": "S38358",
        "name": "NuSTAR",
        "cospar": "2012-031A",
        "nssdc": "2012-031A",
        "launchTag": "2012-031",
        "launch": "2012-06-13",
        "owner": "GSFC/JPL",
        "state": "US",
        "crewed": False,
        "part": False,
        "parent": None,
        "phases": [["Earth", "2012-06-13T16:13", None, "O", "-"]],
        "orbit": {
            "perigeeKm": 614,
            "apogeeKm": 633,
            "inclinationDeg": 6.02,
            "measured": "2012-06-17",
        },
    },
]


def gcat_rows(text: str) -> list[dict[str, str]]:
    """Read a GCAT table: its header row starts with '#', its notes with '# '."""
    lines = [line for line in text.splitlines() if not line.startswith("# ")]
    reader = csv.DictReader(io.StringIO("\n".join(lines)), delimiter="\t")
    return [
        {key.lstrip("#").strip(): (value or "").strip() for key, value in row.items() if key}
        for row in reader
    ]


def gcat_date(text: str) -> str | None:
    """Turn a GCAT vague date ("1977 Aug 22 0824", "1979 May?", "-") into ISO, "?" kept."""
    text = text.strip()
    if text in {"", "-"}:
        return None
    unsure = "?" if "?" in text else ""
    match = re.match(r"(\d{4})(?: (\w{3}))?(?: +(\d{1,2}))?(?: (\d{2})(\d{2}))?", text)
    if match is None:
        msg = f"not a GCAT date: {text!r}"
        raise ValueError(msg)
    year, month, day, hour, minute = match.groups()
    out = year
    if month is not None:
        out += f"-{MONTHS[month]:02d}"
        if day is not None:
            out += f"-{int(day):02d}"
            if hour is not None and minute is not None:
                out += f"T{hour}:{minute}"
    return out + unsure


@dataclass(frozen=True)
class Chronicle:
    """An entry of NSSDCA's chronology: the craft, its launch, objective and outcome."""

    name: str
    launch: str
    about: str
    #: NSSDCA's identifier: the COSPAR one for craft that reached orbit.
    nssdc: str | None
    #: The craft it names in its text too, each linked: Venera 9's orbiter and lander.
    parts: tuple[str, ...] = ()


def chronicles(text: str) -> list[Chronicle]:
    """Read NSSDCA's chronology: a linked name, then "- 23 September 1958 - objective"."""
    entries: list[Chronicle] = []
    # The outcome follows in brackets in its own <font> tag; the entry ends at <br>, a line
    # or more on where it links its parts ("Venus <a>Orbiter</a> and <a>Lander</a>").
    link = r'<a href="[^"]*?(?:id=([^"&]+))?"[^>]*>([^<]+)</a>\s*(?:<[^>]+>\s*)*-\s*'
    launched = r"(\d{1,2})?\s*([A-Z][a-z]+)\s+(\d{4})\s*-\s*([\s\S]+?)<br>"
    pattern = re.compile(link + launched)
    for match in pattern.finditer(text):
        nssdc, name, day, month, year, about = match.groups()
        if month not in LONG_MONTHS:
            continue
        launch = f"{year}-{LONG_MONTHS[month]:02d}" + (f"-{int(day):02d}" if day else "")
        entries.append(
            Chronicle(
                name=html.unescape(name).strip(),
                launch=launch,
                about=re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", about))).strip(),
                nssdc=nssdc.strip() if nssdc else None,
                parts=tuple(re.findall(r'id=([^"&]+)"', about)),
            )
        )
    return entries


def coordinate(text: str) -> float | None:
    """Read a landing's latitude or longitude: "-" where unknown, "2?" where unsure."""
    value = text.strip().rstrip("?")
    return None if value in {"", "-"} else float(value)


def phase(row: dict[str, str]) -> list[object]:
    """Write a phase as the site reads it: [body, start, end, how it ended, where next]."""
    return [
        row["Primary"],
        gcat_date(row["SDate"]),
        gcat_date(row["DDate"]),
        row["Status"],
        row["Dest"],
    ]


def craft_record(
    deep: list[dict[str, str]],
    registers: list[dict[str, str]],
    landings: list[dict[str, str]],
    chronology: list[Chronicle],
) -> tuple[list[dict[str, object]], list[dict[str, object]]]:
    """Gather each craft that left Earth orbit with its phases, and those that never left.

    A craft NSSDCA's chronology names is kept even if it never left Earth's sphere: Zond 4
    and Peregrine flew out to the Moon's distance and fell back. The chronology's mission
    name ("Apollo 11") goes to the craft, to the parts it set loose (Sojourner), and, for a
    crewed mission, to all its craft (Columbia, Eagle); not to others that shared its rocket
    (the CubeSats launched with Artemis I have their own).
    """
    phases: dict[str, list[dict[str, str]]] = {}
    for row in [*deep, *registers]:
        phases.setdefault(row["JCAT"], []).append(row)
    landed = {row["JCAT"]: row for row in landings}
    payloads: list[dict[str, object]] = []
    seen: set[str] = set()
    for row in deep:
        jcat = row["JCAT"]
        if not row["Type"].startswith("P") or jcat in seen:
            continue
        seen.add(jcat)
        payloads.append(craft_entry(row, phases[jcat], landed.get(jcat)))
    kept = {str(entry["id"]) for entry in payloads if entry.pop("left")}
    piloted = {str(entry["id"]) for entry in payloads if entry.pop("piloted")}
    never: list[dict[str, object]] = []
    claimed: set[str] = set()
    for chronicle in chronology:
        found = matching(chronicle, [c for c in payloads if c["id"] not in claimed])
        if found is not None:
            claimed.add(str(found["id"]))
            kept.add(str(found["id"]))
            _ = found.setdefault("about", chronicle.about)
            found["nssdc"] = page(found, chronicle)
            crewed = "crewed" in chronicle.about.lower()
            for entry in payloads:
                ours = entry is found or bool(entry["part"]) or crewed
                if entry["launchTag"] == found["launchTag"] and ours:
                    _ = entry.setdefault("mission", chronicle.name)
                    if crewed and entry["id"] in piloted:
                        entry["crewed"] = True
            continue
        if EARTH_ORBITER.search(chronicle.about) or NEVER_LEFT.search(chronicle.about) is None:
            continue
        never.append(
            {
                "name": chronicle.name,
                "launch": chronicle.launch,
                "about": chronicle.about,
                "nssdc": chronicle.nssdc,
            }
        )
    craft = [entry for entry in payloads if entry["id"] in kept]
    pieces = {row["JCAT"]: row["Piece"] for row in [*deep, *registers, *landings]}
    carried_by(craft, pieces)
    return craft, never


def page(found: dict[str, object], chronicle: Chronicle) -> object:
    """Give NSSDCA's identifier for a craft the chronology names: the chronicle's.

    Unless the craft is one of the parts it links by its own: Venera 9's orbiter, its lander
    linked first.
    """
    if chronicle.nssdc is None or found["cospar"] in chronicle.parts:
        return found["nssdc"]
    return chronicle.nssdc


def carried_by(craft: list[dict[str, object]], pieces: dict[str, str]) -> None:
    """Give a craft NSSDCA has no page for its carrier's: Pragyan Chandrayaan-3's.

    The carrier is the craft that set it loose, else the one launched with it, or with what set
    it loose (Eagle's ascent stage left the Moon from its descent stage, launched with Apollo
    11), that is not a part of another; else the craft itself as it was launched.
    """
    by_id = {entry["id"]: entry for entry in craft}
    for entry in craft:
        if entry["nssdc"] is not None:
            continue
        parent = by_id.get(entry["parent"])
        tags = {entry["launchTag"], pieces.get(str(entry["parent"]), "")[:LAUNCH_TAG]}
        mates = [
            other
            for other in craft
            if other["launchTag"] in tags and not other["part"] and other["nssdc"] is not None
        ]
        carrier = parent if parent is not None and parent["nssdc"] is not None else None
        if carrier is None and mates:
            carrier = mates[0]
        if carrier is None:
            # The same craft again, as GCAT writes it after it left the Moon: Luna 16's capsule.
            carrier = next(
                (o for o in craft if o["name"] == entry["name"] and o["nssdc"] is not None), None
            )
        if carrier is not None:
            entry["nssdc"] = carrier["nssdc"]


def craft_entry(
    row: dict[str, str], rows: list[dict[str, str]], landing: dict[str, str] | None
) -> dict[str, object]:
    """One craft as the site reads it, with whether it left Earth orbit (taken out after)."""
    ordered = sorted(rows, key=lambda r: gcat_date(r["SDate"]) or "")
    entry: dict[str, object] = {
        "id": row["JCAT"],
        "name": row["Name"],
        "cospar": row["Piece"],
        # NSSDCA's identifier, for its page on the craft: the COSPAR one where NSSDCA writes it
        # so; else the chronology's, or its carrier's (`craft_record`, `carried_by`).
        "nssdc": row["Piece"]
        if NSSDCA_DESIGNATION.match(row["Piece"])
        else NSSDCA_IDS.get(row["Piece"]),
        "launchTag": row["Launch_Tag"],
        "launch": gcat_date(row["LDate"]),
        "owner": row["Owner"],
        "state": row["State"],
        # Crewed: GCAT marks a craft that carried people with "H" second; a crewed vehicle that
        # can (a lunar module) with "P", crewed on a crewed mission (`craft_record`).
        "crewed": row["Type"][1:2] == "H" or row["Piece"] in CREWED,
        "piloted": row["Type"][1:2] == "P",
        # A part of a craft, carried and set loose (a lander, a probe, a cruise stage).
        "part": row["Type"][1:2] == "X",
        # A craft carried and set loose by another (Huygens by Cassini), and the other.
        "parent": row["Parent"] if row["Parent"].startswith("D") else None,
        "phases": [phase(r) for r in ordered],
        "left": any(
            r["Primary"] != "Earth" or r["Dest"] in BEYOND or r["Status"] in {"EO", "EAO"}
            for r in rows
        ),
    }
    if landing is not None:
        entry["landing"] = {
            "world": landing["World"],
            "lat": coordinate(landing["Lat"]),
            "lon": coordinate(landing["Lon"]),
            "date": gcat_date(landing["LandDate"]),
            "site": landing["LSite"],
        }
    return entry


def words(name: str) -> set[str]:
    """Give a name's words, lower case, for matching names written differently."""
    return {word for word in re.split(r"[^a-z0-9]+", name.lower()) if len(word) > 1}


def matching(chronicle: Chronicle, craft: list[dict[str, object]]) -> dict[str, object] | None:
    """Find the craft a chronicle is about: by designation, else by launch day and name.

    GCAT writes the early craft's designations the old way ("1959 MU 1"), and NSSDCA gives
    recent ones its own ("PEREGRN-1"), so those are found by their launch day, a day either
    side for time zones. Of several that day: the crewed one, for a crewed mission; else one
    named alike that is not a part of another (Apollo 13's experiments are named "Apollo 13"
    too); else the first that is not a part (a cruise stage, a lander).
    """
    keys = {chronicle.nssdc, *chronicle.parts}
    by_designation = [c for c in craft if c["cospar"] in keys]
    if by_designation:
        return by_designation[0]
    day = [c for c in craft if near_day(str(c["launch"]), chronicle.launch)]
    if not day:
        return None
    crewed = "crewed" in chronicle.about.lower()

    def rank(c: dict[str, object]) -> tuple[bool, bool, bool]:
        named = bool(words(str(c["name"])) & words(chronicle.name))
        return (crewed and bool(c["crewed"]), named and not c["part"], not c["part"])

    return max(day, key=rank)


def near_day(launch: str, day: str) -> bool:
    """Whether a launch (ISO, maybe with a time) falls within a day of ``day`` (ISO date)."""
    if len(day) < ISO_DAY or len(launch) < ISO_DAY:
        return launch.startswith(day)
    one = date.fromisoformat(launch[:ISO_DAY])
    other = date.fromisoformat(day[:ISO_DAY])
    return abs((one - other).days) <= 1


def fetch_spacecraft(path: Path, cache: Path) -> tuple[int, int]:  # pragma: no cover - network
    """Download the sources once into ``cache`` and write the record to ``path``."""
    texts: dict[str, str] = {}
    for name, sha256 in GCAT_FILES.items():
        file = cache / name
        if not file.exists():
            download(f"{GCAT}/{name}", file)
        texts[name] = checked(file, sha256).read_text(encoding="utf-8")
    page = cache / "chronology.html"
    if not page.exists():
        download(CHRONOLOGY_ARCHIVE, page)
    chronology = chronicles(checked(page, CHRONOLOGY_SHA256).read_text(encoding="latin-1"))
    craft, never = craft_record(
        gcat_rows(texts["deepcat.tsv"]),
        gcat_rows(texts["lprcat.tsv"]) + gcat_rows(texts["hcocat.tsv"]),
        gcat_rows(texts["landercat.tsv"]),
        chronology,
    )
    data = {
        "schemaVersion": 2,
        "sources": ["gcat", "nssdcaChronology"],
        "credit": (
            "Jonathan McDowell's GCAT (General Catalog of Artificial Space Objects), and NASA "
            "NSSDCA's Chronology of Lunar and Planetary Exploration"
        ),
        "licence": "CC BY 4.0 (GCAT); NASA, public domain (NSSDCA)",
        "accessed": "2026-11-29",
        "changes": (
            "The craft that left Earth orbit, with their phases, and the missions that set out "
            "but never left, each with NSSDCA's phrase for its outcome; the day given as "
            "accessed is the day this file was last written"
        ),
        # Version 1 kept these under ``sources``, where the header's list of ids now is.
        "links": {"gcat": "https://planet4589.org/space/gcat/", "nssdca": CHRONOLOGY},
        "craft": craft,
        "aboutEarth": ABOUT_EARTH,
        "neverLeft": never,
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    return len(craft), len(never)
