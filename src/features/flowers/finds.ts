/**
 * The story of flowers (#1599): finds of flowering plants, and claims of them, from the argued
 * Jurassic flowers of China to the first grasses at the end of the Cretaceous, and when flowering
 * plants began, as argued. As the feathered animals' finds are, each is read in its paper's full
 * text and checked against it a second time, its words its paper's, what is argued shown both
 * ways. Where each was found, and where the plates had it, is the pipeline's
 * (`public/data/flowers.json`), under the same ids.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { JURASSIC_CLAIMS } from './jurassicClaims';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/** What a find is: the kind of evidence it gives. */
export type FlowerKind = 'pollen' | 'flower' | 'fruit' | 'plant' | 'leaf' | 'insect';

/** Where a find sits among flowering plants, as its paper places it, or that it is argued. */
export type FlowerBranch =
  | 'claimed'
  | 'unplaced'
  | 'ana'
  | 'chloranthales'
  | 'ceratophyllales'
  | 'monocots'
  | 'eudicots'
  | 'many'
  | 'gymnosperms';

export interface FlowerFind {
  /** As `flowers.json` names its place. */
  readonly id: string;
  readonly name: string;
  readonly kind: FlowerKind;
  readonly branch: FlowerBranch;
  /** Its branch in words, as its paper places it. */
  readonly placed: string;
  readonly specimen: string;
  readonly when: Claim;
  /** What it is, in its paper's words. */
  readonly what: Claim;
  readonly argued?: Claim;
  /** Where its place comes from when not its paper. */
  readonly where?: Claim;
  readonly ethics?: Claim;
}

export const KINDS: Readonly<Record<FlowerKind, string>> = {
  pollen: 'Pollen',
  flower: 'Flowers',
  fruit: 'Fruits and seeds',
  plant: 'Whole plants',
  leaf: 'Leaves, wood and grass',
  insect: 'Insects carrying pollen',
};

const KACHIN: Claim = {
  text: 'Kachin amber is mined in hazardous conditions and its trade is tied to armed conflict in Myanmar; the Society of Vertebrate Paleontology asks journals to publish only amber acquired before that conflict. When this piece was acquired, its paper does not say. Others answer that the society’s suggestions would hamper palaeontology’s practice and ethics ([Haug et al. 2020](haug2020)).',
  sources: ['svp2020', 'haug2020'],
};

const NO_PLATE: Claim = {
  text: 'Placed at the Hukawng Valley’s amber mines. The plate model has no place for it when it lived: where this part of Myanmar lay then is itself argued.',
  sources: ['pbdb', 'paleodem'],
};

// The argued Jurassic claims are in `jurassicClaims.ts`, for length; the Cretaceous's finds follow.
/** The finds as written, their ids kept literal for `FlowerId`. */
const FINDS = [
  ...JURASSIC_CLAIMS,
  {
    id: 'kingsclere-pollen',
    name: 'Early flowering-plant pollen from Kingsclere',
    kind: 'pollen',
    branch: 'unplaced',
    placed: 'Flowering plants, unplaced',
    specimen: 'Sample KCE 777, ten grains',
    when: { text: 'Apparently Hauterivian, Early Cretaceous.', sources: ['hughes1991'] },
    what: {
      text: 'Reticulate monosulcate pollen, “the earliest known with generally accepted angiospermid characters” when published (1991). Hauterivian pollen gives evidence of flowering plants “with lower confidence” than the tricolpate pollen that follows ([Herendeen et al. 2017](herendeen2017)); older, Valanginian pollen is reported from Israel and Italy, its documentation questioned.',
      sources: ['hughes1991', 'herendeen2017', 'coiro2019', 'friis2010'],
    },
    where: {
      text: 'Its paper names the Kingsclere borehole without a place: placed at the village of Kingsclere.',
      sources: ['kingsclereWikidata'],
    },
  },
  {
    id: 'montsechia',
    name: 'Montsechia vidalii',
    kind: 'plant',
    branch: 'ceratophyllales',
    placed: 'On the stem of Ceratophyllum, or of Ceratophyllum and Chloranthaceae',
    specimen: 'More than 1,000 shoots, with fruits',
    when: {
      text: 'Barremian, “130–125 million years ago”, in lake limestones of the Pyrenees and the Iberian Range.',
      sources: ['gomez2015'],
    },
    what: {
      text: 'A plant that lived under water, its shoots and fruits preserved; analysis places it “on the stem lineage basal to extant Ceratophyllum or a clade formed by Ceratophyllum and Chloranthaceae”.',
      sources: ['gomez2015'],
    },
    argued: {
      text: 'Its pollen “is unknown” ([Coiro et al. 2019](coiro2019)); earlier it had been read as a liverwort, a horsetail or a conifer.',
      sources: ['coiro2019', 'gomez2015'],
    },
    where: {
      text: 'Placed at Las Hoyas, one of its two places, as the Paleobiology Database gives it.',
      sources: ['pbdb'],
    },
  },
  {
    id: 'archaefructus',
    name: 'Archaefructus',
    kind: 'plant',
    branch: 'unplaced',
    placed: 'Argued: below all living flowering plants, or within them',
    specimen: 'A. liaoningensis and A. sinensis',
    when: {
      text: 'Its beds were thought Late Jurassic but “have been redated radiometrically as Barremian or Aptian” ([Doyle 2012](doyle2012)).',
      sources: ['doyle2012'],
    },
    what: {
      text: 'A whole water plant from the Yixian Formation. [Sun et al. (2002)](doi:10.1126/science.1069439) “placed Archaefructus below all living angiosperms”; [Friis et al. (2003)](doi:10.1016/S1360-1385(03)00161-4) read “the reproductive axes” as “inflorescences of reduced unisexual flowers”, and later analyses put it within the living groups (as Doyle 2012 reports them). Its describers’ papers could not be read here.',
      sources: ['doyle2012'],
    },
    argued: {
      text: '“Its position remains highly uncertain” ([Coiro et al. 2019](coiro2019)).',
      sources: ['coiro2019'],
    },
    where: {
      text: 'Its place and the age of its rocks are as the Paleobiology Database gives them.',
      sources: ['pbdb'],
    },
  },
  {
    id: 'tricolpate-portugal',
    name: 'The oldest well-dated eudicot pollen',
    kind: 'pollen',
    branch: 'eudicots',
    placed: 'Eudicots, from its three furrows',
    specimen: 'Grain LB1, Ribeira de Ilhas Formation',
    when: {
      text: '“The best age assignment for the oldest tricolpate (LB1) is 122.97 Ma (+0.34/−0.33)”, early late Barremian.',
      sources: ['gravendyck2025'],
    },
    what: {
      text: 'Pollen with three furrows, the mark of the eudicots: “These findings extend the first occurrence of tricolpate pollen to the early late Barremian (~123.0 Ma) in Portugal and possibly worldwide”.',
      sources: ['gravendyck2025'],
    },
  },
  {
    id: 'torres-vedras',
    name: 'The Torres Vedras flowers',
    kind: 'flower',
    branch: 'many',
    placed: 'Most in the early branches, magnoliids and monocots; three eudicots',
    specimen: 'About 64 flowering-plant species, flowers, fruits and seeds',
    when: {
      text: '“Thought to be of late Barremian-early Aptian age”; an Albian age put forward by others the authors reject.',
      sources: ['friis2019'],
    },
    what: {
      text: 'Tiny charcoalified flowers, kept whole: “50 of the angiosperm species can be assigned to non-eudicot angiosperms (ANA-grade, eumagnoliids, monocots). Only three can be assigned unequivocally to eudicot angiosperms”.',
      sources: ['friis2019'],
    },
  },
  {
    id: 'canrightiopsis',
    name: 'Canrightiopsis intermedia',
    kind: 'fruit',
    branch: 'chloranthales',
    placed: 'Core Chloranthaceae',
    specimen: 'Holotype S174033',
    when: {
      text: '“Early Cretaceous (Aptian; below the Calvaria Member of the Figueira da Foz Formation)”.',
      sources: ['friis2015'],
    },
    what: {
      text: 'Small fruits whose characters “unequivocally” place them “in the core Chloranthaceae”, a family still living.',
      sources: ['friis2015'],
    },
  },
  {
    id: 'gastonispermum',
    name: 'Gastonispermum portugallicum',
    kind: 'fruit',
    branch: 'ana',
    placed: 'Near today’s water lilies and star anise',
    specimen: 'Holotype S174820',
    when: { text: '“Late Aptian – early Albian or older”.', sources: ['friis2018'] },
    what: {
      text: 'Seeds of six extinct genera from Portugal, together placed “close to the lineages that today include extant Austrobaileyales and Nymphaeales”: “a new glimpse into the rich extinct diversity that existed around 110–120 million years ago”.',
      sources: ['friis2018'],
    },
  },
  {
    id: 'cratosmilax',
    name: 'Cratosmilax jacksoni',
    kind: 'leaf',
    branch: 'monocots',
    placed: 'Monocots: the greenbrier family, as its paper relates it',
    specimen: 'Holotype MPSC PL 2400, a single leaf',
    when: { text: '“Lower Cretaceous (Aptian-Albian)”, Crato Formation.', sources: ['lima2014'] },
    what: {
      text: 'A leaf that “can be related to the Smilacaceae”, “composing the oldest record of this family of angiosperms so far”.',
      sources: ['lima2014'],
    },
    where: {
      text: 'Placed at the Crato quarries as the Paleobiology Database gives them, approximate: the leaf is from the Mina Idemar quarry, Nova Olinda.',
      sources: ['pbdb', 'lima2014'],
    },
  },
  {
    id: 'thrips-penacerrada',
    name: 'Thrips carrying pollen',
    kind: 'insect',
    branch: 'gymnosperms',
    placed: 'Pollinators of seed plants other than flowering ones',
    specimen: 'Gymnopollisthrips minor and G. maior',
    when: { text: 'Albian amber of Peñacerrada, Spain.', sources: ['penalver2012'] },
    what: {
      text: 'Thrips with some 140 grains of pollen each on their bodies: “likely gymnosperm pollination by 110–105 million years ago, and possibly considerably earlier”. Insects pollinated seed plants before flowering plants were common.',
      sources: ['penalver2012'],
    },
  },
  {
    id: 'darwinylus',
    name: 'Darwinylus marcosi',
    kind: 'insect',
    branch: 'gymnosperms',
    placed: 'A beetle pollinating seed plants other than flowering ones',
    specimen: 'Holotype MCNA-11229',
    when: { text: 'Spanish amber, late Albian, 105 million years old.', sources: ['peris2017'] },
    what: {
      text: 'A false blister beetle with “126 associated pollen grains” of a gymnosperm: “the first, direct evidence of pollination in the fossil record of beetles”.',
      sources: ['peris2017'],
    },
  },
  {
    id: 'kateretid-nymphaeales',
    name: 'Short-winged flower beetles with water-lily pollen',
    kind: 'insect',
    branch: 'ana',
    placed: 'Pollen of the water-lily order',
    specimen: 'NIGP171365, more than 50 beetles',
    when: { text: 'Early Cenomanian, Kachin amber.', sources: ['peris2020'] },
    what: {
      text: 'Beetles with “the oldest nymphaealean pollen grain presently described”; “we postulate that Kateretidae was one of the first generalist pollinator lineages to access the earliest appearing angiosperms as hosts”.',
      sources: ['peris2020'],
    },
    where: NO_PLATE,
    ethics: KACHIN,
  },
  {
    id: 'angimordella',
    name: 'Angimordella burmitina',
    kind: 'insect',
    branch: 'eudicots',
    placed: 'A beetle carrying eudicot pollen',
    specimen: 'Holotype NIGP171315',
    when: { text: 'About 99 million years old, Kachin amber.', sources: ['bao2019'] },
    what: {
      text: 'A tumbling flower beetle carrying at least 62 tricolpate grains, which “extends the known geological range of direct evidence of insect pollination of angiosperm by at least 50 million years”.',
      sources: ['bao2019'],
    },
    argued: {
      text: 'Its description “can be improved and some characters may be corrected” ([Peris et al. 2020](peris2020)), a point of detail, not of pollination.',
      sources: ['peris2020'],
    },
    where: NO_PLATE,
    ethics: KACHIN,
  },
  {
    id: 'seymour-wood',
    name: 'Myrceugenelloxylon antarcticus',
    kind: 'leaf',
    branch: 'eudicots',
    placed: 'Eudicots: the myrtle family',
    specimen: 'DJ.1053.28',
    when: {
      text: 'Maastrichtian, López de Bertodano Formation (the Paleobiology Database dates the same specimen Paleocene).',
      sources: ['poole2003', 'pbdb'],
    },
    what: {
      text: 'Wood of the myrtle family that “documents the earliest occurrences of myrtaceous and eucryphiaceous types of wood from Antarctica”: flowering trees in Antarctica before the Cretaceous ended.',
      sources: ['poole2003'],
    },
  },
  {
    id: 'grass-phytoliths',
    name: 'Rice-tribe grasses in dinosaur dung',
    kind: 'leaf',
    branch: 'monocots',
    placed: 'Monocots: grasses, the rice tribe',
    specimen: 'Changii indicum (BSIP 13160) and Tateokai deccana (SCPGNU 1)',
    when: {
      text: '“Maastrichtian (67–65 Ma) Lameta Formation”, central India.',
      sources: ['prasad2011'],
    },
    what: {
      text: 'Silica bodies of grass leaves in “titanosaurid sauropod coprolites” that “can be assigned to the rice tribe, Oryzeae”: grasses older and more varied than thought, though the placement has “relatively low support”.',
      sources: ['prasad2011'],
    },
    argued: {
      text: 'In the absence of fossil constraints within the grasses, genetic dates are incompatible with the rice tribe in the Late Cretaceous; with the phytoliths as a calibration, compatible dates can be obtained, though the traits they rest on may have evolved more than once ([Christin et al. 2014](christin2014)).',
      sources: ['christin2014'],
    },
    where: {
      text: 'Placed at Pisdura, one of its places, as the Paleobiology Database gives it, approximate.',
      sources: ['pbdb'],
    },
  },
] as const satisfies readonly FlowerFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type FlowerId = (typeof FINDS)[number]['id'];

export const FLOWER_FINDS: readonly FlowerFind[] = FINDS;

/** When and where flowering plants began, as argued. */
export const BEGINNINGS: readonly Claim[] = [
  {
    text: 'Darwin, in 1879: “The rapid development, as far as we can judge, of all the higher plants within recent geological times is an abominable mystery.” He fancied “a small isolated continent in the S. hemisphere” as their birthplace, “a wretchedly poor conjecture”.',
    sources: ['darwin1879'],
  },
  {
    text: 'From the fossils: millions of pollen records “have so far failed to document unequivocal angiosperm pollen prior to the Early Cretaceous”, and the claimed earlier flowers “so far none of them withstand careful scrutiny”; yet “it is therefore possible that crown-group angiosperms existed before the Early Cretaceous” ([Herendeen et al. 2017](herendeen2017)).',
    sources: ['herendeen2017'],
  },
  {
    text: 'From molecular clocks: living flowering plants “originated within the late Permian–latest Jurassic interval (256–149 Ma)”, the clocks rejecting a later origin; the rejection of an earlier one “is based on an absence of conclusive evidence of presence” ([Barba-Montoya et al. 2018](barbaMontoya2018)).',
    sources: ['barbaMontoya2018'],
  },
  {
    text: 'Where: the earliest pollen is from the Valanginian of Israel and Italy, “at the northern edge of Gondwana” ([Coiro et al. 2019](coiro2019)), and the oldest well-dated eudicot pollen is from Portugal ([Gravendyck et al. 2025](gravendyck2025)).',
    sources: ['coiro2019', 'gravendyck2025'],
  },
];
