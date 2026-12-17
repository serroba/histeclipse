import { LINEAGE_GROUPS, type LineageGroup } from '../../data/lineages';
import { element } from '../../ui/dom';
const GROUP_NAMES: Readonly<Record<LineageGroup, string>> = {
  trilobites: 'Trilobites',
  ammonoids: 'Ammonoids',
  dinosaurs: 'Dinosaurs',
  mammals: 'Mammals',
};
export function treeControls(
  choose: (group: LineageGroup) => void,
  change: () => void,
): {
  toggle: HTMLButtonElement;
  close: HTMLButtonElement;
  groupButtons: Map<LineageGroup, HTMLButtonElement>;
  bar: HTMLElement;
} {
  const toggle = element(
    'button',
    { type: 'button', class: 'depth-toggle', 'aria-pressed': 'false' },
    '3D tree',
  );
  toggle.addEventListener('click', change);
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close' },
    '×',
  );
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
  const bar = element(
    'div',
    { class: 'stage-bar' },
    switcher,
    element(
      'p',
      { class: 'depth-how' },
      'Time runs up. Drag to turn or tilt. The blue plane follows the slider. Tap a branch to select it or a bead to visit its fossil interval.',
    ),
    element(
      'p',
      { class: 'stage-how' },
      'The group starts at the centre; time runs outward, ring by geological period. Each spoke is a genus, from its first fossil to its last; branches join it to its family and order, and each colour is a branch of the tree. The bright ring is the moment: the dots on it are the genera then living, and the map shows where. Play to watch the tree grow.',
    ),
  );
  return { toggle, close, groupButtons, bar };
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

export function treeDialog(
  why: HTMLElement,
  toggle: HTMLElement,
  close: HTMLElement,
  bar: HTMLElement,
  stage: HTMLElement,
  clock: HTMLElement,
  status: HTMLElement,
  focus: HTMLElement,
  whole: HTMLElement,
): HTMLDialogElement {
  return element(
    'dialog',
    { class: 'famous-dialog stage-sheet lineages-sheet', 'aria-labelledby': 'lineages-title' },
    element(
      'header',
      { class: 'famous-header' },
      element('h2', { id: 'lineages-title' }, 'Life through time ', why),
      toggle,
      close,
    ),
    element(
      'div',
      { class: 'stage-body' },
      bar,
      stage,
      clock,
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
