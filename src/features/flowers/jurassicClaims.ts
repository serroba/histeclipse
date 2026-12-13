/**
 * The story of flowers (#1599): the flowering plants claimed from the Jurassic of China, each
 * argued, kept apart from the Cretaceous's finds (`finds.ts`) for length, in the same words.
 *
 * Pure.
 */

import type { FlowerFind } from './finds';

export const JURASSIC_CLAIMS = [
  {
    id: 'nanjinganthus',
    name: 'Nanjinganthus dendrostyla',
    kind: 'flower',
    branch: 'claimed',
    placed: 'A flowering plant, its describers say; argued',
    specimen: '264 specimens of 198 flowers on 34 slabs',
    when: {
      text: 'Early Jurassic, South Xiangshan Formation: “we think that the age of Nanjinganthus falls in the scope ranging from 174 to 207 Ma and is closer to 174 Ma”.',
      sources: ['fu2018'],
    },
    what: {
      text: 'Flowers with a cup-form receptacle and a branched style, which its describers find “consistent with Nanjinganthus being a bona fide angiosperm from the Jurassic”, though their own title calls it “noncarpellate”.',
      sources: ['fu2018'],
    },
    argued: {
      text: 'An anonymous reviewer of its first, rejected version: “These fossils can easily be conifer shoots preserved in different positions”. [Coiro et al. (2019)](coiro2019): it “recalls the male cones of some conifers”, and its supposed ovary is obscure “because of poor preservation”. [Taylor & Li (2018)](taylorLi2018), two of its reviewers, find that “the evidence suggests that it is a Jurassic flowering plant”, but more must be documented.',
      sources: ['fu2018', 'coiro2019', 'taylorLi2018'],
    },
  },
  {
    id: 'schmeissneria',
    name: 'Schmeissneria sinensis',
    kind: 'fruit',
    branch: 'claimed',
    placed: 'A flowering plant or a parallel group, its describers say; argued',
    specimen: 'Holotype 8604a, with 8604b and 8604c',
    when: {
      text: 'Middle Jurassic, Haifanggou Formation, Aalenian–Bajocian; “at least 160 Ma old”.',
      sources: ['wang2007'],
    },
    what: {
      text: 'Female spikes whose closed apex suggests enclosed ovules: “This angiospermous trait implies either a Jurassic angiosperm or a new seed plant group parallel to angiosperms”, though “still uncertain”.',
      sources: ['wang2007'],
    },
    argued: {
      text: '[Herendeen et al. (2017)](herendeen2017) find its supposed flowering-plant features “unconvincing”; in Germany the organs linked with Schmeissneria were interpreted as related to the Ginkgo order.',
      sources: ['herendeen2017'],
    },
  },
  {
    id: 'juraherba',
    name: 'Juraherba bodae',
    kind: 'plant',
    branch: 'claimed',
    placed: 'A herbaceous flowering plant, its describers say; argued',
    specimen: 'Holotype PB21415',
    when: {
      text: '“The Jiulongshan Formation, Middle Jurassic (>164 Ma)”.',
      sources: ['han2016'],
    },
    what: {
      text: 'A small whole plant with roots, stems, leaves and fruits: “The angiospermous affinity of Juraherba is ensured by its enclosed ovules/seeds”.',
      sources: ['han2016'],
    },
    argued: {
      text: 'Its leaves seem “extremely thin and, in our opinion, the preservation is inadequate for critical assessment of relationships” ([Herendeen et al. 2017](herendeen2017)).',
      sources: ['herendeen2017'],
    },
  },
  {
    id: 'euanthus',
    name: 'Euanthus panii',
    kind: 'flower',
    branch: 'claimed',
    placed: 'A perfect flower, its describers say; argued',
    specimen: 'PB21684 and PB21685, part and counterpart',
    when: {
      text: 'Callovian–Oxfordian, “161.8 – 166.7 Ma, Middle – Late Jurassic”.',
      sources: ['liuWang2016'],
    },
    what: {
      text: '“Euanthus has sepals, petals, androecium with tetrasporangiate dithecate anthers and gynoecium with enclosed ovules, organised just like in perfect flowers of extant angiosperms”.',
      sources: ['liuWang2016'],
    },
    argued: {
      text: 'In [Herendeen et al.’s (2017)](herendeen2017) view it is “more probably a fragment of slightly disintegrated conifer cone”.',
      sources: ['herendeen2017'],
    },
  },
] as const satisfies readonly FlowerFind[];
