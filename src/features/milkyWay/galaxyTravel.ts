import { blackHoleName, OMEGA_CENTAURI } from '../../astro/blackHoleNames';
import { ARMS, galacticName, type Arm } from '../../astro/milkyWay';
import type { WindId } from '../../data/galaxyWinds';
import { momentFromDate, type GlobeCamera, type ViewState } from '../../state/viewState';
import { FLARE_DATE } from '../../state/flareClock';
import { MAGNETAR_START } from '../../state/slices/sheets';
import { GALAXY_VIEW } from '../../state/slices/display';
import { BODY_RADIUS } from '../../globe/bodyRadius';
import { needing } from '../../globe/layerCapabilities';
import type { LayerHost } from '../../globe/layerHost';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import { atMilkyWayOrBeyond, kilometresFrom } from '../../ui/railScale';
import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import { armVantage, stellarVantage } from './armView';
import { centreVantage, fromEarth } from './centreView';
import { clusterVantage } from './cluster/clusterWayIn';

type Stop = Pick<
  ViewState,
  | 'camera'
  | 'focus'
  | 'galactic'
  | 'flare'
  | 'centre'
  | 'outflow'
  | 'on'
  | 'constellation'
  | 'ma'
  | 'close'
  | 'cosmos'
  | 'ageGyr'
  | 'view'
  | 'projection'
>;

/** The whole Galaxy with another's wind drawn on it (`windComparison.ts`), as a place to come back from. */
export const WINDS_VIEW = 'winds';

function destination(state: ViewState): string | null {
  if (state.on !== null) return null;
  if (state.focus === 'sun') return 'sun';
  if (state.focus !== 'earth') return null;
  if (state.outflow !== null) return WINDS_VIEW;
  return state.galactic ?? (state.centre !== null && (state.ma ?? 0) === 0 ? 'centre' : null);
}

/** Track the actual destination even when the phone's drawer changes the projection.
 * Keep intermediate distances out of the saved camera and browser history. */
function markApproach(host: LayerHost<'approaching'>) {
  const { camera, container } = host;
  const distance = element('span');
  const mark = element(
    'div',
    { class: 'galaxy-approach', hidden: '', 'aria-hidden': 'true' },
    distance,
  );
  container.append(mark);
  host.afterRender(() => {
    const target = host.approaching();
    if (target === null && mark.hasAttribute('hidden')) return;
    mark.hidden = target === null;
    container.classList.toggle('galaxy-flying', target !== null);
    if (!target) return;
    const point = target.clone().project(camera);
    mark.style.setProperty('--approach-x', String(50 * (1 + point.x)) + 'vw');
    mark.style.top = String(50 * (1 - point.y)) + '%';
    const km = target.distanceTo(camera.position) * EARTH_RADIUS_KM;
    const text = kilometresFrom(km, '').trim();
    if (distance.textContent !== text) distance.textContent = text;
  });
}

/** What a place leads to, and who is told of it. */
export interface PlaceDoes {
  /** The place the view is at, or none: its story is told beside it. */
  readonly tell: (id: string | null) => void;
  readonly closeUp: (id: string) => void;
  /** Back is on its way to an earlier view, whatever room the panels leave by then. */
  readonly leave: () => void;
}

/** What the bar calls a place. */
function nameOf(id: string | null): string | undefined {
  if (id === 'sun') return 'Sun';
  if (id === 'centre') return 'Sagittarius A*';
  return id === WINDS_VIEW ? 'Black hole winds' : galacticName(id);
}

function visitControls(context: FeatureContext, { tell, closeUp }: PlaceDoes) {
  const back = element('button', { type: 'button' }, '← Back');
  // Named with nothing to open: the view itself tells of it.
  const told = element('strong', { class: 'galaxy-visit-name' });
  const inside = element('button', { type: 'button' }, 'Go in');
  const bar = element('div', { class: 'galaxy-visit', hidden: '' }, back, told, inside);
  const row = element('div', { class: 'galaxy-visit-row' }, bar);
  const controls = context.globe.addLayer(
    needing<string | null, 'approaching'>(['approaching'], (host) => {
      markApproach(host);
      host.container.append(row);
      return {
        update(id) {
          tell(id);
          const name = nameOf(id);
          bar.hidden = name === undefined;
          if (name === undefined || id === null) return;
          bar.dataset['destination'] = id;
          told.textContent = name;
          inside.hidden = id !== OMEGA_CENTAURI.key && blackHoleName(id) === undefined;
          inside.setAttribute('aria-label', 'Go in to ' + name);
          inside.onclick = () => {
            closeUp(id);
          };
        },
      };
    }),
  );

  return { back, controls };
}

function savedStop({
  camera,
  focus,
  on,
  constellation,
  ma,
  galactic,
  flare,
  centre,
  outflow,
  close,
  cosmos,
  ageGyr,
  view,
  projection,
}: ViewState): Stop {
  return {
    camera,
    focus,
    on,
    constellation,
    ma,
    galactic,
    flare,
    centre,
    outflow,
    close,
    cosmos,
    ageGyr,
    view,
    projection,
  };
}

function arrive(
  state: ViewState,
  id: string,
  camera: GlobeCamera | undefined,
  arm: Arm | undefined,
  centre: ViewState['centre'],
): ViewState {
  return {
    ...state,
    ...GALAXY_VIEW,
    close: null,
    cosmos: null,
    ageGyr: null,
    focus: id === 'sun' ? 'sun' : 'earth',
    ma: arm ? state.ma : null,
    time: id === 'flare' ? momentFromDate(new Date(FLARE_DATE)) : state.time,
    flare: id === 'flare' ? MAGNETAR_START : null,
    galactic: centre || id === 'sun' ? null : id,
    centre,
    camera: camera ?? state.camera,
  };
}

/** Where one tap on `id` ends: a black hole's all the way in, past its ring. The way back out
 * stops at the ring. Omega Centauri's ends at the whole cluster, its story beside it. An arm,
 * the Sun and the flare have no close-up. */
function landing(id: string): ViewState['centre'] | 'close-up' {
  if (id === 'centre') return 'sgra';
  return blackHoleName(id) === undefined ? null : 'close-up';
}

interface GalaxyTravel {
  show(state: ViewState): void;
  readonly back: () => void;
  readonly goInside: (centre?: 'sgra' | 'eht') => void;
  /** One history step to a close-up, with its own system selected when the reader leaves. */
  readonly visitHole: (key: string) => void;
  /** See how far another galaxy's wind would reach here, from `camera`. */
  readonly compare: (wind: WindId, camera: GlobeCamera | null) => void;
  pick(id: string): void;
}

/** Where to stand for a place that is no arm. */
function vantage(
  id: string,
  centre: ViewState['centre'],
  { camera, focus }: ViewState,
): GlobeCamera | undefined {
  if (centre) return centre === 'eht' ? fromEarth() : centreVantage();
  if (id === OMEGA_CENTAURI.key) return clusterVantage();
  if (id !== 'sun') return stellarVantage();
  // The ordinary body flight chooses the Earth-facing side of the Sun.
  return focus === 'sun' ? { ...camera, distance: 4 } : undefined;
}

/** The whole Galaxy today, with `wind` drawn on it. */
const underWind = (state: ViewState, wind: WindId, camera: GlobeCamera | null): ViewState => ({
  ...arrive(state, WINDS_VIEW, camera ?? undefined, undefined, null),
  galactic: null,
  outflow: wind,
});

/** The Sun is a body with distances in solar radii. The camera rig handles
 * leaving the other destinations, which are points measured in Earth radii. */
function onLeavingSun(
  { onCameraChange }: FeatureContext<'camera'>['camera'],
  there: () => boolean,
  leave: () => void,
): void {
  onCameraChange(({ distance }, focus) => {
    if (!there() || focus !== 'sun' || !atMilkyWayOrBeyond('sun', distance)) return;
    queueMicrotask(() => {
      if (there()) leave();
    });
  });
}

/** Keep the scene interactive: nothing opens over it, and each place is told of beside it. */
export function galaxyTravel(
  context: FeatureContext<'camera'>,
  overview: () => void,
  does: PlaceDoes,
): GalaxyTravel {
  const { back, controls } = visitControls(context, does);
  let active: string | null = null;
  // Capture at the moment of the tap. Dragging and zooming do not redraw the feature.
  const trail: { id: string; stop: Stop & Partial<Pick<ViewState, 'time'>> }[] = [];
  function visit(id: string, view: ViewState['centre'] | 'close-up' = null) {
    const arm = ARMS.find((each) => each.id === id);
    const centre = view === 'close-up' ? null : view;
    const hole = view === 'close-up' ? id : null;
    let camera: GlobeCamera | undefined;
    context.change((state) => {
      if (destination(state) !== id || id === 'sun') {
        const stop = savedStop(state);
        trail.push({ id, stop: id === 'flare' ? { ...stop, time: state.time } : stop });
      }
      camera = arm ? armVantage(arm) : vantage(id, centre, state);
      return { ...arrive(state, id, camera, arm, centre), hole };
    }, 'step');
    if (camera) context.camera.setCamera(camera);
    // The Sun can already be in focus when the reader zooms out to the Galaxy.
    active = id;
    back.textContent = '← Back';
    controls.update(id);
  }

  function returnToView() {
    const previous = trail.pop();
    if (!previous) {
      overview();
      return;
    }
    const { stop } = previous;
    does.leave();
    // Back can interrupt a direct trip before its close-up has loaded.
    context.change((state) => ({ ...state, ...stop, hole: null }));
    context.camera.setCamera(stop.camera);
    if (stop.focus === 'sun' && trail.length === 0) {
      active = null;
      controls.update(null);
    }
  }
  back.addEventListener('click', returnToView);
  const atSun = () => active === 'sun';
  onLeavingSun(context.camera, atSun, () => {
    const from = trail.at(-1)?.stop;
    if (from && from.camera.distance * BODY_RADIUS[from.focus] > 1e12) returnToView();
    else overview();
  });

  return {
    show(state: ViewState) {
      const id = destination(state);
      while (trail.length > 0 && trail.at(-1)?.id !== id) trail.pop();
      const previous = trail.at(-1);
      const visible =
        state.mode === 'globe' && state.view === 'free' && (id !== 'sun' || previous !== undefined);
      back.textContent = previous ? '← Back' : '← Milky Way';
      active = visible ? id : null;
      controls.update(active);
    },
    back: returnToView,
    goInside: (centre: 'sgra' | 'eht' = 'sgra') => {
      visit('centre', centre);
    },
    visitHole(key) {
      visit(key, 'close-up');
    },
    compare(wind, camera) {
      context.change((state) => {
        if (destination(state) !== WINDS_VIEW)
          trail.push({ id: WINDS_VIEW, stop: savedStop(state) });
        return underWind(state, wind, camera);
      }, 'step');
      if (camera !== null) context.camera.setCamera(camera);
    },
    pick(id: string) {
      if (id === 'centre' || id === 'sun' || galacticName(id) !== undefined) visit(id, landing(id));
    },
  };
}
