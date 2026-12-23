import { IDENTITY } from '../../astro/matrix';
import { webbTarget } from '../../data/webbGalaxies';
import { retryUniverse } from '../../data/scientificSources';
import { type EarlyStageId, earlyGlow } from '../../deepTime/beforeLight';
import { TODAY } from '../../astro/expansion';
import { galaxiesShown, lightConeMly } from '../../deepTime/cosmicTime';
import type { Matrix3 } from '../../astro/matrix';
import { KM_PER_MLY, projection, type Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import { element } from '../../ui/dom';
import { cmbSphere } from './cmbSphere';
import { galaxyPoints } from './galaxyPoints';
import { famousSky } from './famousSky';
import { famousByKey } from './famousObjects';
import { cameraAlong, closeCamera, targetCamera, type Target } from './galaxyViews';
import {
  famousClose,
  famousCloseTarget,
  famousInSpace,
  neighbourClose,
  neighbourCloseTarget,
  neighbourInSpace,
} from './closeTargets';
import { shownInView } from './galaxyVolumeView';
import type { Shown } from './picturePass';
import { type CloseTarget, closeKey, GALAXY_VIEW } from '../../state/slices/display';
import { NEIGHBOURS, type Neighbour } from './neighbours';
import { neighbourSky } from './neighbourSky';
import { nearbyControls } from './nearbyPanel';
import { SURVEY, type SpaceContext } from './outerLayer';
import { skyCoverage } from './skyCoverage';
import { surveySky } from './surveySky';
import './outerSpace.css';

type Select = (key: string | null) => void;
function taps(container: HTMLElement, hit: (x: number, y: number) => void) {
  let x = 0,
    y = 0;
  function down(event: PointerEvent) {
    x = event.clientX;
    y = event.clientY;
  }
  function click(event: MouseEvent) {
    if (
      !(event.target instanceof HTMLCanvasElement) ||
      Math.hypot(event.clientX - x, event.clientY - y) > 5
    )
      return;
    const box = container.getBoundingClientRect();
    hit(event.clientX - box.left, event.clientY - box.top);
  }
  container.addEventListener('pointerdown', down, true);
  container.addEventListener('click', click, true);
  return () => {
    container.removeEventListener('pointerdown', down, true);
    container.removeEventListener('click', click, true);
  };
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
    if (last?.width === width && last.height === height && matrix.equals(last.matrix)) return null;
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
 * Before the oldest light no light travelled far (#1954): the view is filled, everywhere, with
 * the glow of the stage picked, its colour and brightness from the model. Labelled as modelled.
 */
function glowLayer(root: HTMLElement) {
  const glow = element(
    'div',
    { class: 'before-light', hidden: '' },
    element('span', { class: 'before-light-label' }, 'Modelled: no light from here reaches us'),
  );
  root.append(glow);
  let shown: EarlyStageId | null = null;
  return (id: EarlyStageId | null) => {
    if (id === shown) return;
    shown = id;
    glow.hidden = id === null;
    if (id === null) return;
    const { colour, alpha } = earlyGlow(id);
    const [r, g, b] = colour.map((channel) => Math.round(channel * 255));
    // By style object, as the CSP asks.
    glow.style.backgroundColor = `rgb(${String(r)} ${String(g)} ${String(b)} / ${String(alpha)})`;
  };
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

/** What stands for the selected famous object or nearby galaxy in space, placed once for each
 * selection (#2037). */
function picturesOf() {
  let key: string | null = null;
  let shown: Shown | null = null;
  return (current: string | null): Shown | null => {
    if (current !== key) {
      key = current;
      const item = famousByKey(current);
      const galaxy = NEIGHBOURS.find((g) => 'galaxy-' + g.id === current);
      if (item !== undefined) shown = famousInSpace(item);
      else shown = galaxy === undefined ? null : neighbourInSpace(galaxy);
    }
    return shown;
  };
}

/**
 * The selected object's picture in space, drawn as it was taken: in today's universe, not one
 * the clock has turned back. Gives how much of it shows, for its marker to give way to it.
 */
function pictureInView(host: LayerHost, invalidate: () => void) {
  const pass = shownInView(host, invalidate);
  const inSpace = picturesOf();
  let shows = 0;
  return {
    releaseStellar() {
      pass.releaseStellar();
    },
    whirlpoolFrame: () => pass.whirlpoolFrame(),
    draw(view: Projection, key: string | null, ageGyr: number): number {
      const galaxy = NEIGHBOURS.find((g) => 'galaxy-' + g.id === key);
      const weight = pass.draw(view, ageGyr === TODAY ? inSpace(key) : null, galaxy);
      if (Math.abs(weight - shows) > 0.01) invalidate();
      shows = weight;
      return weight;
    },
    dispose: () => {
      pass.dispose();
    },
  };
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
   * (#2036), its card showing how each part of it is known (#2037). */
  draw(
    distance: number,
    key: string | null,
    orientation: Matrix3,
    ageGyr: number,
    observed?: boolean,
    closeUp?: boolean,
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

/** Named galaxies and their controls use the orientation of the latest frame. */
function landmarks(
  host: LayerHost,
  context: SpaceContext,
  select: Select,
  { root, notes, nearby }: ReturnType<typeof surface>,
  orientation: () => Matrix3,
) {
  const go = (to: { close: CloseTarget | null; target: Target }) => {
    goTo(context, host.container.clientWidth, to, orientation());
  };
  const focus = (item: Neighbour) => {
    go({ close: neighbourClose(item), target: neighbourCloseTarget(item) });
  };
  const sky = neighbourSky(root, chooseLandmark(select, focus), () => {
    select(null);
    context.camera.setCamera(cameraAlong([0, 0, 1], 240000, orientation()));
  });
  const info = nearbyControls(nearby, select, focus, (view, frame) => {
    const item = NEIGHBOURS.find((g) => g.id === 'm51');
    if (!item) return;
    const target = neighbourCloseTarget(item);
    const [x, y, z] = frame.axes[1];
    const direction = view === 'face' ? frame.axes[2] : ([-x, -y, -z] as const);
    const room =
      view === 'face' && host.container.clientHeight < host.container.clientWidth * 1.35 ? 1.27 : 1;
    const camera =
      view === 'earth'
        ? closeCamera(host.container.clientWidth, target)
        : cameraAlong(direction, room * target.standOff * 1e6, IDENTITY);
    context.camera.setCamera(camera);
  });
  const famous = famousSky(
    root,
    notes,
    select,
    (item) => {
      go({ close: famousClose(item), target: famousCloseTarget(item) });
    },
    (outflow) => {
      context.change((state) => ({ ...state, outflow }));
    },
  );
  return { sky, info, famous };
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

export function outerSpace(host: LayerHost, context: SpaceContext, select: Select): OuterSpace {
  const surfaceView = surface(host);
  const { root, canvas, notes, nearby, survey, invalidate, frame, begin, before } = surfaceView;
  const points = galaxyPoints(host);
  const light = cmbSphere(host, context.base);
  let turned: Matrix3;
  const fly = surveyFlight(host, context, () => turned);
  const coverage = skyCoverage(notes, context.fetchJson, invalidate, root, points, frame, fly);
  let previous: string | null = null;
  const { sky, info, famous } = landmarks(host, context, select, surfaceView, () => turned);
  const strip = surveySky(survey, context.fetchJson, select, invalidate, (target) => {
    fly(target, true);
  });
  const picture = pictureInView(host, invalidate);
  const detach = taps(host.container, (x, y) => {
    if (root.hidden === true || sky.hit(x, y) || survey.hidden === true) return;
    strip.hit(x, y);
  });
  function show() {
    if (root.hidden !== true) return;
    root.hidden = false;
    host.container.dataset['extragalactic'] = 'true';
  }
  function hide() {
    if (root.hidden === true) return;
    root.hidden = true;
    picture.releaseStellar();
    retryUniverse(context.fetchJson);
    delete host.container.dataset['extragalactic'];
    strip.hide();
    invalidate();
  }
  return {
    draw(distance, key, orientation, ageGyr, observed = false, closeUp = false) {
      turned = orientation;
      const view = projection(host, ageGyr);
      const { formed, shell, lit } = clockLight(ageGyr, observed);
      // By style object, as the CSP asks.
      canvas.style.opacity = String(formed);
      if (!view) return;
      show();
      const far = distance > SURVEY;
      nearby.hidden = far;
      survey.hidden = !far;
      if (key !== previous) invalidate();
      previous = key;
      famous.show(key, closeUp);
      const viewer = far ? strip.update(key) : undefined;
      const target = viewer?.snapshot().cosmos ?? key;
      const isolated = /^desi-[0-4]-[0-2](?:-|$)/.test(target ?? '');
      // The globe has just redrawn under them: the GPU points go on every frame.
      light.draw(view, (distance * EARTH_RADIUS_KM) / KM_PER_MLY, ageGyr);
      coverage.paint(view, distance, isolated, lit, shell);
      const pictured = picture.draw(view, key, ageGyr);
      if (!far) {
        strip.hide();
        info(key, closeUp, picture.whirlpoolFrame());
      }
      const ctx = begin(view);
      if (!ctx) return;
      coverage.draw(ctx, view, distance, isolated, ageGyr, webbTarget(key)?.id);
      viewer?.draw(
        ctx,
        view,
        key?.startsWith('desi-') === true || survey.querySelector('details[open]') !== null,
      );
      sky.draw(ctx, view, distance, key, pictured);
      famous.draw(view, (distance * EARTH_RADIUS_KM) / KM_PER_MLY, key, formed, pictured);
    },
    before,
    hide,
    dispose() {
      hide();
      coverage.dispose();
      points.dispose();
      picture.dispose();
      light.dispose();
      detach();
      root.remove();
    },
  };
}
