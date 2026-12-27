/**
 * Heat and work (#2060): the hours of heavy work heat takes at the place, today and in a warmer
 * world, how many of them an earlier start wins back, and what they are worth.
 */

import type { GeoPoint } from '../../core/geo';
import type { HeatWork, HoursHere } from '../../data/heatWork';
import type { WarmingLevel } from '../../data/warmingTypes';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { HeatWorkFile } from './heatWorkGlobe';
import {
  dayText,
  hoursText,
  levelName,
  mapFor,
  moneyText,
  rgb,
  shownText,
  TICKS,
  wonText,
} from './heatWorkModel';
import './heatWork.css';

export interface HeatWorkView {
  readonly file: HeatWorkFile;
  readonly year: number;
  /** The highest level the path has passed by the year. */
  readonly passed: WarmingLevel | null;
  readonly point: GeoPoint;
  readonly picked: boolean;
}

/** The hours' colours with their ends, as the globe paints them: the row's, and the bar's key. */
export function hoursScale(): HTMLElement {
  const ramp = element('div', { class: 'heat-ramp', 'aria-hidden': 'true' });
  ramp.style.background = `linear-gradient(90deg, ${[0, 0.25, 0.5, 0.75, 1].map(rgb).join(', ')})`;
  const most = TICKS.at(-1) ?? 1;
  const ticks = TICKS.map((hours) => {
    const tick = element('span', {}, hours.toLocaleString('en'));
    tick.style.left = `${(100 * Math.sqrt(hours / most)).toFixed(1)}%`;
    return tick;
  });
  return element('div', { class: 'heat-scale' }, ramp, element('div', {}, ...ticks));
}

/** An hour a day fills the bars, or the place's most if that is more: few hours look few. */
const LEAST_FULL = 365;

function bar(here: HoursHere, warmer: number, full: number, shown: boolean): HTMLElement {
  const part = (hours: number) => `${((100 * hours) / full).toFixed(1)}%`;
  const lost = element('span', { class: 'heat-lost' });
  lost.style.width = part(here.lost - here.won);
  const won = element('span', { class: 'heat-won' });
  won.style.width = part(here.won);
  const row = element(
    'li',
    {},
    element('span', {}, levelName(warmer)),
    element('span', { class: 'heat-track', 'aria-hidden': 'true' }, lost, won),
    element('strong', {}, hoursText(here.lost)),
    element('small', {}, dayText(here.lost)),
  );
  row.classList.toggle('is-shown', shown);
  row.classList.toggle('is-projected', warmer > 0);
  return row;
}

function place() {
  const heading = element('h3');
  const bars = element('ul', { class: 'heat-bars' });
  const status = element('p', { class: 'climate-fine', role: 'status' });
  const key = element(
    'p',
    { class: 'climate-fine heat-key' },
    element('span', { class: 'heat-lost', 'aria-hidden': 'true' }),
    'still lost ',
    element('span', { class: 'heat-won', 'aria-hidden': 'true' }),
    'won back by starting earlier',
  );
  const won = element('p');
  return {
    nodes: [heading, bars, key, status],
    won,
    update({ file, passed, point, picked }: HeatWorkView) {
      heading.textContent = `Hours lost in a year ${picked ? 'at your pin' : 'at the globe’s centre'}`;
      const here = file.at(point);
      bars.hidden = key.hidden = here === null;
      won.textContent = here === null ? '' : wonText(here);
      won.hidden = won.textContent === '';
      status.textContent =
        here !== null
          ? ''
          : file.maps !== null
            ? 'No reading here: this is sea, or beyond the map. Tap land to pin a place.'
            : file.failed
              ? 'Could not load the maps of heat and work.'
              : 'Loading the maps of heat and work…';
      if (here === null) return;
      const full = Math.max(LEAST_FULL, ...here.map(({ lost }) => lost));
      const shown = mapFor(passed);
      bars.replaceChildren(...here.map((hours, i) => bar(hours, i, full, i === shown)));
    },
  };
}

function world() {
  const rows = element('tbody');
  let told: Pick<HeatWork, 'levels'> | null = null;
  const head = ['', 'Hours lost', 'Won back', 'Worth'];
  const root = element(
    'details',
    {},
    element('summary', {}, 'What does it cost the world?'),
    element(
      'table',
      { class: 'heat-world' },
      element(
        'thead',
        {},
        element('tr', {}, ...head.map((name) => element('th', { scope: 'col' }, name))),
      ),
      rows,
    ),
    citedParagraph(
      'Each year, for everyone who farms, fishes, builds or works in forests ([Parsons et al. 2021](parsons2021)). Won back: by moving the three hottest hours of work to the three coolest.',
    ),
    citedParagraph(
      'This is not a forecast. Every row has today’s number of workers and today’s earnings, in [2017 international dollars](parsons2021), which allow for what money buys in each country. A dollar lost later counts as much as one lost now.',
    ),
  );
  return {
    root,
    update(maps: Pick<HeatWork, 'levels'> | null) {
      root.hidden = maps === null;
      if (maps === null || maps === told) return;
      told = maps;
      rows.replaceChildren(
        ...maps.levels.map(({ warmer, lost, wonBack, money }) =>
          element(
            'tr',
            {},
            element('th', { scope: 'row' }, levelName(warmer)),
            element('td', {}, `${String(lost)} billion`),
            element('td', {}, `${String(wonBack)}%`),
            element('td', {}, moneyText(money)),
          ),
        ),
      );
    },
  };
}

function limits(): HTMLElement {
  return element(
    'details',
    {},
    element('summary', {}, 'How sure is this?'),
    citedParagraph(
      'These hours are worked out from the weather, not counted at work. The study took [each hour’s heat and humidity in 2001–2020](parsons2021), added the change climate models expect, and applied how much workers slow down in heat. Few studies have measured that at real workplaces.',
    ),
    citedParagraph(
      'It counts twelve hours of work on every day of the year, in the shade and without cooling. [In the sun it is worse](parsons2021): the measure of heat it uses can read 2 to 3°C higher there.',
    ),
    citedParagraph(
      'People do not always slow down, above all when they are [paid by the piece](parsons2021). Then the cost is to their health. These numbers leave that out.',
    ),
    citedParagraph(
      'The study counts warming from 2001–2020, which was [0.99°C warmer](ar6Spm) than 1850–1900. Its steps of 1, 2 and 3°C are shown here as about 2, 3 and 4°C. It has no map for 1.5°C.',
    ),
  );
}

export function heatWork(): {
  readonly root: HTMLElement;
  update(view: HeatWorkView): void;
} {
  const globe = element('p', { class: 'climate-fine' });
  const here = place();
  const all = world();
  const root = element(
    'section',
    { class: 'heat-work', 'aria-label': 'Heat and work' },
    citedParagraph(
      'The more humid the heat, the less sweat cools the body. People who farm, build or do other heavy work must [slow down and rest, or risk their health](parsons2021).',
    ),
    ...here.nodes,
    globe,
    hoursScale(),
    element('h3', {}, 'Does an earlier start help?'),
    citedParagraph(
      'Yes, but less and less, as the mornings warm too. Across the world, moving the three hottest hours of work to the three coolest wins back [30% of the lost hours today, and 22% if the world warms by 4°C more](parsons2021).',
    ),
    here.won,
    citedParagraph(
      'It has a price: [less sleep, work in poor light, noise for the neighbours, and children to look after](parsons2021). Shade, water, breaks and time to get used to the heat help as well. This map does not measure them.',
    ),
    all.root,
    limits(),
  );
  return {
    root,
    update(view) {
      here.update(view);
      globe.textContent = view.file.maps === null ? '' : shownText(mapFor(view.passed), view.year);
      all.update(view.file.maps);
    },
  };
}
