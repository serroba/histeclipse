"""What DNA says of where a lineage arose and when it reached other lands.

The fossils of an animal's story are the places its kinds were found. For birds that is a thin
record, and for Australia's thinner: the oldest songbird fossils are Europe's, though the
songbirds arose in Australia. That is known from the family trees built of living birds' DNA
and dated, which say where a branch's ancestors most likely lived and when its lines left.

This file is kept by hand: each moment below is one a study states, said in our own words,
with the study named. Studies date the same branch differently, and one study dates it two
ways, so each is told apart as a view of its own and none is merged with another.

A moment is drawn on the globe at the place its land had then: one place inside each land,
carried back on the PALEOMAP model by the GPlates Web Service, as `life_doors` keeps them.
"""

import datetime as dt
import json
from dataclasses import dataclass
from typing import TYPE_CHECKING, cast

from histeclipse_pipeline.fossils import STEP_MA
from histeclipse_pipeline.header import cited, header

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

type Place = tuple[float, float]
#: Each land's places at each step (Ma), as `life_doors.seeds_then` keeps them.
type Seeds = dict[int, dict[str, list[Place]]]

#: Which of a land's places stands for it: Asia's is in China, nearer the way from Australia
#: than the first, in Siberia.
ANCHOR = {"Asia": 2}
#: What a reader calls a land here: the stories' Oceania is, for these birds, Australia.
SAID = {"Oceania": "Australia"}


@dataclass(frozen=True)
class Moment:
    """A moment a study states: when, of which branch, where, and where it led."""

    ma: float
    #: The branch it is of, by its name in the group's story file.
    clade: str
    title: str
    text: str
    #: The land it happened in, and the lands its line reached from there.
    at: str | None = None
    to: tuple[str, ...] = ()


@dataclass(frozen=True)
class View:
    """One study's telling, or one of a study's two datings."""

    source: str
    name: str
    #: What the study dated and how, in a sentence.
    how: str
    moments: tuple[Moment, ...]
    #: What it says that has no one date.
    notes: tuple[str, ...] = ()


@dataclass(frozen=True)
class Spread:
    """A lineage's spread, as each view tells it."""

    group: str
    clade: str
    title: str
    views: tuple[View, ...]


SPREADS: tuple[Spread, ...] = (
    Spread(
        "birds",
        "Passeriformes",
        "Out of Australia: the perching birds and the songbirds",
        (
            View(
                "oliveros2019",
                "Oliveros et al. 2019",
                (
                    "A family tree of nearly all the perching birds' families, from thousands of "
                    "genes, dated with fossils."
                ),
                (
                    Moment(
                        47,
                        "Passeriformes",
                        "The perching birds arise in Australia",
                        "About 47 million years ago, on the Australian landmass.",
                        "Oceania",
                    ),
                    Moment(
                        44,
                        "Passeriformes",
                        "Suboscines and songbirds part",
                        "About 44 million years ago.",
                        "Oceania",
                    ),
                    Moment(
                        39,
                        "Tyranni",
                        "The suboscines' living lines begin, in Eurasia",
                        (
                            "About 39 million years ago. On this tree they begin in Eurasia, so "
                            "their ancestors had crossed the sea from Australia to Asia."
                        ),
                        "Oceania",
                        ("Asia",),
                    ),
                    Moment(
                        38,
                        "Passeri",
                        "The living songbirds' lines begin",
                        "About 38 million years ago.",
                        "Oceania",
                    ),
                    Moment(
                        27,
                        "Passerides",
                        "Songbirds reach Eurasia",
                        (
                            "About 27 million years ago: the ancestors of the great branch of "
                            "warblers, thrushes and sparrows, the first songbirds to leave "
                            "Australia, by the islands rising between Australia and Asia."
                        ),
                        "Oceania",
                        ("Asia",),
                    ),
                    Moment(
                        20,
                        "Corvides",
                        "Three lines of the crows' branch leave Australia",
                        (
                            "In the Early Miocene, 23 to 16 million years ago, each on its own, "
                            "for "
                            "Eurasia: the vireos' line, the crows' and the bushshrikes'. The "
                            "vireos' and the crows' later reach the Americas."
                        ),
                        "Oceania",
                        ("Asia",),
                    ),
                ),
                (
                    (
                        "How the suboscines reached South America is not settled: this study "
                        "favours a crossing from North America in the Eocene, and a way from "
                        "Australia over Antarctica fits its dates but not its reading of places."
                    ),
                    "Songbirds first appear among Europe's fossils about 24 million years ago.",
                    "It doubts a crossing straight from Australia to Africa.",
                ),
            ),
            View(
                "moyle2016",
                "Moyle et al. 2016",
                (
                    "A family tree of the songbirds alone, from thousands of genes, dated from "
                    "other studies' ages and the oldest songbird fossil, of Australia."
                ),
                (
                    Moment(
                        24,
                        "Passerides",
                        "An early line of the songbirds' largest branch reaches Asia",
                        "About 24 million years ago.",
                        "Oceania",
                        ("Asia",),
                    ),
                    Moment(
                        23,
                        "Passeri",
                        "The way out of Australia opens, by Asia",
                        (
                            "From about 23 million years ago every line leaving the Australian "
                            "region goes by Asia, over the islands raised where Australia's plate "
                            "met Asia's (Wallacea), and from Asia quickly to the other continents."
                        ),
                        "Oceania",
                        ("Asia",),
                    ),
                    Moment(
                        16,
                        "Passeri",
                        "Several more lines follow",
                        (
                            "From about 16 million years ago, of the crows' branch and of the "
                            "largest branch."
                        ),
                        "Oceania",
                        ("Asia",),
                    ),
                ),
                (
                    (
                        "The songbirds arose in the Eocene and first branched in the Oligocene, "
                        "in an Australia that stood alone."
                    ),
                    (
                        "Its dates are younger than [Oliveros et al.](oliveros2019)'s, by 2 to 7 "
                        "million years as those authors count it, and about half the age of most "
                        "earlier estimates."
                    ),
                    (
                        "It too doubts a crossing straight from Australia to Africa over the "
                        "Indian Ocean."
                    ),
                ),
            ),
        ),
    ),
    Spread(
        "birds",
        "Psittaciformes",
        "Out of Australasia: the parrots",
        (
            View(
                "wright2008",
                "Wright et al. 2008, dated from New Zealand's parting",
                (
                    "A family tree of the parrots from several genes, dated by setting the New "
                    "Zealand "
                    "parrots' parting at 82 million years ago, when New Zealand left Gondwana. "
                    "The authors hold this dating the likelier of their two."
                ),
                (
                    Moment(
                        82,
                        "Psittaciformes",
                        "The New Zealand parrots part from all others",
                        (
                            "The kakapo's and the kea's line. This date is set, not found: 82 "
                            "million years ago, as New Zealand left the rest of Gondwana."
                        ),
                        "Oceania",
                    ),
                    Moment(
                        74,
                        "Psittaciformes",
                        "Cockatoos part from the remaining parrots",
                        "About 74 million years ago (between 64 and 83).",
                        "Oceania",
                    ),
                    Moment(
                        60,
                        "Psittacoidea",
                        "The line of the Americas' parrots begins",
                        (
                            "Between 58 and 65 million years ago, while Australia, Antarctica and "
                            "South America were still joined: no sea to cross."
                        ),
                        "Oceania",
                        ("South America",),
                    ),
                    Moment(
                        22,
                        "Psittacoidea",
                        "A way opens to Asia and Africa",
                        (
                            "Between 20 and 25 million years ago, as Australia and New Guinea "
                            "neared south-east Asia: a bridge to mainland Asia and across to "
                            "Africa."
                        ),
                        "Oceania",
                        ("Asia", "Africa"),
                    ),
                ),
                (
                    (
                        "The parrots most likely arose in Australasia, the region their lines were "
                        "gained from far more often than lost to."
                    ),
                    (
                        "The lories' spread over the far islands of the Pacific needs long "
                        "crossings of open sea on either dating."
                    ),
                ),
            ),
            View(
                "wright2008",
                "Wright et al. 2008, dated from the oldest fossils",
                (
                    "The same tree, dated by setting the New Zealand parrots' parting no younger "
                    "than 50 million years ago, the age of the oldest fossils held to be parrots."
                ),
                (
                    Moment(
                        50,
                        "Psittaciformes",
                        "The New Zealand parrots part from all others",
                        "This date is set, not found: 50 million years ago.",
                        "Oceania",
                    ),
                    Moment(
                        45,
                        "Psittaciformes",
                        "Cockatoos part from the remaining parrots",
                        "About 45 million years ago (between 38 and 51).",
                        "Oceania",
                    ),
                    Moment(
                        40,
                        "Psittacoidea",
                        "The lines of Madagascar, Africa and the Americas part",
                        (
                            "Between 38 and 42 million years ago, with the continents already "
                            "apart: on this dating parrots reached New Zealand, Madagascar and "
                            "South America over the sea from Australia, which the authors hold "
                            "the less likely."
                        ),
                        "Oceania",
                        ("South America", "Africa"),
                    ),
                    Moment(
                        33,
                        "Psittacoidea",
                        "The Americas' parrots branch",
                        "From 33 million years ago.",
                        "South America",
                    ),
                ),
            ),
        ),
    ),
)


def typeset(text: str) -> str:
    """Set a sentence's apostrophes as the site's own texts have them."""
    return text.replace("'", "\u2019")


def place_of(seeds: Seeds, land: str, ma: float) -> Place:
    """Give where a land's place lay at the step nearest a moment."""
    step = round(ma / STEP_MA) * STEP_MA
    places = seeds.get(step, {}).get(land)
    if not places:
        msg = f"no place is kept for {land} at {step} Ma"
        raise ValueError(msg)
    latitude, longitude = places[min(ANCHOR.get(land, 0), len(places) - 1)]
    return (round(latitude, 2), round(longitude, 2))


def _moment(moment: Moment, numbers: dict[str, int], seeds: Seeds) -> dict[str, Json]:
    if moment.clade not in numbers:
        msg = f"{moment.clade} is not in its group's stories"
        raise ValueError(msg)
    at = None if moment.at is None else place_of(seeds, moment.at, moment.ma)
    return {
        "ma": moment.ma,
        "pbdb": numbers[moment.clade],
        "title": typeset(moment.title),
        "text": typeset(moment.text),
        "at": None if moment.at is None else SAID.get(moment.at, moment.at),
        "place": None if at is None else list(at),
        "to": [
            {"land": SAID.get(land, land), "place": list(place_of(seeds, land, moment.ma))}
            for land in moment.to
        ],
    }


def spread_file(numbers: dict[str, dict[str, int]], seeds: Seeds, accessed: str) -> dict[str, Json]:
    """Build the file: each lineage's views, their moments placed on the globe of their age.

    `numbers` gives each group's names their numbers in its story file.
    """
    return {
        **header(
            version=1,
            sources=[
                *sorted({view.source for spread in SPREADS for view in spread.views}),
                "gplates",
            ],
            credit=(
                "What each study found, in our own words: "
                f"{cited('Oliveros et al. (2019)', 'oliveros2019')}, Earth history and the "
                f"passerine superradiation; {cited('Moyle et al. (2016)', 'moyle2016')}, Tectonic "
                "collision and uplift of Wallacea triggered the global songbird radiation; "
                f"{cited('Wright et al. (2008)', 'wright2008')}, A multilocus molecular phylogeny "
                "of the parrots. "
                "Places carried back on the PALEOMAP model by the GPlates Web Service"
            ),
            licence=(
                "The studies' texts and figures are under their own terms and none is copied "
                "here; none stated for the GPlates Web Service"
            ),
            accessed=accessed,
            changes=(
                "Kept by hand: the moments each study states, each said in a sentence of our "
                "own and placed where its land lay then"
            ),
        ),
        "stepMa": STEP_MA,
        "lineages": [
            {
                "group": spread.group,
                "pbdb": numbers[spread.group][spread.clade],
                "title": typeset(spread.title),
                "views": [
                    {
                        "source": view.source,
                        "name": cited(typeset(view.name), view.source),
                        "how": typeset(view.how),
                        "moments": [
                            _moment(moment, numbers[spread.group], seeds) for moment in view.moments
                        ],
                        "notes": [typeset(note) for note in view.notes],
                    }
                    for view in spread.views
                ],
            }
            for spread in SPREADS
        ],
    }


def write_life_spread(stories: Path, cache: Path, out: Path) -> int:
    """Write the file from the groups' stories and the kept places; count the moments."""
    kept = cast("dict[str, dict[str, list[list[float]]]]", json.loads(cache.read_text()))
    seeds: Seeds = {
        int(ma): {land: [(p[0], p[1]) for p in places] for land, places in lands.items()}
        for ma, lands in kept.items()
    }
    numbers: dict[str, dict[str, int]] = {}
    for group in sorted({spread.group for spread in SPREADS}):
        story = cast("dict[str, list[object]]", json.loads((stories / f"{group}.json").read_text()))
        names = cast("list[str]", story["names"])
        pbdb = cast("list[int]", story["pbdb"])
        # A lineage's name before a genus's of the same name: the lineage comes first.
        numbers[group] = dict(reversed(list(zip(names, pbdb, strict=True))))
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    built = spread_file(numbers, seeds, accessed)
    _ = out.write_text(json.dumps(built, separators=(",", ":"), ensure_ascii=False) + "\n")
    return sum(len(view.moments) for spread in SPREADS for view in spread.views)
