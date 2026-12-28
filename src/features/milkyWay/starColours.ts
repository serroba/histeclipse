/**
 * What the Galaxy's colours say, chosen in the Stars topic (#2339): its starlight, as at rest, or
 * how we know it. Then the stars measured one by one keep their colour and the model turns grey
 * (`knownGrey.ts`), and the topic's key is two lines, in the words the close-ups grade their
 * parts by (`closeUp/contract.ts`, #2034). The mark in the picture, "Measured star by star"
 * (`measuredMark.ts`), says the same of the part in colour.
 *
 * The key for each choice is here, for the chart that is to take its place (#2341).
 */

import { GRADE_LABELS } from '../../closeUp/contract';
import { COLOUR_BYS, type ColourBy } from '../../state/slices/galaxy';
import { element } from '../../ui/dom';
import type { DrawerTopic } from './drawerTopics';
import { starChart, type StarsCharted } from './starChart';
import { GAIA_REACH, MEASURED_REACH } from './measuredPart';
import './starColours.css';

/** What a pick of a choice starts with, before the choice (`galaxy:colour-known`). */
export const COLOUR_PICK = 'colour-';

/** Each choice as its button reads. */
const LABELS: Readonly<Record<ColourBy, string>> = {
  light: 'True colours',
  known: 'How we know it',
};

/** Light-years to the hundred, as they are said. */
const said = (lightYears: number): string =>
  (Math.round(lightYears / 100) * 100).toLocaleString('en');

/** The key while colour says how we know it: what is in colour, and what is in grey. */
export const KNOWN_KEY: DrawerTopic['key'] = [
  { kind: 'seen', text: `${GRADE_LABELS.seen}: stars measured one by one` },
  { kind: 'modelled', text: `${GRADE_LABELS.modelled}: placed by measured shapes` },
];

/** And what the pattern means then. The model's numbers are `astro/galaxyModel.ts`'s. */
export const KNOWN_SAID = `In colour, the stars measured one by one: 49,454 within ${said(MEASURED_REACH)} light-years of the Sun, and a sample of the brightest to ${said(GAIA_REACH)}. In grey, the model: about 130,000 points placed where the discs, the bulge, the bar and the arms are measured to be, most of them standing for about 590,000 Suns each.`;

/** The Stars topic as it is told by this choice; any other topic as it is. */
export function toldBy(topic: DrawerTopic, by: ColourBy): DrawerTopic {
  return topic.id === 'stars' && by === 'known'
    ? { ...topic, key: KNOWN_KEY, said: KNOWN_SAID }
    : topic;
}

/** What the Stars topic is told by: the choice, and its chart's stars and the kind lit. */
export interface StarsTold {
  readonly colourBy?: ColourBy;
  readonly stars?: Omit<StarsCharted, 'lit'>;
  readonly lit?: StarsCharted['lit'];
}

/** What a pick of a choice (`colour-known`) does to the view: nothing, if it names none. */
export function colouredBy(
  id: string,
): <State extends { readonly colourBy: ColourBy }>(state: State) => State {
  const colourBy = COLOUR_BYS.find((by) => by === id.slice(COLOUR_PICK.length));
  return (state) => (colourBy === undefined ? state : { ...state, colourBy });
}

/**
 * The switch, in the Stars topic alone: two buttons, each a pick, the one in force pressed.
 * `tell` shows it for a topic and returns the topic as it is told by the choice. Under it, with
 * true colours, is the `chart` of the measured stars: while colour says how we know it the chart
 * is away, so that a colour says one thing at a time.
 */
export function colourSwitch(): {
  readonly root: HTMLElement;
  readonly chart: HTMLElement;
  readonly tell: (topic: DrawerTopic, told?: StarsTold) => DrawerTopic;
} {
  const chart = starChart();
  const buttons = COLOUR_BYS.map((by) =>
    element(
      'button',
      { type: 'button', 'data-pick': `galaxy:${COLOUR_PICK}${by}`, 'aria-pressed': 'false' },
      LABELS[by],
    ),
  );
  const root = element(
    'div',
    { class: 'star-colours', role: 'group', 'aria-label': 'What the colours say', hidden: '' },
    ...buttons,
  );
  return {
    root,
    chart: chart.root,
    tell(topic, { colourBy: by = 'light', stars, lit = null } = {}) {
      root.hidden = topic.id !== 'stars';
      chart.show(root.hidden || by === 'known' || stars === undefined ? null : { ...stars, lit });
      buttons.forEach((button, index) => {
        button.setAttribute('aria-pressed', String(COLOUR_BYS[index] === by));
      });
      return toldBy(topic, by);
    },
  };
}
