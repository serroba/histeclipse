/**
 * Named periods in About here (#446, #2245): the archaeological and historical periods named for
 * the country of a place in the year shown, narrowest first, each with the source that defines
 * it. They draw nothing on the globe, so they are said where the place is written about. The
 * file loads the first time they are asked for.
 */

import type { GeoPoint } from '../../core/geo';
import {
  countryRings,
  loadNamedPeriods,
  periodsHere,
  type NamedPeriods,
  type PeriodsHere,
} from '../../data/namedPeriods';
import { loadOnce } from '../../state/loadOnce';
import { astronomicalYear, formatYear } from '../../time/year';
import { element } from '../../ui/dom';
import type { PartContext } from '../part';
import './periods.css';

/** Whose periods to say: those of a place, in an astronomical year. */
export interface PlaceInTime {
  readonly place: GeoPoint;
  readonly year: number;
}

export interface PeriodsSection {
  readonly root: HTMLElement;
  /** Say the periods of `at`; null where there are none to say (deep time, another body). */
  readonly show: (at: PlaceInTime | null) => void;
}

/** How many periods are listed before the rest are asked for. */
const LISTED = 3;

const yearWords = (year: number): string => formatYear(astronomicalYear(year));

function periodItem({ name, from, to, citation }: PeriodsHere['periods'][number]): HTMLElement {
  return element(
    'li',
    {},
    element('span', { class: 'here-title' }, name),
    element('span', { class: 'here-meta' }, `${yearWords(from)} – ${yearWords(to)} · ${citation}`),
  );
}

/** The periods and the countries' outlines, loaded once. */
function periodsFile(
  context: Pick<PartContext, 'base' | 'fetchJson' | 'notify'>,
  refresh: () => void,
) {
  return loadOnce<{
    readonly data: NamedPeriods;
    readonly rings: ReturnType<typeof countryRings>;
  }>({
    fetch: () =>
      loadNamedPeriods(`${context.base}data/periods.json`, context.fetchJson).then((data) => ({
        data,
        rings: countryRings(data),
      })),
    what: 'the named periods',
    context: { notify: context.notify, refresh },
  });
}

export function mountPeriodsHere(
  context: Pick<PartContext, 'base' | 'fetchJson' | 'notify' | 'why'>,
): PeriodsSection {
  let shown: PlaceInTime | null = null;
  let all = false;
  const said = element('p', { class: 'here-meta', 'data-testid': 'here-periods-said' });
  const list = element('ul', { class: 'here-list' });
  const more = element('button', { type: 'button', class: 'here-retry' });
  const root = element(
    'section',
    { class: 'here-periods', 'aria-label': 'Named periods', hidden: '' },
    element(
      'p',
      { class: 'here-title' },
      'Named periods ',
      context.why('periods', 'Named periods'),
    ),
    said,
    list,
    more,
  );
  const load = periodsFile(context, render);

  /** One line in place of the list, with a way on where there is one. */
  function say(text: string, action?: { readonly label: string }): void {
    said.textContent = text;
    list.replaceChildren();
    more.hidden = action === undefined;
    more.textContent = action?.label ?? '';
  }

  function render(): void {
    root.hidden = shown === null;
    if (shown === null) return;
    const named = load.value();
    if (named === null) {
      load.want();
      if (load.status() === 'failed') {
        say('Could not load the named periods.', { label: 'Try again' });
      } else say('Loading…');
      return;
    }
    const here = periodsHere(named.data, named.rings, shown.place, shown.year);
    const year = yearWords(shown.year);
    if (here === null) {
      say('No country here. Tap a place on land to see the periods named there.');
      return;
    }
    if (here.periods.length === 0) {
      say(`No named periods for ${here.country} in ${year} in PeriodO.`);
      return;
    }
    const count = here.periods.length;
    const rest = count > LISTED;
    say(
      `${here.country} in ${year}, the shortest first, each by its source`,
      rest ? { label: all ? 'Show fewer' : `Show all ${String(count)}` } : undefined,
    );
    list.replaceChildren(...here.periods.slice(0, all ? count : LISTED).map(periodItem));
  }

  more.addEventListener('click', () => {
    const failed = load.report(true);
    if (failed?.state === 'failed') {
      failed.retry();
      return;
    }
    all = !all;
    render();
  });

  return {
    root,
    show(at) {
      const same =
        at?.year === shown?.year &&
        at?.place.latitude === shown?.place.latitude &&
        at?.place.longitude === shown?.place.longitude;
      if (same) return;
      shown = at;
      render();
    },
  };
}
