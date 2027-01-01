import { coverageKey, groupCoverage } from './coverageKey';
import { showSpikeKey } from './spikeAtlas';
import { stops } from '../../data/societyPlaces';
import { list, selectors, links, visitBalance } from './societySelectors';

import { WORLD_YEARS } from '../../data/worldYears';
import type { GlobeLayer, LayerFactory } from '../../globe/layerHost';
import { societyLayer, type Metabolism } from './societyLayer';
import type { LayerLoad } from '../../state/activeLayers';
import { reportAll, type LoadOnce } from '../../state/loadOnce';
import {
  layerTurned,
  type ViewState,
  type GeoPoint,
  type GlobeCamera,
} from '../../state/viewState';
import { astronomicalYear, formatYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { element as el } from '../../ui/dom';
import { joinGlobePanels, sayOnStrip } from '../../ui/globePanels';
import type { FeatureContext } from '../feature';
import type { EnergyNeeds } from './needs';
import {
  industryYears,
  inSpan,
  nationalYears,
  observations,
  type Sources,
  type Records,
} from './societyData';
import { button, caption, compareRates, planetSupply } from './societyReadings';
import './societyView.css';

type Context = FeatureContext<EnergyNeeds>;

type Stop = (typeof stops)[number];
const date = (year: number) => (year < 1000 ? formatYear(astronomicalYear(year)) : String(year));
function span(year: number, planet: boolean, accounts: boolean) {
  if (accounts) return { first: 1949, last: 2025 };
  if (year >= 1700 && year < 1800) return { first: 1700, last: 1800 };
  if (planet) return WORLD_YEARS;
  if (inSpan(year, industryYears)) return industryYears;
  if (inSpan(year, nationalYears)) return nationalYears;
  if (year >= 600 && year <= 900) return { first: 600, last: 900 };
  return year < 1800
    ? { first: Math.min(-60, year), last: Math.max(200, year) }
    : { first: 1800, last: Math.max(2025, year) };
}
function move(
  context: Context,
  state: ViewState,
  year: number,
  planet: boolean,
  camera: GlobeCamera,
  accounts = false,
) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  context.camera.setCamera(camera, reduce ? 'instant' : 'glide');
  return {
    ...state,
    selection: null,
    projection: 'globe' as const,
    camera,
    time: moveToYear(state.time, astronomicalYear(year)),
    energyView: planet
      ? ('planet' as const)
      : accounts
        ? ('accounts' as const)
        : ('societies' as const),
    yearsWindow: span(year, planet, accounts),
  };
}
function travel(context: Context) {
  let previous: ViewState | null = null;
  return {
    open: () => {
      context.change((state) => {
        previous = state;
        const y = state.time.date.year;
        const year = y > 2025 ? 2025 : y;
        const planet = (state.energyView === 'world' && inSpan(year, WORLD_YEARS)) || year === 2025;
        const stop = stops.find(
          (s) => s.year === (planet ? 2025 : inSpan(year, industryYears) ? 1850 : year),
        );
        const camera =
          stop && (!inSpan(year, nationalYears) || planet)
            ? { target: stop.point, distance: stop.distance ?? 2.1 }
            : state.camera;
        return move(
          context,
          year < 1990 && !planet ? layerTurned(state, 'empires', true) : state,
          year,
          planet,
          camera,
          year >= 1970 && year < 1990,
        );
      }, 'step');
    },
    jump(stop: Stop) {
      context.change(
        (state) =>
          move(
            context,
            layerTurned(state, 'empires', stop.year < 1990),
            stop.year,
            stop.year === 2025,
            {
              target: stop.point,
              distance: stop.distance ?? 2.1,
            },
            stop.year === 1949 || stop.year === 1970,
          ),
        'step',
      );
    },
    fly: (point: GeoPoint) => {
      context.change(
        (state) =>
          move(
            context,
            state,
            state.time.date.year,
            state.energyView === 'planet',
            {
              target: point,
              distance: 2.05,
            },
            state.energyView === 'accounts',
          ),
        'step',
      );
    },
    back: () => {
      const saved = previous;
      if (saved) context.camera.setCamera(saved.camera, 'instant');
      context.change(
        (state) =>
          saved ?? {
            ...state,
            energyView: inSpan(state.time.date.year, nationalYears) ? 'countries' : 'world',
          },
        'step',
      );
    },
    reset() {
      previous = null;
    },
  };
}
type Actions = ReturnType<typeof travel>;

function content(
  state: ViewState,
  s: Sources,
  records: Records,
  body: HTMLElement,
  actions: Actions,
  context: Context,
) {
  const year = state.time.date.year;
  if (state.energyView !== 'planet')
    return compareRates(state, records, body, actions.fly, visitBalance(context, actions, records));
  const world = s.world.value(),
    people = s.people.value();
  return world && people
    ? planetSupply(world, people.worldPopulation, year, body)
    : { marks: [], sectors: [] };
}
function overview(context: Context) {
  context.change((state) => {
    const camera = { ...state.camera, distance: window.innerWidth < 700 ? 6.6 : 5.6 };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    context.camera.setCamera(camera, reduce ? 'instant' : 'glide');
    return { ...state, camera };
  }, 'step');
}
function controls(context: Context, actions: Actions) {
  const legend = el('div', { class: 'energy-legend' });
  const title = el('strong', { class: 'energy-title' });
  const menu = list(
    'Explore metabolism',
    [
      ['', 'Explore another period…'],
      ...stops.map((s): [string, string] => [String(s.year), date(s.year) + ' · ' + s.name]),
    ],
    (value) => {
      const stop = stops.find((s) => String(s.year) === value);
      if (stop) actions.jump(stop);
      menu.value = '';
    },
  );
  const fit = button('Fit globe', () => {
    overview(context);
  });
  const slider = el('input', { type: 'range', 'aria-label': 'Metabolism year' });
  slider.oninput = () => {
    context.yearsTrack.visit(Number(slider.value), {
      first: Number(slider.min),
      last: Number(slider.max),
    });
  };
  const switches = el('div', { class: 'metabolism-switches' });
  const body = el('div', { class: 'metabolism-body' });
  const borders = button('States and empires', () => {
    context.change((s) => layerTurned(s, 'empires', !s.layers.has('empires')), 'step');
  });
  const globe = button('Switch to 3D', () => {
    context.change((s) => ({ ...s, projection: 'globe' }), 'step');
  });
  const panel = el(
    'section',
    {
      class: 'energy-panel metabolism-panel',
      'data-testid': 'society-globe',
      'aria-label': 'Society metabolism',
      hidden: '',
    },
    title,
    legend,
    el('div', { class: 'energy-period' }, menu, fit),
    slider,
    switches,
    globe,
    body,
    el('div', { class: 'metabolism-actions' }, borders, button('Back to energy', actions.back)),
  );
  return { title, legend, fit, slider, switches, body, panel, borders, globe };
}
function heading(state: ViewState) {
  const year = state.time.date.year;
  if (state.energyView === 'accounts') return 'National accounts · ' + date(year);
  const stage =
    state.energyView === 'planet'
      ? 'World supply'
      : inSpan(year, industryYears)
        ? 'Estimated inputs'
        : inSpan(year, nationalYears)
          ? 'Final energy'
          : 'Historical evidence';
  return stage + ' · ' + date(year);
}

function showScale(
  ui: ReturnType<typeof controls>,
  state: ViewState,
  frame: Metabolism,
  records: Records,
) {
  ui.fit.hidden = state.projection !== 'globe' || !records.shapes;
  if (state.energyDisplay === 'coverage' && frame.atlas && state.projection === 'globe') {
    const metric = state.energyBy === 'person' ? 'person' : 'power';
    groupCoverage(ui.switches, records, state.time.date.year, metric);
    ui.legend.replaceChildren(coverageKey(frame.marks));
    return;
  }
  showSpikeKey(ui.legend, state, frame);
}
function view(
  context: Context,
  actions: Actions,
  s: Sources,
  say: (text: string | null) => void,
): LayerFactory<ViewState | null> {
  const read = observations(s);
  const layer = context.globe.addLayer(societyLayer);
  const ui = controls(context, actions);
  return (host) => {
    const { title, slider, switches, body, panel, borders, globe } = ui;
    joinGlobePanels(host.container, panel, 3);
    let key = '';
    return {
      update(state) {
        panel.hidden = state === null;
        if (!state) {
          layer.update(null);
          sayOnStrip(panel, null);
          say(null);
          key = '';
          return;
        }
        const year = state.time.date.year,
          planet = state.energyView === 'planet';
        const records = planet ? { areas: [], cases: [], selected: [] } : read(state);
        const range = span(year, planet, state.energyView === 'accounts');
        slider.min = String(range.first);
        slider.max = String(range.last);
        slider.value = String(year);
        slider.hidden = !inSpan(year, range);
        title.textContent = heading(state);
        const next = [
          state.energyView,
          records.areas.length,
          ...records.selected,
          state.energyBy,
          state.energyBasis,
          state.energyDisplay,
        ].join('/');
        if (next !== key) {
          switches.replaceChildren(
            ...(records.areas.length ? selectors(context, actions, state, records) : []),
          );
          panel.scrollTop = 0;
          key = next;
        }
        for (const step of switches.querySelectorAll('[data-year]'))
          step.setAttribute(
            'aria-pressed',
            String(step.getAttribute('data-year') === String(year)),
          );
        borders.setAttribute('aria-pressed', String(state.layers.has('empires')));
        globe.hidden = state.projection === 'globe';
        body.replaceChildren();
        const frame: Metabolism = content(state, s, records, body, actions, context);
        showScale(ui, state, frame, records);
        layer.update(globe.hidden ? frame : null);
        const loading = reportAll(true, s.needed(year, planet, state.energyView === 'accounts'));
        if (loading)
          body.append(
            caption(loading.state === 'failed' ? 'Some data could not load.' : 'Loading accounts…'),
          );
        else if (!body.childElementCount)
          body.append(
            caption(
              'No observation for this year. Choose another period above. Gaps do not mean zero use.',
            ),
          );
        body.append(links(state, records));
        const line =
          title.textContent +
          ' · ' +
          (body.querySelector('button,strong,summary')?.textContent ?? '');
        sayOnStrip(panel, line);
        say(line);
      },
    };
  };
}

interface Comparison {
  open: () => void;
  show(state: ViewState, on: boolean): void;
  said(): string | null;
  load(): LayerLoad | null;
}

export function societyView(context: Context, s: Sources): Comparison {
  const actions = travel(context);
  let panel: GlobeLayer<ViewState | null> | undefined;
  let shown = '',
    line: string | null = null;
  let needed: LoadOnce<unknown>[] = [];
  return {
    open: actions.open,
    show(input, on) {
      // Older links used societies for national balances before the UN series begins.
      const y = input.time.date.year;
      const state: ViewState =
        input.energyView === 'societies' && y >= 1970 && y < 1990
          ? { ...input, energyView: 'accounts' }
          : input;
      if (!on) {
        if (shown) panel?.update(null);
        shown = '';
        needed = [];
        actions.reset();
        return;
      }
      const { energyView, energyBy, energyBasis, energyArea, energyPeer, location, projection } =
        state;
      const year = state.time.date.year;
      needed = s.needed(year, energyView === 'planet', energyView === 'accounts');
      for (const source of needed) source.want();
      const key = [
        year,
        energyView,
        energyBy,
        energyBasis,
        state.energyDisplay,
        energyArea,
        energyPeer,
        location?.latitude,
        location?.longitude,
        projection,
        state.layers.has('empires'),
        ...needed.map((f) => f.status()),
      ].join('/');
      if (shown === key) return;
      shown = key;
      panel ??= context.globe.addLayer(
        view(context, actions, s, (text) => {
          line = text;
        }),
      );
      panel.update(state);
    },
    said: () => line,
    load: () => reportAll(true, needed),
  };
}
