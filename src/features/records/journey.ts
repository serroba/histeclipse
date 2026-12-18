import { skyFlight } from './skyFlight';
import { momentAt } from '../../eclipses/describe';
import { serializeViewState } from '../../state/url';
import type { JulianDay } from '../../time/julianDay';
import { element } from '../../ui/dom';
import { uiIcon } from '../../ui/icons';
import type { PartContext } from '../part';
import { action } from './guide';
import { JERUSALEM } from './herod';
import type { Pane } from './nightViews';

export interface JourneyContext extends PartContext {
  openView(change: (query: string) => string): void;
}
export interface Journey {
  heading: HTMLElement;
  year: HTMLSelectElement;

  record(view: Pane, ut: JulianDay): void;
}

/** The two nights have different UTs even at the same slider position. */
export function createJourney(context: JourneyContext): Journey {
  const nights = new Map<number, { view: Pane; ut: JulianDay }>();
  const year = element(
    'select',
    { 'aria-label': 'Eclipse to explore' },
    element('option', { value: '4' }, '4 BCE'),
    element('option', { value: '1' }, '1 BCE'),
  );
  function visit(mode: 'globe' | 'sky') {
    const night = nights.get(Number(year.value));
    if (!night) return;
    const { view, ut } = night;
    for (const item of nights.values())
      item.view.field.toggleAttribute('data-destination', item === night);
    skyFlight(() => {
      context.openView(() =>
        serializeViewState({
          ...context.store.get(),
          mode,
          ma: null,
          focus: 'earth',
          view: 'free',
          on: null,
          time: momentAt(ut),
          location: JERUSALEM,
          look: view.look,
          years: 'western',
          camera: { target: JERUSALEM, distance: 2.5 },
          yearsWindow: null,
          selection: null,
        }),
      );
      history.replaceState(history.state, '', location.pathname + location.search);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
  }
  const earth = action('Earth', () => {
    visit('globe');
  });
  const sky = action('Sky', () => {
    visit('sky');
  });
  earth.prepend(uiIcon('orbit'));
  sky.prepend(uiIcon('sky'));
  earth.disabled = sky.disabled = true;
  return {
    year,
    heading: element(
      'div',
      { class: 'case-journey' },
      element('strong', {}, 'Jerusalem'),
      year,
      earth,
      sky,
    ),

    record(view, ut) {
      nights.set(view.year, { view, ut });
      earth.disabled = sky.disabled = false;
    },
  };
}
