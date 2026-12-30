/**
 * The countries' part of the carbon budget (#535): their numbers, by the measure picked, and
 * today's outlines, each loaded the first time it is wanted; the globe painted from them; and
 * what the country at the place picked says.
 */

import {
  countryAt,
  countryShapes,
  loadNationalCarbon,
  OUTLINE_YEAR,
  type CountryShape,
  type NationalCarbon,
} from '../../data/nationalCarbon';
import type { LayerLoad } from '../../state/activeLayers';
import { loadOnce, reportAll, type LoadOnce } from '../../state/loadOnce';
import type { CarbonMeasure } from '../../data/carbonMeasures';
import type { ViewState } from '../../state/viewState';
import { travelPace, type FeatureContext } from '../feature';
import type { CarbonBudgetNeeds } from './here';
import { nationsLayer, type PaintedCountry } from '../../globe/countryLayer';
import { carbonYear, colourOf, countryText, nationsView, type NationsView } from './nationsModel';

interface NationsShown {
  /** The countries' key, or what is said until their numbers have loaded. */
  readonly nations: NationsView | string;
  /** What the country at the place picked says, if there is one. */
  readonly tapped: string | null;
}

export interface Nations {
  /** Paint the countries for a moment, seldom while the years play; null takes them away. */
  show(state: ViewState | null): NationsShown | null;
  /** How far the files have come: shown again when this changes. */
  status(measure: CarbonMeasure): string;
  load(on: boolean, measure: CarbonMeasure): LayerLoad | null;
}

export function mountNations(context: FeatureContext<CarbonBudgetNeeds>): Nations {
  const layer = context.globe.addLayer(nationsLayer);
  let latest: readonly PaintedCountry[] | null = null;
  const pace = travelPace(() => {
    layer.update(latest);
  });
  const paint = (countries: readonly PaintedCountry[] | null): void => {
    latest = countries;
    if (countries === null || pace.due(context.timeline.travelling())) layer.update(countries);
  };
  const numbers = (measure: CarbonMeasure): LoadOnce<NationalCarbon> =>
    loadOnce({
      fetch: () => loadNationalCarbon(measure, context.base, context.fetchJson),
      what: 'the countries’ carbon',
      context,
    });
  const by = { emitted: numbers('emitted'), warming: numbers('warming') };
  const outlines = loadOnce<readonly CountryShape[]>({
    fetch: async () => {
      const century = await context.stateBorders.centuryFor(OUTLINE_YEAR);
      if (century === null) throw new Error('no borders for today');
      return countryShapes(century);
    },
    what: 'the countries’ borders',
    context,
  });
  // Looked up once a place: as the years play, the place stays.
  let place: ViewState['location'] = null;
  let found: string | null = null;
  const codeAt = (shapes: readonly CountryShape[], at: ViewState['location']): string | null => {
    if (at !== place) {
      place = at;
      found = at === null ? null : countryAt(shapes, at);
    }
    return found;
  };
  return {
    show(state) {
      context.evenLight.setEvenLight(state !== null, 'carbonBudget');
      if (state === null) {
        paint(null);
        return null;
      }
      const load = by[state.carbonBy];
      load.want();
      outlines.want();
      const carbon = load.value();
      const shapes = outlines.value();
      if (carbon === null || shapes === null) {
        paint(null);
        const failed = load.status() === 'failed' || outlines.status() === 'failed';
        return {
          nations: failed ? 'Could not load the countries.' : 'Loading the countries…',
          tapped: null,
        };
      }
      const shown = state.time.date.year;
      const year = carbonYear(carbon, shown);
      paint(
        year === null
          ? null
          : shapes.flatMap((shape) => {
              const colour = colourOf(carbon.measure, carbon.value(shape.code, year));
              return colour === null ? [] : [{ shape, colour }];
            }),
      );
      const code = codeAt(shapes, state.location);
      return {
        nations: nationsView(carbon, shown),
        tapped: code === null ? null : countryText(carbon, code, shown),
      };
    },
    status: (measure) => `${by[measure].status()}/${outlines.status()}`,
    load: (on, measure) => reportAll(on, [by[measure], outlines]),
  };
}
