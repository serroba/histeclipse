"""The doors between continents as published studies date them, beside the elevation maps.

The doors' file (`life_doors`) is read from the PALEOMAP elevation maps: one sea level for each
5 million years, smoothed to 0.2°. That reading differs from the geological literature in places:
a narrow isthmus or strait can read either way, and the maps' coastlines are a model's. For the
doors the literature names (the Bering land bridge, the Isthmus of Panama, the Drake Passage…),
this file keeps what each study says of when land joined the two lands or a seaway opened between
them, in a sentence of our own, with the study cited. Studies date the same door differently, and
each is kept apart: none is merged with another, and none corrects the maps.

This file is kept by hand. Each reading was checked against at least its study's abstract.
"""

import datetime as dt
import json
from dataclasses import dataclass
from typing import TYPE_CHECKING, Literal, cast

from histeclipse_pipeline.header import cited, header

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.sky import Json


@dataclass(frozen=True)
class Reading:
    """What one study says of when a door joined or opened."""

    #: The study's key in the registry of sources.
    source: str
    name: str
    event: Literal["joined", "opened"]
    #: The age it gives, or its span, older end first (Ma).
    older: float
    younger: float
    text: str
    #: Whether the study names a stage, not an age: the ages are then the stage's on the ICS chart.
    staged: bool = False


@dataclass(frozen=True)
class NamedDoor:
    """A door the literature names, the two lands it lies between, and the studies' readings."""

    id: str
    name: str
    lands: tuple[str, str]
    readings: tuple[Reading, ...]


DOORS: tuple[NamedDoor, ...] = (
    NamedDoor(
        id="bering",
        name="The Bering land bridge",
        lands=("North America", "Asia"),
        readings=(
            Reading(
                source="marincovich1999",
                name="Marincovich & Gladenkov 1999",
                event="opened",
                older=7.4,
                younger=4.8,
                text=(
                    "Clams of Arctic origin in Alaska, dated by diatoms, show the strait first "
                    "opened between 7.4 and 4.8 million years ago, earlier than the 4.1 to 3.1 "
                    "proposed before."
                ),
            ),
            Reading(
                source="jakobsson2017",
                name="Jakobsson et al. 2017",
                event="opened",
                older=0.011,
                younger=0.011,
                text=(
                    "The shallow strait was dry land when the sea stood low in the last ice age; "
                    "a core from Herald Canyon dates its flooding again to about 11,000 years ago."
                ),
            ),
        ),
    ),
    NamedDoor(
        id="panama",
        name="The Isthmus of Panama",
        lands=("North America", "South America"),
        readings=(
            Reading(
                source="odea2016",
                name="O'Dea et al. 2016",
                event="joined",
                older=2.8,
                younger=2.8,
                text=(
                    "Rocks, fossils and DNA together tell of land rising slowly and seaways "
                    "narrowing, the isthmus itself formed about 2.8 million years ago; the case "
                    "for an older isthmus is found wanting."
                ),
            ),
            Reading(
                source="montes2015",
                name="Montes et al. 2015",
                event="joined",
                older=15.98,
                younger=11.63,
                staged=True,
                text=(
                    "Zircon grains from Panama in middle Miocene river rocks of the northern "
                    "Andes show rivers, so no seaway, between Panama and South America then. "
                    "The study names the middle Miocene; the ages are that stage's on the "
                    "geological timescale."
                ),
            ),
            Reading(
                source="bacon2015",
                name="Bacon et al. 2015",
                event="joined",
                older=20,
                younger=6,
                text=(
                    "Land animals and plants crossed between the Americas in waves about 20 and "
                    "6 million years ago, which the study takes as land emerging long before the "
                    "usual date; it dates crossings, not the closing itself."
                ),
            ),
        ),
    ),
    NamedDoor(
        id="drake",
        name="The Drake Passage",
        lands=("South America", "Antarctica"),
        readings=(
            Reading(
                source="livermore2005",
                name="Livermore et al. 2005, shallow",
                event="opened",
                older=50,
                younger=50,
                text=(
                    "The South American and Antarctic plates changed their motion about 50 "
                    "million years ago, probably opening a shallow gateway in the middle Eocene."
                ),
            ),
            Reading(
                source="scher2006",
                name="Scher & Martin 2006",
                event="opened",
                older=41,
                younger=41,
                text=(
                    "Neodymium in the Southern Ocean's sediments shows shallow Pacific water "
                    "reaching the Atlantic side about 41 million years ago."
                ),
            ),
            Reading(
                source="livermore2005",
                name="Livermore et al. 2005, deep",
                event="opened",
                older=34,
                younger=30,
                text=(
                    "A deep-water way formed between 34 and 30 million years ago, when the sea "
                    "floor began to spread at the West Scotia Ridge."
                ),
            ),
            Reading(
                source="lagabrielle2009",
                name="Lagabrielle et al. 2009",
                event="opened",
                older=30,
                younger=21,
                text=(
                    "The passage has not opened steadily since about 30 million years ago: its "
                    "northern edge narrowed from 29 to 22 million years ago, and was set by 21."
                ),
            ),
        ),
    ),
    NamedDoor(
        id="tasman",
        name="The Tasmanian Gateway",
        lands=("Oceania", "Antarctica"),
        readings=(
            Reading(
                source="bijl2013",
                name="Bijl et al. 2013",
                event="opened",
                older=50,
                younger=49,
                text=(
                    "Fossil plankton off Wilkes Land show water first flowing west through a "
                    "southern opening of the gateway 50 to 49 million years ago, as the region "
                    "cooled."
                ),
            ),
            Reading(
                source="stickley2004",
                name="Stickley et al. 2004",
                event="opened",
                older=35.5,
                younger=30.2,
                text=(
                    "Cores near Tasmania show the gateway deepening in steps from about 35.5 "
                    "million years ago, to the deep sea between 33.5 and 30.2, and open ocean "
                    "after."
                ),
            ),
        ),
    ),
    NamedDoor(
        id="turgai",
        name="The Turgai Strait",
        lands=("Europe", "Asia"),
        readings=(
            Reading(
                source="vasilyeva2026",
                name="Vasilyeva 2026",
                event="joined",
                older=48.07,
                younger=41.03,
                staged=True,
                text=(
                    "Dinoflagellates of the Turgai Trough show the sea there shallowing and "
                    "the \u2018Turgai gates\u2019 closing in the middle of the Lutetian. The "
                    "study names the stage; the ages are the whole Lutetian's on the geological "
                    "timescale."
                ),
            ),
            Reading(
                source="akhmetev2011",
                name="Akhmet'ev 2011",
                event="joined",
                older=33.9,
                younger=33.9,
                staged=True,
                text=(
                    "Through the late Eocene the West Siberian sea reached others only by the "
                    "Turgai strait; at the Eocene's end it drained, and rivers took its place. "
                    "The study names the boundary; its age is the geological timescale's."
                ),
            ),
        ),
    ),
    NamedDoor(
        id="gibraltar",
        name="The Strait of Gibraltar",
        lands=("Europe", "Africa"),
        readings=(
            Reading(
                source="krijgsman1999",
                name="Krijgsman et al. 1999",
                event="joined",
                older=5.59,
                younger=5.33,
                text=(
                    "The Mediterranean was cut off from the Atlantic between 5.59 and 5.33 "
                    "million years ago, and its waters fell. The study speaks of the sea's "
                    "isolation, not of land between Europe and Africa."
                ),
            ),
            Reading(
                source="garciaCastellanos2009",
                name="Garcia-Castellanos et al. 2009",
                event="opened",
                older=5.33,
                younger=5.33,
                text=(
                    "The Atlantic broke through where the strait is now 5.33 million years ago "
                    "and refilled the Mediterranean, most of it, the model has, within two years."
                ),
            ),
        ),
    ),
    NamedDoor(
        id="arabia",
        name="Africa and Arabia meeting Eurasia",
        lands=("Africa", "Asia"),
        readings=(
            Reading(
                source="torfstein2020",
                name="Torfstein & Steinberg 2020",
                event="joined",
                older=24,
                younger=21,
                text=(
                    "Boreholes in the Levant record a pulse of eroded sediment 24 to 21 million "
                    "years ago, from the uplift that drove Arabia into Eurasia and in effect "
                    "closed the seaway from the Indian Ocean to the Mediterranean."
                ),
            ),
            Reading(
                source="bialik2019",
                name="Bialik et al. 2019",
                event="joined",
                older=20,
                younger=20,
                text=(
                    "Neodymium from Malta and the Maldives shows the water passing between the "
                    "Indian Ocean and the Mediterranean cut by nine-tenths about 20 million years "
                    "ago; the seaway closed for good about 13.8."
                ),
            ),
            Reading(
                source="straume2025",
                name="Straume et al. 2025",
                event="joined",
                older=20,
                younger=20,
                text=(
                    "A review: the mantle lifting Arabia raised the \u2018Gomphotherium land "
                    "bridge\u2019 about 20 million years ago, and animals crossed between Africa "
                    "and Asia."
                ),
            ),
        ),
    ),
)


def typeset(text: str) -> str:
    """Set a sentence's apostrophes as the site's own texts have them."""
    return text.replace("'", "\u2019")


def readings_file(lands: list[str], accessed: str) -> dict[str, Json]:
    """Build the file: each named door, its lands checked against the doors' lands, its readings."""
    for door in DOORS:
        for land in door.lands:
            if land not in lands:
                msg = f"{door.name}: {land} is not one of the doors' lands"
                raise ValueError(msg)
        for reading in door.readings:
            if reading.older < reading.younger:
                msg = f"{door.name}, {reading.name}: a span runs from older to younger"
                raise ValueError(msg)
    return {
        **header(
            version=1,
            sources=sorted(
                {reading.source for door in DOORS for reading in door.readings}
                | ({"ics"} if any(r.staged for door in DOORS for r in door.readings) else set())
            ),
            credit="What each study found, in our own words: "
            + "; ".join(
                cited(name, source)
                for name, source in sorted(
                    {(reading.name, reading.source) for door in DOORS for reading in door.readings}
                )
            ),
            licence=(
                "The studies' texts and figures are under their own terms and none is copied here"
            ),
            accessed=accessed,
            changes=(
                "Kept by hand: the date or span each study gives for when a door joined or "
                "opened, each said in a sentence of our own and checked against the study's "
                "abstract"
            ),
        ),
        "doors": [
            {
                "id": door.id,
                "name": typeset(door.name),
                "lands": list(door.lands),
                "readings": [
                    {
                        "source": reading.source,
                        "name": cited(typeset(reading.name), reading.source),
                        "event": reading.event,
                        "from": reading.older,
                        "to": reading.younger,
                        "text": typeset(reading.text),
                    }
                    for reading in door.readings
                ],
            }
            for door in DOORS
        ],
    }


def write_life_door_readings(doors: Path, out: Path) -> int:
    """Write the file, checking each door's lands against the doors' file; count the readings."""
    kept = cast("dict[str, object]", json.loads(doors.read_text()))
    lands = cast("list[str]", kept["lands"])
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    built = readings_file(lands, accessed)
    _ = out.write_text(json.dumps(built, separators=(",", ":"), ensure_ascii=False) + "\n")
    return sum(len(door.readings) for door in DOORS)
