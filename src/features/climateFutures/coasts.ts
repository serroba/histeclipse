import { citedText } from '../../ui/citedText';
import { iceCommitment } from './iceCommitment';
import { coastChoices } from './coastChoices';
import { warmingSeaLevel } from './warmingSeaLevel';
import { mekong } from './mekong';
import { nearCoast } from './nearCoast';
import { SCENARIO_LABELS } from '../../data/warmingTypes';
import type { ElevationGrid } from '../../data/landSea';
import { HISTORY_PAINT_ORDER, type LayerHost } from '../../globe/layerHost';
import { COAST_YEARS, type CoastChoice } from '../../state/slices/climate';
import { element } from '../../ui/dom';
import { coordinates } from './coordinates';
import { iceStress } from './iceStory';
import type { ClimateView } from './panel';
import type { Change } from './shown';
import { seaLevelAt } from './seaLevel';
import { paintReliefCoasts } from './coastRelief';
import type { ReliefPainter } from '../../globe/reliefPaint';
import { coastPainter, type Rise } from './coastTrace';
import './coasts.css';

function controls(render: () => void) {
  const box = () => {
    const input = element('input', { type: 'checkbox' });
    input.addEventListener('change', render);
    return input;
  };
  const stress = box();
  const regional = box();
  const original = box();
  const root = element(
    'div',
    {},
    element('label', {}, stress, ' Test a high-impact loss of ice (SSP5-8.5)'),
    element('label', {}, regional, ' Use regional changes on the globe'),
    element('label', {}, original, ' Show reference coast instead'),
  );
  return { stress, regional, original, root };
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
    const relief: ReliefPainter = (tiles) => paintReliefCoasts(tiles, rise);
    slot.show(Object.assign(coastPainter(grid, rise), { relief }));
    shown = rise;
  };
}

function layout(pick: ReturnType<typeof controls>, choices: ReturnType<typeof coastChoices>) {
  const pilot = mekong();
  const pin = element('span', { class: 'climate-fine' });
  const path = element('p', { class: 'climate-fine' });
  const value = element('strong', { 'aria-live': 'polite' });
  const key = element('p');
  const nearby = element('p', { class: 'climate-fine' });
  const warmingNote = element(
    'p',
    { class: 'climate-fine' },
    'These paths share an average warming in 2081–2100. They can first reach it in different years. ',
    ...citedText('[IPCC AR6 · Table 9.10 and §9.6.3.4](foxKemper2021)'),
  );
  const root = element(
    'section',
    { class: 'coast-map', 'aria-label': 'Projected coastlines', hidden: '' },
    choices.modes,
    path,
    choices.dates,
    choices.warming,
    choices.height,
    value,
    key,
    pilot.root,
    pin,
    nearby,
    pick.root,
    element(
      'p',
      { class: 'climate-fine' },
      'Illustration only. Heights are rounded to metres. Small changes can disappear where the lines overlap. This cannot show flooding at a property.',
    ),
    warmingNote,
    iceCommitment(),
    element(
      'details',
      {},
      element('summary', {}, 'How the outline is drawn'),
      element(
        'p',
        {},
        'White marks today’s coast, standing in for 1995–2014. Teal shows where the ocean reaches new ground, amber where ground emerges. Tides, storms and defences affect exposure.',
      ),
      element(
        'p',
        {},
        ...citedText(
          'The world map samples [ETOPO1](etopo1) about every 11 km. Zoom in for [ETOPO 2022](etopo2022) terrain down to about 1.9 km where available. Both lines can shift as detail arrives. Heights still change in whole metres.',
        ),
      ),
      element(
        'p',
        {},
        'The global view applies one rise everywhere. Regional lines use the nearest ocean sample within 125 km and leave gaps. They include modelled land movement but cannot capture local subsidence at a building. ',
      ),
      ...citedText('[IPCC AR6 · Chapter 9](foxKemper2021) · [Sea level data](garner2021)'),
    ),
  );
  return { pin, path, value, key, root, nearby, warmingNote, pilot };
}

export type CoastReport = (
  label: string,
  style: 'reference' | 'global' | 'regional' | 'none',
) => void;

interface Reading {
  value: string;
  label: string;
  metres: number | null;
}

function globalReading(
  { median, low, high }: ReturnType<typeof warmingSeaLevel>,
  name: string,
): Reading {
  return {
    value: `Global median ${String(median)} cm · likely ${String(low)} to ${String(high)} cm`,
    label: `${name} +${String(median)} cm (${String(low)}–${String(high)})`,
    metres: median / 100,
  };
}

function fixed(coast: CoastChoice): Reading {
  if (coast.kind === 'height') {
    return {
      value: '',
      label: `What if +${String(coast.cm)} cm`,
      metres: coast.cm / 100,
    };
  }
  const { degrees, year } = coast;
  return globalReading(warmingSeaLevel(degrees, year), `${String(degrees)}°C · ${String(year)} ·`);
}

/** The outline is traced again only when the sea moves by a centimetre as the years play. */
function projection(view: ClimateView, stress: boolean): Reading {
  const { sea, seaFailed } = view.fields;
  const { scenario, year } = view.selection;
  if (!sea) {
    const value = seaFailed ? 'Sea level unavailable.' : 'Loading sea level…';
    return { value, label: value, metres: null };
  }
  if (stress) {
    const metres = iceStress(sea, year);
    return metres === null
      ? {
          value: 'This storyline is worked out for every tenth year only. Move the bar to one.',
          label: 'No outline',
          metres,
        }
      : {
          value: `Global stress test +${metres.toFixed(2)} m · low confidence, 83rd percentile outside the assessed likely range.`,
          label: `Stress test +${metres.toFixed(2)} m`,
          metres: Math.round(metres * 100) / 100,
        };
  }
  const { median, low, high } = seaLevelAt(sea, scenario, year, view.point).global;
  return globalReading(
    { median: Math.round(median * 100), low: Math.round(low * 100), high: Math.round(high * 100) },
    'Global',
  );
}

function missingOutline(view: ClimateView, level: Rise | null) {
  if (view.coastFailed === true) return 'Terrain unavailable.';
  if (!view.shelf) return 'Loading terrain…';
  return level === null ? 'No outline available.' : null;
}

/** The key over the globe follows local switches even with the panel put away. */
function legend(
  view: ClimateView,
  level: Rise | null,
  label: string,
  report?: CoastReport,
): string {
  const missing = missingOutline(view, level);
  if (missing) {
    report?.(missing, 'none');
    return missing;
  }
  if (level === 0) {
    report?.('Reference', 'reference');
    return 'White · Reference coast';
  }
  const { coast, year } = view.selection;
  const regional = level !== null && typeof level !== 'number';
  const when = coast?.kind === 'height' ? `+${String(coast.cm)} cm` : String(coast?.year ?? year);
  report?.(
    regional ? `${level.stress ? 'Regional stress test' : 'Regional'} · ${when}` : label,
    regional ? 'regional' : 'global',
  );
  return `Turquoise · ${when} vs 1995–2014 · ${regional ? 'Regional' : 'Global'}`;
}

/** The bar's path and year, or a chosen rise at the same place. */
export function coasts(
  host: LayerHost,
  change: Change,
  report?: CoastReport,
): {
  root: HTMLElement;
  update(view: ClimateView | null): void;
} {
  const pick = controls(render);
  const choices = coastChoices(change);
  const show = outline(host);
  const { pin, path, value, key, root, nearby, warmingNote, pilot } = layout(pick, choices);
  const local = nearCoast(nearby, render);
  let current: ClimateView | null = null;
  function render() {
    if (!current) {
      show(null, null);
      return;
    }
    const { year, scenario, coast } = current.selection;
    const stress = pick.stress.checked;
    const reading = coast ? fixed(coast) : projection(current, stress);
    if (value.textContent !== reading.value) value.textContent = reading.value;
    value.hidden = !reading.value;
    path.hidden = nearby.hidden = pick.root.hidden = !!coast;
    warmingNote.hidden = coast?.kind !== 'warming';
    let level: Rise | null = reading.metres;
    if (!coast) {
      path.textContent = stress
        ? `${String(year)} · Ice-loss stress test`
        : `${String(year)} · ${SCENARIO_LABELS[scenario]} path`;
      const data = current.fields.sea;
      let field: ReturnType<typeof local> = null;
      if (!data) nearby.textContent = '';
      else if (COAST_YEARS.includes(year))
        field = local(data, stress ? 'stress' : scenario, year, current.point);
      else nearby.textContent = 'Regional maps cover 2050 and 2100.';
      if (pick.regional.checked) level = field ? { field, stress } : null;
      if (pick.original.checked) level = 0;
    }
    key.textContent = legend(current, level, reading.label, report);
    show(current.shelf, level);
  }
  return {
    root,
    update(view) {
      const active = view?.selection.page === 'coasts' ? view : null;
      current = active;
      root.hidden = !active;
      choices.update(active?.selection ?? null);
      const rise = active?.selection.coast;
      pilot.update(rise?.kind === 'height' ? rise.cm : undefined, active !== null);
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
