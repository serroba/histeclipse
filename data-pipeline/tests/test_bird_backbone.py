"""Tests for the birds' family tree, set over PBDB's classification of them."""

import pytest

from histeclipse_pipeline.bird_backbone import (
    CLADES,
    DISSOLVED,
    DOUBTED,
    MADE_FROM,
    PLACES,
    ROOT,
    rehang,
)
from histeclipse_pipeline.time_tree import Taxon


def taxon(
    number: int, name: str, parent: int | None, rank: str = "order", first: float = 30
) -> Taxon:
    return Taxon(number=number, name=name, rank=rank, parent=parent, first_ma=first, last_ma=0.0)


#: PBDB's birds in small: its Avialae down to the Ornithurae, and beside them its class Aves
#: with the orders as it hangs them.
PBDB = [
    taxon(1, "Avialae", 99, "unranked clade"),
    taxon(2, "Ornithothoraces", 1, "unranked clade"),
    taxon(3, "Ornithuromorpha", 2, "unranked clade"),
    taxon(4, "Ornithurae", 3, "subclass"),
    taxon(5, "Carinatae", 4, "unranked clade"),
    taxon(6, "Galliformes", 5, "suborder"),
    taxon(7, "Gallus", 6, "genus"),
    taxon(8, "Crateropteryx", 5, "genus", 168),
    taxon(9, "Archaeopteryx", 1, "genus", 150),
    taxon(10, "Aves", 98, "class"),
    taxon(11, "Pygostylia", 10, "unranked clade", 130),
    taxon(12, "Neornithes", 10, "subclass"),
    taxon(13, "Neognathae", 12, "unranked clade"),
    taxon(14, "Palaeognathae", 12, "superorder"),
    taxon(15, "Neoaves", 13, "unranked clade"),
    taxon(16, "Terrestrornithes", 15, "unranked clade"),
    taxon(17, "Coccyges", 16, "unranked clade"),
    taxon(18, "Psittaciformes", 17),
    taxon(19, "Passeriformes", 13),
    taxon(20, "Passeres", 19, "suborder"),
    taxon(21, "Corvidae", 19, "family"),
    taxon(22, "Corvus", 21, "genus"),
    taxon(23, "Cacatuidae", 18, "family"),
    taxon(24, "Strigopoidea", 18, "unranked clade"),
    taxon(25, "Galloanserae", 13, "unranked clade"),
    taxon(26, "Mirandornithes", 10, "unranked clade"),
    taxon(27, "Strisores", 15, "unranked clade"),
    taxon(28, "Aequornithes", 15, "unranked clade"),
    taxon(29, "Telluraves", 10, "unranked clade"),
    taxon(30, "Australaves", 29, "unranked clade"),
    taxon(31, "Psittacopasseres", 10, "unranked clade"),
    taxon(32, "Passerides", 20, "infraorder"),
    taxon(33, "Passerida", 32, "unranked clade"),
    # Straight under Aves: one of the Cretaceous, one of the Eocene, and a grouping of
    # PBDB's that is hung by neither rule, with a genus in it.
    taxon(34, "Jeholornis", 10, "genus", 125),
    taxon(35, "Manu", 10, "genus", 27),
    taxon(36, "Mopsitta", 17, "genus", 56),
    # A genus that shares an order's name does not stand for the order.
    taxon(37, "Passeriformes", 21, "genus"),
]


def birds(*more: Taxon) -> dict[int, Taxon]:
    return {each.number: each for each in (*PBDB, *more)}


def line(taxa: dict[int, Taxon], name: str) -> list[str]:
    """A name's ancestors, from its parent up to the root."""
    by_name: dict[str, Taxon] = {}
    for each in sorted(taxa.values(), key=lambda each: each.rank != "genus"):
        by_name[each.name] = each
    names: list[str] = []
    at = by_name[name].parent
    while at in taxa:
        names.append(taxa[at].name)
        at = taxa[at].parent
    return names


def test_the_earliest_birds_nest_down_to_living_birds() -> None:
    taxa, _ = rehang(birds())
    assert line(taxa, "Neornithes") == [
        "Ornithurae",
        "Ornithuromorpha",
        "Ornithothoraces",
        "Pygostylia",
        "Avialae",
    ]
    assert line(taxa, "Archaeopteryx") == ["Avialae"]


def test_the_game_birds_pbdb_keeps_outside_aves_are_fowl_among_living_birds() -> None:
    taxa, common = rehang(birds())
    assert line(taxa, "Gallus")[:4] == ["Galliformes", "Galloanserae", "Neognathae", "Neornithes"]
    game_birds = next(each for each in taxa.values() if each.name == "Galliformes")
    assert game_birds.rank == "order"
    assert common[game_birds.number] == "game birds"


def test_parrots_and_perching_birds_are_sisters_among_the_land_birds() -> None:
    taxa, _ = rehang(birds())
    kin = ["Psittacopasseres", "Australaves", "Telluraves", "Neoaves", "Neognathae"]
    assert line(taxa, "Psittaciformes")[:5] == kin
    assert line(taxa, "Passeriformes")[:5] == kin


def test_the_songbirds_have_their_branches_and_the_parrots_theirs() -> None:
    taxa, common = rehang(birds())
    assert line(taxa, "Corvus")[:4] == ["Corvidae", "Corvides", "Passeri", "Passeriformes"]
    assert line(taxa, "Cacatuidae")[:2] == ["Cacatuoidea", "Psittaciformes"]
    assert line(taxa, "Strigopoidea")[:1] == ["Psittaciformes"]
    songbirds = next(each for each in taxa.values() if each.name == "Passeri")
    # PBDB's own name for them, Passeres, is kept with its number under the name now used.
    assert songbirds.number == 20
    assert common[songbirds.number] == "songbirds"
    assert all(each.name != "Passeres" for each in taxa.values())


def test_a_name_pbdb_lacks_has_a_number_of_its_own_and_one_it_has_keeps_pbdbs() -> None:
    taxa, _ = rehang(birds())
    numbers = {each.name: each.number for each in taxa.values() if each.rank != "genus"}
    assert numbers["Corvides"] >= MADE_FROM
    assert numbers["Cacatuoidea"] >= MADE_FROM
    assert numbers["Neoaves"] == 15
    assert numbers["Passerida"] == 33
    made = [clade.made for clade in CLADES if clade.made]
    assert len(set(made)) == len(made)
    assert all(number >= MADE_FROM for number in made)


def test_groupings_no_longer_held_are_left_out_and_what_they_held_is_kept() -> None:
    taxa, _ = rehang(birds())
    names = {each.name for each in taxa.values()}
    assert names.isdisjoint({"Carinatae", "Terrestrornithes", "Coccyges", "Aves"})
    # A genus PBDB had straight under such a grouping goes where the grouping's rest goes.
    assert line(taxa, "Mopsitta")[:1] == ["Neoaves"]


def test_a_name_straight_under_pbdbs_aves_is_hung_by_its_age() -> None:
    taxa, _ = rehang(birds())
    assert line(taxa, "Jeholornis") == ["Avialae"]
    assert line(taxa, "Manu")[:1] == ["Neornithes"]


def test_a_doubted_name_is_left_out() -> None:
    taxa, _ = rehang(birds())
    assert "Crateropteryx" in DOUBTED
    assert all(each.name != "Crateropteryx" for each in taxa.values())


def test_pbdbs_own_names_are_given_a_common_name_where_one_is_written() -> None:
    taxa, common = rehang(birds())
    assert common[1] == "birds"
    # A name not among PBDB's birds here has none, and is no error.
    assert all(number in taxa for number in common)


def test_the_tables_agree_with_each_other() -> None:
    backbone = {clade.name for clade in CLADES} | {ROOT}
    for clade in CLADES:
        assert clade.parent in backbone or clade.parent == "Ornithurae", clade.name
    hung = [child for children in PLACES.values() for child in children]
    assert len(set(hung)) == len(hung)
    assert set(hung).isdisjoint(DISSOLVED)
    assert set(DISSOLVED.values()).isdisjoint(DISSOLVED)


def test_without_the_root_or_a_name_others_hang_from_it_is_an_error() -> None:
    with pytest.raises(ValueError, match="Avialae is not in PBDB's classification"):
        _ = rehang({each.number: each for each in PBDB if each.name != "Avialae"})
    with pytest.raises(ValueError, match="Ornithurae, a name others are hung from"):
        _ = rehang({each.number: each for each in PBDB if each.name != "Ornithurae"})
    with pytest.raises(ValueError, match="Neoaves is not in PBDB's classification, and has no"):
        _ = rehang({each.number: each for each in PBDB if each.name != "Neoaves"})


def test_a_name_hung_from_one_of_pbdbs_that_is_missing_is_an_error() -> None:
    hawks = taxon(40, "Buteonidae", 29, "family")
    with pytest.raises(ValueError, match="Accipitriformes, a name others are hung from"):
        _ = rehang(birds(hawks))
