/**
 * The Jurassic's feathered finds (#1575), the first part of `FEATHER_FINDS`, kept in a file of
 * their own for length: see `finds.ts`. Pure.
 */

import type { Claim, FeatherFind } from './finds';

export const PBDB: Claim = {
  text: 'Its place and the age of its rocks are as the Paleobiology Database gives them.',
  sources: ['pbdb'],
};

export const JURASSIC_FINDS = [
  {
    id: 'kulindadromeus',
    taxon: 'Kulindadromeus zabaikalicus',
    group: 'ornithischian',
    branch: 'Neornithischia, a plant-eater',
    specimen: 'INREC K3/109, and several hundred skeletons from two bone beds',
    when: {
      text: 'Bathonian, between 168.3 ± 1.3 and 166.1 ± 1.2 million years ago: the oldest known dinosaur with feather-like structures.',
      sources: ['cincotta2019'],
    },
    stage: 'argued',
    feathers: {
      text: 'Small scales around the lower hindlimb, larger imbricated scales around the tail, “monofilaments around the head and the thorax, and more complex featherlike structures around the humerus, the femur, and the tibia”.',
      sources: ['godefroit2014'],
    },
    argued: {
      text: 'Its describers take them for kin of the theropods’ protofeathers, perhaps widespread in dinosaurs, and most likely grown from the skin, not collagen; whether they belong to the lineage of feathers or arose on their own “remains unclear” ([Godefroit et al. 2020](godefroit2020)). Some, filaments rising from a basal plate, “are less securely” feathers ([Xu & Barrett 2025](xuBarrett2025)).',
      sources: ['godefroit2014', 'godefroit2020', 'xuBarrett2025'],
    },
  },
  {
    id: 'anurognathid-mutoudeng',
    taxon: 'An anurognathid pterosaur',
    group: 'pterosaur',
    branch: 'Pterosauria, Anurognathidae',
    specimen: 'NJU–57003',
    when: { text: 'Yanliao Biota, ca. 165–160 million years ago.', sources: ['yang2019'] },
    stage: 'argued',
    feathers: {
      text: 'Four kinds of filaments: curved monofilaments 3.5–12.8 mm long, brush-like tufts, filaments with “short lateral branches that diverge from the central filament near the midpoint” on the head, and tufts on the wing.',
      sources: ['yang2019'],
    },
    argued: {
      text: 'Feathers, say [Yang et al.](yang2019), which “could imply that feathers had deep evolutionary origins in ancestral archosaurs, or that these structures arose independently in pterosaurs”. [Unwin & Martill](doi:10.1038/s41559-020-01308-9) answered that they are decayed wing fibres, contamination, or not shown to be kin of feathers; [Yang et al.](yang2020) replied that feathers remain the most parsimonious reading. [Unwin & Martill’s](doi:10.1038/s41559-020-01308-9) own paper could not be read here.',
      sources: ['yang2019', 'yang2020'],
    },
  },
  {
    id: 'anurognathid-daohugou',
    taxon: 'An anurognathid pterosaur',
    group: 'pterosaur',
    branch: 'Pterosauria, Anurognathidae',
    specimen: 'CAGS–Z070',
    when: { text: 'Yanliao Biota, ca. 165–160 million years ago.', sources: ['yang2019'] },
    stage: 'argued',
    feathers: {
      text: 'The second of [Yang et al.’s](yang2019) two anurognathids, with the same kinds of filaments, some branched.',
      sources: ['yang2019'],
    },
    argued: {
      text: 'Feathers, or structures that arose independently in pterosaurs: see the first anurognathid, from Mutoudeng.',
      sources: ['yang2019', 'yang2020'],
    },
  },
  {
    id: 'caihong',
    taxon: 'Caihong juji',
    group: 'theropod',
    branch: 'Paraves',
    specimen: 'PMoL-B00175',
    when: {
      text: 'Tiaojishan Formation, early Late Jurassic, ~161 million years ago.',
      sources: ['hu2018'],
    },
    stage: 'V',
    feathers: {
      text: '“Anterior and mid-series rectrices have asymmetrical vanes”: the earliest asymmetric feathers known among theropods, on its tail; the authors note such vanes may have arisen more than once.',
      sources: ['hu2018'],
    },
    colour: {
      text: 'Its melanosomes are shaped like the “platelet-shaped organelles that produce bright iridescent colours” in living birds.',
      sources: ['hu2018'],
    },
  },
  {
    id: 'anchiornis',
    taxon: 'Anchiornis huxleyi',
    group: 'theropod',
    branch: 'Paraves',
    specimen: 'PKUP V1068; BMNHC PH804, PH822, PH823',
    when: { text: 'Late Jurassic, about 160 million years ago.', sources: ['pei2017'] },
    stage: 'IV',
    feathers: {
      text: 'Pennaceous feathers on arms, legs and feet; on the arms “more symmetrical and shorter, probably lacking aerodynamic functions”, downy feathers at the base of the tail.',
      sources: ['pei2017'],
    },
  },
  {
    id: 'eosinopteryx',
    taxon: 'Eosinopteryx brevipenna',
    group: 'theropod',
    branch: 'Paraves (a troodontid in its paper)',
    specimen: 'YFGP-T5197',
    when: { text: 'Middle–Late Jurassic, Tiaojishan Formation.', sources: ['godefroit2013a'] },
    stage: 'IV',
    feathers: {
      text: 'Its longest wing feathers “are symmetrical on the forelimbs”, long symmetric pennaceous feathers on its thighs and shins, downy feathers elsewhere; “Pennaceous rectrices are absent”.',
      sources: ['godefroit2013a'],
    },
    placed: PBDB,
  },
  {
    id: 'aurornis',
    taxon: 'Aurornis xui',
    group: 'theropod',
    branch: 'Paraves (the earliest avialan in its paper)',
    specimen: 'YFGP-T5198',
    when: { text: 'Middle–Late Jurassic, Tiaojishan Formation.', sources: ['godefroit2013b'] },
    stage: 'unclear',
    feathers: {
      text: 'Traces of downy feathers on the tail, neck and chest; “Pennaceous feathers are not preserved”.',
      sources: ['godefroit2013b'],
    },
    argued: {
      text: '“Aurornis xui, is likely a junior synonym of Anchiornis huxleyi”: the same animal ([Pei et al. 2017](pei2017)).',
      sources: ['pei2017'],
    },
    placed: PBDB,
  },
  {
    id: 'xiaotingia',
    taxon: 'Xiaotingia zhengi',
    group: 'theropod',
    branch: 'Paraves',
    specimen: 'STM 27-2',
    when: { text: 'Late Jurassic, Tiaojishan Formation.', sources: ['xu2011'] },
    stage: 'unclear',
    feathers: {
      text: 'Feather impressions all round the skeleton, but “the feathers are too poorly preserved for details of their structure to be apparent”.',
      sources: ['xu2011'],
    },
    placed: PBDB,
  },
  {
    id: 'epidexipteryx',
    taxon: 'Epidexipteryx hui',
    group: 'avialan',
    branch: 'At the base of the avialans, in its paper',
    specimen: 'IVPP V15471',
    when: {
      text: 'Of argued age: dates for its beds at Daohugou span 152 to 168 million years ago.',
      sources: ['zhang2008'],
    },
    stage: 'unclear',
    feathers: {
      text: '“Two pairs of elongate ribbon-like tail feathers”, each a shaft with an unbranched vane; “pennaceous feathers suitable for flight are not present”. Read here in its preprint.',
      sources: ['zhang2008'],
    },
  },
  {
    id: 'sciurumimus',
    taxon: 'Sciurumimus albersdoerferi',
    group: 'theropod',
    branch: 'Megalosauroidea, a juvenile',
    specimen: 'BMMS BK 11',
    when: { text: 'Upper Kimmeridgian, Late Jurassic.', sources: ['rauhut2012'] },
    stage: 'I',
    feathers: {
      text: '“Very fine, long, hair-like filaments that correspond to type 1 feathers”: the most basal theropod with direct evidence of feathers.',
      sources: ['rauhut2012'],
    },
  },
  {
    id: 'archaeopteryx-feather',
    taxon: 'Archaeopteryx? The isolated feather',
    group: 'avialan',
    branch: 'Avialae, if it is Archaeopteryx’s',
    specimen: 'BSP 1869 VIII 1 and its counterslab MB.Av.100',
    when: {
      text: 'The Solnhofen limestone, about 150 million years old.',
      sources: ['carney2012'],
    },
    stage: 'V',
    feathers: {
      text: 'A wing covert, “with vanes that are pennaceous, closed, and asymmetric”, from the same beds as several Archaeopteryx skeletons.',
      sources: ['carney2020'],
    },
    colour: {
      text: 'Black with 95% probability ([Carney et al. 2012](carney2012)); reconstructed again as “matte black, with 90% probability” ([Carney et al. 2020](carney2020)).',
      sources: ['carney2012', 'carney2020'],
    },
    argued: {
      text: 'Its lost quill, shown by laser fluorescence, fits no Archaeopteryx feather: “we caution against the isolated feather’s association with Archaeopteryx” ([Kaye et al. 2019](kaye2019)). [Carney et al. (2020)](carney2020) answer that the evidence corroborates it.',
      sources: ['kaye2019', 'carney2020'],
    },
  },
  {
    id: 'archaeopteryx-berlin',
    taxon: 'Archaeopteryx, the Berlin specimen',
    group: 'avialan',
    branch: 'Avialae',
    specimen: 'MB.Av.101',
    when: { text: 'Latest Jurassic (Tithonian).', sources: ['pbdb'] },
    stage: 'V',
    feathers: {
      text: 'Archaeopteryx’s primary feathers, as in living birds, “are characteristically straight and have vane asymmetry”.',
      sources: ['kaye2019'],
    },
    placed: PBDB,
  },
] as const satisfies readonly FeatherFind[];
