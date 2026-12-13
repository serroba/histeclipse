/**
 * The main branches of the tree family (#1602): the plant lineages that grew trees, how each built
 * its trunk, and when it had trees, as the papers say; and what is argued about them. The story's
 * figure draws them as its tree.
 *
 * Pure.
 */

import type { Claim, TreeBranch } from './finds';

export interface Branch {
  readonly id: TreeBranch | 'horsetails' | 'tree-ferns' | 'cordaites';
  readonly name: string;
  /** How it had trees, as said. */
  readonly how: Claim;
}

export const BRANCHES: readonly Branch[] = [
  {
    id: 'cladoxylopsids',
    name: 'Cladoxylopsids',
    how: {
      text: '“The first plants to evolve arboreous growth habits”, by the Middle Devonian, trunks 2 to more than 10 m tall; extinct “sometime during the early Carboniferous”. Their place in the family is argued: at the origin of ferns and horsetails, or nearer the horsetails and the seed plants ([Durieux et al. 2026](durieux2026)).',
      sources: ['durieux2026', 'xu2017trees'],
    },
  },
  {
    id: 'lycopsids',
    name: 'Scale trees (lycopsids)',
    how: {
      text: 'The clubmosses’ giants, trees since the late Middle Devonian: they “produced limited secondary xylem and expanded their trunk diameter largely by extensive periderm production”, bark more than wood. Their kin today are all herbs.',
      sources: ['xu2017trees', 'fazan2020'],
    },
  },
  {
    id: 'horsetails',
    name: 'Horsetail trees (calamites)',
    how: {
      text: 'Carboniferous forests “included tree-sized lycopsids, sphenopsids and ferns”; the horsetails’ trunks stood as “a hollow cylinder stabilised by a peripheral layer of lignified tissue”.',
      sources: ['stein2020', 'rothNebelsick2021'],
    },
  },
  {
    id: 'tree-ferns',
    name: 'Tree ferns',
    how: {
      text: 'Marattialean tree ferns made a canopy 10–15 m high at Wuda; their trunks are held up in part by “a mantle of aerial roots”. Today the Cyatheales are “one of the few lineages” outside the seed plants with tree trunks.',
      sources: ['wang2012', 'rothNebelsick2021', 'huang2022'],
    },
  },
  {
    id: 'progymnosperms',
    name: 'Archaeopteris and its kin (progymnosperms)',
    how: {
      text: 'Close kin of the seed plants, the first trees with wood like ours (Archaeopteris flourished in the Late Devonian; the Noeggerathiales of the Permian are now placed with them): “a cylindrical bifacial vascular cambium” laid wood down in growth rings, and their roots were “essentially comparable to modern seed plants”.',
      sources: ['xu2017trees', 'stein2020', 'meyerBerthaudDecombeix2007', 'yang2023'],
    },
  },
  {
    id: 'seed-ferns',
    name: 'Seed ferns',
    how: {
      text: 'The first seed plants; for more than 225 million years all seed plants were “woody trees, shrubs or lianas” ([Fazan et al. 2020](fazan2020)). Medullosa’s trunk was held up by its leaf bases. The medullosans ended with the Permian; the corystosperms, Dicroidium’s plants, made forests in the Triassic.',
      sources: ['fazan2020', 'bateman2026', 'rothNebelsick2021', 'artabe2007'],
    },
  },
  {
    id: 'cordaites',
    name: 'Cordaites',
    how: {
      text: 'Tall trees of the coal forests, at Wuda over the canopy; first found, by the conventional wisdom, in the early Pennsylvanian, traditionally held to be near the conifers’ origin.',
      sources: ['bateman2026', 'wang2012'],
    },
  },
  {
    id: 'glossopterids',
    name: 'Glossopterids',
    how: {
      text: 'The trees of Gondwana’s Permian forests, to the far south; first found, by the conventional wisdom, in the earliest Permian, though the tree of seed plants may make them older ([Bateman et al. 2026](bateman2026)); whether they outlived the Permian the Antarctic beds leave open.',
      sources: ['bateman2026', 'gulbranson2022'],
    },
  },
  {
    id: 'conifers',
    name: 'Conifers',
    how: {
      text: 'First found in the latest Pennsylvanian by convention (as [Bateman et al. 2026](bateman2026) report it), though walchian conifers are described earlier, in the Middle Pennsylvanian of Illinois ([Looy et al. 2014](looy2014)); no gymnosperm, living or fossil, is known as a herb ([Fazan et al. 2020](fazan2020)); their trunks “a massive column of secondary wood, as in conifers and dicot trees”.',
      sources: ['bateman2026', 'looy2014', 'fazan2020', 'rothNebelsick2021'],
    },
  },
  {
    id: 'ginkgos',
    name: 'Ginkgos',
    how: {
      text: 'A once diverse order with one living species, Ginkgo biloba, which “has survived glaciations as a relic in China, has no current living relatives”; its wood “may have been derived separately from that of conifers”. Ginkgo has shown “almost no morphological change for at least 200 million years”, as [Zhao et al. (2019)](zhao2019) report others; the oldest Ginkgo wood, very probably, is 153–165 million years old ([Jiang et al. 2016](jiang2016)).',
      sources: ['yang2024', 'zhao2019', 'jiang2016'],
    },
  },
  {
    id: 'flowering',
    name: 'Flowering trees',
    how: {
      text: 'The first flowering plants “were probably not large canopy trees but rather small shrubs or even lianas”; by 65 million years ago flowering trees, shrubs and lianas predominated in most forests. Palms make no true wood: their stems thicken in another way.',
      sources: ['fazan2020', 'jud2018', 'roodt2019'],
    },
  },
];

/** What the branches show, and what is argued about them. */
export const ABOUT_BRANCHES: readonly Claim[] = [
  {
    text: '“The fossil record strongly indicates that the origin of trees was not a solitary evolutionary innovation confined to a single clade.” Cladoxylopsids came first, then Archaeopteris’s kin and the scale trees ([Xu et al. 2017](xu2017trees)).',
    sources: ['xu2017trees'],
  },
  {
    text: 'The family: the clubmosses on one side, the ferns (horsetails among them) and the seed plants on the other; living conifers, cycads and Ginkgo are sister to the flowering plants (One Thousand Plant Transcriptomes Initiative 2019).',
    sources: ['oneKp2019'],
  },
  {
    text: 'Argued: whether the giant clubmosses, horsetails and ferns, with their short-lived trunks, were trees or “giant herbs”, as some call them and the palms too ([Fazan et al. 2020](fazan2020)); and how many times wood itself arose, separately in several branches or from a growth program shared by them all ([Tomescu & Rothwell 2022](tomescuRothwell2022)).',
    sources: ['fazan2020', 'tomescuRothwell2022'],
  },
];

/** What could not be read in full here, so is not on the globe. */
export const UNREAD: Claim = {
  text: 'Some often-cited papers could not be read in full here, so their finds and figures are not used: the Gilboa forest of New York ([Stein et al. 2007](doi:10.1038/nature05705), [2012](doi:10.1038/nature10819)), whose trees’ height is given differently at second hand; Archaeopteris’s trunks from Morocco ([Meyer-Berthaud et al. 1999](doi:10.1038/19516)); the Svalbard scale-tree forest ([Berry & Marshall 2015](doi:10.1130/G37000.1)); the Xinhang forest’s first description ([Wang et al. 2019](doi:10.1016/j.cub.2019.06.053)); the Chemnitz forest’s own description ([Rößler et al. 2012](doi:10.2110/palo.2011.p11-112r)); the Joggins trees’ ([Calder et al. 2006](doi:10.1130/2006.2399(09))); the Cottage Grove conifers’ ([Falcon-Lang et al. 2009](doi:10.1130/G30117A.1)); Antarctica’s Triassic forest in place ([Cúneo et al. 2003](doi:10.1016/S0031-0182(03)00468-1)); and fossil cycads and bennettites as trees.',
  sources: [],
};
