/**
 * What First life's figure (#1765) draws as context, not as finds: Earth's dated events, the
 * impacts as argued (three readings), the molecular clocks' bars for LUCA and for cyanobacteria,
 * and the Great Oxidation's band. Only dated, cited events: none of the formation clock's
 * undated or invented times. The milestones already on the site are cited with their sources.
 *
 * Pure.
 */

import { PERIODS } from '../../deepTime/periods';
import type { Claim } from './finds';

/** An event at a moment. */
export interface ContextMark {
  readonly id: string;
  readonly label: string;
  readonly ma: number;
  readonly claim: Claim;
}

/** A span, Ma, oldest first, with the clock's best age inside it if it gives one. */
export interface ContextSpan {
  readonly id: string;
  readonly label: string;
  readonly fromMa: number;
  readonly toMa: number;
  readonly bestMa?: number;
  /** Drawn faint: a wider range around another bar's. */
  readonly faint?: true;
  readonly claim: Claim;
}

/** A boundary's age on the chart, Ma: where `name` begins. */
function base(name: string): number {
  const found = PERIODS.find((period) => period.name === name);
  if (found === undefined) throw new Error(`the chart has no ${name}`);
  return found.base;
}

/** The Hadean's end, the Archean's start: the Eoarchean's base. */
export const HADEAN_ENDS_MA = base('Eoarchean');

/** The Archean's end, the Proterozoic's start: the Siderian's base. */
export const ARCHEAN_ENDS_MA = base('Siderian');

/** Earth's dated events in the window. */
export const EARTH_MARKS: readonly ContextMark[] = [
  {
    id: 'oldest-zircon',
    label: 'Oldest zircon, already marked by water',
    ma: 4404,
    claim: {
      text: 'The oldest Jack Hills zircon, about 4,404 million years old, already carries signs of water, as the site’s milestone on the earliest water reads it ([Wilde et al. 2001](wilde2001)).',
      sources: ['wilde2001'],
    },
  },
  {
    id: 'water',
    label: 'Water at the surface by',
    ma: 4300,
    claim: {
      text: 'Water at the surface by about 4,300 million years ago, read from zircons’ oxygen, not from preserved sediments, as the same milestone gives it ([Mojzsis, Harrison & Pidgeon 2001](mojzsis2001)).',
      sources: ['mojzsis2001'],
    },
  },
  {
    id: 'hadean-ends',
    label: 'The Hadean ends',
    ma: HADEAN_ENDS_MA,
    claim: {
      text: `The Hadean ends and the Archean begins ${HADEAN_ENDS_MA.toLocaleString('en')} million years ago, on the chart ([ICS](ics)).`,
      sources: ['ics'],
    },
  },
  {
    id: 'archean-ends',
    label: 'The Archean ends',
    ma: ARCHEAN_ENDS_MA,
    claim: {
      text: `The Archean ends and the Proterozoic begins ${ARCHEAN_ENDS_MA.toLocaleString('en')} million years ago, on the chart ([ICS](ics)).`,
      sources: ['ics'],
    },
  },
];

/** The impacts as argued: three readings, top to bottom on their row. */
export const IMPACT_READINGS: readonly ContextSpan[] = [
  {
    id: 'hybrid',
    label: 'Real, but long: a hybrid bombardment',
    fromMa: 4200,
    toMa: 3500,
    claim: {
      text: '“The LHB is real. The strongest version of the Terminal Cataclysm hypothesis in which all of the lunar basins formed within a brief interval (≤200 Ma), however, can be excluded” ([Bottke & Norman 2017](bottkeNorman2017), p. 626): a hybrid, “an early one that ends by ∼4.4 Ga produced by leftover planetesimals and a second one initiated by late giant planet migration that starts near ∼4–4.2 Ga” (p. 640). Drawn at the span the site’s Late Heavy Bombardment milestone gives it, 4,200 to 3,500 million years ago.',
      sources: ['bottkeNorman2017'],
    },
  },
  {
    id: 'spike',
    label: 'A spike at about 3.9 Ga, the cataclysm',
    fromMa: 3900,
    toMa: 3900,
    claim: {
      text: 'The classic reading, a spike of impacts “at ~3.9 Ga”, rejected by the review that names it: “most evidence supports a prolonged lunar (and thus, terrestrial) bombardment from ~4.2 to 3.4 Ga and not a cataclysmic spike at ~3.9 Ga” ([Zellner 2017](zellner2017), p. 261), the spike “most likely due to contamination of Imbrium ejecta that spread to all Apollo landing sites” (Fig. 3 caption, p. 272).',
      sources: ['zellner2017'],
    },
  },
  {
    id: 'decline',
    label: 'A long decline, no spike',
    fromMa: 4200,
    toMa: 3400,
    claim: {
      text: 'A smooth decline, the spike an artefact of dating: “monotonically declining impact histories yield apparent age peaks that could be misinterpreted as LHB-type” ([Boehnke & Harrison 2016](boehnkeHarrison2016), Abstract), though “it does not preclude the existence of such events” (Discussion); “a prolonged lunar (and thus, terrestrial) bombardment from ~4.2 to 3.4 Ga” ([Zellner 2017](zellner2017), p. 261), the span drawn.',
      sources: ['boehnkeHarrison2016', 'zellner2017'],
    },
  },
];

/** LUCA, the last common ancestor of living cells, by the molecular clocks. */
export const LUCA_CLOCKS: readonly ContextSpan[] = [
  {
    id: 'moody-composite',
    label: 'The newer clock’s composite range',
    fromMa: 4520,
    toMa: 3940,
    faint: true,
    claim: {
      text: '“within our composite age estimate for LUCA ranging from 3.94 Ga to 4.52 Ga” ([Moody et al. 2024](moody2024), p. 1655).',
      sources: ['moody2024'],
    },
  },
  {
    id: 'moody',
    label: 'The newer clock, about 4,200 million years ago',
    fromMa: 4330,
    toMa: 4090,
    bestMa: 4200,
    claim: {
      text: '“we infer that LUCA lived ~4.2 Ga (4.09–4.33 Ga) through divergence time analysis of pre-LUCA gene duplicates, calibrated using microbial fossils and isotope records under a new cross-bracing implementation” ([Moody et al. 2024](moody2024), p. 1654).',
      sources: ['moody2024'],
    },
  },
  {
    id: 'betts',
    label: 'The earlier clock, against the Moon’s birth',
    fromMa: 4519,
    toMa: 4477,
    claim: {
      text: '“The joint 95% credibility intervals reject a post late heavy bombardment (~3900 Ma) emergence of LUCA (4519-4477 Ma)” ([Betts et al. 2018](betts2018), MS p. 4), from the same group’s earlier data; the axis begins at 4,500, so its bar runs off the edge.',
      sources: ['betts2018'],
    },
  },
];

/** Cyanobacteria, the makers of oxygen, by a molecular clock: context, not finds. */
export const CYANOBACTERIA_CLOCKS: readonly ContextSpan[] = [
  {
    id: 'total-group',
    label: 'Total-group cyanobacteria',
    fromMa: 3496,
    toMa: 3278,
    bestMa: 3387,
    claim: {
      text: 'Total-group Cyanobacteria at “3387 Ma (95% CI 3496–3278 Ma)” ([Fournier et al. 2021](fournier2021), p. 4).',
      sources: ['fournier2021'],
    },
  },
  {
    id: 'crown',
    label: 'Crown cyanobacteria',
    fromMa: 2958,
    toMa: 2774,
    bestMa: 2900,
    claim: {
      text: 'Crown Cyanobacteria, with gene transfers as constraints, at a mean “shifted 87 Ma younger to 2900 Ma (95% CI: 2958–2774 Ma)” ([Fournier et al. 2021](fournier2021), p. 4); “oxygenic photosynthesis predating the GOE by at least 360 Ma” (p. 6). A later view sets the oldest certain sign of them at “the rise of oxygen at ∼2.35 Ga” ([Fischer et al. 2016](fischer2016), p. 659), past the axis’s end.',
      sources: ['fournier2021', 'fischer2016'],
    },
  },
];

/** The Great Oxidation as a band, from its earliest cited onset to permanent oxygen. */
export const GREAT_OXIDATION = {
  fromMa: 2501.5,
  toMa: 2220,
  claim: {
    text: 'A band from the earliest cited onset, the sulfur signal’s change “between 2,501.5 ± 1.7 Ma and 2,434 ± 6.6 Ma” ([Warke et al. 2020](warke2020), p. 1), to “permanent atmospheric oxygenation finally arriving with the Lomagundi carbon isotope excursion at ~2.22 Ga” ([Poulton et al. 2021](poulton2021), MS p. 3), past the axis’s end; by another dating, the onset “occurred between ca. 2,460 and 2,426 Ma” ([Gumsley et al. 2017](gumsley2017), Abstract).',
    sources: ['warke2020', 'poulton2021', 'gumsley2017'],
  } satisfies Claim,
} as const;
