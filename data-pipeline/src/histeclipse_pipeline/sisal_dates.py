"""The uranium-thorium measurements behind the caves' dates: SISALv3's dating table (#1656).

For each speleothem the caves file keeps, its uranium-thorium dates (those its chronology used,
else those whose use the database leaves unknown), oldest last: the corrected age and its
uncertainty, the uncorrected age, and the two activity ratios the age is worked out from,
230Th/238U and 234U/238U, each with its uncertainty.

The ratios are dimensionless and kept only where they give the database's own uncorrected age
(within 10 per cent, or 100 years), by the 230Th age equation with Cheng et al. (2013)'s
half-lives: some contributors entered another quantity under these names (234U as a per-mil
delta, or an atomic ratio), and those are left out rather than shown as what they are not. The
uranium and thorium contents and the 230Th/232Th ratio are not kept: the database does not say
their units, nor whether that ratio is atomic or by activity.
"""

import datetime as dt
import json
import math
from collections import defaultdict
from typing import TYPE_CHECKING

from histeclipse_pipeline import sisal
from histeclipse_pipeline.header import header
from histeclipse_pipeline.sisal import CLOCKS, NOT_A_NUMBER, Rows, caves, caves_file
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from collections.abc import Callable, Mapping
    from pathlib import Path

    from histeclipse_pipeline.sisal import Cave
    from histeclipse_pipeline.sky import Json

#: The dates' file, written beside caves.json.
DATES_FILE = "cave-dates.json"
#: Its credit: the database, by its paper's DOI and its own (caves.json names the papers).
DATES_CREDIT = (
    "SISALv3, Earth System Science Data 16, 1933-1963 (doi:10.5194/essd-16-1933-2024); "
    "data doi:10.5287/ora-2nanwp4rk"
)
#: Half-lives, years: 230Th 75,584 and 234U 245,620 (Cheng et al. 2013, EPSL 371-372, 82-91).
LAMBDA_230 = math.log(2) / 75_584
LAMBDA_234 = math.log(2) / 245_620
#: How far a date's ratios may give an age from its uncorrected one and still be kept.
SHARE = 0.10
YEARS = 100
#: The oldest age the equation is solved over, years: past it 230Th is at equilibrium.
OLDEST = 800_000
#: Halvings of the search for an age: far finer than a year.
STEPS = 60

CHANGES = (
    "For each speleothem kept in caves.json, its uranium-thorium dates: corrected and uncorrected "
    "ages and the 230Th/238U and 234U/238U activity ratios, the ratios only where they give the "
    "uncorrected age; contents and 230Th/232Th left out, their units not given"
)


def ingrown(years: float, u234: float) -> float:
    """Give the 230Th/238U activity after `years`, from none, with 234U/238U now `u234`."""
    rate = LAMBDA_230 - LAMBDA_234
    return (
        1
        - math.exp(-LAMBDA_230 * years)
        + (u234 - 1) * (LAMBDA_230 / rate) * (1 - math.exp(-rate * years))
    )


def age_of(th230: float, u234: float) -> float | None:
    """Give the age the ratios give, years; None past what the equation reaches."""
    young, old = 0.0, float(OLDEST)
    if th230 < 0 or ingrown(old, u234) < th230:
        return None
    for _ in range(STEPS):
        middle = (young + old) / 2
        if ingrown(middle, u234) < th230:
            young = middle
        else:
            old = middle
    return (young + old) / 2


def _number(text: str) -> float | None:
    return None if text.strip() in NOT_A_NUMBER else float(text)


def _field(row: Mapping[str, str], name: str) -> float | None:
    """Read a field's number; one the table lacks is as unknown as one it leaves blank."""
    return _number(row.get(name, "NA"))


def _uncertainty(row: Mapping[str, str], field: str) -> float | None:
    """Read a field's uncertainty: the larger of its two sides where it has them."""
    sides = [_field(row, f"{field}_uncert_{side}") for side in ("pos", "neg")]
    known = [side for side in sides if side is not None]
    return max(known) if known else _field(row, f"{field}_uncertainty")


def _ratios(row: Mapping[str, str], uncorrected: float | None) -> list[float | None]:
    """Keep the two activity ratios and uncertainties, where they give the uncorrected age."""
    th230 = _field(row, "230Th_238U_activity")
    u234 = _field(row, "234U_238U_activity")
    if th230 is None or u234 is None or uncorrected is None:
        return [None, None, None, None]
    found = age_of(th230, u234)
    near = found is not None and (
        abs(found - uncorrected) <= YEARS or abs(found - uncorrected) <= SHARE * uncorrected
    )
    if not near:
        return [None, None, None, None]
    return [
        round(th230, 6),
        _rounded(_field(row, "230Th_238U_activity_uncertainty"), 6),
        round(u234, 5),
        _rounded(_field(row, "234U_238U_activity_uncertainty"), 5),
    ]


def _rounded(value: float | None, places: int) -> float | None:
    return None if value is None else round(value, places)


def date_row(row: Mapping[str, str]) -> list[float | None] | None:
    """One date as the file keeps it; None without a corrected age."""
    corrected = _field(row, "corr_age")
    if corrected is None:
        return None
    uncorrected = _field(row, "uncorr_age")
    return [
        round(corrected),
        _rounded(_uncertainty(row, "corr_age"), 0),
        None if uncorrected is None else round(uncorrected),
        *_ratios(row, uncorrected),
    ]


def uth_dates(dating: Rows, keep: set[str]) -> dict[str, list[list[float | None]]]:
    """Each kept speleothem's uranium-thorium dates: those used, else those not ruled out."""
    used: dict[str, list[list[float | None]]] = defaultdict(list)
    maybe: dict[str, list[list[float | None]]] = defaultdict(list)
    for row in dating:
        entity = row["entity_id"]
        if entity not in keep or CLOCKS.get(row["date_type"]) != "u-th":
            continue
        kept = date_row(row)
        if kept is None:
            continue
        if row["date_used"] == "yes":
            used[entity].append(kept)
        elif row["date_used"] == "unknown":
            maybe[entity].append(kept)
    dates = {entity: used.get(entity) or maybe[entity] for entity in {*used, *maybe}}
    return {
        entity: sorted(rows, key=lambda each: each[0] or 0)
        for entity, rows in sorted(dates.items())
    }


def write_caves_and_dates(
    out: Path,
    download: Callable[[str], bytes] = sisal.fetch_archive,
    source: Path | None = None,
    today: dt.date | None = None,
) -> tuple[int, int]:
    """Fetch the database once (or read `source`), check it, and write both files: how many."""
    body = source.read_bytes() if source is not None else download(sisal.ZIP_URL)
    archive = verified(body, sisal.ZIP_SHA256, "SISALv3")
    tables = sisal.read_tables(archive)
    found = caves(tables)
    accessed = (today or dt.datetime.now(tz=dt.UTC).date()).isoformat()
    dates = cave_dates_file(found, tables["dating"], accessed)
    out.parent.mkdir(parents=True, exist_ok=True)
    for path, data in ((out, caves_file(found, accessed)), (out.with_name(DATES_FILE), dates)):
        _ = path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    speleothems = dates["speleothems"]
    return len(found), len(speleothems) if isinstance(speleothems, dict) else 0


def cave_dates_file(found: list[Cave], dating: Rows, accessed: str) -> dict[str, Json]:
    """Build the site's file of dates, by SISAL's entity id."""
    keep = {str(s.id) for cave in found for s in cave.speleothems}
    dates = uth_dates(dating, keep)
    return {
        **header(
            version=1,
            sources=["sisal"],
            credit=DATES_CREDIT,
            licence="CC BY 4.0",
            accessed=accessed,
            changes=CHANGES,
            units=(
                "ages in years before 1950; ratios by activity, dimensionless; "
                "uncertainties as the database gives them"
            ),
        ),
        "columns": [
            "corrected age",
            "its uncertainty",
            "uncorrected age",
            "230Th/238U",
            "its uncertainty",
            "234U/238U",
            "its uncertainty",
        ],
        "speleothems": {entity: [list(row) for row in rows] for entity, rows in dates.items()},
    }
