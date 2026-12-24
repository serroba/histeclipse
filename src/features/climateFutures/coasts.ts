import { iceCommitment } from './iceCommitment';
import { nearCoast } from './nearCoast';
import { SCENARIO_LABELS } from '../../data/warmingTypes';
import type { ElevationGrid } from '../../data/landSea';
import { HISTORY_PAINT_ORDER, type LayerHost } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import { coordinates } from './coordinates';
import { iceStress } from './iceStory';
import type { ClimateView } from './panel';
import type { Change } from './shown';
import { seaReading } from './readings';
import { seaLevelAt } from './seaLevel';
import { coastPainter, type Rise } from './coastTrace';
import './coasts.css';

/** The years with a regional map as well as the global curve. */
const SNAPSHOTS = [2050, 2100];

function controls(change: Change, render: () => void) {
  const buttons = SNAPSHOTS.map((year) => {
    const button = element('button', { type: 'button', class: 'climate-pick' }, String(year));
    button.addEventListener('click', () => {
      change({ year });
    });
    return { year, button };
  });
  const box = () => {
    const input = element('input', { type: 'checkbox' });
    input.addEventListener('change', render);
    return input;
  };
  return {
    stress: box(),
    original: box(),
    regional: box(),
    dates: element(
      'div',
      { class: 'climate-row', role: 'group', 'aria-label': 'Years with a regional map' },
      ...buttons.map(({ button }) => button),
    ),
    at(shown: number) {
      for (const { year, button } of buttons)
        button.setAttribute('aria-pressed', String(year === shown));
    },
  };
}

function outline(host: LayerHost) {
  let slot: ReturnType<LayerHost['historyPaint']> | undefined;
  let shown: Rise | null = null;
  return (grid: ElevationGrid | undefined | null, rise: Rise | null) => {
    if (!grid || rise === null) {
      slot?.show(null);
      shown = null;
      return;
    }
    if (
      shown === rise ||
      (shown !== null &&
        typeof shown !== 'number' &&
        typeof rise !== 'number' &&
        shown.field === rise.field &&
        shown.stress === rise.stress)
    )
      return;
    slot ??= host.historyPaint(HISTORY_PAINT_ORDER.climateProjection);
    slot.show(coastPainter(grid, rise));
    shown = rise;
  };
}

function layout(pick: ReturnType<typeof controls>) {
  const pin = element('span');
  const path = element('p', { class: 'climate-fine' });
  const value = element('strong', { 'aria-live': 'polite' });
  const key = element('p');
  const nearby = element('p', { class: 'climate-fine' });
  const root = element(
    'section',
    { class: 'coast-map', 'aria-label': 'Projected coastlines', hidden: '' },
    element('p', {}, 'Coastlines · ', pin),
    path,
    pick.dates,
    value,
    key,
    nearby,
    element('label', {}, pick.stress, ' Test a high-impact loss of ice (SSP5-8.5)'),
    element('label', {}, pick.regional, ' Use regional changes on the globe'),
    element('label', {}, pick.original, ' Show reference coast instead'),
    element(
      'p',
      { class: 'climate-fine' },
      'Illustration only. Regional lines use the nearest ocean sample within 125 km and leave gaps. Global lines apply one rise everywhere. Tides, storms and defences affect exposure. This cannot show flooding at a property.',
    ),
    iceCommitment(),
    element(
      'details',
      {},
      element('summary', {}, 'How the outline is drawn'),
      element(
        'p',
        {},
        'We use today’s ETOPO1 coast as a proxy for 1995–2014. Regional changes include modelled land movement but cannot capture local subsidence at a building. The line follows ocean-connected terrain on a 0.1° grid with heights rounded to metres. Interpolation between nodes cannot resolve small shifts. The two outlines often overlap. ',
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
  return { pin, path, value, key, root, nearby };
}

/** The outline is traced again only when the sea has moved by a centimetre, as the years play. */
function toCentimetre(rise: number | null): number | null {
  return rise === null ? null : Math.round(rise * 100) / 100;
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
        ? 'This storyline is worked out for every tenth year only. Move the bar to one.'
        : 'Global stress test +' +
          rise.toFixed(2) +
          ' m · low confidence, 83rd percentile outside the assessed likely range.';
}

function legend(current: ClimateView, reference: boolean, level: Rise | null, year: number) {
  return current.coastFailed === true
    ? 'Terrain unavailable.'
    : !current.shelf
      ? 'Loading terrain…'
      : reference
        ? 'White · Reference coast'
        : level === null
          ? 'No outline available.'
          : 'Turquoise · ' +
            String(year) +
            ' vs 1995–2014 · ' +
            (typeof level === 'number' ? 'Global' : 'Regional');
}

/** Coastlines at the bar's year on the path picked (#2182), regional where a map has the year. */
export function coasts(
  host: LayerHost,
  change: Change,
): {
  root: HTMLElement;
  update(view: ClimateView | null): void;
} {
  const pick = controls(change, render);
  const show = outline(host);
  const { pin, path, value, key, root, nearby } = layout(pick);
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
    const { year, scenario } = current.selection;
    const stress = pick.stress.checked;
    pick.at(year);
    path.textContent = stress
      ? `${String(year)} · a stress test, not the path picked`
      : `${String(year)} · ${SCENARIO_LABELS[scenario]} path`;
    let field: ReturnType<typeof local> = null;
    if (SNAPSHOTS.includes(year))
      field = local(data, stress ? 'stress' : scenario, year, current.point);
    else nearby.textContent = 'Regional maps cover 2050 and 2100.';
    const range = stress ? null : seaLevelAt(data, scenario, year, current.point).global;
    const rise = range ? range.median : iceStress(data, year);
    globalReading(value, range, rise);
    const level = pick.regional.checked ? (field ? { field, stress } : null) : toCentimetre(rise);
    key.textContent = legend(current, pick.original.checked, level, year);
    show(current.shelf, pick.original.checked ? 0 : level);
  }
  return {
    root,
    update(view) {
      const active = view?.selection.page === 'coasts' ? view : null;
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
