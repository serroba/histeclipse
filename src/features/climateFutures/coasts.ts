import { nearCoast } from './nearCoast';
import { SCENARIOS } from '../../data/warmingTypes';
import type { ElevationGrid } from '../../data/landSea';
import { HISTORY_PAINT_ORDER, type LayerHost } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import { coordinates } from './coordinates';
import { iceStress } from './iceStory';
import type { ClimateView } from './panel';
import { seaReading } from './readings';
import { seaLevelAt } from './seaLevel';
import { coastPainter } from './coastTrace';
import './coasts.css';

const years = [2050, 2100, 2150];

function controls(render: () => void) {
  const scenario = element(
    'select',
    { 'aria-label': 'Coastline scenario' },
    ...SCENARIOS.map((id) => element('option', {}, id)),
    element('option', { value: 'stress' }, 'SSP5-8.5 · High impact'),
  );
  scenario.addEventListener('change', render);
  let year = 2050;
  const buttons = years.map((value) => {
    const button = element('button', { type: 'button', class: 'climate-pick' }, String(value));
    button.addEventListener('click', () => {
      year = value;
      render();
    });
    return button;
  });
  const original = element('input', { type: 'checkbox' });
  original.addEventListener('change', render);
  return {
    scenario,
    original,
    dates: element('div', { class: 'climate-row' }, ...buttons),
    start(view: ClimateView) {
      year = view.selection.year <= 2075 ? 2050 : 2100;
      scenario.value = view.selection.scenario;
      original.checked = false;
    },
    date() {
      buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(years[i] === year));
      });
      return year;
    },
  };
}

function outline(host: LayerHost) {
  let slot: ReturnType<LayerHost['historyPaint']> | undefined;
  let shown: number | null = null;
  return (grid: ElevationGrid | undefined | null, rise: number | null) => {
    if (!grid || rise === null) {
      slot?.show(null);
      shown = null;
      return;
    }
    if (shown === rise) return;
    slot ??= host.historyPaint(HISTORY_PAINT_ORDER.climateProjection);
    slot.show(coastPainter(grid, rise));
    shown = rise;
  };
}

function layout(pick: ReturnType<typeof controls>) {
  const pin = element('span');
  const value = element('strong', { 'aria-live': 'polite' });
  const key = element('p');
  const nearby = element('p', { class: 'climate-fine' });
  const root = element(
    'section',
    { class: 'coast-map', 'aria-label': 'Projected coastlines', hidden: '' },
    element('p', {}, 'Coastlines · ', pin),
    pick.scenario,
    pick.dates,
    value,
    key,
    nearby,
    element('label', {}, pick.original, ' Show reference coast instead'),
    element(
      'p',
      { class: 'climate-fine' },
      'Illustration only. The same global rise is applied everywhere. Local land movement, tides, storms and defences can change exposure. This cannot show flooding at a property.',
    ),
    element(
      'details',
      {},
      element('summary', {}, 'How the outline is drawn'),
      element(
        'p',
        {},
        'We use today’s ETOPO1 coast as a proxy for 1995–2014. The line follows ocean-connected terrain on a 0.1° grid with heights rounded to metres. Interpolation between nodes cannot resolve small shifts. The two outlines often overlap. ',
      ),
      element(
        'a',
        {
          href: 'https://doi.org/10.5281/zenodo.5914709',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'IPCC AR6 sea level',
      ),
    ),
  );
  return { pin, value, key, root, nearby };
}

function globalReading(
  value: HTMLElement,
  range: ReturnType<typeof seaLevelAt>['global'] | null,
  rise: number | null,
) {
  if (range) {
    const { value: median, note } = seaReading(range);
    value.textContent = 'Global median ' + median + ' · likely ' + note + ' cm';
  } else
    value.textContent =
      rise === null
        ? 'Storyline unavailable.'
        : 'Global stress test +' +
          rise.toFixed(2) +
          ' m · low confidence, 83rd percentile outside the assessed likely range.';
}

export function coasts(host: LayerHost): {
  root: HTMLElement;
  update(view: ClimateView | null): void;
} {
  const pick = controls(render);
  const show = outline(host);
  const { pin, value, key, root, nearby } = layout(pick);
  const local = nearCoast(nearby, render);
  let current: ClimateView | null = null;
  function render() {
    const data = current?.fields.sea;
    if (!current || !data) {
      value.textContent =
        current?.fields.seaFailed === true ? 'Sea level unavailable.' : 'Loading sea level…';
      key.textContent = '';
      nearby.textContent = '';
      show(null, null);
      return;
    }
    const year = pick.date();
    const id = SCENARIOS.find((s) => s === pick.scenario.value);
    local(data, id ?? 'stress', year, current.point);
    const range = id ? seaLevelAt(data, id, year, current.point).global : null;
    const rise = range ? range.median : iceStress(data, year);
    globalReading(value, range, rise);
    key.textContent =
      current.coastFailed === true
        ? 'Terrain unavailable.'
        : !current.shelf
          ? 'Loading terrain…'
          : pick.original.checked
            ? 'White · Reference coast'
            : rise === null
              ? ''
              : 'Turquoise · ' + String(year) + ' vs 1995–2014';
    show(current.shelf, pick.original.checked ? 0 : rise);
  }
  return {
    root,
    update(view) {
      const active = view?.selection.page === 'coasts' ? view : null;
      if (active && !current) pick.start(active);
      current = active;
      root.hidden = !active;
      if (active)
        pin.textContent =
          (active.picked ? 'Pin · ' : 'Centre · ') +
          coordinates(
            Number(active.point.latitude.toFixed(2)),
            Number(active.point.longitude.toFixed(2)),
          );
      render();
    },
  };
}
