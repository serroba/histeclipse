/**
 * Feathered animals (#1575): fossils with feathers, or with evidence of them, from the first
 * filaments argued in the Jurassic to the birds of the Cretaceous, and where feathers began, as
 * argued. Feathers are not in the Paleobiology Database, so the finds are kept by hand: the original finds read
 * in their describing papers’ full text and checked against them a second time, its words its paper's,
 * what is argued shown both ways. Australian museum entries add catalogue-based evidence and
 * collection photographs, with their provenance on each card. Where each was found, and where the plates had it, is the
 * pipeline's (`public/data/feathers.json`), under the same ids.
 *
 * Each find's feathers are placed on Prum's developmental stages (Prum 1999; Prum & Brush 2002):
 * I an unbranched, hollow filament; II a tuft of barbs; III barbs branched, or set on a shaft;
 * IV the first closed vane; V an asymmetric vane, as in flight feathers. Some finds give only
 * indirect evidence (a pygostyle, a feather protein), and some structures outside the theropods
 * are argued to be feathers or not.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { AUSTRALIAN_FINDS } from './australianFinds';
import { JURASSIC_FINDS, PBDB } from './jurassicFinds';

/** A claim and whose papers make it. */
export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/** Where a find's feathers sit on Prum's stages, or what kind of evidence it gives instead. */
export type FeatherStage = 'I' | 'IV' | 'V' | 'unclear' | 'unassigned' | 'indirect' | 'argued';

export type FeatherGroup = 'pterosaur' | 'ornithischian' | 'theropod' | 'avialan';

export interface FeatherFind {
  /** As `feathers.json` names its place. */
  readonly id: string;
  readonly taxon: string;
  readonly group: FeatherGroup;
  /** Its branch, as its paper places it: "Dromaeosauridae". */
  readonly branch: string;
  readonly specimen: string;
  /** When it lived, as said: "Aptian, about 125 million years ago". */
  readonly when: Claim;
  readonly stage: FeatherStage;
  /** What its feathers are, in its paper's words. */
  readonly feathers: Claim;
  /** What its colour was, where melanosomes or amber show it. */
  readonly colour?: Claim;
  /** What is argued against it, or for another reading. */
  readonly argued?: Claim;
  /** Environmental context, kept distinct from the photographed specimen’s anatomy. */
  readonly context?: Claim;
  /** The collection holding the fossil today, not its ancient place. */
  readonly collection?: Claim;
  /** Found in the Gobi. */
  readonly gobi?: true;
  /** Where its place and age come from when not its paper: the Paleobiology Database. */
  readonly placed?: Claim;
  /** Why the story says more than its science: amber from a conflict zone. */
  readonly ethics?: Claim;
}

export const STAGES: Readonly<Record<FeatherStage, string>> = {
  I: 'Filaments (stage I)',
  IV: 'Closed vanes (stage IV)',
  V: 'Asymmetric vanes (stage V)',
  unclear: 'Feathers, too faint to type',
  unassigned: 'Feathers, stage not assigned',
  indirect: 'Indirect evidence',
  argued: 'Argued to be feathers',
};

// The Jurassic's finds are in `jurassicFinds.ts`, for length; the Cretaceous's follow.
/** The finds as written, their ids kept literal for `FeatherId`. */
const FINDS = [
  ...JURASSIC_FINDS,
  {
    id: 'eoconfuciusornis',
    taxon: 'Eoconfuciusornis',
    group: 'avialan',
    branch: 'Confuciusornithidae',
    specimen: 'STM 7-144',
    when: {
      text: 'The 130-million-year-old Huajiying Formation of Fengning, Hebei.',
      sources: ['pan2016'],
    },
    stage: 'unclear',
    feathers: {
      text: 'Its feathers keep beta-keratin, the feather protein, and the tiny bodies in them are “indeed melanosomes”.',
      sources: ['pan2016'],
    },
    argued: {
      text: 'Such bodies were argued to be more parsimoniously microbes ([Moyer et al. 2014](moyer2014)); this later paper, with Moyer among its authors, concludes they are melanosomes.',
      sources: ['moyer2014', 'pan2016'],
    },
  },
  {
    id: 'sinosauropteryx',
    taxon: 'Sinosauropteryx',
    group: 'theropod',
    branch: 'Compsognathidae',
    specimen: 'IVPP V14202',
    when: {
      text: 'Jehol Group, Early Cretaceous, 131–120 million years ago.',
      sources: ['zhang2010'],
    },
    stage: 'I',
    feathers: {
      text: 'Filaments along its back and tail, with melanosomes kept in them.',
      sources: ['zhang2010'],
    },
    colour: {
      text: 'Only reddish melanosomes found, which suggests “the stripes along the tail, and possibly also the filamentous crest along the back, exhibited chestnut to rufous (reddish-brown) tones”.',
      sources: ['zhang2010'],
    },
    argued: {
      text: 'The filaments are “the remains of structural fibres”, like the skin’s collagen, and not protofeathers, argue [Lingham-Soliar et al. (2007)](linghamSoliar2007); the melanosomes in them argue for feathers ([Zhang et al. 2010](zhang2010)).',
      sources: ['linghamSoliar2007', 'zhang2010'],
    },
  },
  {
    id: 'changyuraptor',
    taxon: 'Changyuraptor yangi',
    group: 'theropod',
    branch: 'Dromaeosauridae, four-winged',
    specimen: 'HG B016',
    when: { text: 'Aptian, about 125 million years ago, Yixian Formation.', sources: ['han2014'] },
    stage: 'IV',
    feathers: {
      text: 'Feathers down its legs to the foot and tail feathers nearly 30 cm long, “the longest feathers ever recorded in any non-avian theropod”, their vanes symmetric.',
      sources: ['han2014'],
    },
  },
  {
    id: 'confuciusornis',
    taxon: 'Confuciusornis sanctus',
    group: 'avialan',
    branch: 'Confuciusornithidae',
    specimen: 'IVPP V10918 and many more',
    when: {
      text: 'Argued: some dates put its beds in the latest Jurassic, other radiometric work about 124 million years ago, in the Early Cretaceous.',
      sources: ['chiappe1999'],
    },
    stage: 'V',
    feathers: {
      text: 'Primaries with “asymmetric vanes, with a thin outer vane and a much wider inner vane”, and in some birds two ribbon-like tail feathers about 27 cm long.',
      sources: ['chiappe1999'],
    },
    colour: {
      text: 'Colour varied within a single feather, by the share of reddish and black melanosomes.',
      sources: ['zhang2010'],
    },
  },
  {
    id: 'beipiaosaurus',
    taxon: 'Beipiaosaurus',
    group: 'theropod',
    branch: 'Therizinosauroidea',
    specimen: 'STM31-1; IVPP V11559',
    when: { text: 'Early Cretaceous, Yixian Formation.', sources: ['xuZhengYou2009'] },
    stage: 'I',
    feathers: {
      text: 'Fine filaments, and long broad ones, each “a single, unbranched filament” about 100–150 mm long: close to the first stage of feathers, though flatter.',
      sources: ['xuZhengYou2009'],
    },
    placed: PBDB,
  },
  {
    id: 'zhenyuanlong',
    taxon: 'Zhenyuanlong suni',
    group: 'theropod',
    branch: 'Dromaeosauridae',
    specimen: 'JPM-0008',
    when: { text: 'Early Cretaceous, Yixian Formation.', sources: ['luBrusatte2015'] },
    stage: 'IV',
    feathers: {
      text: '“Large pennaceous feathers with a central rachis and barbs form broad wings on the forearms”; some may be asymmetric, “but preservation makes this difficult to assess”.',
      sources: ['luBrusatte2015'],
    },
    placed: PBDB,
  },
  {
    id: 'jianianhualong',
    taxon: 'Jianianhualong tengi',
    group: 'theropod',
    branch: 'Troodontidae',
    specimen: 'DLXH 1218',
    when: { text: 'Early Cretaceous, Yixian Formation.', sources: ['xu2017'] },
    stage: 'V',
    feathers: {
      text: 'A frond of feathers along the tail, one with “the trailing vane about twice as wide as the leading vane”: the earliest asymmetric troodontid feathers.',
      sources: ['xu2017'],
    },
    placed: PBDB,
  },
  {
    id: 'psittacosaurus',
    taxon: 'Psittacosaurus, the Senckenberg specimen',
    group: 'ornithischian',
    branch: 'Ceratopsia, a plant-eater',
    specimen: 'SMF R 4970',
    when: {
      text: 'Early Cretaceous, Jehol Biota; “the exact provenance of the Senckenberg psittacosaur is unknown”.',
      sources: ['mayr2016'],
    },
    stage: 'argued',
    feathers: {
      text: 'Along its tail “the bases of 91 bristles can be distinguished”, in clusters of three to six.',
      sources: ['mayr2016'],
    },
    argued: {
      text: 'Dinosaurs’ common ancestor may have been able to grow such appendages, yet “we recommend reservation in calling the appendages of Psittacosaurus and other ornithischians “feathers”” ([Mayr et al. 2016](mayr2016)).',
      sources: ['mayr2016'],
    },
    placed: {
      text: 'Its place is western Liaoning, approximate: the specimen’s exact locality is unknown.',
      sources: ['mayr2016', 'pbdb'],
    },
  },
  {
    id: 'microraptor',
    taxon: 'Microraptor',
    group: 'theropod',
    branch: 'Dromaeosauridae, four-winged',
    specimen: 'BMNHC PH881',
    when: { text: 'Early Cretaceous, Jiufotang Formation.', sources: ['pei2014', 'pbdb'] },
    stage: 'V',
    feathers: {
      text: '“The asymmetrically vaned hind limb feathers are about 80% of the length of the asymmetrically vaned primary wing feathers”; feathers all along the hind limb but the toes ([Chotard et al. 2025](chotard2025)).',
      sources: ['pei2014', 'chotard2025'],
    },
    placed: PBDB,
  },
  {
    id: 'jeholornis',
    taxon: 'Jeholornis',
    group: 'avialan',
    branch: 'Jeholornithidae',
    specimen: 'STM2-37 and others',
    when: { text: 'Early Cretaceous, Jehol Biota.', sources: ['oconnor2013'] },
    stage: 'IV',
    feathers: {
      text: 'Two tail plumages, “a fan-shaped tract of feathers over the proximal tail vertebrae and another distal frond”; “In STM2-37, the feathers have symmetrical vanes”.',
      sources: ['oconnor2013'],
    },
    placed: PBDB,
  },
  {
    id: 'tupandactylus',
    taxon: 'Tupandactylus cf. imperator',
    group: 'pterosaur',
    branch: 'Pterosauria, Tapejaridae',
    specimen: 'MCT.R.1884',
    when: { text: 'Early Cretaceous, Crato Formation, Brazil.', sources: ['cincotta2022'] },
    stage: 'argued',
    feathers: {
      text: 'On its head crest, monofilaments “most plausibly interpreted as stage I feathers”, and branched structures “directly comparable to that in stage IIIa feathers”.',
      sources: ['cincotta2022'],
    },
    argued: {
      text: 'The authors find one origin of feathers in pterosaurs’ and dinosaurs’ common ancestor the more parsimonious reading, separate origins “not inconsistent”; they think a third kind of outgrowth unlikely. [Unwin & Martill’s](doi:10.1038/s41559-020-01308-9) case against pterosaur feathers could not be read here.',
      sources: ['cincotta2022'],
    },
    placed: PBDB,
  },
  {
    id: 'amber-wings',
    taxon: 'Two enantiornithine wings in amber',
    group: 'avialan',
    branch: 'Enantiornithes',
    specimen: 'DIP-V-15100, DIP-V-15101',
    when: { text: '98.8 ± 0.6 million years ago, Cenomanian.', sources: ['xing2016'] },
    stage: 'V',
    feathers: {
      text: 'Feathers kept in three dimensions: “plumage types associated with modern birds were present within single individuals of Enantiornithes”, flight feathers asymmetric.',
      sources: ['xing2016'],
    },
    colour: {
      text: 'Dark walnut brown and black-brown, the down white; but “the original feather colours are speculative”.',
      sources: ['xing2016'],
    },
    ethics: {
      text: 'Kachin amber is mined in hazardous conditions and its trade is tied to armed conflict in Myanmar; the Society of Vertebrate Paleontology asks journals to publish only amber acquired before that conflict (these pieces were collected in 2015). Others answer that its suggestions would hamper palaeontology’s practice and ethics ([Haug et al. 2020](haug2020)).',
      sources: ['svp2020', 'xing2016', 'haug2020'],
    },
    placed: {
      text: 'Placed at the Hukawng Valley’s amber mines. The plate model has no place for it when the birds lived: where this part of Myanmar lay then is itself argued.',
      sources: ['pbdb', 'paleodem'],
    },
  },
  {
    id: 'shuvuuia',
    taxon: 'Shuvuuia deserti',
    group: 'theropod',
    branch: 'Alvarezsauridae',
    specimen: 'IGM 100/977',
    when: { text: 'Late Cretaceous (Campanian), Djadokhta Formation.', sources: ['pbdb'] },
    stage: 'indirect',
    feathers: {
      text: 'Fibres whose tapering shape suggests they “derive from feathers” ([Saitta et al. 2018](saitta2018)); antibodies to beta-keratin, the feather protein, bind them ([Moyer et al. 2016](moyer2016)).',
      sources: ['saitta2018', 'moyer2016'],
    },
    argued: {
      text: 'Whether protein survives: the fibre is calcium phosphate, “inconsistent with any protein or other original organic substance preservation”, and a glue used on it may explain the positive tests ([Saitta et al. 2018](saitta2018)).',
      sources: ['saitta2018'],
    },
    gobi: true,
    placed: PBDB,
  },
  {
    id: 'citipati',
    taxon: 'Citipati and kin, the nesting oviraptorids',
    group: 'theropod',
    branch: 'Oviraptoridae',
    specimen: 'IGM 100/979 (on its nest); MPC-D 100/978 (Citipati’s tail)',
    when: {
      text: 'Late Cretaceous; its fauna suggests late Campanian to early Maastrichtian.',
      sources: ['clark1999'],
    },
    stage: 'indirect',
    feathers: {
      text: 'An oviraptorid on its nest, “its arms spread out around the nest perimeter” like a brooding bird, though “there is no evidence of quill knobs” ([Clark et al. 1999](clark1999)); in Citipati the tail’s last vertebrae “are fused into a pygostyle”, a sign of a fan of tail feathers ([Persons et al. 2014](persons2014)).',
      sources: ['clark1999', 'persons2014'],
    },
    gobi: true,
    placed: PBDB,
  },
  {
    id: 'nomingia',
    taxon: 'Nomingia gobiensis',
    group: 'theropod',
    branch: 'Oviraptorosauria',
    specimen: 'GIN 100/119',
    when: {
      text: '?Late Campanian to ?early Maastrichtian, beds equivalent to the Nemegt Formation.',
      sources: ['barsbold2000'],
    },
    stage: 'indirect',
    feathers: {
      text: 'The first dinosaur found with a pygostyle: its tail “ends in a dagger-like pygostyle”. “The presence of a pygostyle can be taken as a reasonable indicator that a tail-feather fan was also present” ([Persons et al. 2014](persons2014)).',
      sources: ['barsbold2000', 'persons2014'],
    },
    argued: {
      text: 'The Paleobiology Database holds Nomingia as Elmisaurus rarus, another name for the same animal.',
      sources: ['pbdb'],
    },
    gobi: true,
  },
  ...AUSTRALIAN_FINDS,
] as const satisfies readonly FeatherFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type FeatherId = (typeof FINDS)[number]['id'];

export const FEATHER_FINDS: readonly FeatherFind[] = FINDS;

/** Where feathers began, as argued: one origin deep in the Triassic, or several later ones. */
export const ORIGINS: readonly Claim[] = [
  {
    text: 'Feathers grew in stages, from a hollow filament to the closed vane; they could not work in the air before the vane.',
    sources: ['prum1999', 'prumBrush2002'],
  },
  {
    text: 'One origin, early: if feathers occur across dinosaurs and pterosaurs, they began “minimally in the Early Triassic, some 250 Ma” ([Benton et al. 2019](benton2019)); filaments in their common ancestor are “the more parsimonious interpretation” ([Cincotta et al. 2022](cincotta2022)), feather-like structures arising “in the Early or Middle Triassic”, a model presented “with caution” ([Yang et al. 2019](yang2019)).',
    sources: ['benton2019', 'cincotta2022', 'yang2019'],
  },
  {
    text: 'Several origins, later: scales were dinosaurs’ first skin and filaments probably theropods’ own ([Barrett et al. 2015](barrett2015)); most models put separate origins in pterosaurs and dinosaurs, at least three, and if so feathers began between 212 and 190 million years ago ([Cockx et al. 2026](cockx2026)).',
    sources: ['barrett2015', 'cockx2026'],
  },
  {
    text: 'Still open: “it remains unknown if ‘true’ feathers originated at the base of Avemetatarsalia or within Theropoda” ([Xu & Barrett 2025](xuBarrett2025)).',
    sources: ['xuBarrett2025'],
  },
];
