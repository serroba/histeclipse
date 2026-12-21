/** Compare all four projections at one point. Only the chosen level colours the globe. */
import type { GeoPoint } from '../../core/geo';
import { formatWarming, sampleWarming, type WarmingMap } from '../../data/warmingLevels';
import { WARMING_LEVELS, type WarmingVariable } from '../../data/warmingTypes';
import type { LayerFactory } from '../../globe/layerHost';
import type { ClimateSelection } from '../../state/slices/climate';
import { element } from '../../ui/dom';
import { joinGlobePanels } from '../../ui/globePanels';
import './panel.css';

export interface ClimateView {
  readonly selection: ClimateSelection;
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

function scale(variable: WarmingVariable): HTMLElement {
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

function agreementKey(): HTMLElement {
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

function coordinates(lat: number, lon: number): string {
  const latitude = lat === 0 ? '0°' : `${String(Math.abs(lat))}°${lat < 0 ? 'S' : 'N'}`;
  const longitude = lon === 0 ? '0°' : `${String(Math.abs(lon))}°${lon < 0 ? 'W' : 'E'}`;
  return `${latitude} ${longitude}`;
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
    element('p', { class: 'climate-place' }, place, unpin),
    element(
      'div',
      { class: 'climate-row climate-values', role: 'group', 'aria-label': 'Local annual change' },
      ...cells.map(({ reading }) => reading),
    ),
    status,
    guide,
  );
  return {
    root,
    update({ selection, point, picked, data, failed }: ClimateView) {
      const { variable } = selection;
      let message = failed ? 'Could not load these projections.' : 'Loading projections…';
      let location = '';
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
        pick.setAttribute('aria-description', `${value} here. ${AGREEMENT[sample.agreement]}`);
        if (selected) {
          location = coordinates(sample.lat, sample.lon);
          message = AGREEMENT[sample.agreement];
        }
      }
      unpin.hidden = !picked;
      place.textContent = location === '' ? 'Annual change' : `Annual change near ${location}`;
      guide.textContent = picked
        ? 'Tap another place to move the pin.'
        : 'Following the globe centre. Tap to pin a place.';
      if (status.textContent !== message) status.textContent = message;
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
    const variables = VARIABLES.map(([variable, name]) => ({
      variable,
      pick: button(name, () => {
        change({ variable });
      }),
      legend: scale(variable),
    }));
    const compare = comparison(change, clearPlace);
    const agreement = element('input', { type: 'checkbox' });
    agreement.addEventListener('change', () => {
      change({ agreement: agreement.checked });
    });
    const key = agreementKey();
    const root = element(
      'section',
      { class: 'climate-panel', 'aria-label': 'Climate futures', hidden: '' },
      heading(close),
      element(
        'div',
        { class: 'climate-row', role: 'group', 'aria-label': 'Climate variable' },
        ...variables.map(({ pick }) => pick),
      ),
      compare.root,
      ...variables.map(({ legend }) => legend),
      agreementControls(agreement, showSources),
      key,
    );
    joinGlobePanels(host.container, root, 0);
    return {
      update(view) {
        root.hidden = view === null;
        if (view === null) return;
        for (const { variable, pick, legend } of variables) {
          const active = view.selection.variable === variable;
          pick.setAttribute('aria-pressed', String(active));
          legend.hidden = !active;
        }
        compare.update(view);
        agreement.checked = view.selection.agreement;
        key.hidden = !agreement.checked;
      },
      dispose() {
        root.remove();
      },
    };
  };
}
