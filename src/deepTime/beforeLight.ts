/**
 * Before the oldest light (#1954): the stages no light reaches us from, each modelled. Their
 * temperatures are the sources' own; their times follow from those temperatures in the standard
 * model of the expansion, t·T² = 2.4 N(T)^−½ seconds with T in MeV (PDG Big-Bang Cosmology,
 * eq. 22.44). Pure.
 */

import { blackbodyColour } from './cosmicTime';

export const EARLY_STAGE_IDS = [
  'inflation',
  'electroweak',
  'hadrons',
  'neutrinos',
  'annihilation',
  'nuclei',
  'equality',
] as const;
export type EarlyStageId = (typeof EARLY_STAGE_IDS)[number];

export interface EarlyStage {
  readonly id: EarlyStageId;
  /** Its name on the clock. */
  readonly label: string;
  /** When, in words, as the clock's header shows it. */
  readonly when: string;
  /** The temperature, kelvin, or null where the model gives none. */
  readonly kelvin: number | null;
  /** What happened, with its sources as citations. */
  readonly about: string;
}

/** One MeV as a temperature, kelvin. */
const KELVIN_PER_MEV = 1.1605e10;

/** What all the stages share: they are modelled, and how. */
export const MODELLED_NOTE =
  'Modelled, not seen: no light older than about 372,000 years reaches us ([Groom & Scott](pdgAstroConstants)). The stages before come from physics tested in laboratories and colliders, and from the elements and the oldest light they left (inflation only through the ripples it left in that light); each time follows from its temperature in the standard model of the expansion ([Olive & Peacock](pdgBigBang)).';

export const EARLY_STAGES: readonly EarlyStage[] = [
  {
    id: 'inflation',
    label: 'Inflation',
    when: 'Before the hot Big Bang, or its first instant',
    kelvin: null,
    about:
      'The leading idea: space grows exponentially, doubling in size dozens of times in a tiny fraction of a second, smoothing it and seeding the ripples later seen in the oldest light. When it ends, and how hot the universe then becomes, depends on the model ([Ellis & Wands](pdgInflation)): [Planck](planck2018Inflation) bounds its energy below 1.6 × 10¹⁶ GeV, and the elements made later need it hotter than about 2 × 10¹⁰ kelvin ([Hasegawa and others 2019](hasegawa2019Reheating)). No time in seconds is given, so none is shown.',
  },
  {
    id: 'electroweak',
    label: 'Forces part',
    when: 'About 10 trillionths of a second',
    kelvin: 159.5e3 * KELVIN_PER_MEV,
    about:
      'At about 160 GeV, some 1.9 × 10¹⁵ kelvin, the Higgs field settles: the W and Z particles gain mass and the weak force becomes short-ranged, distinct from electromagnetism. Calculations on a lattice find a smooth cross-over, not a sudden change, at 159.5 ± 1.5 GeV ([D’Onofrio & Rummukainen 2016](donofrio2016Crossover)).',
  },
  {
    id: 'hadrons',
    label: 'Protons and neutrons',
    when: 'About 10 to 20 millionths of a second',
    kelvin: 156.5 * KELVIN_PER_MEV,
    about:
      'At 156.5 ± 1.5 MeV, about 1.8 × 10¹² kelvin, quarks and gluons bind into protons, neutrons and other hadrons, again in a smooth cross-over ([HotQCD 2019](bazavov2019Qcd)). Colliders recreate this plasma for an instant.',
  },
  {
    id: 'neutrinos',
    label: 'Neutrinos go free',
    when: 'Under a second',
    kelvin: 2 * KELVIN_PER_MEV,
    about:
      'Around 2 MeV, some 2 × 10¹⁰ kelvin, neutrinos stop meeting the rest of the plasma and stream free ([Lesgourgues & Verde](pdgNeutrinos)). They still fill space, at about 1.9 kelvin, unseen.',
  },
  {
    id: 'annihilation',
    label: 'Electrons and positrons',
    when: 'A few seconds',
    kelvin: 0.511 * KELVIN_PER_MEV,
    about:
      'Below about 6 × 10⁹ kelvin, the electron’s mass of 0.511 MeV, electrons and positrons annihilate. Their energy heats the light but not the free neutrinos, which stay cooler by a factor of (4/11)^⅓ ([Olive & Peacock](pdgBigBang)).',
  },
  {
    id: 'nuclei',
    label: 'First nuclei',
    when: 'About 3 minutes',
    kelvin: 0.1 * KELVIN_PER_MEV,
    about:
      'At about 10⁹ kelvin (0.1 MeV) deuterium survives the light, and from about three minutes on, over the next twenty or so, the first nuclei form: by mass about a quarter helium, 0.245 ± 0.003 as measured, and 25.5 deuterium nuclei per million of hydrogen ([Fields, Molaro & Sarkar](pdgBbn)). These measured amounts are how the model is tested.',
  },
  {
    id: 'equality',
    label: 'Matter takes over',
    when: 'About 51,000 years',
    kelvin: 2.7255 * 3403,
    about:
      'At about 51,000 years, redshift 3402, matter’s density overtakes that of radiation, light and neutrinos together, ([Groom & Scott](pdgAstroConstants), from [Planck](planck2018Cosmology)) and dark matter’s clumps can begin to grow. At about 9,300 kelvin the plasma still glows blue-white and lets no light through.',
  },
];

export function earlyStage(id: EarlyStageId): EarlyStage | undefined {
  return EARLY_STAGES.find((stage) => stage.id === id);
}

/** The colour, 0 to 1, and opacity the view is filled with at a stage: a blackbody's, or near
 * black where the model gives no temperature. */
export function earlyGlow(id: EarlyStageId): {
  colour: [number, number, number];
  alpha: number;
} {
  const kelvin = earlyStage(id)?.kelvin ?? null;
  if (kelvin === null) return { colour: [0.05, 0.04, 0.1], alpha: 0.9 };
  // A blackbody's colour hardly changes above 40,000 kelvin, where the fit stops holding.
  return { colour: blackbodyColour(Math.min(kelvin, 40_000)), alpha: 0.88 };
}
