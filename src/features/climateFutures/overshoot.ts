/**
 * Too warm, then back (#2061): a thermometer and a post standing in the sea for a path that goes
 * well past 2 °C and cools again, and for one that stays lower. The warmth comes back; the sea
 * does not. The time bar ends in 2100 and this story in 2300, so it alone has a slider of its own.
 */

import { OvershootSchema, type Overshoot } from '../../data/overshoot';
import { element } from '../../ui/dom';
import { getJson, type Fetch } from '../../util/fetchJson';
import { report } from './oceanChanges';
import { DEGREES, METRES, overshootView, type Side, type Tick } from './overshootModel';
import { once } from './regional';
import './overshoot.css';

export type OvershootSource = () => Promise<readonly Overshoot[]>;

export function overshootSource(base: string, fetchJson: Fetch): OvershootSource {
  return async () => [await getJson(fetchJson, `${base}data/overshoot.json`, OvershootSchema)];
}

/** Opens where the two are equally warm again, which is the point of it. */
const OPENS = 2150;
/** Milliseconds a step stays while it plays: some seven seconds in all. */
const BEAT = 120;

const percent = (part: number): string => `${(part * 100).toFixed(1)}%`;

function mark(name: string, at: number): HTMLElement {
  const node = element('span', { class: name });
  node.style.bottom = percent(at);
  return node;
}

function filled(name: string, to: number): HTMLElement {
  const node = element('span', { class: name });
  node.style.height = percent(to);
  return node;
}

function ticks(list: readonly Tick[]): HTMLElement[] {
  return list.map(({ name, at }) => {
    const node = mark('overshoot-tick', at);
    node.append(element('span', {}, name));
    return node;
  });
}

function figure(side: Side): HTMLElement {
  return element(
    'figure',
    { class: 'overshoot-side' },
    element(
      'div',
      { class: 'overshoot-gauges', 'aria-hidden': 'true' },
      element(
        'span',
        { class: 'overshoot-glass' },
        filled('overshoot-mercury', side.mercury),
        ...(side.peak === null ? [] : [mark('overshoot-peak', side.peak)]),
        ...ticks(DEGREES),
      ),
      element(
        'span',
        { class: 'overshoot-sea' },
        filled('overshoot-water', side.water),
        element('span', { class: 'overshoot-post' }),
        ...ticks(METRES),
      ),
    ),
    element(
      'figcaption',
      {},
      element('strong', {}, side.name),
      element('span', {}, side.warming),
      element('span', {}, side.sea),
      ...side.ranges.map((range) => element('small', {}, range)),
    ),
  );
}

function lasting() {
  const study = () => report('https://doi.org/10.5194/esd-17-893-2026', 'Smith et al. 2026');
  return [
    element('dt', {}, 'Atlantic current'),
    element('dd', {}, 'takes over a century to recover in one of two models · ', study()),
    element('dt', {}, 'Oxygen in the ocean'),
    element('dd', {}, 'keeps falling to 2300 in both models · ', study()),
  ];
}

function sources(): HTMLElement {
  return element(
    'p',
    { class: 'climate-fine' },
    'These models were made for a warming world, and few have been tried on a cooling one: take this as a first estimate. The study behind it is still in review. ',
    report('https://doi.org/10.5281/zenodo.25384416', 'Sea level'),
    ' · ',
    report('https://doi.org/10.5281/zenodo.25335066', 'Warming'),
    ' · ',
    report('https://doi.org/10.5194/egusphere-2026-3874', 'Nauels et al. 2026, in review'),
    ' · ',
    report('https://doi.org/10.5281/zenodo.4589727', 'CO₂, RCMIP'),
  );
}

/** The story as it stands in a year, under the button and slider that move it. */
function story() {
  const play = element('button', { type: 'button', class: 'climate-pick' }, 'Play');
  const shown = element('output', {});
  const slider = element('input', { type: 'range', 'aria-label': 'Year, from 2010 to 2300' });
  const said = element('p', { class: 'overshoot-said', 'aria-live': 'polite' });
  const sides = element('div', { class: 'overshoot-sides' });
  const back = element('dl', { class: 'overshoot-back' });
  const note = element('p', { class: 'climate-fine' });
  const root = element(
    'div',
    { hidden: '' },
    element('div', { class: 'overshoot-years' }, play, shown, slider),
    said,
    sides,
    element(
      'p',
      { class: 'climate-fine' },
      'Dashed: the warmest it has been. On the post, 0 is the sea’s level around 2005. In grey: the range the models give.',
    ),
    back,
    element(
      'p',
      { class: 'climate-fine' },
      'Neither path is a forecast. On the first (SSP5-3.4-OS), made to test this, emissions grow until 2040, then fall so fast that from about 2070 more CO₂ is taken out of the air than is let in. Nothing near that scale has been done. The other is the site’s Low path (SSP1-2.6).',
    ),
    note,
    sources(),
  );
  return {
    root,
    play,
    slider,
    said,
    draw: (file: Overshoot, year: number) => {
      slider.min = String(file.first);
      slider.max = String(file.last);
      slider.step = String(file.step);
      const view = overshootView(file, year);
      slider.value = String(view.year);
      shown.textContent = String(view.year);
      said.textContent = view.said;
      sides.replaceChildren(...view.sides.map(figure));
      back.replaceChildren(
        ...view.back.flatMap(({ name, what }) => [
          element('dt', {}, name),
          element('dd', {}, what),
        ]),
        ...lasting(),
      );
      note.textContent = view.note;
    },
  };
}

interface OvershootPart {
  readonly root: HTMLElement;
  /** Told whenever the row it is in is open; brings its file the first time. */
  readonly update: (source: OvershootSource | undefined) => void;
}

export function overshoot(): OvershootPart {
  const { root: told, play, slider, said, draw } = story();
  const status = element('p', { role: 'status' });
  const root = element(
    'section',
    { class: 'overshoot', 'aria-label': 'Too warm, then back' },
    element(
      'p',
      {},
      'What if the world warms too far, then cools down? Two paths end up equally warm, but one went well past 2 °C on the way. Move the year to see what comes back.',
    ),
    status,
    told,
  );
  const data = once<Overshoot>(render);
  let source: OvershootSource | undefined;
  let year = OPENS;
  let moved = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function render(): void {
    const loaded = source === undefined ? undefined : data(source);
    const file = loaded?.[0];
    told.hidden = file === undefined;
    status.hidden = file !== undefined;
    status.textContent = loaded === null ? 'Could not load these paths.' : 'Loading the paths…';
    if (file) draw(file, year);
  }

  function stop(): void {
    clearTimeout(timer);
    timer = undefined;
    play.textContent = 'Play';
    // Read out where it stops, not every year on the way.
    said.setAttribute('aria-live', 'polite');
  }

  /** The next step, unless the row was shut or the panel left. */
  function beat(): void {
    if (!root.isConnected || root.closest('details:not([open]), [hidden]') !== null) {
      stop();
      return;
    }
    year += Number(slider.step);
    if (year >= Number(slider.max)) stop();
    else timer = setTimeout(beat, BEAT);
    render();
  }

  play.addEventListener('click', () => {
    if (timer !== undefined) {
      stop();
      return;
    }
    // From the start, unless it was paused or set on the way.
    if (!moved || year >= Number(slider.max)) year = Number(slider.min);
    moved = true;
    play.textContent = 'Pause';
    said.setAttribute('aria-live', 'off');
    render();
    timer = setTimeout(beat, BEAT);
  });
  slider.addEventListener('input', () => {
    stop();
    year = Number(slider.value);
    moved = true;
    render();
  });
  return {
    root,
    update(given) {
      // Playing redraws it; the bar's years moving on leave it as it is.
      if (given !== undefined && given === source) return;
      source = given;
      render();
    },
  };
}
