/**
 * First life's key (#1765): the kind of evidence a find offers, each as the syntheses read here
 * define it, with how it can mislead. The globe's marks, the figure's dots and its key take a
 * kind's colour; each kind is a row of the figure. "Disputed" is not a kind but a flag on any
 * kind's find, a dashed outline, its card saying what kind of dispute: read as non-biological, as
 * a younger mineralisation, or an argued age. A record its own authors withdrew is hollow.
 *
 * Pure.
 */

import type { Claim, DisputeKind, Evidence } from './finds';

export interface EvidenceKind {
  readonly id: Evidence;
  readonly name: string;
  /** What it is, as the papers say, and how it can mislead. */
  readonly defined: Claim;
}

export const EVIDENCE: readonly EvidenceKind[] = [
  {
    id: 'carbon',
    name: 'Carbon chemistry',
    defined: {
      text: 'Carbon light in carbon-13, as life leaves it: “biologically fixed carbon exhibits a relatively negative δ13C value … The persistence and ubiquity of this offset over c. 3.5 Gyr of global geological history is considered strong evidence for the antiquity of life”; but “attributing individual samples of ancient carbonaceous matter to biotic or abiotic carbon fixation on the basis of δ13C values alone can be problematic even on Earth” ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), p. 15). Some non-living chemistry makes it too, “which can both result in carbon isotope fractionations that lie within the ‘biogenic domain’ (up to −40‰)” ([Brasier et al. 2006](brasier2006), §2).',
      sources: ['mcmahonCosmidis2022', 'brasier2006'],
    },
  },
  {
    id: 'mats',
    name: 'Mats and mounds',
    defined: {
      text: 'Layered mounds (stromatolites) and wrinkled mats like those microbes build: “Abiotic processes are also unlikely to mimic the conical form and regular spacing of some ancient stromatolites”; yet “it is generally accepted that gross morphology alone is an unreliable indicator of the biogenicity of sedimentary structures”, and sprayed paint “generates laminated deposits with remarkably stromatolite-like domes and columns” ([McMahon & Cosmidis 2022](mcmahonCosmidis2022), p. 4).',
      sources: ['mcmahonCosmidis2022'],
    },
  },
  {
    id: 'microfossils',
    name: 'Microfossils and their traces',
    defined: {
      text: 'Shapes like cells, and the tunnels cells are said to leave: the test is “evidence for a morphology unique to biology”, with “a well-constrained age and context” ([Brasier et al. 2006](brasier2006), §3), and “The previous view that the co-occurrence of biology-like morphology and carbonaceous chemistry in ancient, microfossil-like objects is a presumptive indicator of biogenicity is not enough” (Abstract). The Barberton pillow-lava tubes are claimed traces, borings, not cells; their card says so.',
      sources: ['brasier2006'],
    },
  },
  {
    id: 'biomarkers',
    name: 'Biomarkers',
    defined: {
      text: 'Molecules only living things make. In rocks this old “no currently known Archean strata lie within the appropriate thermal maturity window for syngenetic hydrocarbon biomarker preservation”, and the one claim, at 2.7 Ga, is withdrawn: “existing lipid biomarker evidence cannot be invoked to support the emergence of oxygenic photosynthesis and eukaryotes by ∼2.7 billion years ago” ([French et al. 2015](french2015), Abstract). Its row is empty but for that withdrawn claim, and the emptiness is the point.',
      sources: ['french2015'],
    },
  },
  {
    id: 'oxygen',
    name: 'Chemical signs of oxygen',
    defined: {
      text: 'Molybdenum, manganese or nitrogen read as signs of the oxygen that life made: “oxygen produced through oxygenic photosynthesis began to accumulate in shallow marine settings at least half a billion years before the accumulation of significant levels of atmospheric oxygen”, one paper reads ([Planavsky et al. 2014](planavsky2014), MS p. 2); but such readings “remain controversial because the geochemical cycles of these elements are not well understood”, and oxygen has sources other than life, which “opens the door for false-positive detections, particularly at trace concentrations” ([Fischer et al. 2016](fischer2016), pp. 657–658).',
      sources: ['planavsky2014', 'fischer2016'],
    },
  },
];

/** A kind's name, as the key names it. */
export function evidenceName(evidence: Evidence): string {
  return EVIDENCE.find((each) => each.id === evidence)?.name ?? evidence;
}

/** What kind of dispute a dashed outline marks, in a card's words. */
export const DISPUTE_KINDS: Readonly<Record<DisputeKind, string>> = {
  'non-biological': 'read as non-biological',
  younger: 'read as a younger mineralisation',
  age: 'its age argued',
};

/** What a hollow mark means, in a card's words: never "retracted". */
export const WITHDRAWN = 'Withdrawn by its own authors’ later work (not formally retracted)';
