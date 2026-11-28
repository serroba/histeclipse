"""The birds' family tree, set over the Paleobiology Database's classification of them.

PBDB's genera, families and orders of birds are kept, with their finds. What is replaced is how
the orders hang together, which in PBDB is in places a century old (parrots with pigeons, the
songbirds' eighty families side by side, the game birds and the toothed birds of the Cretaceous
outside the class Aves, Archaeopteryx among the other dinosaurs). Here the birds are the
Avialae, and each of PBDB's names is hung where these hold it:

- the earliest birds, as PBDB's own Avialae has them: Archaeopteryx and its like, then the
  short-tailed birds (Pygostylia), in them the Ornithothoraces (the "opposite birds",
  Enantiornithes, and the line to living birds), and in that line the Ornithurae;
- living birds (Neornithes) and their orders after Stiller et al. (2024,
  doi:10.1038/s41586-024-07323-1) and Prum et al. (2015, doi:10.1038/nature15697). The two
  disagree on how the first branches of the Neoaves lie, so those branches (the groups both
  find) are hung side by side from Neoaves, in no order;
- the perching birds (Passeriformes) after Oliveros et al. (2019,
  doi:10.1073/pnas.1813206116): the New Zealand wrens, the suboscines, and the songbirds
  (oscines), with the songbirds' large branches;
- the parrots (Psittaciformes) after Joseph et al. (2012, doi:10.11646/zootaxa.3205.1.2): the
  New Zealand parrots, the cockatoos and the true parrots, with the Eocene birds PBDB counts as
  parrots left beside them.

A name PBDB has is kept with PBDB's number. A name it lacks is given a number from
`MADE_FROM` up, fixed here so a link to its story keeps working; such a name has no page in
PBDB.
"""

from dataclasses import dataclass, replace
from typing import TYPE_CHECKING

from histeclipse_pipeline.time_tree import Taxon

if TYPE_CHECKING:
    from collections.abc import Mapping

#: The birds' root: PBDB's Avialae.
ROOT = "Avialae"
#: Numbers from here up are of names made here, not PBDB's.
MADE_FROM = 9_000_000
#: The Cretaceous ended (Ma): a name PBDB leaves straight under Aves is hung among living
#: birds' kin if it is no older, and left at the birds' root if older.
END_CRETACEOUS_MA = 66.0


@dataclass(frozen=True)
class Clade:
    """A name of the backbone: where it hangs, and what a reader calls it."""

    name: str
    parent: str
    rank: str
    common: str = ""
    #: Its number if PBDB lacks the name; 0 for a name PBDB must have.
    made: int = 0
    #: PBDB's own spelling of it, where that differs.
    pbdb_name: str = ""


#: The backbone, each name after its parent.
CLADES: tuple[Clade, ...] = (
    Clade("Pygostylia", ROOT, "clade", "short-tailed birds"),
    Clade("Ornithothoraces", "Pygostylia", "clade"),
    Clade("Neornithes", "Ornithurae", "subclass", "living birds and their kin"),
    Clade("Palaeognathae", "Neornithes", "superorder", "ratites and tinamous"),
    Clade("Neognathae", "Neornithes", "clade"),
    Clade("Galloanserae", "Neognathae", "clade", "fowl"),
    Clade("Galliformes", "Galloanserae", "order", "game birds"),
    Clade("Neoaves", "Neognathae", "clade"),
    Clade("Mirandornithes", "Neoaves", "clade", "flamingos and grebes"),
    Clade("Columbimorphae", "Neoaves", "clade", "pigeons, sandgrouse and mesites", 9_000_001),
    Clade("Otidimorphae", "Neoaves", "clade", "bustards and cuckoos", 9_000_002),
    Clade("Strisores", "Neoaves", "clade", "nightjars, swifts and hummingbirds"),
    Clade("Phaethontimorphae", "Neoaves", "clade", "tropicbirds and sunbittern", 9_000_003),
    Clade("Aequornithes", "Neoaves", "clade", "water birds"),
    Clade("Telluraves", "Neoaves", "clade", "land birds"),
    Clade("Coraciimorphae", "Telluraves", "clade", "mousebirds to woodpeckers", 9_000_004),
    Clade("Australaves", "Telluraves", "clade", "seriemas, falcons, parrots and perching birds"),
    Clade("Psittacopasseres", "Australaves", "clade", "parrots and perching birds"),
    Clade("Psittaciformes", "Psittacopasseres", "order", "parrots"),
    Clade("Strigopoidea", "Psittaciformes", "superfamily", "New Zealand parrots"),
    Clade("Cacatuoidea", "Psittaciformes", "superfamily", "cockatoos", 9_000_005),
    Clade("Psittacoidea", "Psittaciformes", "superfamily", "true parrots", 9_000_006),
    Clade("Passeriformes", "Psittacopasseres", "order", "perching birds"),
    Clade("Acanthisitti", "Passeriformes", "suborder", "New Zealand wrens", 9_000_007),
    Clade("Tyranni", "Passeriformes", "suborder", "suboscines", 9_000_008),
    Clade("Passeri", "Passeriformes", "suborder", "songbirds", 9_000_009, "Passeres"),
    Clade("Menurida", "Passeri", "infraorder", "lyrebirds and scrub-birds", 9_000_010),
    Clade("Climacterida", "Passeri", "infraorder", "treecreepers and bowerbirds", 9_000_011),
    Clade("Meliphagida", "Passeri", "infraorder", "honeyeaters and their kin", 9_000_012),
    Clade("Orthonychida", "Passeri", "infraorder", "logrunners and their kin", 9_000_013),
    Clade("Corvides", "Passeri", "infraorder", "crows and their kin", 9_000_014),
    Clade("Passerides", "Passeri", "infraorder"),
    Clade("Sylviida", "Passerides", "clade", "warblers, larks and swallows", 9_000_015),
    Clade("Muscicapida", "Passerides", "clade", "thrushes, starlings and wrens", 9_000_016),
    Clade("Passerida", "Passerides", "clade", "sparrows, finches and their kin"),
)

#: Where each of PBDB's names is hung: a backbone name, or another of PBDB's.
PLACES: dict[str, tuple[str, ...]] = {
    # The earliest birds.
    "Pygostylia": ("Omnivoropterygiformes",),
    "Ornithuromorpha": ("Gansuiformes",),
    # Living birds.
    "Neognathae": ("Odontopterygiformes",),
    "Galloanserae": ("Anseriformes", "Gastornithiformes", "Dromornithiformes", "Diatrymiformes"),
    "Neoaves": ("Gruiformes", "Charadriiformes", "Opisthocomiformes", "Colymbiformes"),
    "Mirandornithes": ("Phoenicopteriformes", "Podicipediformes"),
    "Columbimorphae": ("Columbiformes", "Pterocliformes", "Mesitornithiformes"),
    "Otidimorphae": ("Otidiformes", "Cuculiformes"),
    "Strisores": ("Caprimulgiformes", "Apodiformes"),
    "Phaethontimorphae": ("Phaethontiformes", "Eurypygiformes"),
    "Aequornithes": (
        "Gaviiformes",
        "Sphenisciformes",
        "Procellariiformes",
        "Ciconiiformes",
        "Suliformes",
        "Pelecaniformes",
        "Balaenicipitiformes",
    ),
    "Telluraves": ("Accipitriformes", "Cathartiformes", "Strigiformes"),
    # PBDB's Buteonidae, the hawks, are among its falcons.
    "Accipitriformes": ("Buteonidae",),
    # The teratorns, which PBDB has among the falcons, are the New World vultures' kin.
    "Cathartiformes": ("Vulturoidae",),
    "Coraciimorphae": (
        "Coliiformes",
        "Sandcoleiformes",
        "Leptosomiformes",
        "Trogoniformes",
        "Bucerotiformes",
        "Upupides",
        "Coraciiformes",
        "Piciformes",
        "Galbuliformes",
    ),
    "Australaves": ("Cariamiformes", "Falconiformes"),
    "Psittacopasseres": ("Zygodactylidae", "Psittacopedidae"),
    # The parrots.
    "Strigopoidea": ("Strigopidae",),
    "Cacatuoidea": ("Cacatuidae",),
    "Psittacoidea": ("Psittacidae", "Psittaculidae"),
    # The perching birds.
    "Acanthisitti": ("Acanthisittidae",),
    "Tyranni": ("Tyrannidae", "Tityridae", "Furnariidae", "Formicaroidae"),
    "Passeri": ("Palaeoscinidae",),
    "Menurida": ("Atrichornithidae",),
    "Climacterida": ("Climacteridae", "Ptilonorhynchidae"),
    "Meliphagida": ("Maluridae", "Meliphagidae", "Acanthizidae", "Dasyornithidae"),
    "Orthonychida": ("Orthonychidae",),
    "Corvides": (
        "Corvidae",
        "Cracticidae",
        "Artamidae",
        "Campephagidae",
        "Oriolidae",
        "Vireonidae",
        "Laniidae",
        "Monarchidae",
        "Rhipiduridae",
        "Vangidae",
        "Cinclosomatidae",
        "Psophodidae",
        "Mohouidae",
    ),
    "Passerides": ("Callaeidae", "Petroicidae"),
    "Sylviida": (
        "Alaudidae",
        "Hirundinidae",
        "Sylviidae",
        "Chamaeidae",
        "Acrocephalidae",
        "Phylloscopidae",
        "Locustellidae",
        "Pycnonotidae",
        "Zosteropidae",
        "Scotocercidae",
        "Bernieridae",
        "Paridae",
    ),
    "Muscicapida": (
        "Muscicapidae",
        "Turdidae",
        "Sturnidae",
        "Mimidae",
        "Cinclidae",
        "Troglodytidae",
        "Sittidae",
        "Certhiidae",
        "Polioptilidae",
        "Tichodromidae",
        "Bombycillidae",
        "Dulidae",
        "Mohoidae",
    ),
    "Passerida": (
        "Passeridae",
        "Fringillidae",
        "Passerellidae",
        "Icteridae",
        "Thraupidae",
        "Parulidae",
        "Cardinalidae",
        "Emberizidae",
        "Calcariidae",
        "Motacillidae",
        "Ploceidae",
        "Estrildidae",
        "Prunellidae",
        "Nectariniidae",
        "Dicaeidae",
        "Phaenicophilidae",
        "Calyptophilidae",
        "Nesospingidae",
        "Spindalidae",
    ),
}

#: PBDB's names for groupings no longer held, or doubled by one above: what each holds that is
#: not hung elsewhere goes to the name given, and the grouping itself is left out.
DISSOLVED: dict[str, str] = {
    "Carinatae": "Ornithurae",
    "Pangalloanserae": "Neognathae",
    "Galloanserimorphae": "Galloanserae",
    "Terrestrornithes": "Neoaves",
    "Dendrornithes": "Neoaves",
    "Anomalogonates": "Neoaves",
    "Coccyges": "Neoaves",
    "Psittacimorphae": "Neoaves",
    "Cuculimorphae": "Neoaves",
    "Picoclamatores": "Telluraves",
    "Passerimorphae": "Telluraves",
    "Trogones": "Telluraves",
    "Trogonomorphae": "Telluraves",
    "Incessores": "Strisores",
    "Cypselomorphae": "Strisores",
    "Raptores": "Telluraves",
    "Falconimorphae": "Telluraves",
    "Telmatorae": "Neoaves",
    "Charadriimorphae": "Neoaves",
    "Ralliformes": "Gruiformes",
    "Feraequornithes": "Aequornithes",
    "Pelecanimorphae": "Aequornithes",
    "Procellariimorphae": "Aequornithes",
    "Natatores": "Neoaves",
    "Pygopodotubinares": "Neoaves",
    "Gaviomorphae": "Neoaves",
    "Eucavitaves": "Coraciimorphae",
    "Bucerotes": "Coraciimorphae",
    "Afroaves": "Telluraves",
    # The ratites are not one branch: the tinamous lie among them.
    "Ratitae": "Palaeognathae",
    "Crypturi": "Palaeognathae",
    "Apterygimorphae": "Palaeognathae",
    "Casuariimorphae": "Palaeognathae",
    "Dromaeomorphae": "Palaeognathae",
    "Menurae": "Menurida",
    "Falconoidae": "Falconiformes",
}
#: What a reader calls some of PBDB's own names, where PBDB has no common name or a loose one.
COMMON: dict[str, str] = {
    ROOT: "birds",
    "Enantiornithes": "opposite birds",
    "Hesperornithiformes": "toothed diving birds",
    "Falconiformes": "falcons",
    "Accipitriformes": "hawks, eagles and Old World vultures",
    "Cathartiformes": "New World vultures and teratorns",
    "Anseriformes": "waterfowl",
    "Charadriiformes": "shorebirds, gulls and auks",
    "Gruiformes": "cranes and rails",
    "Passerides": "the songbirds' largest branch",
    "Columbiformes": "pigeons and doves",
    "Piciformes": "woodpeckers and toucans",
    "Coraciiformes": "kingfishers, rollers and bee-eaters",
    "Pelecaniformes": "pelicans, herons and ibises",
    "Suliformes": "cormorants, gannets and frigatebirds",
    "Procellariiformes": "albatrosses and petrels",
    "Sphenisciformes": "penguins",
    "Dinornithiformes": "moas",
    "Psittacidae": "New World and African parrots",
    "Psittaculidae": "Old World parrots",
    "Strigopidae": "kakapo and kea",
    "Corvidae": "crows and jays",
}
#: Names PBDB has among the birds on one old description, since doubted, each far older than
#: any other find of the branch it is in, so that it would be told as that branch's oldest:
#: they are left out, with their finds.
DOUBTED: dict[str, str] = {
    "Crateropteryx": "a Jurassic bone (Seeley 1880), 165 million years old, among the Carinatae",
    "Gallornis": "a Cretaceous fragment (Lambrecht 1931), 130 million years old, a living bird's",
    "Hebe": "an Eocene feather (Shufeldt 1913), named a tapaculo's",
}
#: PBDB's class of birds, which here is the whole of the Avialae: what it holds straight under
#: it is hung by its age (`END_CRETACEOUS_MA`).
PBDB_CLASS = "Aves"


def _by_name(taxa: Mapping[int, Taxon]) -> dict[str, Taxon]:
    """Each name's taxon, a name of a rank above the genus before a genus of the same name."""
    found: dict[str, Taxon] = {}
    for taxon in taxa.values():
        held = found.get(taxon.name)
        if held is None or (held.rank == "genus" and taxon.rank != "genus"):
            found[taxon.name] = taxon
    return found


def _backbone(taxa: dict[int, Taxon], named: dict[str, Taxon]) -> dict[str, int]:
    """Put the backbone's names in `taxa`, PBDB's own re-hung; give each name's number."""
    numbers = {ROOT: named[ROOT].number}
    for clade in CLADES:
        if clade.parent not in numbers and clade.parent not in named:
            msg = f"{clade.parent}, a name others are hung from, is not in PBDB's classification"
            raise ValueError(msg)
        parent = numbers.get(clade.parent) or named[clade.parent].number
        own = named.get(clade.pbdb_name or clade.name)
        if own is None and clade.made == 0:
            msg = f"{clade.name} is not in PBDB's classification, and has no number here"
            raise ValueError(msg)
        number = clade.made if own is None else own.number
        taxa[number] = Taxon(
            number=number,
            name=clade.name,
            rank=clade.rank,
            parent=parent,
            first_ma=None if own is None else own.first_ma,
            last_ma=None if own is None else own.last_ma,
        )
        numbers[clade.name] = number
    return numbers


def _number_of(name: str, numbers: dict[str, int], named: dict[str, Taxon]) -> int:
    """Give a name's number: the backbone's, else PBDB's; an error if neither has it."""
    if name in numbers:
        return numbers[name]
    if name not in named:
        msg = f"{name}, a name others are hung from, is not in PBDB's classification"
        raise ValueError(msg)
    return named[name].number


def _place(out: dict[int, Taxon], numbers: dict[str, int], named: dict[str, Taxon]) -> set[int]:
    """Hang each of PBDB's names `PLACES` lists; give the numbers so hung, and the backbone's."""
    placed = set(numbers.values())
    for parent, children in PLACES.items():
        for child in children:
            taxon = named.get(child)
            # A name PBDB no longer has is passed over: its genera hang where PBDB has them.
            if taxon is not None:
                at = _number_of(parent, numbers, named)
                out[taxon.number] = replace(out[taxon.number], parent=at)
                placed.add(taxon.number)
    return placed


def rehang(taxa: Mapping[int, Taxon]) -> tuple[dict[int, Taxon], dict[int, str]]:
    """Hang PBDB's birds on the backbone; give the classification and the names' common names.

    Raises `ValueError` if PBDB lacks a name the backbone needs: its root, a name to hang
    another from, or a backbone name with no number of its own here.
    """
    out = dict(taxa)
    named = _by_name(taxa)
    if ROOT not in named:
        msg = f"{ROOT} is not in PBDB's classification"
        raise ValueError(msg)
    numbers = _backbone(out, named)
    placed = _place(out, numbers, named)

    # What a dissolved grouping held goes to the name given for it, through any nest of them.
    gone = {
        named[name].number: _number_of(target, numbers, named)
        for name, target in DISSOLVED.items()
        if name in named
    }
    class_number = named[PBDB_CLASS].number if PBDB_CLASS in named else None
    for number, taxon in list(out.items()):
        if number in placed or taxon.parent is None:
            continue
        if taxon.parent in gone:
            out[number] = replace(taxon, parent=gone[taxon.parent])
        elif taxon.parent == class_number:
            young = taxon.first_ma is not None and taxon.first_ma <= END_CRETACEOUS_MA
            out[number] = replace(taxon, parent=numbers["Neornithes" if young else ROOT])
    doubted = [taxon.number for taxon in out.values() if taxon.name in DOUBTED]
    for number in (*gone, *doubted, *(() if class_number is None else (class_number,))):
        del out[number]
    common = {numbers[clade.name]: clade.common for clade in CLADES if clade.common}
    common |= {named[name].number: said for name, said in COMMON.items() if name in named}
    return out, common
