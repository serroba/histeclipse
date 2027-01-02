import type { WindId } from '../../data/galaxyWinds';
import { TODAY } from '../../astro/expansion';
import { IDENTITY } from '../../astro/matrix';
import { webbTarget } from '../../data/webbGalaxies';
import { retryUniverse } from '../../data/scientificSources';
import type { EarlyStageId } from '../../deepTime/beforeLight';
import { galaxiesShown, lightConeMly } from '../../deepTime/cosmicTime';
import type { Matrix3 } from '../../astro/matrix';
import { KM_PER_MLY, behindModel, projection } from '../../globe/galaxyProjection';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import { element } from '../../ui/dom';
import { glowLayer } from './beforeLightGlow';
import { distanceBeside } from './besideKnob';
import { cmbSphere } from './cmbSphere';
import { galaxyPoints } from './galaxyPoints';
import { famousSky } from './famousSky';
import { famousByKey, type FamousObject } from './famousObjects';
import { cameraAlong, closeCamera, targetCamera, type Target } from './galaxyViews';
import {
  famousClose,
  famousCloseTarget,
  neighbourClose,
  neighbourCloseTarget,
} from './closeTargets';
import { QUINTET } from './galaxyVolumeView';
import { heartInView, type HeartInView } from './heart/heartInView';
import { aroundGroup, quintetControls } from './quintetControls';
import { FOREGROUND } from './quintetDistances';
import { lightFollower } from './light/follow';
import { followedLight } from './light/followLight';
import { sightLine } from './sightLine';
import { type CloseTarget, closeKey, followsLight, GALAXY_VIEW } from '../../state/slices/display';
import type { ViewState } from '../../state/viewState';
import { NEIGHBOURS, type Neighbour } from './neighbours';
import { neighbourSky } from './neighbourSky';
import { nearbyControls } from './nearbyPanel';
import { SURVEY, type SpaceContext } from './outerLayer';
import { skyCoverage } from './skyCoverage';
import { pickedZoom, wayInTo } from './pickedZoom';
import { taps } from './taps';
import { surveySky } from './surveySky';
import '../../ui/told/corner.css';
import './outerSpace.css';

type Select = (key: string | null) => void;

/** What a tap among the galaxies leads to. */
export interface SpaceGoes {
  readonly select: Select;
  /** See a galaxy's wind drawn on ours. */
  readonly compare: (wind: WindId) => void;
}

function surface(host: LayerHost) {
  const canvas = element('canvas', { 'aria-hidden': 'true' });
  const root = element('div', { class: 'outside-sky', hidden: '' }, canvas);
  const notes = element('section', { class: 'sky-notes', 'aria-label': 'Galaxies' });
  const nearby = element('div');
  const survey = element('div');
  notes.append(nearby, survey);
  root.append(notes);
  host.container.append(root);
  let last: Projection | null = null;
  function invalidate() {
    last = null;
    host.requestRender();
  }
  /** Another frame, keeping the canvas as drawn: for the GPU's points as they fade. */
  function frame() {
    host.requestRender();
  }
  function begin(view: Projection) {
    const { width, height, matrix } = view;
    const same = last?.width === width && last.height === height && matrix.equals(last.matrix);
    // The distance moves to the knob as the stops' names fade, the camera at rest: the names
    // that kept clear of it are laid out again.
    if (same && JSON.stringify(last?.taken) === JSON.stringify(view.taken)) return null;
    last = view;
    const dpr = Math.min(2, window.devicePixelRatio);
    const w = Math.round(width * dpr),
      h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx?.clearRect(0, 0, width, height);
    return ctx;
  }
  return { root, canvas, notes, nearby, survey, invalidate, frame, begin, before: glowLayer(root) };
}

/**
 * Go to a body beyond the Galaxy (#2036): for a close-up, select it and turn the camera round it
 * from `standOff` beyond it; for one too near for that, look past it from Earth, as before.
 */
function goTo(
  context: SpaceContext,
  width: number,
  to: { close: CloseTarget | null; target: Target },
  turned: Matrix3,
) {
  const { close, target } = to;
  if (close === null) {
    context.camera.setCamera(targetCamera(width, target, turned));
    return;
  }
  const camera = closeCamera(width, target);
  const cosmos = closeKey(close);
  context.change(
    (state) => ({
      ...state,
      ...GALAXY_VIEW,
      cosmos,
      ageGyr: null,
      cosmicScale: 'physical',
      close,
      camera,
    }),
    'step',
  );
  context.camera.setCamera(camera);
}

/** Tap a galaxy or its label at any scale to fly to the same view as the picker. */
function chooseLandmark(select: Select, focus: (item: Neighbour) => void) {
  return (key: string | null) => {
    const item = NEIGHBOURS.find((g) => 'galaxy-' + g.id === key);
    if (!item || neighbourClose(item) === null) select(key);
    if (item) focus(item);
  };
}

/** A transparent paint pass on the same moving camera. Pointer, pinch, wheel and keyboard
 * navigation remain with the globe. Only the names and the inspector receive input. */
interface OuterSpace {
  /** Draw for a camera `distance` away, `ageGyr` after the Big Bang (#1950): `observed`, only
   * the galaxies on the past light cone then (#1953); `closeUp`, turning round the selection
   * (#2036), its card showing how each part of it is known (#2037); `cosmicScale`, how space is
   * drawn while a light is followed (`light/`). */
  draw(
    distance: number,
    key: string | null,
    orientation: Matrix3,
    ageGyr: number,
    observed: boolean,
    closeUp?: boolean,
    travelling?: boolean,
    cosmicScale?: ViewState['cosmicScale'],
  ): void;
  /** Fill the view with a modelled stage's glow before the oldest light, or clear it (#1954). */
  before(id: EarlyStageId | null): void;
  hide(): void;
  dispose(): void;
}

/**
 * How the universe's clock lights today's galaxies at `ageGyr`: they fade before they formed
 * (#1950); as we observe them, the survey's points light only on the past light cone's shell
 * instead, at full brightness (#1953).
 */
function clockLight(ageGyr: number, observed: boolean) {
  const formed = galaxiesShown(ageGyr);
  const shell = observed ? lightConeMly(ageGyr) : undefined;
  return { formed, shell, lit: shell === undefined ? formed : 1 };
}

function waveButton(context: SpaceContext) {
  const wave = element('button', { type: 'button' }, 'Follow the gravitational wave to Earth');
  wave.onclick = () => {
    context.change((state) => ({ ...state, wave: 'gw170817', waveChapter: 'journey' }), 'step');
  };
  const follow = element('div', { class: 'sky-actions' }, wave);
  return follow;
}

/** Named galaxies and their controls use the orientation of the latest frame. */
function landmarks(
  host: LayerHost,
  context: SpaceContext,
  { select, compare }: SpaceGoes,
  { root, notes, nearby, invalidate }: ReturnType<typeof surface>,
  orientation: () => Matrix3,
) {
  const go = (to: { close: CloseTarget | null; target: Target }) => {
    goTo(context, host.container.clientWidth, to, orientation());
  };
  const focus = (item: Neighbour) => {
    go({ close: neighbourClose(item), target: neighbourCloseTarget(item) });
  };
  const visit = (item: FamousObject) => {
    go({ close: famousClose(item), target: famousCloseTarget(item) });
  };
  const toGroup = sightLine('Go on to the other four', () => {
    const item = famousByKey('famous-' + QUINTET);
    if (item !== undefined) visit(item);
  });
  const toFront = () => {
    const item = NEIGHBOURS.find(({ id }) => id === FOREGROUND);
    if (item !== undefined) focus(item);
  };
  const picture = heartInView(host, context, notes, invalidate);
  const sky = neighbourSky(root, chooseLandmark(select, focus), () => {
    select(null);
    context.camera.setCamera(cameraAlong([0, 0, 1], 240000, orientation()));
  });
  const follow = waveButton(context);
  const info = nearbyControls(
    nearby,
    select,
    focus,
    (view, frame, item) => {
      const target = neighbourCloseTarget(item);
      const [x, y, z] = frame.axes[1];
      const direction = view === 'face' ? frame.axes[2] : ([-x, -y, -z] as const);
      const room =
        view === 'face' && host.container.clientHeight < host.container.clientWidth * 1.35
          ? 1.27
          : 1;
      const camera =
        view === 'earth'
          ? closeCamera(host.container.clientWidth, target)
          : cameraAlong(direction, room * target.standOff * 1e6, IDENTITY);
      context.camera.setCamera(camera);
    },
    (item) => (item.id === 'ngc4993' ? [follow] : item.id === FOREGROUND ? [toGroup] : []),
    (item) => picture.entrance(item.id),
  );
  const famous = famousSky(root, notes, select, visit, compare, {
    controls: quintetControls(
      (view) => {
        const item = famousByKey('famous-' + QUINTET);
        if (item === undefined) return;
        const target = famousCloseTarget(item);
        context.camera.setCamera(
          view === 'earth'
            ? closeCamera(host.container.clientWidth, target)
            : cameraAlong(aroundGroup(target, view), target.standOff * 1e6, IDENTITY),
        );
      },
      picture.setIntruder,
      toFront,
    ),
    sight: sightLine('Go to NGC 7320', toFront),
    entrance: picture.entrance,
  });
  return { sky, info, famous, picture, into: (key: string | null) => wayInTo(key, visit, focus) };
}

function surveyFlight(host: LayerHost, context: SpaceContext, orientation: () => Matrix3) {
  return (target: Target, surveyTarget = false) => {
    const camera = targetCamera(host.container.clientWidth, target, orientation());
    context.change(
      (state) => ({
        ...state,
        ...GALAXY_VIEW,
        close: null,
        camera,
        cosmos: surveyTarget ? state.cosmos : null,
      }),
      'step',
    );
    context.camera.setCamera(camera);
  };
}

function reveal(root: HTMLElement, container: HTMLElement) {
  if (root.hidden !== true) return;
  root.hidden = false;
  container.dataset['extragalactic'] = 'true';
}

function hideSky(
  { root, invalidate }: ReturnType<typeof surface>,
  picture: HeartInView,
  strip: ReturnType<typeof surveySky>,
  host: LayerHost,
  context: SpaceContext,
  offer: ReturnType<typeof pickedZoom>,
) {
  function hide() {
    if (root.hidden === true) return;
    root.hidden = true;
    offer(null);
    picture.releaseStellar();
    retryUniverse(context.fetchJson);
    delete host.container.dataset['extragalactic'];
    strip.hide();
    invalidate();
  }
  return hide;
}

/** The body or survey `cosmos` selects: none for a light followed, whose background they are. */
const bodyOf = (cosmos: string | null): string | null => (followsLight(cosmos) ? null : cosmos);

/** Whether zooming in goes to what is picked: not to what the camera turns round already, nor in
 * a universe the clock has turned back, which going there would end. */
const goesIn = (closeUp = false, travelling = false, ageGyr: number): boolean =>
  !closeUp && !travelling && ageGyr === TODAY;

/** Whether the survey's strip is open, or a region or galaxy of it selected. */
function surveyOpen(survey: HTMLElement, key: string | null): boolean {
  return key?.startsWith('desi-') === true || survey.querySelector('details[open]') !== null;
}

/** A tap finds a galaxy near ours, or one of the survey's. Gives back how to stop listening. */
function tapped(
  host: LayerHost,
  { root, survey }: ReturnType<typeof surface>,
  sky: ReturnType<typeof neighbourSky>,
  strip: ReturnType<typeof surveySky>,
) {
  return taps(host.container, (x, y) => {
    const away = root.hasAttribute('data-flight') || root.hidden === true;
    if (away || sky.hit(x, y) || survey.hidden === true) return;
    strip.hit(x, y);
  });
}

export function outerSpace(host: LayerHost, context: SpaceContext, goes: SpaceGoes): OuterSpace {
  const surfaceView = surface(host);
  const { root, canvas, notes, nearby, survey, invalidate, frame, begin, before } = surfaceView;
  const points = galaxyPoints(host);
  const oldest = cmbSphere(host, context.base);
  let turned: Matrix3;
  const fly = surveyFlight(host, context, () => turned);
  const follow = lightFollower(context, () => turned);
  const { fetchJson } = context;
  const coverage = skyCoverage(notes, fetchJson, invalidate, root, points, frame, fly, follow);
  let previous: string | null = null;
  const named = landmarks(host, context, goes, surfaceView, () => turned);
  const { sky, info, famous, picture, into } = named;
  const offer = pickedZoom(host.container, context.zoomRail);
  const strip = surveySky(survey, fetchJson, goes.select, invalidate, (target) => {
    fly(target, true);
  });
  const detach = tapped(host, surfaceView, sky, strip);
  const followed = followedLight(context, surfaceView, () => turned, goes.select);
  const hide = hideSky(surfaceView, picture, strip, host, context, offer);
  return {
    draw(distance, cosmos, orientation, ageGyr, observed, closeUp, travelling, cosmicScale) {
      turned = orientation;
      const key = bodyOf(cosmos);
      const seen = projection(host, ageGyr, cosmicScale === 'comoving');
      const range = (distance * EARTH_RADIUS_KM) / KM_PER_MLY;
      const { formed, shell, lit } = clockLight(ageGyr, observed);
      // By style object, as the CSP asks.
      canvas.style.opacity = String(formed);
      if (!seen) return;
      const view = { ...seen, taken: distanceBeside(host.container) };
      reveal(root, host.container);
      // Keep the catalogue under the wave without opening surveys on a fly-through.
      root.toggleAttribute('data-flight', travelling === true);
      offer(goesIn(closeUp, travelling, ageGyr) ? into(key) : null);
      if (travelling === true) {
        const ctx = begin(view);
        if (ctx) sky.draw(ctx, view, distance, null);
        return;
      }
      const far = distance > SURVEY;
      const following = followed.draw(view, range, cosmos, { ageGyr, observed, cosmicScale });
      nearby.hidden = far;
      survey.hidden = !far || following;
      if (cosmos !== previous) invalidate();
      previous = cosmos;
      famous.show(key, closeUp === true);
      const viewer = far ? strip.update(key) : undefined;
      const target = viewer?.snapshot().cosmos ?? key;
      const isolated = /^desi-[0-4]-[0-2](?:-|$)/.test(target ?? '');
      // The globe has just redrawn under them: the GPU points go on every frame.
      oldest.draw(view, range, ageGyr);
      coverage.paint(view, distance, isolated, lit, shell);
      const pictured = picture.draw(view, key, ageGyr);
      if (!far) {
        strip.hide();
        info(key, closeUp === true, picture.discFrame());
      }
      const ctx = begin(view);
      if (!ctx) return;
      coverage.draw(ctx, view, distance, isolated, ageGyr, webbTarget(key)?.id, following);
      viewer?.draw(ctx, view, surveyOpen(survey, key));
      const names = sky.draw(ctx, behindModel(view, host.container), distance, key, pictured);
      picture.paint(ctx, view);
      famous.draw(view, range, key, formed, pictured, names);
    },
    before,
    hide,
    dispose() {
      hide();
      for (const part of [coverage, points, picture, oldest]) part.dispose();
      detach();
      root.remove();
    },
  };
}
