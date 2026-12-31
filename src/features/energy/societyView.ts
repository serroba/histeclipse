import { stops } from '../../data/societyPlaces';
import { list, selectors } from './societySelectors';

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
import { button, caption, compareRates, link, planetSupply } from './societyReadings';
import './societyView.css';

type Context = FeatureContext<EnergyNeeds>;

type Stop = (typeof stops)[number];
const date = (year: number) => (year < 1000 ? formatYear(astronomicalYear(year)) : String(year));
function span(year: number, planet: boolean) {
  if (planet) return WORLD_YEARS;
  if (inSpan(year, industryYears)) return industryYears;
  if (inSpan(year, nationalYears)) return nationalYears;
  if (year >= 600 && year <= 850) return { first: 600, last: 850 };
  return year < 1800
    ? { first: Math.min(-60, year), last: Math.max(138, year) }
    : { first: 1800, last: Math.max(2025, year) };
}
function travel(context: Context) {
  let previous: ViewState | null = null;
  function move(state: ViewState, year: number, planet: boolean, camera: GlobeCamera) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    context.camera.setCamera(camera, reduce ? 'instant' : 'glide');
    return {
      ...state,
      selection: null,
      projection: 'globe' as const,
      camera,
      time: moveToYear(state.time, astronomicalYear(year)),
      energyView: planet ? ('planet' as const) : ('societies' as const),
      yearsWindow: span(year, planet),
    };
  }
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
          year < 1990 && !planet ? layerTurned(state, 'empires', true) : state,
          year,
          planet,
          camera,
        );
      }, 'step');
    },
    jump(stop: Stop) {
      context.change(
        (state) =>
          move(layerTurned(state, 'empires', stop.year < 1990), stop.year, stop.year === 2025, {
            target: stop.point,
            distance: stop.distance ?? 2.1,
          }),
        'step',
      );
    },
    fly: (point: GeoPoint) => {
      context.change(
        (state) =>
          move(state, state.time.date.year, state.energyView === 'planet', {
            target: point,
            distance: 2.05,
          }),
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

function links(state: ViewState, { areas, selected, cases }: Records) {
  const year = state.time.date.year,
    planet = state.energyView === 'planet';
  const view = planet
    ? 'world'
    : areas.length === 2
      ? 'industry'
      : areas.length
        ? 'final'
        : 'history';
  const params = new URLSearchParams({
    view,
    year: String(year),
    metric: state.energyBy === 'person' ? 'person' : 'power',
  });
  if (view === 'industry') params.set('basis', state.energyBasis);
  if (view === 'final')
    selected.forEach((id, i) => {
      params.set(i === 0 ? 'a' : 'b', id);
    });
  if (view === 'history' && cases[0]) params.set('a', cases[0].id);
  return el(
    'div',
    { class: 'energy-source' },
    link(
      'compare/?' + params.toString(),
      view === 'history' ? 'Compare accounts ↗' : 'Charts and methods ↗',
    ),
    ' · ',
    link(
      planet
        ? 'data/#world-energy'
        : view === 'final'
          ? 'data/#energy-metabolism'
          : 'downloads/comparison/sources.txt',
      'Credits ↗',
    ),
  );
}

function content(
  state: ViewState,
  s: Sources,
  records: Records,
  body: HTMLElement,
  actions: Actions,
) {
  const year = state.time.date.year;
  if (state.energyView !== 'planet') return compareRates(state, records, body, actions.fly);
  const world = s.world.value(),
    people = s.people.value();
  return world && people
    ? planetSupply(world, people.worldPopulation, year, body)
    : { marks: [], sectors: [] };
}
function controls(context: Context, actions: Actions) {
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
    menu,
    slider,
    switches,
    globe,
    body,
    el('div', { class: 'metabolism-actions' }, borders, button('Back to energy', actions.back)),
  );
  return { title, slider, switches, body, panel, borders, globe };
}
function heading(state: ViewState) {
  const year = state.time.date.year;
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
        const range = span(year, planet);
        slider.min = String(range.first);
        slider.max = String(range.last);
        slider.value = String(year);
        slider.hidden = !inSpan(year, range);
        title.textContent = heading(state);
        const next = [
          planet,
          records.areas.length,
          ...records.selected,
          state.energyBy,
          state.energyBasis,
        ].join('/');
        if (next !== key) {
          switches.replaceChildren(
            ...(records.areas.length ? selectors(context, actions, state, records) : []),
          );
          panel.scrollTop = 0;
          key = next;
        }
        borders.setAttribute('aria-pressed', String(state.layers.has('empires')));
        globe.hidden = state.projection === 'globe';
        body.replaceChildren();
        const frame: Metabolism = content(state, s, records, body, actions);
        layer.update(globe.hidden ? frame : null);
        const loading = reportAll(true, s.needed(year, planet));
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
    show(state, on) {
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
      needed = s.needed(year, energyView === 'planet');
      for (const source of needed) source.want();
      const key = [
        year,
        energyView,
        energyBy,
        energyBasis,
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
