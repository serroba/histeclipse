import type { FishSource } from './fishPlan';
import type { CropSource } from './cropSource';
import { coasts } from './coasts';
import type { ElevationGrid } from '../../data/landSea';
import type { InlandSource } from './inlandSource';
import type { Gauges } from './gauges';
import type { FireSource } from './fireOutlook';
import type { DeficitSource } from './deficits';
import type { Exposure } from './exposure';
import type { Regions } from './regional';
import type { WarmingSeries } from '../../data/warmingSeries';
/** Compare all four projections at one point. Only the chosen level colours the globe. */
import type { Pathways } from '../../data/emissions';
import { latestLevel } from './milestones';
import { coordinates } from './coordinates';
import { gridSize, placePlan } from './placePlan';
import type { LocalFields } from './readings';
import { timeline } from './timeline';
import type { GeoPoint } from '../../core/geo';
import {
  formatWarming,
  sampleWarming,
  type WarmingMap,
  type WarmingLevels,
} from '../../data/warmingLevels';
import { WARMING_LEVELS, type WarmingVariable } from '../../data/warmingTypes';
import type { LayerFactory } from '../../globe/layerHost';
import type { ClimateSelection } from '../../state/slices/climate';
import { element } from '../../ui/dom';
import { joinGlobePanels } from '../../ui/globePanels';
import { amocOutlook } from './amocOutlook';
import { timing } from './timing';
import './panel.css';

export interface ClimateView {
  readonly fields: LocalFields;
  readonly shelf?: ElevationGrid | null;
  readonly coastFailed?: boolean;
  readonly regions?: Regions;
  readonly fisheries?: FishSource;
  readonly crops?: CropSource;
  readonly inland?: InlandSource;
  readonly gauges?: Gauges;
  readonly exposure?: Exposure;
  readonly rainfall?: Exposure;
  readonly fire?: FireSource;
  readonly deficits?: DeficitSource;
  readonly selection: ClimateSelection;
  readonly warming?: WarmingSeries | null;
  readonly pathways: Pathways | null;
  readonly emissionsFailed: boolean;
  readonly index: WarmingLevels | null;
  readonly point: GeoPoint;
  readonly picked: boolean;
  readonly data: readonly WarmingMap[] | null;
  readonly failed: boolean;
}

type Change = (patch: Partial<ClimateSelection>) => void;

const VARIABLES = [
  ['temperature', 'Temperature'],
  ['precipitation', 'Rainfall'],
] as const;

export const AGREEMENT = {
  robust: 'Models agree on the direction of change.',
  notRobust: 'Natural variation can mask the change here.',
  conflicting: 'Models disagree on the direction of change.',
};

function button(label: string, choose: () => void): HTMLButtonElement {
  const control = element('button', { type: 'button', class: 'climate-pick' }, label);
  control.addEventListener('click', choose);
  return control;
}

function heading(close: () => void): HTMLElement {
  const exit = button('Close', close);
  exit.className = 'climate-close';
  exit.setAttribute('aria-label', 'Close climate futures');
  return element('header', {}, element('h2', {}, 'Climate futures'), exit);
}

/** A field's colour scale, as the globe paints it: the panel's, and the key's past today. */
export function scale(variable: WarmingVariable): HTMLElement {
  const temperature = variable === 'temperature';
  const ticks = temperature
    ? ['0°C', '+2', '+4', '+6', '+8', '≥10']
    : ['≤−40%', '−20', '0', '+20', '≥40%'];
  return element(
    'div',
    { class: `climate-scale is-${variable}` },
    element('div', { class: 'climate-ramp' }),
    element('div', { class: 'climate-ticks' }, ...ticks.map((tick) => element('span', {}, tick))),
  );
}

export function agreementKey(): HTMLElement {
  return element(
    'div',
    { class: 'climate-key' },
    element('span', { class: 'is-clear' }, 'Agree'),
    element('span', { class: 'is-weak' }, 'Weak signal'),
    element('span', { class: 'is-conflict' }, 'Disagree'),
  );
}

function agreementControls(agreement: HTMLInputElement, showSources: () => void): HTMLElement {
  const sources = button('IPCC sources', showSources);
  sources.className = 'climate-sources';
  sources.setAttribute('aria-label', 'IPCC sources and method');
  return element(
    'div',
    { class: 'climate-options' },
    element('label', {}, agreement, 'Show model agreement'),
    sources,
  );
}

/** Keep the same four buttons focused as the view changes. Their values line up below. */
function comparison(change: Change, clearPlace: () => void) {
  const cells = WARMING_LEVELS.map((level) => ({
    level,
    pick: button(`${String(level)}°C`, () => {
      change({ level });
    }),
    reading: element('span'),
  }));
  const place = element('span');
  const unpin = button('Unpin', clearPlace);
  unpin.className = 'climate-unpin';
  unpin.setAttribute('aria-label', 'Unpin and follow the globe centre');
  const guide = element('p', { class: 'climate-guide' });
  const status = element('p', { class: 'climate-status', role: 'status' });
  const root = element(
    'div',
    { class: 'climate-comparison' },
    element('p', {}, 'Global warming level above 1850–1900'),
    element(
      'div',
      { class: 'climate-row', role: 'group', 'aria-label': 'Global warming level' },
      ...cells.map(({ pick }) => pick),
    ),
    element(
      'div',
      { class: 'climate-local' },
      element('p', { class: 'climate-place' }, place, unpin),
      element(
        'div',
        { class: 'climate-row climate-values', role: 'group', 'aria-label': 'Local annual change' },
        ...cells.map(({ reading }) => reading),
      ),
      status,
      guide,
    ),
  );
  return {
    root,
    update({ selection, point, picked, data, failed }: ClimateView) {
      const { variable } = selection;
      let message = failed ? 'Could not load these projections.' : 'Loading projections…';
      let location = '';
      let footprint = '';
      for (const { level, pick, reading } of cells) {
        const selected = level === selection.level;
        pick.setAttribute('aria-pressed', String(selected));
        reading.classList.toggle('is-selected', selected);
        const map = data?.find((item) => item.level === level && item.variable === variable);
        if (map === undefined) {
          reading.textContent = '—';
          pick.removeAttribute('aria-description');
          continue;
        }
        const sample = sampleWarming(map, point.latitude, point.longitude);
        const value = formatWarming(variable, sample.value);
        reading.textContent = value;
        const evidence = `Mean of ${String(map.models)} simulations over 20-year periods.`;
        pick.setAttribute(
          'aria-description',
          `${value} here. ${evidence} ${AGREEMENT[sample.agreement]}`,
        );
        if (selected) {
          location = coordinates(sample.lat, sample.lon);
          footprint = gridSize(sample.lat) + '. ';
          message = `${evidence} ${AGREEMENT[sample.agreement]}`;
        }
      }
      unpin.hidden = !picked;
      place.textContent = location === '' ? 'Annual change' : `Annual change near ${location}`;
      guide.textContent =
        footprint +
        (picked
          ? 'Tap another place to move the pin.'
          : 'Following the globe centre. Tap to pin a place.');
      if (status.textContent !== message) status.textContent = message;
    },
  };
}

function pages(change: Change) {
  let current: ClimateView | null = null;
  const labels = {
    map: 'Map',
    when: 'When?',
    timeline: 'Timeline',
    coasts: 'Coasts',
    amoc: 'AMOC',
  };
  const items = (['map', 'when', 'timeline', 'coasts', 'amoc'] as const).map((page) => ({
    page,
    pick: button(labels[page], () => {
      // Carry the displayed milestone into the local readout or the other scenarios.
      if (
        current?.selection.page === 'timeline' &&
        current.index &&
        (page === 'map' || page === 'when')
      ) {
        const { scenario, year, level } = current.selection;
        change({ page, level: latestLevel(current.index, scenario, year) ?? level });
      } else change({ page });
    }),
  }));
  return {
    root: element(
      'div',
      { class: 'climate-row climate-pages', role: 'group', 'aria-label': 'Climate view' },
      ...items.map((item) => item.pick),
    ),
    update(view: ClimateView) {
      current = view;
      const { page } = view.selection;
      for (const item of items) item.pick.setAttribute('aria-pressed', String(item.page === page));
    },
  };
}

function mapFields(change: Change) {
  const variables = VARIABLES.map(([variable, name]) => ({
    variable,
    pick: button(name, () => {
      change({ variable });
    }),
    legend: scale(variable),
  }));
  const variablesRow = element(
    'div',
    { class: 'climate-row', role: 'group', 'aria-label': 'Climate variable' },
    ...variables.map(({ pick }) => pick),
  );
  return {
    variablesRow,
    legends: variables.map(({ legend }) => legend),
    update(selection: ClimateSelection) {
      variablesRow.hidden = selection.page !== 'map';
      for (const { variable, pick, legend } of variables) {
        const active = selection.variable === variable;
        pick.setAttribute('aria-pressed', String(active));
        legend.hidden = !active || variablesRow.hidden;
      }
    },
  };
}
function forecasts(change: Change, clearPlace: () => void) {
  let current: ClimateSelection | null = null;
  const place = placePlan(
    (variable) => {
      change({ variable });
    },
    clearPlace,
    (year) => {
      clock.stop();
      change({ year });
    },
    () => {
      if (current?.compare) change({ scenario: current.compare, compare: current.scenario });
    },
    () => {
      clock.stop();
      change({ scenario: 'SSP1-2.6', compare: 'SSP5-8.5' });
    },
  );
  const clock = timeline(change, place.root);
  const paths = timing((scenario) => {
    if (current?.compare === scenario) change({ scenario, compare: current.scenario });
    else change({ scenario });
  });
  const missing = element('p');
  return {
    nodes: [clock.root, paths.root, missing],
    stop: clock.stop,
    update(view: ClimateView) {
      const { selection, index } = view;
      current = selection;
      const { page, scenario, level, compare, year } = selection;
      paths.root.hidden = page !== 'when' || !index;
      clock.root.hidden = page !== 'timeline' || !index;
      if (clock.root.hidden) clock.stop();
      missing.hidden = !!index || (page !== 'timeline' && page !== 'when');
      if (!index) {
        missing.textContent = view.failed
          ? 'Could not load the crossing periods.'
          : 'Loading crossing periods…';
        return;
      }
      if (page === 'when') paths.update(index, level, scenario);
      if (page === 'timeline') {
        const first = {
          ...view,
          year: selection.year,
          scenario,
          level: latestLevel(index, scenario, selection.year),
          variable: selection.variable,
        };
        place.update(
          first,
          compare
            ? { ...first, scenario: compare, level: latestLevel(index, compare, year) }
            : null,
        );
        clock.update(index, selection, view.pathways, view.emissionsFailed, view.warming);
      }
    },
  };
}

export function climatePanel(
  change: Change,
  close: () => void,
  clearPlace: () => void,
  showSources: () => void,
): LayerFactory<ClimateView | null> {
  return (host) => {
    const fields = mapFields(change);
    const compare = comparison(change, clearPlace);
    const agreement = element('input', { type: 'checkbox' });
    agreement.addEventListener('change', () => {
      change({ agreement: agreement.checked });
    });
    const key = agreementKey();
    const nav = pages(change);
    const amoc = amocOutlook();
    const coast = coasts(host);
    const projections = forecasts(change, clearPlace);
    const options = agreementControls(agreement, showSources);
    const root = element(
      'section',
      { class: 'climate-panel', 'aria-label': 'Climate futures', hidden: '' },
      heading(close),
      nav.root,
      fields.variablesRow,
      compare.root,
      ...fields.legends,
      ...projections.nodes,
      options,
      amoc.root,
      coast.root,
      key,
    );
    joinGlobePanels(host.container, root, 0);
    return {
      update(view) {
        amoc.update(view?.selection.page === 'amoc' ? view : null);
        coast.update(view);
        root.hidden = view === null;
        if (view === null) {
          projections.stop();
          return;
        }
        const { page } = view.selection;
        nav.update(view);
        if (root.dataset['page'] !== page) root.scrollTop = 0;
        root.dataset['page'] = page;
        amoc.root.hidden = page !== 'amoc';
        options.hidden = page === 'coasts' || page === 'amoc' || page === 'timeline';
        compare.root.hidden = options.hidden;
        fields.update(view.selection);
        projections.update(view);
        compare.update(view);
        agreement.checked = view.selection.agreement;
        key.hidden = !agreement.checked || page !== 'map';
      },
      dispose() {
        coast.update(null);
        projections.stop();
        root.remove();
      },
    };
  };
}
