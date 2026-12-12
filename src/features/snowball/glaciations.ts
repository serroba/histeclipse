/**
 * The snowball glaciations (#1547): when each was, how it began and ended, and what is argued,
 * each claim with its sources. Ages follow Hoffman et al.'s (2017) review, as the Snowball Earth
 * milestone does; where a study since has narrowed one, it says so.
 *
 * Pure.
 */

import { MILESTONES } from '../../deepTime/milestones';
import { SOURCES, type SourceId } from '../../sources/registry';

/** A claim, and whose studies make it. */
export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

export type GlaciationId = 'sturtian' | 'marinoan';

export interface Glaciation {
  readonly id: GlaciationId;
  readonly title: string;
  /** Its estimate's label on the Snowball Earth milestone. */
  readonly estimate: string;
  /** When it began and ended, Ma: play eases near each (#1547). */
  readonly began: number;
  readonly ended: number;
  readonly start: Claim;
  readonly lasted: Claim;
  readonly end: Claim;
  readonly after: Claim;
}

export const GLACIATIONS: readonly Glaciation[] = [
  {
    id: 'sturtian',
    title: 'Sturtian glaciation',
    estimate: 'Sturtian glaciation',
    began: 717.5,
    ended: 658.5,
    start: {
      text: 'It began about 717 million years ago, at the same time on several continents, as the Franklin province erupted near the equator. How that set it off is argued: fresh basalt weathering fast and drawing down CO₂ ([Cox et al.](cox2016)); sulfur haze from the eruptions reflecting sunlight ([Macdonald & Wordsworth](macdonaldWordsworth2017)); little CO₂ from the mid-ocean ridges as well ([Dutkiewicz et al.](dutkiewicz2024), who call the trigger still obscure). Past a point the ice runs away: whiter, Earth reflects more sunlight and cools further.',
      sources: [
        'macdonald2010',
        'hoffman2017',
        'cox2016',
        'macdonaldWordsworth2017',
        'dutkiewicz2024',
        'budyko1969',
      ],
    },
    lasted: {
      text: 'Some 57 to 59 million years, “nearly as long as the entire Cenozoic era” ([Hoffman et al.](hoffman2017)): long and synchronous on three continents ([Rooney et al.](rooney2015)).',
      sources: ['hoffman2017', 'rooney2015'],
    },
    end: {
      text: 'About 659 million years ago, at once on different continents. With weathering all but stopped under the ice, volcanic CO₂ had built up for millions of years until it melted. Carbonate was laid down over the glacial deposits as it did.',
      sources: ['hoffman2017', 'zhou2019', 'rooney2015'],
    },
    after: {
      text: 'Between it and the Marinoan, 659 to 645 million years ago, algae rose to dominate the seas, perhaps fed by nutrients the melt washed in ([Brocks et al.](brocks2017)).',
      sources: ['brocks2017'],
    },
  },
  {
    id: 'marinoan',
    title: 'Marinoan glaciation',
    estimate: 'Marinoan glaciation',
    began: 649.9,
    ended: 634.7,
    start: {
      text: 'Its start is loosely dated: after 651.69 million years ago in Death Valley ([Nelson et al.](nelson2020)), before an ash bed of 639.29 inside its deposits in Namibia ([Prave et al.](prave2016)). What set it off has no answer the studies agree on.',
      sources: ['nelson2020', 'prave2016', 'hoffman2017'],
    },
    lasted: {
      text: 'At least 4 million years, by the ash beds in its deposits ([Prave et al.](prave2016)); 3 to 15 million in [Hoffman et al.](hoffman2017)’s reading of the dates.',
      sources: ['prave2016', 'hoffman2017'],
    },
    end: {
      text: 'About 635 million years ago, at the same time in China and Namibia ([Condon et al.](condon2005); [Zhou et al.](zhou2019)), leaving carbonate laid down in warm water over the glacial deposits worldwide.',
      sources: ['condon2005', 'zhou2019', 'hoffman1998'],
    },
    after: {
      text: 'Within a few million years the oceans gained oxygen ([Sahoo et al.](sahoo2012)); the Ediacaran’s large life followed.',
      sources: ['sahoo2012'],
    },
  },
];

/** What every card says of the snowballs themselves: how frozen they were is argued. */
export const HOW_FROZEN: Claim = {
  text: 'How frozen is argued: a hard snowball, the ocean iced over ([Hoffman et al.](hoffman2017)), or open water near the equator, a slushball ([Hyde et al.](hyde2000)) or a thin band ([Abbot et al.](abbot2011)). Glaciers that kept moving need open water somewhere ([Allen & Etienne](allenEtienne2008)); [Hoffman et al.](hoffman2017) answer that open belts are hard to keep stable for millions of years. The globe sketches each: pick whose under “Snowball ice”.',
  sources: ['hoffman2017', 'hyde2000', 'abbot2011', 'allenEtienne2008'],
};

/** What each place shows. */
export const SITE_NOTES: Readonly<Record<string, Claim>> = {
  franklin: {
    text: 'Flood basalts and sills over perhaps more than 3 million km², erupting near the equator as the Sturtian began: 716.33 ± 0.54 million years ago.',
    sources: ['macdonald2010', 'hoffman2017'],
  },
  'mackenzie-mountains': {
    text: 'Shales dated by rhenium–osmium below and above the Sturtian’s deposits and above the Marinoan’s: two long glaciations, beginning and ending together on several continents.',
    sources: ['rooney2014', 'rooney2015'],
  },
  otavi: {
    text: 'The deposits of both glaciations, each capped by carbonate laid down in warm water, carbon isotopes swinging round them ([Hoffman et al. 1998](hoffman1998)). An ash bed inside the Marinoan’s, 639.29 ± 0.26 million years old, shows it lasted at least 4 million years ([Prave et al.](prave2016)).',
    sources: ['hoffman1998', 'prave2016'],
  },
  'three-gorges': {
    text: 'Ash in the carbonate over the Marinoan’s deposits dates its end, about 635 million years ago, as in Namibia ([Condon et al.](condon2005)); 634.57 ± 0.88 at the top of the glacial deposits ([Zhou et al.](zhou2019)).',
    sources: ['condon2005', 'zhou2019'],
  },
  elatina: {
    text: 'Marinoan glacial deposits. Reviewing such deposits’ magnetism worldwide, Evans found low latitudes more common than chance would give, and not one convincingly poleward of 60°.',
    sources: ['evans2000'],
  },
};

/** The glaciation with `id`. */
export function glaciationOf(id: GlaciationId): Glaciation {
  const found = GLACIATIONS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no glaciation ${id}`);
  return found;
}

/** Its dated estimate, as the Snowball Earth milestone gives it. */
export function estimateOf(glaciation: Glaciation): string {
  const milestone = MILESTONES.find((each) => each.id === 'snowball-earth');
  const estimate = milestone?.estimates.find((each) => each.label === glaciation.estimate);
  return estimate === undefined
    ? `About ${String(glaciation.began)} to ${String(glaciation.ended)} million years ago`
    : `${String(estimate.max)}–${String(estimate.min)} million years ago (${estimate.source})`;
}

/** The sources claims rest on, as links. */
export function claimLinks(claims: readonly Claim[]): { label: string; href: string }[] {
  const ids = [...new Set(claims.flatMap((claim) => claim.sources))];
  return ids.map((id) => ({ label: SOURCES[id].name, href: SOURCES[id].url }));
}
