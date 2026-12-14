/**
 * The reef crises (#1770): the five significant post-Cambrian metazoan reef crises Kiessling &
 * Simpson name, each a band across the figure's rows. Each band spans the stages they name for it,
 * with its edges from the site's own chart (`deepTime/chart.ts`), not the 2004 timescale their
 * ages follow: the Famennian for the Late Devonian ("Famennian stage, after the boundary"); the
 * Induan and Olenekian for the end-Permian; the Hettangian for the Triassic–Jurassic; the Toarcian;
 * and the Ypresian for the Paleocene–Eocene ("early Eocene, Ypresian stage"). Three link to the
 * extinctions layer's events, by their ids there; the Toarcian and the Paleocene–Eocene are reef
 * crises with no great extinction, so link to none. The end-Ordovician and end-Cretaceous
 * extinctions caused no reef crisis: they are notes, not bands.
 *
 * Pure.
 */

import { CHART } from '../../deepTime/chart';
import type { Claim } from './finds';

export interface Crisis {
  readonly id: 'late-devonian' | 'end-permian' | 'end-triassic' | 'toarcian' | 'paleocene-eocene';
  readonly name: string;
  /** A label of a few words, drawn above its band on the figure. */
  readonly short: string;
  /** The band's edges, Ma: the base of its oldest stage, the top of its youngest. */
  readonly fromMa: number;
  readonly toMa: number;
  /** The extinctions layer's event, where the site tells it. */
  readonly extinction?: { readonly id: string; readonly ma: number; readonly title: string };
  readonly claim: Claim;
}

/** The span of the chart's stages from `oldest` to `youngest`, Ma. */
export function stageSpan(
  oldest: string,
  youngest: string = oldest,
): { fromMa: number; toMa: number } {
  const stage = (name: string) => {
    const unit = CHART.units.find((each) => each.rank === 'Age' && each.name === name);
    if (unit === undefined) throw new Error(`No stage ${name} on the chart`);
    return unit;
  };
  return { fromMa: stage(oldest).base, toMa: stage(youngest).top };
}

/** What every band's ages are, as said once: the paper's are of an older timescale. */
const AGES =
  '[Kiessling & Simpson](kiesslingSimpson2011)’s ages are boundary ages of the 2004 timescale, by our reading, not theirs; the band here spans the stage they name, on the site’s chart.';

export const CRISES: readonly Crisis[] = [
  {
    id: 'late-devonian',
    name: 'Late Devonian',
    short: 'Late Devonian',
    ...stageSpan('Famennian'),
    // As the extinctions layer has it (`extinctions/events.ts`).
    extinction: {
      id: 'late-devonian-extinction',
      ma: 372.2,
      title: 'Late Devonian extinction',
    },
    claim: {
      text: `The first of the crises: “(1) Late Devonian, Famennian stage, after the boundary of the Frasnian and Famennian stages (374.5 Ma)” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 60), “Mostly metazoan (especially corals and sponges)” (Table 2, p. 64); “These huge reef systems collapsed during the Late Devonian Mass Extinction (ca. 372 Ma)”, another study dates it ([Bridge et al. 2022](bridge2022), p. 2; its [Author Correction](bridge2022Correction) changes only its supplementary tables). “Almost no coral–stromatoporoid reefs are known for the following 15 million years” ([Joachimski et al. 2009](joachimski2009), p. 606), and the reef ecosystems “never fully recovered” ([Bond & Grasby 2017](bondGrasby2017), p. 8). ${AGES}`,
      sources: [
        'kiesslingSimpson2011',
        'bridge2022',
        'bridge2022Correction',
        'joachimski2009',
        'bondGrasby2017',
      ],
    },
  },
  {
    id: 'end-permian',
    name: 'End-Permian',
    short: 'end-Permian',
    ...stageSpan('Induan', 'Olenekian'),
    extinction: {
      id: 'end-permian-extinction',
      ma: 251.9,
      title: 'End-Permian mass extinction',
    },
    claim: {
      text: `“(2) Early Triassic, Induan and Olenekian stages, after the Permian–Triassic boundary (251 Ma)” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 60), “Massive for all reef types” (Table 2, p. 64). “In the aftermath, biodiverse metazoan-algal reefs were absent for 8–10 m.y.”, a figure [Kelley et al. (2023)](kelley2023) take from [Martindale et al. 2019](doi:10.1016/j.palaeo.2017.08.014) (p. 1011); “It is widely considered that the final stage of the recovery of ecosystem complexity took place on the continental shelf by the mid-late Anisian, some 8–10 million years after the PTME with the recovery of metazoan reef systems” ([Nicholls et al. 2026](nicholls2026), p. 3). How fast they came back, and whether the gap is real, is argued; see the notes. ${AGES}`,
      sources: ['kiesslingSimpson2011', 'kelley2023', 'nicholls2026'],
    },
  },
  {
    id: 'end-triassic',
    name: 'Triassic–Jurassic',
    short: 'T–J',
    ...stageSpan('Hettangian'),
    extinction: {
      id: 'end-triassic-extinction',
      ma: 201.5,
      title: 'End-Triassic mass extinction',
    },
    claim: {
      text: `“(3) earliest Jurassic, Hettangian stage, after the Triassic–Jurassic boundary (199.6 Ma)” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 60), “Massive for all reef types” (Table 2, p. 64). “The end-Triassic extinction was catastrophic for reef communities and was the most severe crisis ever for scleractinian corals” ([Bond & Grasby 2017](bondGrasby2017), p. 11). ${AGES}`,
      sources: ['kiesslingSimpson2011', 'bondGrasby2017'],
    },
  },
  {
    id: 'toarcian',
    name: 'Toarcian',
    short: 'Toarcian',
    ...stageSpan('Toarcian'),
    claim: {
      text: `A reef crisis with no great extinction: “(4) Early Jurassic, Toarcian stage, at the boundary of the Pliensbachian and Toarcian stages (183 Ma)” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 60), a “Coral reef crisis” (Table 2, p. 64): “The Early Jurassic reef crisis hit reefs in the midst of recovery from the end-Triassic mass extinction” (p. 62). ${AGES}`,
      sources: ['kiesslingSimpson2011'],
    },
  },
  {
    id: 'paleocene-eocene',
    name: 'Paleocene–Eocene',
    short: 'P–E',
    ...stageSpan('Ypresian'),
    claim: {
      text: `A reef crisis with no great extinction: “(5) early Eocene, Ypresian stage, after the Paleocene–Eocene boundary (55.8 Ma)”; “The importance of the early Eocene crisis has not been recognized before, because a previous analysis at the Phanerozoic scale considered total reef volume rather than only metazoan volume” ([Kiessling & Simpson 2011](kiesslingSimpson2011), p. 60). A “Coral reef crisis”, with “Background extinction, except for benthic foraminifers” (Table 2, p. 64); “The loss of coral reef volume across the Paleocene–Eocene boundary was compensated by larger foraminifers building reefs in the early Eocene” (p. 60). ${AGES}`,
      sources: ['kiesslingSimpson2011'],
    },
  },
];

/** The two great extinctions that left reef-building standing: notes, not bands. */
export const NO_CRISIS: readonly {
  readonly id: 'end-ordovician' | 'end-cretaceous';
  readonly name: string;
  readonly claim: Claim;
}[] = [
  {
    id: 'end-ordovician',
    name: 'End-Ordovician',
    claim: {
      text: 'Not a reef crisis: its reef crisis is “Not evident” ([Kiessling & Simpson 2011](kiesslingSimpson2011), Table 2, p. 64), and “relatively well-developed reefs in the latest Ordovician … suggest that OA was not involved in the extinctions” (p. 63).',
      sources: ['kiesslingSimpson2011'],
    },
  },
  {
    id: 'end-cretaceous',
    name: 'End-Cretaceous',
    claim: {
      text: 'Not a reef crisis: its reef crisis is “Not evident” ([Kiessling & Simpson 2011](kiesslingSimpson2011), Table 2, p. 64); “There was no notable reef crisis (Fig. 2), extinction of corals was modest” (p. 63). Yet “the exceptionally diverse, reef-building rudist bivalves” were among those “wiped out” ([Bond & Grasby 2017](bondGrasby2017), p. 14).',
      sources: ['kiesslingSimpson2011', 'bondGrasby2017'],
    },
  },
];

/**
 * Where the two extinctions that caused no reef crisis fall, as the extinctions layer has them
 * (`extinctions/events.ts`: end-ordovician-extinction, k-pg-extinction).
 */
export const NO_CRISIS_MA: readonly { readonly name: string; readonly ma: number }[] = [
  { name: 'End-Ordovician', ma: 444 },
  { name: 'End-Cretaceous', ma: 66 },
];
