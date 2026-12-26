"""Who wrote each paper the site cites, so search finds a study by any of its authors.

The site names a study in short, "White et al. 2003", with its DOI. This reads every DOI in the
site's texts and served data, asks Crossref for each one's authors, title, journal and year, and
DataCite for those Crossref does not hold (datasets, mostly), and writes them once, with the
passages that show where on the site each is cited. Only DOIs are sent. No abstracts are taken:
those are their publishers'.

What they answer is kept in ``data-pipeline/paper-records.jsonl``, a paper a line, so only a DOI
not asked for before needs the network. A paper cited but not in the file fails the tests, and
``.githooks/pre-push`` finds it before then: it adds the paper and asks for the files to be
committed. By hand, that is ``pnpm papers``.

A name is a way to look something up, not proof of who someone is. Papers under one name are
joined; two forms of a name ("Tim White", "T. D. White") are joined only where they can be nobody
else among the papers cited, and never where their ORCIDs differ. Two people of one name stay
joined, as nothing in the records tells them apart.
"""

import html
import json
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from typing import TYPE_CHECKING, TypedDict, cast

from histeclipse_pipeline.header import header

if TYPE_CHECKING:
    from collections.abc import Iterable, Mapping, Sequence

    from histeclipse_pipeline.sky import Json

ACCESSED = "2026-12-25"
CROSSREF = "https://api.crossref.org/works?"
DATACITE = "https://api.datacite.org/dois/"
#: How many DOIs Crossref is asked for at once, and how long between: it allows one a second.
BATCH = 50
PAUSE_S = 1.1
AGENT = "bibliography-fetch/1.0"

#: The site's own copy, and what the services answered, from the repository's root.
SERVED = "public/data/papers.json"
RECORDS = "data-pipeline/paper-records.jsonl"

#: Files over this size hold records, not references.
LARGEST = 8_000_000
#: Files that repeat others' DOIs, or name them as examples.
SKIPPED = (
    SERVED,
    "public/data/passages.json",
    "src/data/contractShapes/",
    "src/data/rebuild.json",
    "src/util/",
    "src/ui/citedText.ts",
    "src/sources/cite",
    "src/sources/noDoi.json",
)

#: The passage that shows what a file cites, by the start of its path; the first that fits.
SHOWN: tuple[tuple[str, str], ...] = (
    ("public/data/cores.json", "why:cores"),
    ("public/data/core-profiles.json", "why:cores"),
    ("src/sources/whys/cores.json", "why:cores"),
    ("public/data/caves.json", "why:caves"),
    ("public/data/humans/aadr-ice-age.json", "why:humans"),
    ("public/data/humans/", "why:humans"),
    ("public/data/dispersal/", "why:humans"),
    ("public/data/genomes/", "why:genomes"),
    ("public/data/air-co2-archive.json", "why:air"),
    ("public/data/atmosphere.json", "why:air"),
    ("src/data/deepAir.ts", "why:air"),
    ("public/data/volcano-details.json", "why:volcanoes"),
    ("public/data/periods.json", "why:periods"),
    ("public/data/impacts.json", "why:impacts"),
    ("src/features/impacts/", "why:impacts"),
    ("public/data/famous-eclipses.json", "why:eclipses"),
    ("src/data/fossilGallery.json", "why:fossils"),
    ("src/deepTime/milestones.json", "why:deep-evidence"),
    ("public/data/ics-chart.json", "why:deep-evidence"),
    ("public/data/plate", "why:plates"),
    ("public/data/paleotemp/", "why:temperature"),
    ("public/data/holocene-", "why:temperature"),
    ("public/data/cesm/", "why:temperature"),
    ("public/data/icesheets/", "why:ice-surface"),
    ("public/data/imbie/", "why:warming"),
    ("public/data/snow-cover/", "why:warming"),
    ("public/data/permafrost/", "why:warming"),
    ("public/data/carbon-budget/", "why:industrial"),
    ("public/data/great-acceleration-paths.json", "why:haloCurves"),
    ("public/data/extraction/human-made-mass.json", "why:haloCurves"),
    ("public/data/extraction/material-stocks", "why:haloCurves"),
    ("public/data/extraction/materials-taken.json", "why:haloCurves"),
    ("public/data/ssp-pathways/", "why:futures"),
    ("public/data/forcing-parts.json", "why:futures"),
    ("public/data/sealevel-projections/", "why:futures"),
    ("src/features/climateFutures/", "why:futures"),
    ("public/data/sealevel/", "why:sealevel"),
    ("public/data/enso-composites/", "why:enso"),
    ("public/data/ocean-heat/", "why:oceanHeat"),
    ("public/data/planetary-boundaries.json", "why:boundaries"),
    ("public/data/ocean-oxygen/", "why:boundaries"),
    ("public/data/rocks.json", "why:rocks"),
    ("public/data/snowball.json", "why:snowball"),
    ("public/data/telescopes.json", "why:telescopes"),
    ("public/data/life-stories/", "why:life"),
    ("public/data/first-animals.json", "story:firstAnimals"),
    ("src/features/extraction/", "why:extraction"),
    ("src/features/milkyWay/", "why:milkyWay"),
    ("src/features/nebulae/", "why:milkyWay"),
    *(
        (f"src/features/{story}/", f"story:{story}")
        for story in (
            "apes",
            "dinosaurs",
            "feathers",
            "firstAnimals",
            "firstLife",
            "flight",
            "flowers",
            "grasslands",
            "horses",
            "reefs",
            "seaReturns",
            "synapsids",
            "tetrapods",
            "trees",
        )
    ),
)
#: Each find's papers lead to the find itself.
FINDS = "public/data/humans/claims.json"

#: Older DOIs hold brackets and a semicolon: "10.1130/0091-7613(2002)030<0351:ACEE>2.0.CO;2".
_SICI = re.compile(
    r"10\.\d{4,9}/[^\s\"'<>\[\]]+[<\[][^\s\"'<>\[\]]+[>\]]\d\.\d\.co;2(?:-[\dxa-z])?"
)
_DOI = re.compile(r"10\.\d{4,9}/[^\s\"'<>\]\\`,;|?’”]+")  # noqa: RUF001
_TAG = re.compile(r"<[^>]+>")
_WORD = re.compile(r"\w+")
#: The fields of an author that say who they are.
_NAMES = ("given", "family", "name", "ORCID")


class Author(TypedDict, total=False):
    """An author as Crossref writes one; an organisation has only a name."""

    given: str
    family: str
    name: str
    ORCID: str


class Work(TypedDict):
    """A paper as this keeps it from either service."""

    title: str
    year: int | None
    journal: str
    authors: list[Author]


def dois_in(text: str) -> set[str]:
    """Find every DOI a file holds, in lower case, without the punctuation after it."""
    lower = text.lower().replace("%3c", "<").replace("%3e", ">").replace("%3b", ";")
    found = set(cast("list[str]", _SICI.findall(lower)))
    for match in cast("list[str]", _DOI.findall(_SICI.sub(" ", lower))):
        doi = match.rstrip(".:*")
        while doi.endswith(")") and doi.count(")") > doi.count("("):
            doi = doi[:-1].rstrip(".:*")
        found.add(doi)
    return found


def cited_files(root: Path) -> list[tuple[str, str]]:
    """Read the site's texts and served data: each file's path from ``root``, and its text."""
    files: list[tuple[str, str]] = []
    for folder in ("src", "public/data"):
        for path in sorted((root / folder).rglob("*")):
            name = path.relative_to(root).as_posix()
            if path.suffix not in {".ts", ".json"} or ".test." in name or name.startswith(SKIPPED):
                continue
            if path.stat().st_size <= LARGEST:
                files.append((name, path.read_text(encoding="utf-8")))
    return files


def cited(files: Iterable[tuple[str, str]]) -> dict[str, list[str]]:
    """Say where each DOI is shown: the passages, by id, that lead to it."""
    shown: dict[str, set[str]] = defaultdict(set)
    for name, text in files:
        if name == FINDS:
            claims = cast("dict[str, list[dict[str, Json]]]", json.loads(text))["claims"]
            for claim in claims:
                for doi in dois_in(json.dumps(claim, ensure_ascii=False)):
                    shown[doi].add(f"human:{claim['id']}")
            continue
        passage = next((to for start, to in SHOWN if name.startswith(start)), None)
        for doi in dois_in(text):
            shown[doi].update([] if passage is None else [passage])
    return {doi: sorted(shown[doi]) for doi in sorted(shown)}


def plain(text: str) -> str:
    """Take a title's markup out: tags, entities and runs of space."""
    return " ".join(_TAG.sub("", html.unescape(text)).replace("‐", "-").split())  # noqa: RUF001


def _first(values: object) -> str:
    listed = cast("list[str]", values) if isinstance(values, list) else []
    return plain(listed[0]) if listed else ""


def from_crossref(item: Mapping[str, object]) -> Work:
    """Read a work from Crossref; a book with no authors is its editors'."""
    issued = cast("dict[str, list[list[int | None]]]", item.get("issued") or {})
    parts = issued.get("date-parts") or [[None]]
    people = cast("list[Author]", item.get("author") or item.get("editor") or [])
    return {
        "title": _first(item.get("title")),
        "year": parts[0][0] if parts[0] else None,
        "journal": _first(item.get("container-title")),
        "authors": people,
    }


def from_datacite(item: Mapping[str, object]) -> Work:
    """Read a work from DataCite, whose people are its creators."""
    authors: list[Author] = []
    for creator in cast("list[dict[str, str | None]]", item.get("creators") or []):
        family, given, name = (creator.get(k) or "" for k in ("familyName", "givenName", "name"))
        if not family and creator.get("nameType") != "Organizational" and name.count(", ") == 1:
            family, given = name.split(", ")
        authors.append({"family": family, "given": given} if family else {"name": name})
    titles = cast("list[dict[str, str]]", item.get("titles") or [])
    year = item.get("publicationYear")
    publisher = item.get("publisher")
    return {
        "title": plain(titles[0].get("title") or "") if titles else "",
        "year": int(cast("int", year)) if year else None,
        "journal": plain(publisher) if isinstance(publisher, str) else "",
        "authors": authors,
    }


def _cased(name: str) -> str:
    """Write a name given all in capitals as names are; initials stay as they are."""
    longest = max((len(word) for word in cast("list[str]", _WORD.findall(name))), default=0)
    shout = name.isupper() and longest > 2  # noqa: PLR2004
    return name.title() if shout else name


def words(name: str) -> tuple[str, ...]:
    """Split a name for comparing: lower case, no accents, no punctuation."""
    bare = "".join(c for c in unicodedata.normalize("NFD", name) if not unicodedata.combining(c))
    return tuple(re.findall(r"\w+", bare.casefold()))


@dataclass
class Person:
    """A name as the papers give it, and the ORCIDs given with it."""

    family: str
    given: str
    orcids: set[str] = field(default_factory=set)

    @property
    def shown(self) -> str:
        """The name as the file writes it: "White, Tim D.", or an organisation's alone."""
        return f"{self.family}, {self.given}" if self.given else self.family


type Key = tuple[tuple[str, ...], tuple[str, ...]]


def person(author: Author) -> Person | None:
    """Read an author's name, or None where the record gives none."""
    family, given = (
        " ".join(_cased(plain(part).strip("*†‡§")).replace(",", " ").split())
        for part in (author.get("family") or author.get("name") or "", author.get("given") or "")
    )
    if not words(family):
        return None
    orcid = author.get("ORCID", "").rsplit("/", 1)[-1]
    return Person(family, given, {orcid} if orcid else set())


def same_given(one: Sequence[str], other: Sequence[str]) -> bool:
    """Whether two forms of a given name can be one person's.

    Either a full first name in both, with a middle one left out or shortened ("Tim", "Tim D."),
    or as many names in both, each the other's or its initial ("T. D.", "Tim D."). One initial
    alone says too little.
    """
    short, long = sorted((one, other), key=len)
    if not short:
        return False
    if len(short) != len(long) and (len(short[0]) == 1 or short[0] != long[0]):
        return False
    if len(long) == 1 and 1 in {len(short[0]), len(long[0])}:
        return False
    return all(
        a == b or (1 in {len(a), len(b)} and a[0] == b[0])
        for a, b in zip(short, long, strict=False)
    )


def _fullness(key: Key) -> tuple[int, int]:
    return (sum(len(part) for part in key[1]), len(key[1]))


def _last(stands: Mapping[Key, Key], key: Key) -> Key:
    """Follow a form to the one that stands for itself."""
    while stands[key] != key:
        key = stands[key]
    return key


def joined(people: Mapping[Key, Person]) -> dict[Key, Key]:
    """Say which form of a name stands for each: itself, or the fullest it can only be."""
    families: dict[tuple[str, ...], list[Key]] = defaultdict(list)
    for key in people:
        families[key[0]].append(key)
    stands: dict[Key, Key] = {}
    for keys in families.values():
        for key in keys:
            mine = people[key].orcids
            could = [
                k
                for k in keys
                if k != key and (mine & people[k].orcids or same_given(key[1], k[1]))
            ]
            # They must all be forms of one name, or it could be any of them.
            one = all(
                a == b or same_given(a[1], b[1]) or people[a].orcids & people[b].orcids
                for a in could
                for b in could
            )
            known = {o for k in [key, *could] for o in people[k].orcids}
            best = max([key, *could], key=lambda k: (_fullness(k), k))
            stands[key] = best if one and len(known) <= 1 else key
    # A form standing for another may itself be stood for: follow to the last.
    return {key: _last(stands, form) for key, form in stands.items()}


def short_name(people: Sequence[Person], title: str, year: int | None) -> str:
    """Name a paper as the site does, "White et al. 2003"; by its title if it names nobody."""
    names = [p.family for p in people]
    who = (
        title
        if not names
        else f"{names[0]} et al."
        if len(names) > 2  # noqa: PLR2004
        else " & ".join(names)
    )
    return who if year is None else f"{who} {year}"


def build(shown: Mapping[str, list[str]], works: Mapping[str, Work]) -> dict[str, Json]:
    """Build the file: the people, by surname, and each paper with who wrote it."""
    people: dict[Key, Person] = {}
    written: dict[str, list[Key]] = {}
    for doi in shown:
        if doi not in works:
            continue
        keys: list[Key] = []
        for author in works[doi]["authors"]:
            who = person(author)
            if who is None:
                continue
            key = (words(who.family), words(who.given))
            people.setdefault(key, who).orcids.update(who.orcids)
            keys.append(key)
        written[doi] = keys
    stands = joined(people)
    listed = sorted(set(stands.values()))
    at = {key: i for i, key in enumerate(listed)}
    papers: list[Json] = []
    for doi, keys in written.items():
        work = works[doi]
        if not keys and not work["title"]:
            continue
        papers.append(
            {
                "doi": doi,
                "name": short_name([people[key] for key in keys], work["title"], work["year"]),
                "title": work["title"],
                "journal": work["journal"],
                "year": work["year"],
                "authors": cast("Json", list(dict.fromkeys(at[stands[key]] for key in keys))),
                "shown": cast("Json", list(shown[doi])),
            }
        )
    return {
        **header(
            version=1,
            sources=["crossref", "datacite"],
            credit="Crossref and DataCite: the bibliographic records of the papers this site cites",
            licence="Public domain (facts; DataCite's under CC0 1.0)",
            accessed=ACCESSED,
            changes=(
                "The authors, title, journal and year of each DOI the site cites, without "
                "abstracts or affiliations; forms of a name joined where they can be no one "
                "else's among these papers, so one name can still be two people"
            ),
        ),
        "people": [people[key].shown for key in listed],
        "papers": papers,
    }


def _ask(url: str) -> object | None:  # pragma: no cover - needs network access
    """Read JSON from ``url``, trying again if it fails; None where there is no such record."""
    request = urllib.request.Request(url, headers={"User-Agent": AGENT})  # noqa: S310
    for attempt in range(1, 4):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:  # noqa: S310  # pyright: ignore[reportAny]
                return cast("object", json.load(response))  # pyright: ignore[reportAny]
        except urllib.error.HTTPError as error:
            if error.code == 404:  # noqa: PLR2004
                return None
            time.sleep(5 * attempt)
        except OSError:
            time.sleep(5 * attempt)
    message = f"no answer from {url}"
    raise RuntimeError(message)


type Records = dict[str, Work | None]


def read_records(text: str) -> Records:
    """Read what the services answered for each DOI; None where neither has it."""
    records: Records = {}
    for line in text.splitlines():
        doi, work = cast("tuple[str, Work | None]", json.loads(line))
        records[doi] = work
    return records


def records_text(records: Records) -> str:
    """Write the records a line each, by DOI, so that two branches' papers merge."""
    return "".join(
        json.dumps([doi, records[doi]], ensure_ascii=False, separators=(",", ":")) + "\n"
        for doi in sorted(records)
    )


def slim(work: Work) -> Work:
    """Keep only an author's names and ORCID: Crossref gives affiliations too."""
    kept: list[Author] = []
    for author in work["authors"]:
        names = cast("Mapping[str, object]", cast("object", author))
        kept.append(
            cast(
                "Author",
                cast("object", {name: names[name] for name in _NAMES if names.get(name)}),
            )
        )
    return {**work, "authors": kept}


def lacking(dois: Iterable[str], records: Records, served: str) -> list[str]:
    """Say which cited papers the site's file should hold and does not.

    One that neither service has, or knows nothing of, has nothing to be held.
    """
    held = {
        paper["doi"]
        for paper in cast("dict[str, list[dict[str, str]]]", json.loads(served))["papers"]
    }
    for doi, work in records.items():
        if work is None or not (work["authors"] or work["title"]):
            held.add(doi)
    return sorted(set(dois) - held)


def fetch_records(dois: Sequence[str]) -> Records:  # pragma: no cover - needs network access
    """Ask Crossref for ``dois``, and DataCite for those it does not hold."""
    found: Records = dict.fromkeys(dois)
    for start in range(0, len(dois), BATCH):
        query = urllib.parse.urlencode(
            {
                "filter": ",".join(f"doi:{doi}" for doi in dois[start : start + BATCH]),
                "select": "DOI,title,author,editor,issued,container-title,type",
                "rows": BATCH * 2,
            }
        )
        answer = cast("dict[str, dict[str, list[dict[str, object]]]]", _ask(CROSSREF + query))
        for item in answer["message"]["items"]:
            found[str(item["DOI"]).lower()] = slim(from_crossref(item))
        time.sleep(PAUSE_S)
    for doi in [doi for doi, work in found.items() if work is None]:
        record = cast(
            "dict[str, dict[str, dict[str, object]]] | None",
            _ask(DATACITE + urllib.parse.quote(doi, safe="")),
        )
        if record is not None:
            found[doi] = slim(from_datacite(record["data"]["attributes"]))
        time.sleep(0.2)
    return found


def refresh(root: Path) -> list[str]:  # pragma: no cover - needs network access
    """Ask for the papers not asked for before, write both files, and say what was done."""
    shown = cited(cited_files(root))
    path = root / RECORDS
    records = read_records(path.read_text(encoding="utf-8"))
    new = [doi for doi in shown if doi not in records]
    if new:
        records |= fetch_records(new)
        _ = path.write_text(records_text(records), encoding="utf-8")
    works = {doi: work for doi in shown if (work := records.get(doi)) is not None}
    made = build(shown, works)
    text = json.dumps(made, separators=(",", ":"), ensure_ascii=False) + "\n"
    _ = (root / SERVED).write_text(text, encoding="utf-8")
    said = [
        f"  {doi}: "
        + ("in neither Crossref nor DataCite; check it" if work is None else work["title"])
        for doi in new
        for work in [records[doi]]
    ]
    papers, people = cast("list[Json]", made["papers"]), cast("list[Json]", made["people"])
    return [*said, f"{SERVED}: {len(papers)} papers, {len(people)} people, {len(new)} new"]


def main(arguments: Sequence[str]) -> int:  # pragma: no cover - needs network access
    """Bring the file up to date; before a push, only if it lacks a paper, and then stop the push.

    A push goes ahead if the services cannot be reached: CI still asks for the paper.
    """
    root = Path(__file__).parents[3]
    if "--before-push" in arguments:
        gone = lacking(
            cited(cited_files(root)),
            read_records((root / RECORDS).read_text(encoding="utf-8")),
            (root / SERVED).read_text(encoding="utf-8"),
        )
        if not gone:
            return 0
        _ = sys.stderr.write(f"Search does not have the authors of {len(gone)} cited papers yet.\n")
        try:
            said = refresh(root)
        except RuntimeError as error:
            _ = sys.stderr.write(f"{error}. Run `pnpm papers` once online: CI will ask for it.\n")
            return 0
        said.append(f"Added them. Commit these, then push again:\n  git add {SERVED} {RECORDS}")
        _ = sys.stderr.write("\n".join(said) + "\n")
        return 1
    _ = sys.stdout.write("\n".join(refresh(root)) + "\n")
    return 0


if __name__ == "__main__":  # pragma: no cover - the command itself
    sys.exit(main(sys.argv[1:]))
