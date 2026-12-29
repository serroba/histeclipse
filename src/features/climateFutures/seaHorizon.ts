import { citedText } from '../../ui/citedText';
import { iceCommitment } from './iceCommitment';
import { iceStory } from './iceStory';
import type { GeoPoint } from '../../core/geo';
import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { seaReading, type PlaceView } from './readings';
import { seaLevelAt, type SeaLevels } from './seaLevel';
import './seaHorizon.css';
import { pathName } from './pathName';

/** As far as the projections of sea level go. */
const YEAR = 2150;

function column() {
  const name = element('strong');
  const global = element('p');
  const nearby = element('p');
  const root = element('div', {}, name, global, nearby);
  return {
    root,
    update(data: SeaLevels, id: ScenarioId, point: GeoPoint, year: number, pending: boolean) {
      name.replaceChildren(...pathName(id));
      const curve = data.index.curves.find(
        (row) => row.scenario === id && row.confidence === 'medium',
      );
      if (curve?.years.includes(2150) !== true) {
        global.textContent = 'Series ends early';
        nearby.textContent = '';
        return;
      }
      const projection = seaLevelAt(data, id, year, point);
      const world = seaReading(projection.global, projection.estimated);
      global.textContent = world.value + ' (' + world.note + ')';
      const { regional, reason } = projection;
      if (regional) {
        const local = seaReading(regional);
        nearby.textContent =
          local.value +
          ' (' +
          local.note +
          ') · ' +
          String(Math.round(regional.distanceKm)) +
          ' km away';
      } else {
        nearby.textContent =
          reason === 'unavailable' && pending && year === 2150
            ? 'Loading…'
            : {
                scenario: 'No regional map',
                year: '2100 or 2150 only',
                inland: 'No point within 125 km',
                clipped: 'Off scale',
                unavailable: 'Map unavailable',
              }[reason];
      }
    },
  };
}

function horizonNote() {
  return element(
    'p',
    { class: 'climate-fine' },
    'The bar ends in 2100; the sea goes on rising. Median and likely range in 2150, in cm vs 1995–2014. Nearby ocean values describe changes in water level. Flooding also depends on terrain and defences. ',
    ...citedText('[IPCC AR6 · Chapter 9](foxKemper2021) · [Sea level data](garner2021)'),
  );
}

type View = Pick<PlaceView, 'fields' | 'scenario' | 'point'>;

/** Past the bar's end (#2182): sea level alone is projected to 2150, given as it is that year. */
export function seaHorizon(): {
  root: HTMLDetailsElement;
  update(first: View, second: View | null): void;
} {
  const stress = iceStory();
  const first = column();
  const second = column();
  const grid = element(
    'div',
    { class: 'horizon-grid' },
    element(
      'div',
      {},
      element('span', {}, 'Change'),
      element('span', {}, 'Global'),
      element('span', {}, 'Nearby'),
    ),
    first.root,
    second.root,
  );
  const root = element(
    'details',
    { class: 'sea-horizon plan-metric' },
    element('summary', {}, 'How far could seas rise by 2150?'),
    grid,
    horizonNote(),
    iceCommitment(),
    stress.root,
  );
  let view: View | undefined;
  let other: ScenarioId | null = null;
  let requested: SeaLevels | undefined;
  let extended: SeaLevels | undefined;

  function render() {
    const data = view?.fields.sea;
    if (!root.open || !view || !data) return;
    stress.update(data);
    if (requested !== data && data.load2150) {
      requested = data;
      extended = undefined;
      void data.load2150().then((maps) => {
        if (requested !== data) return;
        extended = { ...data, maps: [...data.maps, ...maps] };
        render();
      });
    }
    const current = requested === data ? extended : undefined;
    const pending = requested === data && !current;
    first.update(current ?? data, view.scenario, view.point, YEAR, pending);
    second.root.hidden = other === null;
    if (other) second.update(current ?? data, other, view.point, YEAR, pending);
  }
  root.addEventListener('toggle', render);
  return {
    root,
    update(a, b) {
      view = a;
      other = b?.scenario ?? null;
      root.hidden = !a.fields.sea;
      render();
    },
  };
}
