import { estimatedStars, destinationFor } from '../../data/starVisits';
import { systems } from '../../data/planetarySystems';
import type { StarNames } from '../../data/starNames';
import { horizonMatrix } from '../../sky/horizon';
import { momentJulianDay, type ViewState } from '../../state/viewState';
import type { JulianDay } from '../../time/julianDay';
import { formatDate, formatTimeOfDay } from '../../time/format';
import { placeText } from '../../ui/placeText';
import { element } from '../../ui/dom';
import { holdStar } from '../../ui/starArrival';
import { figureControls } from './figureControls';
import type { StarFile } from './starFile';
import { certainties, type FigureInSpace } from './figureInSpace';
import { distance, figureChart, type Landmark } from './figureChart';
import './figureExplorer.css';

interface Journey {
  load: StarFile['stars'];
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
      'Star positions use the J2000 catalogue. The Milky Way’s spiral arms and central glow are a model. At the widest scale, the Sun and the stars in this figure appear close together.',
    ),
    action('Open in the Milky Way', open),
  );
}

function selection(field: HTMLElement, info: HTMLElement, go: Journey, redraw: () => void) {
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
            const dot = field
              .querySelector(
                '.figure-locator:not([hidden]), .figure-dot[aria-pressed="true"]:not([hidden])',
              )
              ?.getBoundingClientRect();
            if (dot)
              holdStar(document, {
                x: dot.left + dot.width / 2,
                y: dot.top + dot.height / 2,
                release: () => undefined,
              });
            go.visit(destinationFor(item.star.hip));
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
    element('h2', {}, figure.name, element('small', {}, String(figure.stars.length) + ' stars')),
    element(
      'div',
      {},
      placeText(state.location ?? state.camera.target),
      element('span', {}, moment),
    ),
  );
}

/** The original figure stays mounted beneath a star visit, including its orientation, zoom and selection. */
export function exploreFigure(
  figure: FigureInSpace,
  state: ViewState,
  jdTT: JulianDay,
  names: StarNames | null,
  go: Journey,
): () => void {
  const orion = state.culture === 'modern' && state.constellation === 'Ori';
  const stars = destinations(figure, names, orion);
  const zenith = horizonMatrix(
    state.location ?? state.camera.target,
    momentJulianDay(state.time),
    jdTT,
  )[2];
  const field = element('div', { class: 'figure-field' });
  const controls = figureControls(field, draw);
  const info = element('div', { class: 'figure-info', 'aria-live': 'polite', hidden: '' });
  const caption = element('p', { class: 'figure-guide' });
  const readout = element('span');
  const notes = evidence(figure, () => {
    dispose();
    go.beside();
  });
  const dialog = element(
    'dialog',
    { class: 'figure-explorer', 'aria-label': figure.name + ' in 3D' },
    element('header', {}, action('← Back to the sky', go.sky), readout),
    heading(figure, state),
    field,
    element('footer', {}, caption, info, controls.range, notes),
  );
  const selected = selection(field, info, go, draw);
  const plot = figureChart(field, figure, zenith, stars, selected.pick, go.load, () => {
    controls.travel(90);
  });
  function draw() {
    const value = controls.slider.valueAsNumber;
    const frame = plot.draw(value, selected.current(), controls.spin);
    if (!frame) return;
    const text =
      value === 0
        ? 'From Earth'
        : '≈ ' + Number(frame.across.toPrecision(2)).toLocaleString('en') + ' ly across';
    readout.textContent = text;
    controls.describe(text.replace(' ly', ' light-years'));
    caption.hidden = !!selected.current();
    caption.textContent =
      value === 0
        ? (orion ? 'Orion’s Belt is in gold. ' : '') + 'Tap a star or pinch to travel out.'
        : frame.grouped
          ? 'Modelled Milky Way · Tap the marker to return to the stars.'
          : 'Drag to orbit · Pinch or scroll to see the Milky Way.';
  }
  const observer = new ResizeObserver(draw);
  dialog.addEventListener('keydown', (e) => {
    e.stopPropagation();
  });
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    go.sky();
  });

  document.body.append(dialog);
  dialog.showModal();

  observer.observe(field);
  draw();
  function dispose() {
    controls.stop();
    plot.dispose();
    observer.disconnect();
    dialog.close();
    dialog.remove();
  }
  return dispose;
}
