import { systems } from '../../data/planetarySystems';
import type { StarNames } from '../../data/starNames';
import { horizonMatrix } from '../../sky/horizon';
import { momentJulianDay, type ViewState } from '../../state/viewState';
import type { JulianDay } from '../../time/julianDay';
import { formatDate, formatTimeOfDay } from '../../time/format';
import { placeText } from '../../ui/placeText';
import { element } from '../../ui/dom';
import { holdStar } from '../../ui/starArrival';
import { elementAt } from '../../util/arrays';
import { certainties, type FigureInSpace } from './figureInSpace';
import { distance, figureChart, type Landmark } from './figureChart';
import './figureExplorer.css';

interface Journey {
  sky: () => void;
  beside(): void;
  visit(hip: number): void;
}

const belt = new Set([25930, 26311, 26727]);
// Familiar landmarks absent from the nearby-stars sample. These names
// identify the drawing only and never create a close-up destination.
const landmarks = new Map([
  [27989, 'Betelgeuse'],
  [25930, 'Mintaka'],
  [26311, 'Alnilam'],
]);

function destinations(figure: FigureInSpace, file: StarNames | null, orion: boolean) {
  const names = new Map(systems.map((s) => [s.hip, s.name]));
  for (const [, hip, name] of file?.stars ?? []) names.set(hip, name);
  return figure.stars
    .map((star) => ({
      star,
      name: names.get(star.hip) ?? landmarks.get(star.hip) ?? 'HIP ' + String(star.hip),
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
      'Positions use the J2000 catalogue. Tap a star for its distance from the Sun. The Milky Way map shows uncertain distances in amber.',
    ),
    action('Open in the Milky Way', open),
  );
}

function motion(slider: HTMLInputElement, toggle: HTMLButtonElement, draw: () => void) {
  let frame = 0;
  let target = 0;
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  slider.addEventListener('input', () => {
    stop();
    draw();
  });
  toggle.addEventListener('click', () => {
    const from = slider.valueAsNumber;
    target = (frame ? target : from) > 0 ? 0 : 90;
    stop();
    const start = performance.now();
    function step(now: number) {
      const t = Math.max(0, Math.min(1, (now - start) / 1600));
      slider.value = String(from + (target - from) * t * t * (3 - 2 * t));
      draw();
      frame = t < 1 ? requestAnimationFrame(step) : 0;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) step(start + 1600);
    else frame = requestAnimationFrame(step);
  });
  return stop;
}

function guide(figure: FigureInSpace, orion: boolean) {
  const first = elementAt(figure.stars, 0);
  const last = elementAt(figure.stars, figure.stars.length - 1);
  const limits =
    'The nearest star is ' +
    distance(first) +
    ' away. The farthest is ' +
    distance(last) +
    ' away.';
  if (!orion) return limits;
  const middle = figure.stars.find((star) => star.hip === 26311);
  if (!middle) return limits;
  return 'Alnilam, the middle belt star, lies ' + distance(middle) + ' away, behind the other two.';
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
            const dot = field.querySelector('[aria-pressed="true"]')?.getBoundingClientRect();
            if (dot)
              holdStar(document, {
                x: dot.left + dot.width / 2,
                y: dot.top + dot.height / 2,
                release: () => undefined,
              });
            go.visit(item.star.hip);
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

function controls() {
  const slider = element('input', {
    type: 'range',
    min: '0',
    max: '90',
    step: '0.1',
    value: '0',
    'aria-label': 'Viewing angle',
  });
  const toggle = element('button', { type: 'button', class: 'figure-turn' });
  const info = element('div', { class: 'figure-info', 'aria-live': 'polite', hidden: '' });
  const caption = element('p', { class: 'figure-guide' });
  const readout = element('span');
  return { slider, toggle, info, caption, readout };
}

/** The original figure stays mounted beneath a star visit, including its angle and selection. */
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
  const { slider, toggle, info, caption, readout } = controls();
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
    element(
      'footer',
      {},
      caption,
      info,
      element(
        'div',
        { class: 'figure-range' },
        slider,
        element('div', {}, 'From Earth', element('span', {}, 'Side view')),
      ),
      toggle,
      notes,
    ),
  );
  const selected = selection(field, info, go, draw);
  const plot = figureChart(field, figure, zenith, stars, selected.pick);
  const story = guide(figure, orion);
  function draw() {
    const angle = slider.valueAsNumber;
    readout.textContent = angle === 0 ? 'From Earth' : String(Math.round(angle)) + '° from Earth';
    toggle.textContent = angle === 0 ? 'See in 3D' : 'From Earth';
    caption.hidden = !!selected.current();
    caption.textContent =
      angle === 0
        ? orion
          ? 'Follow the three gold stars in Orion’s Belt.'
          : 'Pick a star or turn the figure to see its depth.'
        : story;
    plot(angle, selected.current());
  }
  const stop = motion(slider, toggle, draw);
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
    stop();
    observer.disconnect();
    dialog.close();
    dialog.remove();
  }
  return dispose;
}
