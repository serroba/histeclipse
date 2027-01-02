import { HORIZON } from '../../astro/expansion';
import { estimatedStars, destinationFor } from '../../data/starVisits';
import { systems } from '../../data/planetarySystems';
import type { StarNames } from '../../data/starNames';
import { horizonMatrix } from '../../sky/horizon';
import { momentJulianDay, type ViewState } from '../../state/viewState';
import type { JulianDay } from '../../time/julianDay';
import { formatDate, formatTimeOfDay } from '../../time/format';
import { keepAsking } from '../../ui/closeStep';
import { placeText } from '../../ui/placeText';
import { element } from '../../ui/dom';
import { holdStar } from '../../ui/starArrival';
import type { GaiaStars } from '../../data/gaiaStars';
import { figureSources } from './figureSources';
import { figureTravel } from './figureTravel';
import type { Fetch } from '../../util/fetchJson';
import { figureUniverse, outerGuide } from './figureUniverse';
import { spanText, UNIVERSE, HOME } from './figureScale';
import { figureControls } from './figureControls';
import type { StarFile } from './starFile';
import { certainties, type FigureInSpace } from './figureInSpace';
import { distance, figureChart, type Landmark } from './figureChart';
import './figureExplorer.css';

interface Journey {
  request: Fetch;
  load: StarFile['stars'];
  gaia: () => Promise<GaiaStars | null>;
  sky: () => void;
  beside(): void;
  visit(key: string): void;
}

const belt = new Set([25930, 26311, 26727]);
function destinations(figure: FigureInSpace, file: StarNames | null, orion: boolean) {
  const names = new Map(systems.map((s) => [s.hip, s.name]));
  for (const [, hip, name] of file?.stars ?? []) names.set(hip, name);
  for (const [hip, entry] of estimatedStars) names.set(hip, entry.name);
  return figure.stars
    .map((star) => ({
      star,
      name: names.get(star.hip) ?? 'HIP ' + String(star.hip),
      visit: names.has(star.hip),
      belt: orion && belt.has(star.hip),
    }))
    .sort((a, b) => a.star.vmag - b.star.vmag);
}

function action(text: string, run: () => void) {
  const button = element('button', { type: 'button' }, text);
  button.addEventListener('click', run);
  return button;
}

function evidence(figure: FigureInSpace, open: () => void) {
  const { rough, least } = certainties(figure);
  const counts =
    rough + least > 0
      ? ' This figure includes ' +
        String(rough) +
        (rough === 1 ? ' rough estimate and ' : ' rough estimates and ') +
        String(least) +
        (least === 1 ? ' lower limit.' : ' lower limits.')
      : '';
  return element(
    'details',
    {},
    element('summary', {}, 'How do we know?'),
    element(
      'p',
      {},
      'Hipparcos measured tiny shifts in the stars as Earth orbited the Sun. Smaller shifts mean greater distances and usually more uncertainty.' +
        counts,
    ),
    element(
      'p',
      {},
      'The white and gold constellation markers use Hipparcos in every view. The Sun and Galactic centre help you find your bearings.',
    ),
    element(
      'p',
      {},
      'Gaia shows a sample of 249,775 bright stars in mint. Their positions come from Gaia DR4 measurements at epoch 2017.5. We selected stars within 10,000 light-years of the Sun with parallax at least ten times its uncertainty. Dust and the brightness cut leave many stars out.',
    ),
    element(
      'p',
      {},
      'We show fewer points as you zoom out and fade the sample at its edge. A gap in the sample can still contain stars. ESA/Gaia/DPAC · CC BY-NC 3.0 IGO.',
    ),
    element(
      'p',
      {},
      'Model shows Hipparcos stars up close and a simulated disc, bar and spiral arms farther out. The blue arms fade where the fitted paths end. Both overlays Gaia on the model. The date above sets your sky on Earth.',
    ),
    element(
      'p',
      {},
      'Beyond our galaxy, names mark selected neighbours. The HECATEv2 sample uses catalogue distances. DESI DR1 and 6dF use measured redshifts and an expansion model to estimate distances today. Survey gaps can look empty.',
    ),
    element(
      'p',
      {},
      'The outer ring marks our observable horizon today. The Planck-based expansion model puts it about ' +
        HORIZON.toFixed(1) +
        ' billion light-years from us in every direction. Space may continue beyond it.',
    ),
    element(
      'a',
      {
        href: 'https://serroba.github.io/histeclipse-universe/desi.html#acknowledgments',
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      'DESI credits and survey limits ↗',
    ),
    action('Open in the Milky Way', open),
  );
}

function selection(info: HTMLElement, visit: (item: Landmark) => void, redraw: () => void) {
  let selected: Landmark | undefined;
  const clear = action('×', () => {
    pick(undefined);
  });
  clear.setAttribute('aria-label', 'Clear selection');
  function pick(item: Landmark | undefined) {
    selected = item;
    info.hidden = !item;
    if (item) {
      info.replaceChildren(
        element('div', {}, element('strong', {}, item.name), distance(item.star)),
      );
      if (item.visit)
        info.append(
          action('Visit star', () => {
            visit(item);
          }),
        );
      info.append(clear);
    }
    redraw();
  }
  return { pick, current: () => selected };
}

function heading(figure: FigureInSpace, state: ViewState) {
  const moment = formatDate(state.time) + ' · ' + formatTimeOfDay(state.time);
  return element(
    'div',
    { class: 'figure-heading' },
    element(
      'h2',
      {},
      element('span', {}, figure.name),
      element('small', {}, String(figure.stars.length) + ' Hipparcos stars'),
    ),
    element(
      'div',
      {},
      placeText(state.location ?? state.camera.target),
      element('span', {}, moment),
    ),
  );
}

/** Whether a star visited from the figure stands over it. */
function visiting() {
  return document.querySelector('.exo-stage[open]') !== null;
}

function navigation(
  field: HTMLElement,
  controls: ReturnType<typeof figureControls>,
  route: ReturnType<typeof figureTravel>,
  go: Journey,
  close: () => void,
) {
  function visit(item: Landmark) {
    if (visiting()) return;
    controls.stop();
    if (controls.slider.valueAsNumber > 90) {
      controls.travel(90, () => {
        visit(item);
      });
      return;
    }
    const dot = field.querySelector('.figure-dot[aria-pressed="true"]')?.getBoundingClientRect();
    if (dot)
      holdStar(document, {
        x: dot.left + dot.width / 2,
        y: dot.top + dot.height / 2,
        track: route.track(item.star),
        release: () => undefined,
      });
    go.visit(destinationFor(item.star.hip));
  }
  let arrive = go.sky;
  function back() {
    controls.stop();
    if (controls.slider.valueAsNumber > 0)
      controls.travel(0, () => {
        route.back(arrive);
      });
    else route.back(arrive);
  }
  /** Back where the view is the sky already: all that is left there is to close. */
  function leave() {
    // Nothing tapped on its way out may stop it there: the view has gone already.
    field.closest('dialog')?.setAttribute('inert', '');
    arrive = () => {
      route.fade(close);
    };
    back();
  }
  return { visit, back, leave };
}
function show(
  dialog: HTMLDialogElement,
  field: HTMLElement,
  route: ReturnType<typeof figureTravel>,
  back: () => void,
  draw: () => void,
) {
  for (const event of ['pointerdown', 'wheel', 'input'])
    dialog.addEventListener(event, route.cancel, true);
  const observer = new ResizeObserver(draw);
  dialog.addEventListener('keydown', (e) => {
    e.stopPropagation();
  });
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    // One press can reach a star visited from here as well, which is over it.
    if (!visiting()) back();
  });

  document.body.append(dialog);
  dialog.showModal();
  keepAsking(dialog);

  observer.observe(field);
  draw();
  route.enter();
  return observer;
}
/** How wide the view is, or that it is from Earth. */
function distanceText(value: number, across: number) {
  if (value === 0) return 'From Earth';
  return value === UNIVERSE ? 'Ø ' + (2 * HORIZON).toFixed(1) + ' billion ly' : spanText(across);
}
function directions(value: number, orion: boolean, grouped: boolean) {
  return value === 0
    ? (orion ? 'Orion’s Belt is in gold. ' : '') + 'Tap a star or pinch to travel out.'
    : value > HOME
      ? outerGuide(value)
      : grouped
        ? 'Tap the marker to return to the stars.'
        : 'Drag to orbit · Pinch or scroll to see the Milky Way.';
}

function observerAt(state: ViewState, jdTT: JulianDay) {
  return horizonMatrix(state.location ?? state.camera.target, momentJulianDay(state.time), jdTT);
}
function figureFooter(
  figure: FigureInSpace,
  range: HTMLElement,
  sources: ReturnType<typeof figureSources>,
  beside: () => void,
) {
  const info = element('div', { class: 'figure-info', 'aria-live': 'polite', hidden: '' });
  const caption = element('p', { class: 'figure-guide' });
  const notes = evidence(figure, beside);
  const footer = element(
    'footer',
    {},
    caption,
    info,
    range,
    sources.status,
    notes,
    sources.choices,
  );
  return { info, caption, footer };
}

function figureDialog(
  figure: FigureInSpace,
  state: ViewState,
  field: HTMLElement,
  footer: HTMLElement,
  readout: HTMLElement,
  back: () => void,
) {
  return element(
    'dialog',
    { class: 'figure-explorer', 'aria-label': figure.name + ' in 3D' },
    element('header', {}, action('← Back to the sky', back), readout),
    heading(figure, state),
    field,
    footer,
  );
}

/** The figure as it stands over the view. */
export interface FigureExplorer {
  /** Close it at once. */
  readonly close: () => void;
  /** Fly out of it and close: the view under it is the sky already. */
  readonly leave: () => void;
}

/** The original figure stays mounted beneath a star visit, including its orientation, zoom and selection. */
export function exploreFigure(
  figure: FigureInSpace,
  state: ViewState,
  jdTT: JulianDay,
  names: StarNames | null,
  go: Journey,
): FigureExplorer {
  const orion = state.culture === 'modern' && state.constellation === 'Ori';
  const stars = destinations(figure, names, orion);
  const horizon = observerAt(state, jdTT);
  const field = element('div', { class: 'figure-field' });
  const controls = figureControls(field, draw, (start) => {
    const item = selected.current();
    if (item?.visit !== true) return false;
    if (start) visit(item);
    return true;
  });
  const readout = element('span');
  const sources = figureSources(go.gaia, draw);
  const { info, caption, footer } = figureFooter(figure, controls.range, sources, () => {
    dispose();
    go.beside();
  });
  const dialog = figureDialog(figure, state, field, footer, readout, () => {
    back();
  });
  const route = figureTravel(dialog, field, horizon, state.look, draw);
  const { visit, back, leave } = navigation(field, controls, route, go, dispose);
  const selected = selection(info, visit, draw);
  const focus = () => {
    controls.travel(controls.slider.valueAsNumber > HOME ? 180 : 90);
  };
  const plot = figureChart(
    field,
    figure,
    horizon[2],
    stars,
    selected.pick,
    go.load,
    focus,
    sources.source,
  );
  const beyond = figureUniverse(field, footer, plot.backdrop, go.request, draw, () => {
    controls.travel(90);
  });
  if (!plot.backdrop) {
    sources.choices.hidden = true;
    sources.status.textContent = 'Only constellation markers available · WebGL required';
  }
  function draw() {
    caption.hidden = !!selected.current();
    const value = controls.slider.valueAsNumber;
    const frame = plot.draw(value, selected.current(), controls.spin, route.move());
    if (!frame) return;
    beyond.draw(frame);
    const text = distanceText(value, frame.across);
    readout.textContent = text;
    controls.describe(
      text.replace('Ø', 'Observable universe · Diameter').replace(' ly', ' light-years'),
    );
    caption.textContent = directions(value, orion, frame.grouped);
  }
  const observer = show(dialog, field, route, back, draw);
  function dispose() {
    if (!dialog.isConnected) return;
    controls.stop();
    route.dispose();
    sources.dispose();
    beyond.dispose();
    plot.dispose();
    observer.disconnect();
    dialog.close();
    dialog.remove();
  }
  return { close: dispose, leave };
}
