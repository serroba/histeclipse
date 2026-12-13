"""Measured lead-210 and caesium-137 down five sediment cores (#1657).

The compilation the cores layer reads (doi:10.5194/essd-13-4951-2021) gives each core's marker
depths and average rate, not the activities measured down it. Five of its cores have those
activities published under an open licence, and are kept here, each matched to its core in
cores.json by the core's name and its study's DOI:

- Trondheimsfjord, core MC 99-1: [Milzer et al.](doi:10.5194/cp-10-305-2014) 2014, Climate
  of the Past 10, 305-323, its supplement's table, CC BY 3.0. Excess lead-210 as given.
- Lake Saint-André, core SAN11P1: the data of [Sabatier et al.](doi:10.1073/pnas.1411512111)
  2014 on PANGAEA (doi:10.1594/PANGAEA.836158), CC BY 3.0. Total lead-210 and radium-226 are
  given; the excess is their difference, worked out here, its error the two in quadrature.
- El Bibane Lagoon, core BL12-10: Table 4 of [Affouri et al.](doi:10.5194/cp-13-711-2017)
  2017 on PANGAEA (doi:10.1594/PANGAEA.876042), CC BY 3.0. Its lead-210 column, labelled
  "210Pb", is kept as given: it falls below the radium-226 at depth, so it reads as the excess
  the paper's Figure 10 plots, but the table does not say so; radium-226 is left out.
- Off Fukushima, core 14: [Black & Buesseler](doi:10.5194/bg-11-5123-2014) 2014,
  Biogeosciences 11, 5123-5137, its supplement's Table S6, CC BY 3.0. Excess lead-210 as given;
  the caesium-137 is mostly from the 2011 accident, not the bombs.
- Lake Donguz-Orun: [Alexandrin et al.](doi:10.3389/feart.2018.00158) 2018, Frontiers in
  Earth Science 6, 158, its Table 1, CC BY 4.0. Unsupported (excess) lead-210 as
  given, at the middle of each sampled depth range; the table gives no errors.

The three tables published only in PDFs are typed here from them, row for row; the two on
PANGAEA are fetched as its tab-separated text, pinned by checksum. Activities in Bq/kg (the
papers' mBq/g is the same), depths in centimetres below the core's top.
"""

import datetime as dt
import json
import math
import urllib.request
from dataclasses import dataclass
from typing import TYPE_CHECKING

from histeclipse_pipeline.header import header
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from collections.abc import Callable
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

#: A row: depth (cm), excess lead-210 and its error, caesium-137 and its error (Bq/kg).
Row = tuple[float, float | None, float | None, float | None, float | None]

SAINT_ANDRE_URL = "https://doi.pangaea.de/10.1594/PANGAEA.836158?format=textfile"
SAINT_ANDRE_SHA256 = "73e774f0bc7a9358b022e12aa31b2b060e9e38de6517ad248b77be1c4e845698"
EL_BIBANE_URL = "https://doi.pangaea.de/10.1594/PANGAEA.876042?format=textfile"
EL_BIBANE_SHA256 = "47e08213f120f1c727598df3c3e6740c66061b4b07f402a14774fb3aed03b0ab"

CREDIT = (
    "Measured profiles from five studies' open tables: doi:10.5194/cp-10-305-2014; "
    "PANGAEA doi:10.1594/PANGAEA.836158; PANGAEA doi:10.1594/PANGAEA.876042; "
    "doi:10.5194/bg-11-5123-2014; doi:10.3389/feart.2018.00158"
)
CHANGES = (
    "Five cores' measured excess lead-210 and caesium-137 by depth, matched to cores.json; "
    "Saint-André's excess lead-210 worked out as total lead-210 minus radium-226"
)

#: The Trondheimsfjord study's supplement, core MC 99-1: depth, excess lead-210 ±, caesium-137 ±
#: (1 SD).
MILZER_MC99_1: tuple[Row, ...] = (
    (0.5, 159.5, 10.2, 29.7, 1.4),
    (1.5, 149.9, 13.8, 24.7, 1.8),
    (2.5, 144.5, 14.1, 37.0, 2.2),
    (5.5, 157.0, 7.5, 33.4, 1.1),
    (7.5, 129.9, 5.8, 40.9, 1.0),
    (10.5, 86.3, 13.3, 38.5, 2.7),
    (11.5, 70.1, 12.8, 52.9, 3.0),
    (12.5, 78.5, 15.9, 58.6, 3.6),
    (13.5, 93.3, 10.5, 38.5, 1.9),
    (14.5, 74.9, 15.4, 33.9, 3.0),
    (15.5, 81.1, 6.3, 33.7, 1.1),
    (17.5, 68.6, 7.9, 34.9, 1.6),
    (20.5, 44.6, 4.3, 9.8, 0.5),
    (21.5, 40.8, 3.6, 9.5, 0.5),
    (22.5, 43.9, 10.2, 36.8, 2.2),
    (23.5, 50.4, 4.5, 36.1, 0.9),
    (24.5, 36.6, 3.4, 6.6, 0.4),
)

#: The Fukushima study's supplement, Table S6, core 14: depth, excess lead-210 ±, caesium-137 ±.
BLACK_CORE_14: tuple[Row, ...] = (
    (0.25, 150, 20, 270, 20),
    (0.75, 130, 10, 180, 10),
    (1.25, 100, 10, 140, 10),
    (1.75, 110, 10, 140, 10),
    (2.5, 130, 10, 220, 20),
    (3.5, 120, 10, 520, 40),
    (4.5, 120, 10, 270, 20),
    (5.5, 120, 10, 230, 20),
    (6.5, 120, 10, 260, 20),
    (7.5, 150, 20, 280, 20),
    (8.5, 100, 10, 160, 10),
    (9.5, 89, 8, 160, 10),
    (10.5, 110, 10, 150, 10),
    (11.5, 100, 10, 200, 10),
    (13, 82, 7, 28, 2),
    (15, 82, 8, 79, 6),
)

#: The Donguz-Orun study's Table 1: each depth range's middle (cm), unsupported lead-210,
#: caesium-137; the table gives no errors.
ALEXANDRIN_TABLE_1: tuple[Row, ...] = (
    (0.5, 277, None, 102, None),
    (3.25, 202, None, 150, None),
    (4.5, 136, None, 237, None),
    (7.5, 99, None, 75, None),
    (8.5, 15, None, 124, None),
    (9.75, 27, None, 74, None),
    (11.25, 15, None, 40, None),
    (12.25, 32, None, 16, None),
)


@dataclass(frozen=True)
class Profile:
    """One core's measured profile, and where it was read."""

    core: str
    doi: str
    source: str
    table: str
    excess: str
    rows: tuple[Row, ...]


def pangaea_rows(text: str) -> list[dict[str, str]]:
    """Read a PANGAEA tab-separated text: its rows after the description, by column."""
    # Only line ends trimmed: a last row may end in empty cells, its tabs kept.
    lines = text.split("*/", 1)[-1].strip("\r\n").splitlines()
    names = lines[0].split("\t")
    return [dict(zip(names, line.split("\t"), strict=True)) for line in lines[1:] if line.strip()]


def _number(text: str) -> float | None:
    return None if text.strip() == "" else float(text)


def saint_andre(text: str) -> tuple[Row, ...]:
    """Saint-André's rows: excess lead-210 as total less radium-226, errors in quadrature."""
    rows: list[Row] = []
    for row in pangaea_rows(text):
        lead, radium = _number(row["210Pb [Bq/kg]"]), _number(row["226Ra [Bq/kg]"])
        lead_error, radium_error = (
            _number(row["210Pb std dev [±]"]),
            _number(row["226Ra std dev [±]"]),
        )
        excess = None if lead is None or radium is None else round(lead - radium, 1)
        error = (
            None
            if lead_error is None or radium_error is None
            else round(math.hypot(lead_error, radium_error), 1)
        )
        rows.append(
            (
                round(float(row["Depth sed [m]"]) * 100, 2),
                excess,
                error,
                _number(row["137Cs [Bq/kg]"]),
                _number(row["137Cs std dev [±]"]),
            )
        )
    return tuple(rows)


def el_bibane(text: str) -> tuple[Row, ...]:
    """El Bibane's rows: its lead-210 column as given, and its caesium-137."""
    return tuple(
        (
            round(float(row["Depth sed [m]"]) * 100, 2),
            _number(row["210Pb [Bq/kg]"]),
            _number(row["210Pb std dev [±]"]),
            _number(row["137Cs [Bq/kg]"]),
            _number(row["137Cs std dev [±]"]),
        )
        for row in pangaea_rows(text)
    )


def profiles(saint_andre_text: str, el_bibane_text: str) -> list[Profile]:
    """Gather the five profiles, each with the core it belongs to."""
    return [
        Profile(
            "Trondheimsfjord",
            "10.5194/cp-10-305-2014",
            "milzer2014",
            "the supplement's table, core MC 99-1",
            "given",
            MILZER_MC99_1,
        ),
        Profile(
            "Lake Saint Andrée",
            "10.1073/pnas.1411512111",
            "sabatierSan11p1",
            "PANGAEA's table for core SAN11P1",
            "computed",
            saint_andre(saint_andre_text),
        ),
        Profile(
            "El Bibane Lagoon",
            "10.5194/cp-13-711-2017",
            "affouriBl1210",
            "Table 4 on PANGAEA, core BL12-10",
            "as labelled",
            el_bibane(el_bibane_text),
        ),
        Profile(
            "core 14",
            "10.5194/bg-11-5123-2014",
            "black2014",
            "the supplement's Table S6, core 14",
            "given",
            BLACK_CORE_14,
        ),
        Profile(
            "Lake Donguz-Orun",
            "10.3389/feart.2018.00158",
            "alexandrin2018",
            "Table 1",
            "given",
            ALEXANDRIN_TABLE_1,
        ),
    ]


def profiles_file(found: list[Profile], accessed: str) -> dict[str, Json]:
    """Build the site's file of profiles."""
    return {
        **header(
            version=1,
            sources=sorted({profile.source for profile in found}),
            credit=CREDIT,
            licence="CC BY 3.0; CC BY 4.0",
            accessed=accessed,
            changes=CHANGES,
            units="depths in centimetres below the core's top; activities in Bq/kg",
        ),
        "columns": ["depth", "excess lead-210", "its error", "caesium-137", "its error"],
        "profiles": [
            {
                "core": profile.core,
                "doi": profile.doi,
                "source": profile.source,
                "table": profile.table,
                "excess": profile.excess,
                "rows": [list(row) for row in profile.rows],
            }
            for profile in found
        ],
    }


def _download(url: str) -> bytes:  # pragma: no cover - needs network access
    # urlopen is typed loosely; the body is checked below.
    with urllib.request.urlopen(url, timeout=120) as response:  # noqa: S310  # pyright: ignore[reportAny]
        body: object = response.read()  # pyright: ignore[reportAny]
    if not isinstance(body, bytes):
        msg = f"{url}: expected bytes"
        raise TypeError(msg)
    return body


def write_profiles(
    out: Path, download: Callable[[str], bytes] = _download, today: dt.date | None = None
) -> int:
    """Fetch the two PANGAEA tables, check them, and write the site's file; how many profiles."""
    saint = verified(download(SAINT_ANDRE_URL), SAINT_ANDRE_SHA256, "Saint-André's radionuclides")
    bibane = verified(download(EL_BIBANE_URL), EL_BIBANE_SHA256, "El Bibane's radionuclides")
    found = profiles(saint.decode("utf-8"), bibane.decode("utf-8"))
    accessed = (today or dt.datetime.now(tz=dt.UTC).date()).isoformat()
    out.parent.mkdir(parents=True, exist_ok=True)
    _ = out.write_text(
        json.dumps(profiles_file(found, accessed), separators=(",", ":"), ensure_ascii=False) + "\n"
    )
    return len(found)
