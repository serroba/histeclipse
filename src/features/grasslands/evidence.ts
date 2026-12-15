/**
 * The grasslands' key (#1781): a find's kind of evidence, what each can tell and what it cannot,
 * in the papers' words. Five kinds as the epic names them, and a sixth, fossil soils, kept apart
 * from the isotopes of soil carbonates because their reading rests on the soils' structure and
 * root traces, not on carbon. The globe's marks, the figure's dots and its key take a kind's
 * colour; a dashed outline marks a find whose reading is argued.
 *
 * Pure.
 */

import type { Claim, Evidence, GrassFind } from './finds';

export interface EvidenceEntry {
  readonly id: Evidence;
  readonly name: string;
  /** What it is, what it can tell and what it cannot, as the papers say. */
  readonly defined: Claim;
}

export const EVIDENCE: readonly EvidenceEntry[] = [
  {
    id: 'phytoliths',
    name: 'Phytoliths',
    defined: {
      text: 'Silica bodies from grass leaves, in soils, dung and the crust on teeth. “Grass phytoliths are the opaline silica remains of silica cells … grass subfamilies are recognized as having characteristic silica bodies. Consequently, phytoliths found in ancient soils may document past changes in grass composition at the subfamily level” ([Jacobs et al. 1999](jacobs1999), p. 593); “Grass pollen cannot be identified below the family level, but phytolith traits map onto the grass phylogeny at the subfamilial scale” ([Osborne 2008](osborne2008), p. 37). Not the way a grass fixes carbon: “this technique cannot establish when C4 photosynthesis originated in each clade” (p. 37); and shapes overlap, “complicated by multiplicity (each species produces more than one phytolith morphotype), and redundancy (different species produce similar morphotypes)” (p. 37).',
      sources: ['jacobs1999', 'osborne2008'],
    },
  },
  {
    id: 'pollen',
    name: 'Pollen',
    defined: {
      text: 'Grass in the region. “Grasses are primarily wind pollinated, and therefore they produce copious amounts of pollen that can be carried long distances … Pollen provides a regional view of vegetation” ([Jacobs et al. 1999](jacobs1999), p. 591). Not which grass, nor C3 or C4: “grass pollen is fairly uniform throughout the family precluding identification at lower taxonomic levels” (p. 591). The oldest grass pollen is argued, since other small families of the grasses’ order “also have a single pore, some with an annulus” (p. 591); the record is firm “after the middle to late Eocene, especially in tropical regions” (p. 593). And a share of grass pollen is hard to read: it runs “from 1% to 25% in Wyoming steppe, to 20% to 55% in Ethiopian savanna”, figures compiled by Leopold and colleagues in 1992, as [Jacobs et al.](jacobs1999) give them (p. 593).',
      sources: ['jacobs1999'],
    },
  },
  {
    id: 'teeth',
    name: 'Tooth wear',
    defined: {
      text: 'What animals chewed, and how gritty it was: crown height (hypsodonty), mesowear and microwear. “Grazers usually have teeth with high crowns, providing long-wearing ridges of enamel for the mastication of fibrous and tough food” ([Jacobs et al. 1999](jacobs1999), p. 594); to give up crown height as a guide is “a view that we consider both misguided and premature” ([Damuth & Janis 2011](damuthJanis2011), p. 733). Not grass itself: “soil consumption, rather than the consumption of grass plants per se, may be the missing piece of the puzzle” (p. 733); and microwear keeps only the last meals, “the Last Supper Syndrome” ([Jacobs et al. 1999](jacobs1999), p. 594).',
      sources: ['jacobs1999', 'damuthJanis2011'],
    },
  },
  {
    id: 'isotopes',
    name: 'Isotopes',
    defined: {
      text: 'Carbon in soil carbonates, tooth enamel and plant waxes: the share of C4 plants, which fix carbon another way and do well in heat. C4 plants, “comprising only 3% of vascular plant species”, “account for some 25% of terrestrial photosynthesis. Sixty percent of C4 species are grasses” ([Edwards et al. 2010](edwards2010), p. 587). Soils and teeth tell different things: “Evaluating both proxies concurrently allows us to distinguish overall vegetation change, recorded by soil δ13C, from changes in herbivore food source, mirrored in tooth enamel δ13C” (p. 589); waxes in a sea core give “an integrated, spatially averaged view of regional ecosystem evolution” ([Polissar et al. 2019](polissar2019), p. 657). Not C4 grass from other C4 plants, though “the bulk of C4 global biomass is represented by graminoids” ([Jacobs et al. 1999](jacobs1999), p. 596); not C3 grassland from forest: “the large variety of C3-dominated habitats, ranging from lowland rainforest to arid bushland to cold-climate grassland, limits the resolving power of a C3 isotopic signal” (p. 596); and “the use of bulk isotope analyses to estimate C4 biomass in extinct plant communities is not a precise science” ([Osborne 2008](osborne2008), p. 38).',
      sources: ['edwards2010', 'polissar2019', 'jacobs1999', 'osborne2008'],
    },
  },
  {
    id: 'macrofossils',
    name: 'Plant macrofossils',
    defined: {
      text: 'The grass plants themselves: spikelets, leaves, stems and silicified florets. “Grass macrofossils provide greater taxonomic resolution than pollen because of taxonomically diagnostic characters” ([Jacobs et al. 1999](jacobs1999), p. 593); a leaf’s cross-section can show C4 anatomy, the earliest such fossil “dated to about 12.5 Ma” (p. 628), from studies they cite. Rare, and rarest where grasslands were: “Grass leaves are not shed but remain on the plant, even after death. Therefore, grass leaves in non-aquatic settings are not likely to become part of the sedimentary record” (p. 593).',
      sources: ['jacobs1999'],
    },
  },
  {
    id: 'soils',
    name: 'Fossil soils',
    defined: {
      text: 'Fossil soils, their structure, root traces and the depth of their lime, apart from the carbon in them. “Fortunately, there is also evidence of ancient grasslands from the nature of fossil soils. Paleosols can be considered trace fossils of terrestrial ecosystems” ([Retallack 1997](retallack1997), p. 380): “Paleosols with mollic epipedon and shallow (less than 40 cm down into the profile) calcic horizons are evidence for the appearance of sod-forming short grasslands” (p. 380). They can tell bunch grass from sod, which “is not easily inferred from phytoliths” ([Retallack 2004](retallack2004), p. 204). They keep no grass itself, and traces can mislead: of dung beetles’ brood balls in Patagonian soils, “Several phytolith assemblages described herein come from horizons with dense concentrations of brood balls yet contain very little grass” ([Strömberg et al. 2013](stromberg2013), p. 5). Both fossil-soil finds here are dashed, each beside the readings of the same rocks that differ.',
      sources: ['retallack1997', 'retallack2004', 'stromberg2013'],
    },
  },
];

/** A kind's name, as the key names it. */
export function evidenceName(evidence: Evidence): string {
  return EVIDENCE.find((each) => each.id === evidence)?.name ?? evidence;
}

/**
 * Its kind of evidence as the card gives it, with what was measured, flagged where its reading is
 * argued: "Isotopes: carbon in tooth enamel. Argued: …".
 */
export function evidenceLine(find: GrassFind): string {
  const line = `${evidenceName(find.evidence)}: ${find.measured}.`;
  return find.disputed === true
    ? `${line} Argued: its reading is disputed, and its card gives the other side.`
    : line;
}
