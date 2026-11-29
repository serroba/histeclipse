"""Tests for when DNA dates a lineage's split and the first branching of its kinds."""

import json
from typing import cast

import pytest

from histeclipse_pipeline.life_dated import (
    DATINGS,
    Dating,
    Stories,
    date_lineages,
    dated_file,
    parse_tree,
)
from tests.contracts import DATA, breaches


def at(height: float) -> str:
    """A node's annotation as TreeAnnotator writes it: the range a little either side."""
    return (
        f"[&height_95%_HPD={{{height - 1:.1f},{height + 1:.1f}}},height_median={height},"
        f"height={height},posterior=1.0]"
    )


def nexus(tree: str) -> str:
    """A NEXUS file with the tips numbered as the study's are, and the tree given."""
    labels = [
        "_Anolis_carolinensis",
        "Alpha_one_ALPHIDAE_ALPHA",
        "Alpha_two_ALPHIDAE_ALPHA",
        "Beta_three_ALPHIDAE_ALPHA",
        "Gamma_four_GAMMIDAE_GAMMA",
        "Delta_five_GAMMIDAE_GAMMA",
        "Unheld_six_GAMMIDAE_GAMMA",
        "X_Fossilia",
    ]
    taxa = "\n".join(f"\t\t{label}" for label in labels)
    translate = ",\n".join(f"\t\t{number} {label}" for number, label in enumerate(labels, 1))
    return (
        f"#NEXUS\n\nBegin taxa;\n\tDimensions ntax={len(labels)};\n\tTaxlabels\n{taxa}\n\t\t;\n"
        f"End;\n\nBegin trees;\n\tTranslate\n{translate}\n;\ntree TREE1 = [&R] {tree};\nEnd;\n"
    )


# Lizard outside; then the mammals at 100 Ma: Alphidae (Alpha twice, then Beta) and Gammidae, where
# a fossil tip joins Gamma at 30 Ma, a genus the stories do not hold at 50, and Delta at 60.
TREE = (
    f"(1{at(0)}:300,("
    f"((2{at(0)}:5,3{at(0)}:5){at(5)}:15,4{at(0)}:20){at(20)}:80,"
    f"(((5{at(0)}:30,8{at(10)}:20){at(30)}:20,7{at(0)}:50){at(50)}:10,6{at(0)}:60){at(60)}:40"
    f"){at(100)}:200){at(300)}"
)


def story() -> dict[str, list[object]]:
    """A group's story file: the mammals, two families, their genera; Epsilon has no sites."""
    names: list[object] = [
        "Mammals",
        "Alphidae",
        "Alpha",
        "Beta",
        "Gammidae",
        "Gamma",
        "Delta",
        "Epsilon",
    ]
    parent: list[object] = [-1, 0, 1, 1, 0, 4, 4, 4]
    living: list[object] = [1, 1, 1, 0, 1, 1, 1, 1]
    site: list[object] = [5.0, 0.0, 0.0, 1.0, 0.0, None]
    sites: list[object] = [[], [], site, site, [], site, site, []]
    pbdb: list[object] = [1000 + index for index in range(len(names))]
    return {"names": names, "pbdb": pbdb, "parent": parent, "living": living, "sites": sites}


def stories() -> Stories:
    return Stories.read(story())


def test_a_tree_is_read_with_its_heights_ranges_and_tips_genera() -> None:
    nodes = parse_tree(nexus(TREE))
    tips = [node for node in nodes if not node.children]
    assert [node.genus for node in tips] == [
        None,
        "Alpha",
        "Alpha",
        "Beta",
        "Gamma",
        None,
        "Unheld",
        "Delta",
    ]
    assert nodes[0].age == (300.0, 299.0, 301.0)
    assert max(node.age[0] for node in nodes if node.children and node.parent == 0) == 100.0


def test_a_file_without_a_tree_is_refused() -> None:
    with pytest.raises(ValueError, match="no tree"):
        _ = parse_tree("#NEXUS\nBegin trees;\n\tTranslate\n\t\t1 A_b_C_D\n;\nEnd;\n")


def test_a_node_without_a_height_is_refused() -> None:
    with pytest.raises(ValueError, match="no height"):
        _ = parse_tree(nexus("(1[&posterior=1.0]:1,2[&posterior=1.0]:1)[&posterior=1.0]"))


def test_the_genera_within_each_node_count_only_those_with_finds() -> None:
    read = stories()
    assert read.within[0] == {"Alpha", "Beta", "Gamma", "Delta"}
    assert read.within[1] == {"Alpha", "Beta"}
    assert "Epsilon" not in read.genera


def test_the_smallest_lineage_holding_some_genera_is_found() -> None:
    read = stories()
    assert read.holding(frozenset({"Alpha", "Beta"})) == 1
    assert read.holding(frozenset({"Alpha", "Delta"})) == 0
    assert read.holding(frozenset({"Gamma"})) == 5
    assert read.holding(frozenset()) is None


def dated() -> dict[str, tuple[object, object, object]]:
    read = stories()
    return {
        read.names[each.node]: (
            None if each.stem is None else each.stem[0],
            None if each.crown is None else each.crown[0],
            None if each.sister is None else read.names[each.sister],
        )
        for each in date_lineages(read, parse_tree(nexus(TREE)))
    }


def test_a_lineage_is_dated_by_the_branching_above_it_and_its_own() -> None:
    assert dated()["Alphidae"] == (100.0, 20.0, "Gammidae")
    assert dated()["Alpha"] == (20.0, 5.0, "Beta")


def test_a_genus_lost_lately_counts_as_any_other() -> None:
    # Beta is extinct in the stories, as Hippidion is, and its tip still dates Alpha's split.
    assert dated()["Beta"] == (20.0, None, "Alpha")


def test_a_fossil_tip_is_passed_over_as_if_pruned() -> None:
    # Gamma joins the fossil at 30 Ma, the unheld genus at 50: its split is at 50, from no
    # lineage the stories hold.
    assert dated()["Gamma"] == (50.0, None, None)
    assert dated()["Delta"] == (60.0, None, "Gamma")


def test_a_tip_of_a_genus_the_stories_do_not_hold_is_let_be() -> None:
    # The unheld genus sits inside Gammidae's branching at 60 Ma; Gammidae is still dated.
    assert dated()["Gammidae"] == (100.0, 60.0, "Alphidae")


def test_the_whole_group_has_a_crown_and_no_stem_beside_the_outgroup() -> None:
    assert dated()["Mammals"] == (None, 100.0, None)


def test_a_lineage_the_tree_does_not_group_as_the_stories_do_is_not_dated() -> None:
    # Swap Beta and Gamma: Alphidae's tips now hold a genus the stories place in Gammidae.
    swapped = TREE.replace(f"4{at(0)}", "@").replace(f"5{at(0)}", "4" + at(0))
    swapped = swapped.replace("@", "5" + at(0))
    read = stories()
    names = {read.names[each.node] for each in date_lineages(read, parse_tree(nexus(swapped)))}
    assert "Alphidae" not in names
    assert "Gammidae" not in names
    assert "Alpha" in names


def test_a_lineage_with_no_tip_in_the_tree_is_not_dated() -> None:
    assert "Epsilon" not in dated()


def test_each_dating_is_read_from_the_pinned_commit() -> None:
    assert all("23b1cca02f8ba77aa2b93b6698115c3ec137335d" in dating.url for dating in DATINGS)
    assert [len(dating.sha256) for dating in DATINGS] == [64, 64]


def test_the_file_keeps_its_contract_and_tells_each_dating_apart() -> None:
    dating = Dating(file="tree.tre", sha256="0" * 64, name="Node-dated", how="Dated by nodes.")
    built = dated_file(stories(), [(dating, nexus(TREE)), (dating, nexus(TREE))], "2026-11-29")
    assert breaches("life-dated", built) == []
    assert built["sources"] == ["upham2019"]
    assert built["licence"] == "CC0 1.0"
    views = built["views"]
    assert isinstance(views, list)
    assert len(views) == 2
    first = views[0]
    assert isinstance(first, dict)
    pbdb = first["pbdb"]
    assert isinstance(pbdb, list)
    alphidae = pbdb.index(1001)
    stem, crown, sister = (first[key] for key in ("stem", "crown", "sister"))
    assert isinstance(stem, list)
    assert isinstance(crown, list)
    assert isinstance(sister, list)
    assert stem[alphidae] == [100.0, 99.0, 101.0]
    assert crown[alphidae] == [20.0, 19.0, 21.0]
    assert sister[alphidae] == 1004
    assert stem[pbdb.index(1000)] is None


def test_the_served_file_keeps_its_contract() -> None:
    served = cast("object", json.loads((DATA / "life-stories" / "dated-mammals.json").read_text()))
    assert breaches("life-dated", served) == []
