"""Tests for the gas burned off at oil and gas fields (#2077)."""

import json
from typing import TYPE_CHECKING, cast

import pytest

from histeclipse_pipeline.fuel_dug import read_places
from histeclipse_pipeline.gas_flares import (
    FIRST,
    LAST,
    YEARS,
    build,
    flares_file,
    read_countries,
    read_flares,
)
from tests.json_values import JsonValue, read_json

if TYPE_CHECKING:
    from collections.abc import Mapping
    from pathlib import Path

HEAD = "flare_id,year,lat,lon,country_iso,upstream_class,n_clear,bcm,regime"


def _rows(
    name: str, gas: Mapping[int, float], unseen: range | None = None, kind: str = "oil"
) -> str:
    return "\n".join(
        f"{name},{year},31.0264,47.2836,IRQ,{kind},9,{gas.get(year, 0.0)},"
        + ("insufficient_observations" if unseen is not None and year in unseen else "persistent")
        for year in YEARS
    )


STEADY = _rows("steady", dict.fromkeys(YEARS, 0.5))
FAINT = _rows("faint", {LAST: 0.0004})
ADDED = _rows("added", {LAST: 0.01}, range(FIRST, LAST), "gas")
RECORD = f"{HEAD}\n{STEADY}\n{FAINT}\n{ADDED}"
COUNTRIES = "\n".join(
    [
        "country_iso,year,bcm",
        *[f"IRQ,{year},0.5" for year in YEARS],
        f"KWT,{LAST},2.5",
        f"ALB,{LAST},0.0001",
        f"-,{LAST},0.1",
    ]
)
PLACES = json.dumps(
    {
        "countries": [
            {"iso": "IRQ", "name": "Iraq", "at": [33.1, 43.3]},
            {"iso": "KWT", "name": "Kuwait", "at": [29.4, 47.3]},
        ]
    }
)


def test_reads_each_flare_in_millions_of_cubic_metres() -> None:
    """The record's billions become millions, and a year with too few clear nights is unseen."""
    steady, faint, added = read_flares(RECORD)
    assert steady.at == (31.0264, 47.2836)
    assert steady.years[FIRST] == pytest.approx(500)
    assert faint.most == pytest.approx(0.4)
    assert not steady.added_last
    assert added.added_last


@pytest.mark.parametrize(
    ("text", "said"),
    [
        (RECORD.replace(",oil,", ",coal,"), "unknown kind coal"),
        (RECORD + f"\nsteady,{LAST},31,47,IRQ,oil,9,1,persistent", "repeated year"),
        (HEAD + "\nshort,2012,31,47,IRQ,oil,9,1,persistent", "1 flares lack a year, short"),
    ],
)
def test_refuses_a_record_that_changed_shape(text: str, said: str) -> None:
    """A new kind, a year twice or a year missing stops the build instead of passing unseen."""
    with pytest.raises(ValueError, match=said):
        _ = read_flares(text)


def test_lists_countries_with_the_most_in_the_last_year_first() -> None:
    """Those that never reached a million cubic metres are left out."""
    countries = read_countries(COUNTRIES)
    assert list(countries) == ["KWT", "IRQ", "-"]
    assert countries["KWT"] == [*[0] * 13, 2500]


def test_keeps_the_flares_that_matter_and_says_what_it_left_out() -> None:
    """The largest come first; an unseen year is null, and the year the list grew is said."""
    made = flares_file(read_flares(RECORD), read_countries(COUNTRIES), read_places(PLACES))
    assert made["flares"] == [
        [31.03, 47.28, 0, *[500] * 14],
        [31.03, 47.28, 1, *[None] * 13, 10],
    ]
    assert made["world"] == [*[500] * 13, 510]
    assert made["share"] == [*[1.0] * 13, 0.9992]
    # The area two countries share has no place of its own: its gas is in the world's alone.
    assert made["countries"] == [
        {"code": "KWT", "name": "Kuwait", "at": [29.4, 47.3], "gas": [*[0] * 13, 2500]},
        {"code": "IRQ", "name": "Iraq", "at": [33.1, 43.3], "gas": [500] * 14},
    ]
    assert made["addedLast"] == pytest.approx(0.0196)
    assert "1 of 3" in str(made["changes"])
    assert "1 flares were looked for in 2025 alone" in str(made["note"])


def test_refuses_a_country_it_cannot_place() -> None:
    """A new code in the record stops the build, so no country is dropped unseen."""
    with pytest.raises(ValueError, match="no name or place for KWT"):
        _ = flares_file(read_flares(RECORD), {"KWT": [1] * 14}, {})


def test_writes_the_file(tmp_path: Path) -> None:
    """The file opens with the site's header and holds the flares kept."""
    files = {
        "annual_flare_site_records.csv": RECORD.encode(),
        "annual_country.csv": COUNTRIES.encode(),
    }
    assert build(files, PLACES, tmp_path / "out") == 2
    made = cast("dict[str, JsonValue]", read_json(tmp_path / "out" / "flares.json"))
    assert made["sources"] == ["zhizhin2026Flares"]
    assert made["licence"] == "CC BY-NC 4.0"
    assert (made["first"], made["last"]) == (2012, 2025)
