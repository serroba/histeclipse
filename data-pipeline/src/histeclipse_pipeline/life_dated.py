"""When DNA says a lineage split from its nearest relatives, and when its kinds first branched.

The fossils of an animal's story date a line by its oldest finds. Family trees built from living
animals' DNA, and dated, date it another way: the split of its line from its nearest living
relatives (the stem), and the start of the branching that led to its living kinds (the crown).
The two often differ, and the site shows both, side by side.

For the mammals the tree is Upham, Esselstyn and Jetz (2019): 4,098 living species placed on 31
genes alone, with no species added by taxonomy, published on Dryad under CC0
(doi:10.5061/dryad.tb03d03). The study dates the same tree two ways, and each is told apart:
node-dated, from 17 fossils fixing the least age of their branches, and tip-dated, with fossils
placed in the tree as its tips (after Zhou et al. 2013). Each is a maximum clade credibility tree
of its posterior, and each branching carries the mean of the posterior's heights for it, in
millions of years, and the range holding 95% of them: those are what is kept. The branch lengths
are those of the one tree chosen as the summary's frame and can lie outside that range, so they
are not read. The trees are read from the study's own repository, pinned to a commit and checked
by checksum.

A story's lineage is found in a tree by its genera, matched by name: the tips whose genus the
lineage holds. Most tips are living species; a few are species lost lately whose DNA was read
from bones (*Hippidion*, the mammoths), and they count as any other. A lineage is dated only
where the tree groups its tips as the stories do, with no tip of a genus the stories place
elsewhere among them; a tip of a genus the stories do not hold is let be. Its nearest relatives
in the tree are the tips on the other side of the branching above it, named by the smallest
lineage of the stories that holds their genera.

The outgroup (a lizard) and the tip-dated tree's fossil tips are passed over, as if pruned: a
branching that joins a lineage only to them dates no split between sampled mammals. So the
mammals as a whole have a crown and no stem.
"""

import datetime as dt
import json
import re
from dataclasses import dataclass
from typing import TYPE_CHECKING, cast

from histeclipse_pipeline.header import cited, header
from histeclipse_pipeline.sky import verified

if TYPE_CHECKING:
    from pathlib import Path

    from histeclipse_pipeline.sky import Json

REPOSITORY = "https://raw.githubusercontent.com/n8upham/MamPhy_v1"
COMMIT = "23b1cca02f8ba77aa2b93b6698115c3ec137335d"
SOURCE = "https://doi.org/10.5061/dryad.tb03d03"


@dataclass(frozen=True)
class Dating:
    """One of a study's datings of its tree: the file it is in, and what it is in words."""

    file: str
    sha256: str
    name: str
    how: str

    @property
    def url(self) -> str:
        """Give where the tree is read from, at the pinned commit."""
        return f"{REPOSITORY}/{COMMIT}/_DATA/{self.file}"


DATINGS: tuple[Dating, ...] = (
    Dating(
        file="MamPhy_fullPosterior_BDvr_DNAonly_4098sp_topoFree_NDexp_MCC_v2_target.tre",
        sha256="c738f99eaeddf632deb43f4784a2c332159cc65ff4fbf3b8d0d6e1d66fbfd355",
        name="Upham et al. 2019, node-dated",
        how=(
            "A family tree of 4,098 living mammals from 31 genes, dated by 17 fossils that each "
            "fix the least age of a branch."
        ),
    ),
    Dating(
        file="MamPhy_fullPosterior_BDvr_DNAonly_4098sp_topoFree_FBDasZhouEtAl_MCC_v2_target.tre",
        sha256="d3fb925789e574ffd79f2ac165687e245f8a74fac0b9c2b97e93b645c58c748a",
        name="Upham et al. 2019, tip-dated",
        how=(
            "The same genes and species, dated with fossils placed in the tree as its tips, "
            "after Zhou et al. (2013)."
        ),
    ),
)

#: A height and the range holding 95% of the posterior's: [Ma, from, to].
type Age = tuple[float, float, float]


@dataclass
class Branching:
    """A node of a tree: its parent, children, height and range, and its tip's genus if a tip."""

    parent: int
    children: list[int]
    age: Age
    genus: str | None = None


TREE = re.compile(r"^\s*tree\s+\S+\s*=", re.MULTILINE | re.IGNORECASE)
ANNOTATION = re.compile(r"\[&([^\]]*)\]")
HEIGHT = re.compile(r"(?:^|,)height=([-0-9.Ee]+)")
RANGE = re.compile(r"height_95%_HPD=\{([-0-9.Ee]+),([-0-9.Ee]+)\}")


def _age(annotation: str) -> Age:
    height = HEIGHT.search(annotation)
    spread = RANGE.search(annotation)
    if height is None or spread is None:
        msg = f"a node has no height and range: {annotation[:80]}"
        raise ValueError(msg)
    return (float(height[1]), float(spread[1]), float(spread[2]))


def _translation(nexus: str) -> dict[str, str]:
    block = nexus.split("Translate", 1)[1].split(";", 1)[0]
    pairs = (line.strip().rstrip(",").split(None, 1) for line in block.splitlines())
    return {pair[0]: pair[1] for pair in pairs if len(pair) == 2}  # noqa: PLR2004 - number and name


def _genus(label: str) -> str | None:
    """Give a tip's genus from its label (Genus_species_FAMILY_ORDER).

    None for the outgroup (``_Anolis_carolinensis``) and for the tip-dated tree's fossils
    (``X_Morganucodon``): neither is a sampled mammal.
    """
    return None if label.startswith(("_", "X_")) else label.split("_", 1)[0]


def parse_tree(nexus: str) -> list[Branching]:
    """Read a BEAST tree from a NEXUS file: its nodes, the root first, each tip with its genus."""
    names = _translation(nexus)
    statement = TREE.search(nexus)
    if statement is None:
        msg = "the file holds no tree"
        raise ValueError(msg)
    start = nexus.index("(", statement.end())
    text = nexus[start : nexus.index(";", start)]
    nodes = [Branching(parent=-1, children=[], age=(0.0, 0.0, 0.0))]
    at, position = 0, 1
    while position < len(text):
        char = text[position]
        if char == "(":
            nodes.append(Branching(parent=at, children=[], age=(0.0, 0.0, 0.0)))
            nodes[at].children.append(len(nodes) - 1)
            at = len(nodes) - 1
            position += 1
        elif char in ",)":
            if char == ")":
                position = _close(text, position + 1, nodes[at])
                at = nodes[at].parent
            else:
                position += 1
        else:
            end = position
            while text[end] not in "[:,)":
                end += 1
            label = names.get(text[position:end], text[position:end])
            tip = Branching(parent=at, children=[], age=(0.0, 0.0, 0.0), genus=_genus(label))
            nodes.append(tip)
            nodes[at].children.append(len(nodes) - 1)
            position = _close(text, end, tip)
    return nodes


def _close(text: str, position: int, node: Branching) -> int:
    """Read a node's annotation and branch length after it; give where the next node starts."""
    found = ANNOTATION.match(text, position)
    if found is not None:
        node.age = _age(found[1])
        position = found.end()
    if position < len(text) and text[position] == ":":
        position += 1
        while position < len(text) and text[position] not in ",)":
            position += 1
    return position


@dataclass(frozen=True)
class Stories:
    """A group's stories as the pipeline reads them: names, numbers, parents, genera within."""

    names: list[str]
    pbdb: list[int]
    parent: list[int]
    #: The genera within each node, living or not, by name.
    within: list[frozenset[str]]
    #: Each genus's node, by its name.
    genera: dict[str, int]

    @classmethod
    def read(cls, story: dict[str, list[object]]) -> Stories:
        """Read a story file's columns, and gather the genera within each node."""
        names = cast("list[str]", story["names"])
        parent = cast("list[int]", story["parent"])
        sites = cast("list[list[object]]", story["sites"])
        within: list[set[str]] = [set() for _ in names]
        genera: dict[str, int] = {}
        for index, name in enumerate(names):
            if not sites[index]:
                continue
            genera[name] = index
            for at in _upwards(parent, index):
                within[at].add(name)
        return cls(
            names=names,
            pbdb=cast("list[int]", story["pbdb"]),
            parent=parent,
            within=[frozenset(each) for each in within],
            genera=genera,
        )

    def holding(self, genera: frozenset[str]) -> int | None:
        """Give the smallest node that holds all of these genera; None for none."""
        common: list[int] | None = None
        for genus in sorted(genera):
            path = _upwards(self.parent, self.genera[genus])
            kept = set(path) if common is None else set(common)
            common = [at for at in path if at in kept]
        return None if not common else common[0]


def _upwards(parent: list[int], index: int) -> list[int]:
    out: list[int] = []
    while index >= 0:
        out.append(index)
        index = parent[index]
    return out


def _tips(nodes: list[Branching]) -> list[frozenset[int]]:
    """Give the sampled mammals' tips below each node: not the outgroup, not a fossil."""
    below: list[set[int]] = [set() for _ in nodes]
    for index in range(len(nodes) - 1, -1, -1):
        node = nodes[index]
        if not node.children and node.genus is not None:
            below[index].add(index)
        if node.parent >= 0:
            below[node.parent] |= below[index]
    return [frozenset(each) for each in below]


@dataclass(frozen=True)
class Dated:
    """A lineage dated in a tree: its stem and crown, and its nearest relatives in the tree."""

    node: int
    #: None where only the tree's outgroup is beyond it, which roots the tree but dates nothing.
    stem: Age | None
    #: None where the tree holds one tip of it only.
    crown: Age | None
    #: The stories' node that holds its nearest relatives in the tree; None where none is held.
    sister: int | None


def _rounded(age: Age | None) -> Json:
    return None if age is None else [round(value, 1) for value in age]


def date_lineages(stories: Stories, nodes: list[Branching]) -> list[Dated]:
    """Date each of the stories' nodes that the tree groups as they do."""
    below = _tips(nodes)
    by_genus: dict[str, set[int]] = {}
    for index, node in enumerate(nodes):
        if node.genus in stories.genera:
            by_genus.setdefault(node.genus, set()).add(index)
    out: list[Dated] = []
    for index, genera in enumerate(stories.within):
        tips: set[int] = set()
        for genus in genera:
            tips |= by_genus.get(genus, set())
        if not tips:
            continue
        top = _ancestor(nodes, below, frozenset(tips))
        held = {nodes[tip].genus for tip in below[top]}
        if held & stories.genera.keys() - genera:
            continue
        parent = _beyond(nodes, below, top)
        rooted = parent <= 0
        crown = nodes[top].age if len(below[top]) > 1 else None
        if rooted and crown is None:
            continue
        sisters = frozenset[int]() if rooted else below[parent] - below[top]
        sister_genera = frozenset(
            name
            for tip in sisters
            if (name := nodes[tip].genus) is not None and name in stories.genera
        )
        out.append(
            Dated(
                node=index,
                stem=None if rooted else nodes[parent].age,
                crown=crown,
                sister=stories.holding(sister_genera),
            )
        )
    return out


def _beyond(nodes: list[Branching], below: list[frozenset[int]], top: int) -> int:
    """Give the branching above a node that joins it to other sampled mammals.

    A branching that joins it only to a fossil tip, or to the outgroup, is passed over, as if
    those tips were pruned.
    """
    at = nodes[top].parent
    while at > 0 and below[at] == below[top]:
        at = nodes[at].parent
    return at


def _ancestor(nodes: list[Branching], below: list[frozenset[int]], tips: frozenset[int]) -> int:
    """Give the youngest node above all of these tips."""
    at = next(iter(tips))
    while not tips <= below[at]:
        at = nodes[at].parent
    return at


def view(stories: Stories, dating: Dating, nodes: list[Branching]) -> dict[str, Json]:
    """Build one dating's part of the file: the lineages it dates, by their numbers."""
    dated = date_lineages(stories, nodes)
    return {
        "name": cited(dating.name, "upham2019"),
        "how": dating.how,
        "pbdb": [stories.pbdb[each.node] for each in dated],
        "sister": [None if each.sister is None else stories.pbdb[each.sister] for each in dated],
        "stem": [_rounded(each.stem) for each in dated],
        "crown": [_rounded(each.crown) for each in dated],
    }


def dated_file(stories: Stories, trees: list[tuple[Dating, str]], accessed: str) -> dict[str, Json]:
    """Build the file: for each dating, when each lineage split and its kinds first branched."""
    return {
        **header(
            version=1,
            sources=["upham2019"],
            credit=(
                "Upham, N. S., Esselstyn, J. A. and Jetz, W. (2019), Inferring the mammal tree: "
                "species-level sets of phylogenies for questions in ecology, evolution, and "
                "conservation, PLOS Biology 17(12): e3000494; its DNA-only trees on Dryad, "
                "doi:10.5061/dryad.tb03d03"
            ),
            licence="CC0 1.0",
            accessed=accessed,
            changes=(
                "Each lineage of the stories found in the two maximum clade credibility trees "
                "by its genera, the outgroup and the tip-dated tree's fossil tips passed over; "
                "where a tree groups them as the stories do, the heights of the branching above "
                "it and of its own, with their 95% ranges, in millions of years to one decimal, "
                "and the lineage holding its nearest relatives in the tree"
            ),
            units={"stem": "Ma", "crown": "Ma"},
        ),
        "source": SOURCE,
        "id": "mammals",
        "views": [view(stories, dating, parse_tree(nexus)) for dating, nexus in trees],
    }


def _download(dating: Dating) -> bytes:  # pragma: no cover - needs network access
    import urllib.request  # noqa: PLC0415 - only when downloading

    # The URL is built from the https constants above.
    request = urllib.request.Request(dating.url, headers={"User-Agent": "histeclipse-pipeline"})  # noqa: S310
    with urllib.request.urlopen(request, timeout=300) as response:  # noqa: S310  # pyright: ignore[reportAny]
        body: object = response.read()  # pyright: ignore[reportAny]
    if not isinstance(body, bytes):
        msg = f"{dating.url}: expected bytes"
        raise TypeError(msg)
    return body


def read_tree(dating: Dating, cache: Path) -> str:  # pragma: no cover - needs network access
    """Give a dating's tree, from the cache or downloaded into it, checked by checksum."""
    kept = cache / dating.file
    body = kept.read_bytes() if kept.exists() else _download(dating)
    checked = verified(body, dating.sha256, dating.name)
    cache.mkdir(parents=True, exist_ok=True)
    _ = kept.write_bytes(checked)
    return checked.decode("utf-8")


def write_life_dated(stories: Path, cache: Path, out: Path) -> int:  # pragma: no cover - network
    """Write the mammals' file from their stories and the two trees; count the lineages dated."""
    story = cast("dict[str, list[object]]", json.loads((stories / "mammals.json").read_text()))
    read = Stories.read(story)
    trees = [(dating, read_tree(dating, cache)) for dating in DATINGS]
    accessed = dt.datetime.now(tz=dt.UTC).date().isoformat()
    built = dated_file(read, trees, accessed)
    _ = out.write_text(json.dumps(built, separators=(",", ":"), ensure_ascii=False) + "\n")
    views = cast("list[dict[str, list[object]]]", built["views"])
    return max(len(each["pbdb"]) for each in views)
