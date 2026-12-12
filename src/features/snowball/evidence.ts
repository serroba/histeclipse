/**
 * Hard snowball or not: the evidence each way (#1550), side by side on each glaciation's card, as
 * the site does for other argued facts. How many studies read the rocks each way is counted from
 * the claims themselves; the ice the reader has chosen to draw says whose view it is and what is
 * said against it. And how life came through.
 *
 * Pure.
 */

import type { SnowballModel } from '../../deepTime/sketch';
import type { Claim } from './glaciations';

/** For ice over the whole sea, each with its studies. */
export const FOR_ICE: readonly Claim[] = [
  {
    text: 'Glacial deposits in more than 90 formations on 22 ancient continents, some laid by glaciers grounded below sea level near the equator ([Hoffman et al. 2017](hoffman2017)).',
    sources: ['hoffman2017'],
  },
  {
    text: 'Of those whose latitude can be read, not one convincingly lay poleward of 60°, though in 2000 the data allowed a steeply tilted Earth too ([Evans](evans2000)).',
    sources: ['evans2000'],
  },
  {
    text: 'Iron formations, laid down in seas without oxygen, come back after 1.1 billion years, only with the ice ([Hoffman & Schrag](hoffmanSchrag2002)).',
    sources: ['hoffmanSchrag2002'],
  },
  {
    text: 'The ice ended at the same time on every continent dated ([Rooney et al.](rooney2015); [Condon et al.](condon2005); [Zhou et al.](zhou2019)).',
    sources: ['rooney2015', 'condon2005', 'zhou2019'],
  },
];

/** For open water somewhere, or ice less than total. */
export const AGAINST_ICE: readonly Claim[] = [
  {
    text: 'Glaciers kept moving and carrying sediment out to sea, so some sea must have stayed open ([Allen & Etienne](allenEtienne2008)).',
    sources: ['allenEtienne2008'],
  },
  {
    text: 'Muds in Oman record warm, wet spells between the cold ones, which need much open sea ([Rieu et al.](rieu2007)).',
    sources: ['rieu2007'],
  },
  {
    text: 'Ash beds show open water at times 4 million years before the Marinoan ended ([Prave et al.](prave2016)); the ash could have fallen on the ice, [Hoffman et al.](hoffman2017) answer.',
    sources: ['prave2016', 'hoffman2017'],
  },
  {
    text: 'Stones dropped from floating ice lie inside a Sturtian cap carbonate, so some ice lingered as it formed ([Le Heron et al.](leHeron2021)).',
    sources: ['leHeron2021'],
  },
];

/** A reading that takes both. */
const BETWEEN: Claim = {
  text: 'Glaciers can advance and retreat late in a snowball, as CO₂ rises and the ice answers to the orbit’s cycles ([Benn et al.](benn2015)): moving ice need not mean open sea. How much of the ocean was iced over is still argued.',
  sources: ['benn2015'],
};

/** How life came through. */
const LIFE: Claim = {
  text: 'Algae and other single and many-celled life came through, and may have evolved ([Hoffman et al. 2017](hoffman2017)). Where is argued, all hypotheses: dry valleys, meltwater pans on the ice ([Hoffman 2016](hoffman2016)), hot springs on the seafloor.',
  sources: ['hoffman2017', 'hoffman2016'],
};

/** The ice the reader has chosen to draw: whose it is, and what is said against it. */
const DRAWN: Readonly<Record<SnowballModel, Claim>> = {
  hard: {
    text: 'A hard snowball, the sea frozen over: what [Hoffman et al.](hoffman2017) favour, moving ice and surviving life explained on the ice itself.',
    sources: ['hoffman2017'],
  },
  jormungand: {
    text: 'Jormungand, a thin band of open sea near the equator ([Abbot et al.](abbot2011)): it could explain both how hard the ice was to end and how life got through; more study is needed, they say.',
    sources: ['abbot2011'],
  },
  slush: {
    text: 'A slushball, the tropics open ([Hyde et al.](hyde2000)), a refuge for life. Open belts lie close to freezing over, and must not for millions of years: “a tall order”, [Hoffman et al.](hoffman2017) say.',
    sources: ['hyde2000', 'hoffman2017'],
  },
};

/** How many studies `claims` cite. */
export function studies(claims: readonly Claim[]): number {
  return new Set(claims.flatMap((claim) => claim.sources)).size;
}

/** The card's rows on the evidence each way, with the ice `model` drawn now. */
export function evidenceFacts(model: SnowballModel): (readonly [string, string])[] {
  const against = AGAINST_ICE.flatMap((claim) => claim.sources).filter(
    (id) => !FOR_ICE.some((each) => each.sources.includes(id)),
  );
  return [
    [
      'Frozen over?',
      `Argued: ${String(studies(FOR_ICE))} studies read the rocks as ice over the whole sea, ${String(new Set(against).size)} as open water somewhere, and one takes both.`,
    ],
    ['For', FOR_ICE.map((claim) => claim.text).join(' ')],
    ['Against', AGAINST_ICE.map((claim) => claim.text).join(' ')],
    ['Both', BETWEEN.text],
    ['Drawn', DRAWN[model].text],
    ['Life', LIFE.text],
  ];
}

/** Every claim the rows rest on, for the card's links. */
export function evidenceClaims(model: SnowballModel): Claim[] {
  return [...FOR_ICE, ...AGAINST_ICE, BETWEEN, DRAWN[model], LIFE];
}
