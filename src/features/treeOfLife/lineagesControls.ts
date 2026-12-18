import { createTransport, type Transport } from '../../ui/transport';
import { perspectives } from './perspective';
import { journeyButton } from '../lifeJourney';
import type { momentWords } from './lineagesWords';
import { LINEAGE_GROUPS, type LineageGroup } from '../../data/lineages';
import { element } from '../../ui/dom';
const GROUP_NAMES: Readonly<Record<LineageGroup, string>> = {
  trilobites: 'Trilobites',
  ammonoids: 'Ammonoids',
  dinosaurs: 'Dinosaurs',
  mammals: 'Mammals',
};
/** Keep each numeric field in place as its neighbour changes digit count. */
export function momentReadout(): {
  root: HTMLElement;
  show: (words: ReturnType<typeof momentWords>, depth: boolean) => void;
} {
  const when = element('span', { class: 'moment-age' });
  const count = element('span', { class: 'moment-count' });
  const label = element('span');
  const root = element(
    'span',
    { class: 'lineages-moment', 'aria-live': 'off' },
    when,
    ' · ',
    count,
    ' ',
    label,
  );
  return {
    root,
    show({ when: age, count: value, noun }, depth) {
      const description = noun + (depth ? ' in the full group' : ' living');
      if (when.textContent !== age) when.textContent = age;
      if (count.textContent !== value) count.textContent = value;
      if (label.textContent !== description) label.textContent = description;
    },
  };
}

export function treeControls(
  choose: (group: LineageGroup) => void,
  change: () => void,
): {
  toggle: HTMLButtonElement;
  close: HTMLButtonElement;
  modes: HTMLElement;
  groupButtons: Map<LineageGroup, HTMLButtonElement>;
  bar: HTMLElement;
} {
  const toggle = element(
    'button',
    { type: 'button', class: 'depth-toggle', 'aria-pressed': 'false' },
    '3D tree',
  );
  toggle.addEventListener('click', change);
  const { change: close, root: modes } = perspectives(true);
  const groupButtons = new Map<LineageGroup, HTMLButtonElement>(
    LINEAGE_GROUPS.map((group) => {
      const button = element(
        'button',
        { type: 'button', class: 'stage-switch-option', 'aria-pressed': 'false' },
        GROUP_NAMES[group],
      );
      button.addEventListener('click', () => {
        choose(group);
      });
      return [group, button] as const;
    }),
  );
  const switcher = element(
    'div',
    { class: 'stage-switch', role: 'group', 'aria-label': 'Which animals' },
    ...groupButtons.values(),
  );
  const touch = window.matchMedia('(any-pointer: coarse)').matches;
  const bar = element(
    'div',
    { class: 'stage-bar' },
    switcher,
    element(
      'p',
      { class: 'depth-how' },
      touch
        ? 'Time runs up. Swipe up or down to scroll the page. Swipe sideways to turn the tree or use two fingers to tilt. Tap a branch or bead to explore.'
        : 'Time runs up. Drag to turn or tilt. The blue plane follows the slider. Tap a hollow node to explore its group, a branch to select it or a bead to visit its fossil interval.',
    ),
    element(
      'p',
      { class: 'stage-how' },
      touch
        ? 'Time runs from the centre out. Swipe up or down to scroll the page. Pinch to zoom in, then use two fingers to move the tree.'
        : 'Time runs from the centre out. Each spoke spans the fossil record of one genus. Move the bright ring to see where they lived.',
    ),
  );
  return { toggle, close, modes, groupButtons, bar };
}

export function treeStage(): {
  legend: HTMLElement;
  canvas: HTMLCanvasElement;
  mapCanvas: HTMLCanvasElement;
  mapCaption: HTMLElement;
  tip: HTMLElement;
  fanFrame: HTMLElement;
  stage: HTMLElement;
} {
  const legend = element('div', { class: 'stage-legend stage-key' });
  const canvas = element('canvas', {
    class: 'lineages-fan',
    'data-testid': 'lineages-canvas',
    'aria-label':
      'The tree through time: the group starts at the centre and time runs outward, the ring is the slider’s moment. Drag to move, scroll or pinch to zoom, double-click to fit',
  });
  const mapCanvas = element('canvas', {
    class: 'lineages-map',
    'data-testid': 'lineages-map',
    'aria-label':
      'The world at the slider’s moment, with the genera then living where their finds lay',
  });
  const mapCaption = element('p', { class: 'lineages-map-caption' });
  const tip = element('div', { class: 'lineages-tip', role: 'tooltip', hidden: '' });
  const fanFrame = element('div', { class: 'lineages-fan-frame' }, canvas);
  const side = element(
    'div',
    { class: 'lineages-side' },
    element('div', { class: 'lineages-map-frame' }, mapCanvas),
    mapCaption,
    legend,
  );
  const stage = element('div', { class: 'lineages-stage' }, fanFrame, side, tip);
  return { legend, canvas, mapCanvas, mapCaption, tip, fanFrame, stage };
}

export function treeWorkspace(
  why: HTMLElement,
  toggle: HTMLElement,
  modes: HTMLElement,
  bar: HTMLElement,
  stage: HTMLElement,
  clock: HTMLElement,
  status: HTMLElement,
  focus: HTMLElement,
  whole: HTMLElement,
): HTMLElement {
  return element(
    'section',
    { class: 'stage-sheet lineages-sheet', 'aria-labelledby': 'lineages-title', hidden: '' },
    element(
      'header',
      { class: 'famous-header' },
      modes,
      element('h2', { id: 'lineages-title' }, 'Life through time ', why),
      journeyButton(),
      toggle,
    ),
    element(
      'div',
      { class: 'stage-body' },
      bar,
      clock,
      stage,
      element(
        'p',
        { class: 'depth-note' },
        'Beads mark recorded finds. Rings show where a genus’s fossil span crosses the plane, including gaps. Branches show classification. First and last finds alone cannot date a split or extinction.',
      ),
      status,
      focus,
      element(
        'p',
        { class: 'stage-note' },
        'From the Paleobiology Database’s classification and finds. A family or order branches when its oldest member first appears: an estimate from the fossils found, not a moment anyone saw. On the map a genus stands where it was found in each 5 million years, at each place apart (finds within 500 km are one), and nothing is drawn between: a genus found in Asia then in North America was found in both, not seen crossing. Footprints and eggs are left out.',
      ),
      element('div', { class: 'why-actions' }, whole),
    ),
  );
}

export interface Hover {
  x: number;
  y: number;
  index: number;
}

export function lineageTransport(handlers: Parameters<typeof createTransport>[1]): Transport {
  return createTransport(
    {
      play: {
        className: 'lineages-play',
        attributes: { 'data-testid': 'lineages-play' },
      },
      slider: {
        class: 'lineages-slider',
        'aria-label': 'Million years ago',
        'data-testid': 'lineages-slider',
        step: '0.5',
      },
      over: true,
    },
    handlers,
  );
}
