/**
 * The Palaeozoic's tree finds (#1602), from the Devonian to the end of the Permian: the first
 * part of `TREE_FINDS`, kept in a file of their own for length: see `finds.ts`. Pure.
 */

import type { Claim, TreeFind } from './finds';

export const PBDB: Claim = {
  text: 'Its place is as the Paleobiology Database gives it.',
  sources: ['pbdb'],
};

export const PALAEOZOIC_FINDS = [
  {
    id: 'hangman',
    name: 'The Hangman Sandstone forest',
    kind: 'forest',
    branch: 'cladoxylopsids',
    trees: 'Calamophyton, a cladoxylopsid',
    when: {
      text: 'Eifelian, Middle Devonian, “393.3-387.7 Ma”.',
      sources: ['davies2024'],
    },
    what: {
      text: 'Fallen trunks, and hollows left by trees that stood where they grew, on the cliffs of Somerset: “the oldest known evidence globally for the relative position of standing trees: in common parlance a ‘fossil forest’”.',
      sources: ['davies2024'],
    },
    size: {
      text: '“at least 17 trunks of cladoxylopsid trees of 5–10 cm diameter, and up to 1.4 metres in length”; Calamophyton grew “up to at least 2-4 metres” (after [Giesen & Berry 2013](doi:10.1086/669913)).',
      sources: ['davies2024'],
    },
    argued: {
      text: 'Which forest is oldest: this, of the Eifelian, or Cairo’s, “the oldest forest (mid Givetian) yet identified worldwide” when it was published ([Stein et al. 2020](stein2020)). At one of its sites, “there is some uncertainty as to the tree species”.',
      sources: ['davies2024', 'stein2020'],
    },
  },
  {
    id: 'cairo',
    name: 'The Cairo forest',
    kind: 'roots',
    branch: 'progymnosperms',
    trees: 'Archaeopteris’s kin, with Eospermatopteris, a cladoxylopsid',
    when: {
      text: 'Early mid Givetian, Middle Devonian, “ca. 385 Ma” by correlation with marine beds.',
      sources: ['stein2020'],
    },
    what: {
      text: 'Root systems mapped where they grew on an ancient soil near Cairo, New York; the largest “have radial dimensions as much as 11 m across”, and “Archaeopteris had a highly advanced root system essentially comparable to modern seed plants”.',
      sources: ['stein2020'],
    },
    argued: {
      text: 'One root system may be an early scale tree’s (a stigmarian lycopsid), which “would be the oldest occurrence yet described worldwide”; but the authors find the evidence “inconclusive pending confirmation with body fossils”.',
      sources: ['stein2020'],
    },
  },
  {
    id: 'xinicaulis',
    name: 'Xinicaulis lignescens',
    kind: 'trunk',
    branch: 'cladoxylopsids',
    trees: 'A cladoxylopsid',
    when: {
      text: 'Frasnian, Late Devonian, ca. 374 Ma, Zhulumute Formation, Xinjiang, China.',
      sources: ['xu2017trees'],
    },
    what: {
      text: 'A trunk of the first kind of tree, built of “a large amount of wood containing both rays and growth increments”; its form and growth bear “some similarity” to those of living palms, an analogy that “can be carried only so far”.',
      sources: ['xu2017trees'],
    },
  },
  {
    id: 'xinhang',
    name: 'The Xinhang forest',
    kind: 'forest',
    branch: 'lycopsids',
    trees: 'Guangdedendron micrum, a scale tree',
    when: { text: 'Famennian, Late Devonian, Wutong Formation.', sources: ['gao2022'] },
    what: {
      text: '“The most extensive Devonian fossil forest known to date”, with “a large number of in-situ lycopsid stems (thousands of specimens)” and the scale trees’ rooting systems.',
      sources: ['xu2026', 'gao2022'],
    },
    size: {
      text: '“Preserved parts of in-situ stems reaching 88.0 cm in height and up to 18.7 cm in diameter”, of “a small tree with an advanced rooting system type and a simple crown”.',
      sources: ['gao2022'],
    },
    where: {
      text: 'Its papers give no coordinates: marked at Xinhang Town, Guangde.',
      sources: ['xinhangWikidata'],
    },
    argued: {
      text: 'First read as a forest of one species; “recent studies suggest” an understorey of “diverse fern-like plants” beneath it.',
      sources: ['xu2026'],
    },
  },
  {
    id: 'joggins',
    name: 'The Joggins standing trees',
    kind: 'trunk',
    branch: 'lycopsids',
    trees: 'Scale trees, Sigillaria and Lepidodendron, with cordaites',
    when: {
      text: 'Pennsylvanian, probably Langsettian ([Davies et al. 2005](davies2005)); “about 310 to 315 Ma” ([Grey & Finkel 2011](grey2011)).',
      sources: ['davies2005', 'grey2011'],
    },
    what: {
      text: 'Scale trees standing where they grew, in levels of the cliffs of Nova Scotia: “standing lycopsid trees (specifically, Sigillaria and Lepidodendron)”.',
      sources: ['grey2011', 'davies2005'],
    },
    size: {
      text: 'Their trunks keep up to 7.6 m of their height, as Lyell estimated it, and 6 m in what has been seen in the past three decades: preserved heights, not how tall the trees grew.',
      sources: ['davies2005'],
    },
    where: PBDB,
  },
  {
    id: 'cottage-grove',
    name: 'Early conifers at Cottage Grove',
    kind: 'leaves',
    branch: 'conifers',
    trees: 'Cordaites, seed ferns and walchian conifers',
    when: { text: 'Middle Pennsylvanian (Moscovian), Illinois Basin.', sources: ['looy2014'] },
    what: {
      text: 'Leaves of a flora “composed mostly of cordaitaleans together with pteridosperms, walchian conifers”, conifers earlier than the usual first, as [Looy et al. (2014)](looy2014) describe the find of [Falcon-Lang et al. (2009)](doi:10.1130/G30117A.1), whose own paper could not be read here.',
      sources: ['looy2014'],
    },
    argued: {
      text: 'That it was a dry-land flora without scale trees is “incompatible with our palynological data”: scale trees’ spores make most of one sample ([Looy et al. 2014](looy2014)).',
      sources: ['looy2014'],
    },
  },
  {
    id: 'wuda',
    name: 'Wuda, a forest buried in ash',
    kind: 'forest',
    branch: 'many',
    trees:
      'Scale trees (Sigillaria), tree ferns, cordaites, horsetails (Calamites), and Noeggerathiales',
    when: { text: 'Early Permian, “298.34 ± 0.09 Ma”.', sources: ['yang2023', 'wang2012'] },
    what: {
      text: 'A peat forest buried by falling volcanic ash in Inner Mongolia, China: “About 1,000 m² of forest growing on peat could be reconstructed based on the actual location of individual plants.”',
      sources: ['wang2012'],
    },
    size: {
      text: '“Sigillaria and Cordaites were tall trees that grew to mature heights exceeding the general canopy, many attaining heights of up to 25 m or more. Marattialean tree ferns reached heights of up to 10–15 m and formed an actual canopy.”',
      sources: ['wang2012'],
    },
    argued: {
      text: 'Its Noeggerathiales were “of uncertain systematic position”; their stems now place them among the progymnosperms, Archaeopteris’s kin ([Yang et al. 2023](yang2023)).',
      sources: ['wang2012', 'yang2023'],
    },
  },
  {
    id: 'chemnitz',
    name: 'The Chemnitz petrified forest',
    kind: 'forest',
    branch: 'seed-ferns',
    trees: 'Seed ferns (Medullosa), cordaites, tree ferns and calamites',
    when: {
      text: 'Early Permian, buried “in a geological instant” by a tuff of “291 ± 2 Ma”.',
      sources: ['luthardt2021'],
    },
    what: {
      text: '“Fifty-three trunk bases, still standing upright in their places of growth” ([Dunlop et al. 2016](dunlop2016)), seed ferns growing “together with large cordaitalean trees, psaroniaceous tree ferns, arborescent calamitaleans and probably walchian conifers” ([Luthardt et al. 2021](luthardt2021)).',
      sources: ['dunlop2016', 'luthardt2021'],
    },
    size: {
      text: 'Seed-fern stems “up to 5-m-long”, most under 10 cm across, “only a few reach diameters up to 48 cm”.',
      sources: ['luthardt2021'],
    },
  },
  {
    id: 'lamping-peak',
    name: 'Glossopteris forests at Lamping Peak',
    kind: 'forest',
    branch: 'glossopterids',
    trees: 'Glossopteris',
    when: { text: 'Late Permian, Buckley Formation, Antarctica.', sources: ['miller2015'] },
    what: {
      text: '“Seventy-four stumps”, upright with their roots, of polar forests at the Beardmore Glacier, their trees known as Glossopteris from leaves, roots and logs.',
      sources: ['miller2015'],
    },
    size: {
      text: 'Mean maximum heights of 12 to 25 m, by two methods for two stump layers.',
      sources: ['miller2015'],
    },
  },
  {
    id: 'collinson-ridge',
    name: 'The last Glossopteris trees at Collinson Ridge',
    kind: 'forest',
    branch: 'glossopterids',
    trees: 'Glossopteris',
    when: {
      text: 'At the end of the Permian or after: about 30 m below the first remains of Lystrosaurus; how long glossopterids lasted the authors leave open.',
      sources: ['gulbranson2022'],
    },
    what: {
      text: '“at least 27 in situ fossil trees interbedded with air-fall tuff and siltstones”, polar trees whose growth, the results suggest, was under stress before the end-Permian mass extinction.',
      sources: ['gulbranson2022'],
    },
  },
] as const satisfies readonly TreeFind[];
