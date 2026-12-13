"""The studies the GVP's volcano summaries name, linked to their DOIs (#1645).

The Global Volcanism Program's geological summaries cite the literature as "(Siani et al.,
2004)" or "Uslular et al. (2021)". The site quotes those summaries word for word, so a study is
linked where it is named without a word changing: "([Siani et al., 2004](doi:10.…))", the markup
the site's cards render as a link (src/sources/cite.ts).

A DOI is looked up on Crossref and kept only when the match is certain, because a wrong link is
worse than none. A record matches a citation when all of these hold:

- it was published (in print, online or as issued) in the year cited;
- its authors are the ones cited, by surname and in order: one author for "Yilmaz", the two for
  "Limburg and Varekamp", the first and at least two more for "Siani et al.";
- its title names the volcano (a distinctive word of its name, not "Volcanic" or "Field");
- it is a paper, chapter, book or report, not a review, a dataset or a preprint;
- and no other record found matches too.

The matches are kept in `volcano_citations.json` beside this module, each with the record's
title, authors and venue, so the links can be read and checked, and rebuilt without the network.
Citations that do not match stay as they are, plain words; the citation lint still counts them.

Each kept match has a `tier`. "strict" ones pass every test above and are rebuilt by
`resolve_volcano_citations`. "reviewed" ones failed one test narrowly (the volcano named in the
abstract rather than the title, a paper dated a year from the citation, as an "in press" one can
be) and were each read and accepted by hand, with a `why`; a rebuild keeps them as they are
(#1645's second pass).
"""

import json
import re
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import TYPE_CHECKING, cast

if TYPE_CHECKING:
    from histeclipse_pipeline.sky import Json


MAPPING = Path(__file__).with_name("volcano_citations.json")
CROSSREF = "https://api.crossref.org/works?{query}"
#: How many times a lookup is tried when Crossref asks to slow down.
_TRIES = 6
#: The shortest word of a volcano's name that can show a title is about it.
_SHORTEST = 4

_PARTICLE = r"(?:(?:de|van|von|da|del|der|du|le|la|di|De|Van|Von|Da|Del|Di|Le|La)\s+)*"
_NAME = _PARTICLE + r"[A-ZÀ-Þ][\w'\u2019\-]+"
_AUTHORS = rf"{_NAME}(?: et al\.|(?:, {_NAME})*,? (?:and|&) {_NAME})?"
_YEAR = r"(?:1[6-9]|20)\d\d"
_IN_BRACKETS = re.compile(rf"(?P<authors>{_AUTHORS}),? (?P<year>{_YEAR})[a-z]?(?![\d])")
_NARRATIVE = re.compile(rf"(?P<authors>{_AUTHORS}) \((?P<year>{_YEAR})[a-z]?\)")
_BRACKETS = re.compile(r"\(([^()]*\d{4}[^()]*)\)")
_MARKUP = re.compile(r"\[([^\]\n]+)\]\(doi:[^\s()]+(?:\([^\s()]*\)[^\s()]*)*\)")

#: Words of a volcano's name too common to show that a title is about it.
_GENERIC = frozenset(
    {
        "volcanic",
        "volcano",
        "volcanoes",
        "complex",
        "field",
        "fields",
        "mount",
        "mountain",
        "island",
        "islands",
        "caldera",
        "group",
        "range",
        "peak",
        "lake",
        "north",
        "south",
        "east",
        "west",
        "central",
        "great",
        "little",
        "cerro",
        "monte",
        "volcan",
        "nevado",
        "sierra",
        "massif",
        "plateau",
        "hills",
        "craters",
        "crater",
        "lava",
        "cones",
        "unnamed",
        "seamount",
        "seamounts",
        "ridge",
        "bank",
        "point",
        "peaks",
        "heart",
        "sound",
        "rift",
        "depression",
        "plain",
        "valley",
    }
)

#: Titles that are not the study itself: a review of a book, a correction, a reply.
_NOT_A_STUDY = re.compile(
    r"^(?:book review|review of|erratum|corrigendum|correction|reply|comment)\b"
)

#: Matches read by hand and refused: the record fits the rule, but is not the study the summary
#: means (by volcano number and the refused record's DOI).
REFUSED = frozenset(
    {
        # A three-author chapter; the summary means the Science paper on the rift's springs.
        ("334070", "10.1029/me002p0391"),
    }
)

#: The kinds of Crossref record a summary would cite.
_KINDS = frozenset(
    {
        "journal-article",
        "book-chapter",
        "proceedings-article",
        "book",
        "monograph",
        "edited-book",
        "report",
        "reference-book",
    }
)


@dataclass(frozen=True)
class Citation:
    """A study a summary names: the words as written, its authors' surnames and its year."""

    text: str
    surnames: tuple[str, ...]
    et_al: bool
    year: int


def _fold(text: str) -> str:
    """Lower case, accents gone, hyphens and apostrophes as spaces: for comparing names."""
    plain = unicodedata.normalize("NFKD", text)
    plain = "".join(char for char in plain if not unicodedata.combining(char))
    return re.sub(r"[\s'\u2019\-]+", " ", plain).strip().lower()


def _citation(text: str, authors: str, year: str) -> Citation:
    et_al = authors.endswith(" et al.")
    names = authors.removesuffix(" et al.")
    surnames = tuple(
        name.strip() for name in re.split(r",\s*(?:and\s+|&\s+)?|\s+(?:and|&)\s+", names) if name
    )
    return Citation(text=text, surnames=surnames, et_al=et_al, year=int(year))


def plain_summary(summary: str) -> str:
    """Take out any links already made, leaving the GVP's words as published."""
    return _MARKUP.sub(r"\1", summary)


def citations_in(summary: str) -> list[Citation]:
    """Find the studies a summary names, in bracketed or narrative form, each once, in order."""
    found: dict[str, Citation] = {}
    for brackets in _BRACKETS.finditer(summary):
        for match in _IN_BRACKETS.finditer(brackets.group(1)):
            text = match.group(0)
            _ = found.setdefault(text, _citation(text, match["authors"], match["year"]))
    for match in _NARRATIVE.finditer(summary):
        text = match.group(0)
        _ = found.setdefault(text, _citation(text, match["authors"], match["year"]))
    return list(found.values())


def distinctive_words(name: str) -> list[str]:
    """Pick the words of a volcano's name that show a title is about it."""
    words = re.split(r"[\s,/()\-]+", _fold(name))
    return [word for word in words if len(word) >= _SHORTEST and word not in _GENERIC]


def _years(record: dict[str, object]) -> set[int]:
    years: set[int] = set()
    for key in ("published-print", "published-online", "issued"):
        part = record.get(key)
        if isinstance(part, dict):
            dates = cast("dict[str, object]", part).get("date-parts")
            if isinstance(dates, list) and dates:
                first = cast("list[object]", dates)[0]
                if isinstance(first, list) and first:
                    value = cast("list[object]", first)[0]
                    if isinstance(value, int):
                        years.add(value)
    return years


def _families(record: dict[str, object]) -> list[str]:
    authors = record.get("author")
    if not isinstance(authors, list):
        return []
    families: list[str] = []
    for author in cast("list[object]", authors):
        if isinstance(author, dict):
            family = cast("dict[str, object]", author).get("family")
            families.append(_fold(family) if isinstance(family, str) else "")
    return families


def _title(record: dict[str, object]) -> str:
    title = record.get("title")
    if isinstance(title, list) and title and isinstance(title[0], str):
        return title[0]
    return ""


def matches(citation: Citation, record: dict[str, object], volcano: str) -> bool:
    """Whether a Crossref record is certainly the study a summary names (see the module)."""
    if record.get("type") not in _KINDS or citation.year not in _years(record):
        return False
    if _NOT_A_STUDY.match(_fold(_title(record))):
        return False
    families = _families(record)
    cited = [_fold(name) for name in citation.surnames]
    if citation.et_al:
        if len(families) < len(cited) + 2:
            return False
    elif len(families) != len(cited):
        return False
    if families[: len(cited)] != cited:
        return False
    title = " " + re.sub(r"[^\w]+", " ", _fold(_title(record))) + " "
    words = distinctive_words(volcano)
    return any(f" {word} " in title for word in words)


def match_of(citation: Citation, records: list[dict[str, object]], volcano: str) -> Json | None:
    """Keep the one record that matches, as the mapping holds it; None when none or several do."""
    found: dict[str, dict[str, object]] = {}
    for record in records:
        doi = record.get("DOI")
        if isinstance(doi, str) and matches(citation, record, volcano):
            found[doi.lower()] = record
    if len(found) != 1:
        return None
    doi, record = next(iter(found.items()))
    venue = record.get("container-title")
    return {
        "citation": citation.text,
        "doi": doi,
        "title": _title(record),
        "authors": ", ".join(name.title() for name in _families(record)),
        "venue": venue[0]
        if isinstance(venue, list) and venue and isinstance(venue[0], str)
        else "",
        "year": citation.year,
        "tier": "strict",
    }


def keep_reviewed(
    kept: dict[str, list[Json]], previous: dict[str, list[dict[str, object]]]
) -> dict[str, list[Json]]:
    """Add the hand-reviewed matches of the previous mapping to a rebuild's strict ones.

    A reviewed match is dropped only when the rebuild found a strict one for the same words.
    """
    merged = {number: list(entries) for number, entries in kept.items()}
    for number, entries in previous.items():
        strict = {
            str(cast("dict[str, object]", each)["citation"]) for each in merged.get(number, [])
        }
        for each in entries:
            if each.get("tier") == "reviewed" and str(each["citation"]) not in strict:
                merged.setdefault(number, []).append(cast("Json", each))
    return merged


def link_summary(summary: str, links: dict[str, str]) -> str:
    """Make each study a summary names that has a DOI a link, its words unchanged."""
    if not links:
        return summary
    texts = sorted(links, key=len, reverse=True)
    pattern = re.compile("|".join(re.escape(text) for text in texts))
    return pattern.sub(lambda match: f"[{match.group(0)}](doi:{links[match.group(0)]})", summary)


def read_mapping(path: Path = MAPPING) -> dict[str, dict[str, str]]:
    """Read the kept links, by volcano number: each citation's words to its DOI."""
    if not path.exists():
        return {}
    kept = cast("dict[str, object]", json.loads(path.read_text()))
    volcanoes = cast("dict[str, list[dict[str, object]]]", kept.get("volcanoes", {}))
    return {
        number: {str(each["citation"]): str(each["doi"]) for each in entries}
        for number, entries in volcanoes.items()
    }


def link_details(details: dict[str, Json], links: dict[str, dict[str, str]]) -> int:
    """Link the studies in each summary of a details file, in place; return how many links."""
    count = 0
    volcanoes = cast("dict[str, dict[str, Json]]", details["volcanoes"])
    for number, about in volcanoes.items():
        summary = about.get("summary")
        if not isinstance(summary, str):
            continue
        plain = plain_summary(summary)
        mine = {text: doi for text, doi in links.get(number, {}).items() if text in plain}
        about["summary"] = link_summary(plain, mine)
        count += sum(plain.count(text) for text in mine)
    return count


def _crossref(
    citation: Citation, volcano: str, cache: Path
) -> list[dict[str, object]]:  # pragma: no cover - needs network access
    query = urllib.parse.urlencode(
        {
            "query.bibliographic": f"{volcano} {citation.year}",
            "query.author": citation.surnames[0],
            "filter": f"from-pub-date:{citation.year - 1},until-pub-date:{citation.year + 1}",
            "rows": "20",
            "select": (
                "DOI,title,author,type,issued,published-print,published-online,container-title"
            ),
        }
    )
    key = re.sub(r"[^\w]+", "_", f"{volcano}_{citation.surnames[0]}_{citation.year}")[:150]
    path = cache / f"{key}.json"
    if path.exists():
        return cast("list[dict[str, object]]", json.loads(path.read_text()))
    request = urllib.request.Request(  # noqa: S310
        CROSSREF.format(query=query), headers={"User-Agent": "histeclipse-pipeline"}
    )
    body: dict[str, object] = {}
    for attempt in range(_TRIES):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:  # noqa: S310  # pyright: ignore[reportAny]
                raw: object = response.read()  # pyright: ignore[reportAny]
            body = cast("dict[str, object]", json.loads(cast("bytes", raw)))
            break
        except urllib.error.HTTPError as error:
            # Crossref asks clients to slow down with 429 (and 503 when busy): wait, then retry.
            if error.code not in {429, 503} or attempt == _TRIES - 1:
                raise
            time.sleep(10.0 * 2.0**attempt)
    message = cast("dict[str, object]", body.get("message", {}))
    items = cast("list[dict[str, object]]", message.get("items", []))
    _ = path.write_text(json.dumps(items))
    time.sleep(1)
    return items


def resolve_volcano_citations(
    details_path: Path, volcanoes_path: Path, cache: Path
) -> tuple[int, int]:  # pragma: no cover - needs network access
    """Look up each study the summaries name; keep the certain matches; link them in the file.

    Returns how many distinct citations matched and how many were looked up.
    """
    details = cast("dict[str, Json]", json.loads(details_path.read_text()))
    listing = cast("dict[str, object]", json.loads(volcanoes_path.read_text()))
    names = {
        str(cast("dict[str, object]", each)["number"]): str(cast("dict[str, object]", each)["name"])
        for each in cast("list[object]", listing["volcanoes"])
    }
    cache.mkdir(parents=True, exist_ok=True)
    kept: dict[str, list[Json]] = {}
    looked = 0
    volcanoes = cast("dict[str, dict[str, Json]]", details["volcanoes"])
    for number, about in volcanoes.items():
        summary = about.get("summary")
        name = names.get(number)
        if not isinstance(summary, str) or name is None or not distinctive_words(name):
            continue
        for citation in citations_in(plain_summary(summary)):
            looked += 1
            print(f"{looked}: {name}: {citation.text}", flush=True)  # noqa: T201
            match = match_of(citation, _crossref(citation, name, cache), name)
            if (
                match is not None
                and (number, str(cast("dict[str, Json]", match)["doi"])) not in REFUSED
            ):
                kept.setdefault(number, []).append(match)
    previous = (
        cast(
            "dict[str, list[dict[str, object]]]",
            cast("dict[str, object]", json.loads(MAPPING.read_text())).get("volcanoes", {}),
        )
        if MAPPING.exists()
        else {}
    )
    kept = keep_reviewed(kept, previous)
    matched = sum(len(entries) for entries in kept.values())
    _ = MAPPING.write_text(
        json.dumps(
            {
                "about": (
                    "Studies the GVP's volcano summaries name, each matched on Crossref to its "
                    "DOI by year, authors in order and the volcano named in the title (tier "
                    "strict), or read and accepted by hand (tier reviewed, with why) "
                    "(volcano_citations.py); by volcano number"
                ),
                "volcanoes": dict(sorted(kept.items())),
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n"
    )
    links = read_mapping()
    _ = link_details(details, links)
    _ = details_path.write_text(
        json.dumps(details, separators=(",", ":"), ensure_ascii=False) + "\n"
    )
    return matched, looked
