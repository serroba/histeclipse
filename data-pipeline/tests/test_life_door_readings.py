"""Tests for the doors between continents as published studies date them."""

import json
from typing import TYPE_CHECKING, cast

import pytest

from histeclipse_pipeline import life_door_readings
from histeclipse_pipeline.life_door_readings import (
    DOORS,
    NamedDoor,
    Reading,
    readings_file,
    write_life_door_readings,
)
from tests.contracts import DATA, breaches

if TYPE_CHECKING:
    from pathlib import Path

LANDS = ["North America", "South America", "Europe", "Africa", "Asia", "Oceania", "Antarctica"]


def door(
    *readings: Reading, lands: tuple[str, str] = ("North America", "South America")
) -> NamedDoor:
    return NamedDoor(id="panama", name="The Isthmus of Panama", lands=lands, readings=readings)


def reading(older: float = 2.8, younger: float = 2.8) -> Reading:
    return Reading(
        source="study2016",
        name="Study et al. 2016",
        event="joined",
        older=older,
        younger=younger,
        text="The isthmus's closing, from fossils on both sides.",
    )


def test_the_file_keeps_its_contract_and_sets_apostrophes(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(life_door_readings, "DOORS", (door(reading(), reading(15, 10)),))
    built = readings_file(LANDS, "2026-11-29")
    assert breaches("life-door-readings", built) == []
    assert built["sources"] == ["study2016"]
    assert built["credit"] == (
        "What each study found, in our own words: [Study et al. 2016](study2016)"
    )
    doors = built["doors"]
    assert isinstance(doors, list)
    first = doors[0]
    assert isinstance(first, dict)
    kept = first["readings"]
    assert isinstance(kept, list)
    assert kept[1] == {
        "source": "study2016",
        # Named as the site's prose names a study, a link to its source (#1646).
        "name": "[Study et al. 2016](study2016)",
        "event": "joined",
        "from": 15,
        "to": 10,
        "text": "The isthmus\u2019s closing, from fossils on both sides.",
    }


def test_a_door_between_lands_the_doors_do_not_hold_is_refused(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(life_door_readings, "DOORS", (door(reading(), lands=("Atlantis", "Asia")),))
    with pytest.raises(ValueError, match="Atlantis is not one of the doors' lands"):
        _ = readings_file(LANDS, "2026-11-29")


def test_a_span_from_younger_to_older_is_refused(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(life_door_readings, "DOORS", (door(reading(2, 3)),))
    with pytest.raises(ValueError, match="older to younger"):
        _ = readings_file(LANDS, "2026-11-29")


def test_every_kept_door_lies_between_lands_of_the_served_doors() -> None:
    served = cast(
        "dict[str, list[str]]", json.loads((DATA / "life-stories" / "doors.json").read_text())
    )
    lands = served["lands"]
    assert all(land in lands for named in DOORS for land in named.lands)
    assert all(named.readings for named in DOORS)


def test_the_file_is_written_from_the_doors_lands(tmp_path: Path) -> None:
    doors = tmp_path / "doors.json"
    _ = doors.write_text(json.dumps({"lands": [*LANDS, "India"]}))
    out = tmp_path / "door-readings.json"
    count = write_life_door_readings(doors, out)
    assert count == sum(len(named.readings) for named in DOORS)
    written = cast("dict[str, object]", json.loads(out.read_text()))
    assert written["schemaVersion"] == 1
