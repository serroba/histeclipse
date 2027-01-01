import { pairChart } from './pairChart';
import { displayFor } from '../../state/slices/energy';
import { showGap } from './societyGaps';
import { coverageKey, groupCoverage } from './coverageKey';
import { showSpikeKey } from './spikeAtlas';
import {
  stops,
  industryYears,
  nationalYears,
  accountYears,
  inSpan,
  societySpan,
} from '../../data/societyPlaces';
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
import { astronomicalYear } from '../../time/year';
import { date, destination } from './societyEntry';
import { moveToYear } from '../../time/yearInput';
import { element as el } from '../../ui/dom';
import { joinGlobePanels, sayOnStrip } from '../../ui/globePanels';
import type { FeatureContext } from '../feature';
import type { EnergyNeeds } from './needs';
import { observations, type Sources, type Records } from './societyData';
import { button, caption, compareRates, planetSupply, type Pair } from './societyReadings';
import './societyView.css';

type Context = FeatureContext<EnergyNeeds>;

type Stop = (typeof stops)[number];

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
    yearsWindow: planet ? WORLD_YEARS : accounts ? accountYears : societySpan(year),
  };
}
function travel(context: Context, chapters: HTMLElement) {
  let previous: ViewState | null = null;
  return {
    chapters,
    open: () => {
      context.change((state) => {
        previous = state;
        const { year, planet, stop, accounts } = destination(
          state.time.date.year,
          state.energyView,
        );
        const camera = stop ? { target: stop.point, distance: stop.distance ?? 2.1 } : state.camera;
        return move(
          context,
          year < 1990 && !planet ? layerTurned(state, 'empires', true) : state,
          year,
          planet,
          camera,
          accounts,
        );
      }, 'step');
    },
    jump(stop: Stop) {
      context.change(
        (state) =>
          move(
            context,
            layerTurned(
              { ...state, energyChapter: null, explore: null },
              'empires',
              stop.year < 1990,
            ),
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
      context.change((state) => {
        const camera = { target: point, distance: 2.05 };
        context.camera.setCamera(
          camera,
          window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'glide',
        );
        return { ...state, selection: null, camera, projection: 'globe' };
      }, 'step');
    },
    back: () => {
      const saved = previous;
      if (saved) context.camera.setCamera(saved.camera, 'instant');
      context.change(
        (state) =>
          saved ?? {
            ...state,
            energyChapter: null,
            explore: null,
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
  readings: Pair,
) {
  const year = state.time.date.year;
  if (state.energyView !== 'planet')
    return compareRates(
      state,
      records,
      body,
      actions.fly,
      visitBalance(context, actions, records),
      readings,
    );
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
function controls(context: Context, actions: Actions, sources: Sources) {
  const chart = pairChart((year, range) => {
    context.yearsTrack.visit(year, range);
  }, sources);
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
  const switches = el('div', { class: 'metabolism-switches' });
  const body = el('div', { class: 'metabolism-body' });
  const pair = el('div', { class: 'metabolism-pair' });
  const settings = el(
    'details',
    { class: 'metabolism-settings' },
    el('summary', {}, 'Measure, display and areas'),
    switches,
  );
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
    pair,
    chart.root,
    actions.chapters,
    legend,
    el('div', { class: 'energy-period' }, menu, fit),
    settings,
    globe,
    body,
    el('div', { class: 'metabolism-actions' }, borders, button('Back to energy', actions.back)),
  );
  return { chart, title, legend, fit, pair, settings, switches, body, panel, borders, globe };
}
function heading(state: ViewState) {
  const year = state.time.date.year;
  if (state.energyView === 'accounts') return 'National accounts · ' + date(year);
  if (state.energyView === 'planet') return 'World supply · ' + date(year);
  if (inSpan(year, industryYears)) {
    const basis = { all: 'Estimated inputs', fuels: 'Excl. food and feed', coal: 'Coal only' }[
      state.energyBasis
    ];
    return basis + ' · ' + date(year);
  }
  const stage = inSpan(year, nationalYears) ? 'Final energy' : 'Historical evidence';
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
  const ui = controls(context, actions, s);
  return (host) => {
    const { title, pair, settings, switches, body, panel, borders, globe } = ui;
    joinGlobePanels(host.container, panel, 3);
    let key = '';
    return {
      update(state) {
        panel.hidden = state === null;
        if (!state) {
          ui.chart.root.open = false;
          layer.update(null);
          sayOnStrip(panel, null);
          say(null);
          key = '';
          return;
        }
        const year = state.time.date.year,
          planet = state.energyView === 'planet';
        const records = planet ? { areas: [], cases: [], selected: [] } : read(state);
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
          settings.hidden = records.areas.length === 0;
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
        const readings: Pair = { rows: [], values: [] };
        const frame: Metabolism = content(state, s, records, body, actions, context, readings);
        pair.replaceChildren(...readings.rows);
        ui.chart.show(state, records);
        showScale(ui, state, frame, records);
        layer.update(globe.hidden ? frame : null);
        const loading = reportAll(true, s.needed(year, planet, state.energyView === 'accounts'));
        if (loading)
          body.append(
            caption(loading.state === 'failed' ? 'Some data could not load.' : 'Loading accounts…'),
          );
        else if (!body.childElementCount) showGap(state, body, context.yearsTrack);
        body.append(links(state, records));
        const line = readings.values.length
          ? [
              title.textContent + (state.energyBy === 'person' ? ' · W/person' : ' · GW'),
              ...readings.values,
            ].join('\n')
          : title.textContent +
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

export function societyView(context: Context, s: Sources, chapters: HTMLElement): Comparison {
  const actions = travel(context, chapters);
  let panel: GlobeLayer<ViewState | null> | undefined;
  let shown = '',
    line: string | null = null;
  let needed: LoadOnce<unknown>[] = [];
  return {
    open: actions.open,
    show(raw, on) {
      const input = { ...raw, energyDisplay: displayFor(raw) };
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
