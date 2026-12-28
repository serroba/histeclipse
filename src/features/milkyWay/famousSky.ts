/**
 * The famous objects on the sky (#1938): a marker for each, shaped by what it is, its name when
 * there is room, and in the notes a legend, a list to find one by, and its card.
 */

import type { Vector3 } from 'three';
import type { WindId } from '../../data/galaxyWinds';
import { equatorial, type Projection } from '../../globe/galaxyProjection';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { cardPicture } from '../../ui/markerCard';
import { sourceLink } from '../../ui/sourceImage';
import './famousSky.css';
import { famousBody } from './bodyModels';
import { gradeChips } from './gradeChips';
import { famousPicture, famousPictureLicence } from './famousPictures';
import { lensDrawing } from './lensDrawing';
import { hasRoom } from './nameRule';
import type { NameBox } from './neighbourSky';
import {
  FAMOUS,
  FAMOUS_KINDS,
  famousByKey,
  famousDistanceMly,
  famousKey,
  lookbackGyr,
  type FamousObject,
} from './famousObjects';

type Select = (key: string | null) => void;

const EDGE = 12;

/** Billions, as words: in millions where there is less than one. */
function amount(billions: number): string {
  const [value, unit] = billions < 1 ? [billions * 1000, 'million'] : [billions, 'billion'];
  return `${value.toLocaleString('en-US', { maximumSignificantDigits: 2 })} ${unit}`;
}

/** When its light set out, and how far it is now. */
function howFar(item: Pick<FamousObject, 'redshift'>): string {
  const distance = famousDistanceMly(item) / 1000;
  return `set out ${amount(lookbackGyr(item))} years ago. Space has stretched since, so it is now about ${amount(distance)} light-years away.`;
}

/** For a lens: the drawing of its images, and how far behind it lies what it bends. */
function lensed(item: FamousObject): HTMLElement[] {
  if (!item.lensed) return [];
  const { name, shape } = item.lensed;
  return [
    lensDrawing(shape, name),
    element('p', {}, `The light of ${name}, behind it, ${howFar(item.lensed)}`),
  ];
}

/** Its picture, with its credit and a link to its licence; none if it has none. */
function picture(id: string): HTMLElement[] {
  const shown = cardPicture(famousPicture(id));
  const licence = famousPictureLicence(id);
  if (licence !== undefined) {
    shown[0]?.querySelector('figcaption')?.append(' · ', sourceLink(licence.url, 'Licence ↗'));
  }
  return shown;
}

/** Its card: the question it answers, what it is, how far, the figures papers disagree on. */
function famousCard(item: FamousObject, more: readonly HTMLElement[]): HTMLElement {
  const estimates = (item.estimates ?? []).map(({ quantity, values }) =>
    element(
      'div',
      { class: 'famous-estimates' },
      element('p', {}, element('strong', {}, quantity), ': estimates differ.'),
      element(
        'ul',
        {},
        ...values.map((estimate) =>
          element(
            'li',
            {},
            element('strong', {}, estimate.value),
            ', ',
            estimate.method,
            ' · ',
            ...citedText(estimate.source),
          ),
        ),
      ),
    ),
  );
  return element(
    'div',
    { class: 'famous-card' },
    element('p', { class: 'famous-kind', 'data-kind': item.kind }, FAMOUS_KINDS[item.kind].label),
    element('p', { class: 'famous-question' }, item.question),
    ...picture(item.id),
    element('p', {}, ...citedText(item.story)),
    element('p', {}, `${item.lensed ? 'The lens’s own light' : 'Its light'} ${howFar(item)}`),
    ...lensed(item),
    ...more,
    ...estimates,
    element(
      'p',
      { class: 'famous-try' },
      element('strong', {}, 'Try it: '),
      ...citedText(item.tryIt),
    ),
    element(
      'details',
      {},
      element('summary', {}, 'Measurements and sources'),
      element('p', {}, ...citedText(item.measured)),
      element(
        'p',
        {},
        `Sky position (J2000) at right ascension ${item.ra.toFixed(3)}°, declination ${item.dec.toFixed(3)}°; redshift ${String(item.redshift)}${item.lensed ? `, and ${String(item.lensed.redshift)} for ${item.lensed.name}` : ''}. Its distance today is the redshift turned into a distance by this site’s expansion model, as the survey’s galaxies are placed.`,
      ),
    ),
  );
}

/** The legend: each kind's marker and what it means, for the kinds on the map. */
function legend(): HTMLElement {
  const kinds = [...new Set(FAMOUS.map((item) => item.kind))];
  return element(
    'ul',
    { class: 'famous-legend' },
    ...kinds.map((kind) =>
      element(
        'li',
        {},
        element('span', { class: 'famous-mark', 'data-kind': kind, 'aria-hidden': 'true' }),
        element(
          'span',
          {},
          element('strong', {}, FAMOUS_KINDS[kind].label),
          ' · ',
          FAMOUS_KINDS[kind].meaning,
        ),
      ),
    ),
  );
}

interface Pin {
  readonly item: FamousObject;
  readonly button: HTMLButtonElement;
  /** For a structure: the dashed circle as wide as it is. */
  readonly extent: HTMLElement | null;
  readonly position: Vector3;
  readonly distanceMly: number;
}

function pin(item: FamousObject, root: HTMLElement, focus: (item: FamousObject) => void): Pin {
  const button = element(
    'button',
    {
      type: 'button',
      class: 'famous-pin',
      'data-kind': item.kind,
      'aria-label': `${item.name}, ${FAMOUS_KINDS[item.kind].label.toLowerCase()}`,
      title: item.name,
      hidden: '',
    },
    element('span', {}, item.name),
  );
  button.onclick = () => {
    focus(item);
  };
  const extent =
    item.diameterMly === undefined
      ? null
      : element('span', { class: 'famous-extent', 'aria-hidden': 'true', hidden: '' });
  if (extent) root.append(extent);
  root.append(button);
  const distanceMly = famousDistanceMly(item);
  const position = equatorial(item.ra, item.dec, distanceMly);
  return { item, button, extent, distanceMly, position };
}

/** Sizes a structure's circle round its pin: hidden while too small to tell from the marker, or
 * so big the camera is inside it. */
function size(
  { item, extent }: Pin,
  view: Projection,
  p: { x: number; y: number; scale: number } | null,
) {
  if (!extent) return;
  const radius = p ? (p.scale * view.stretch * (item.diameterMly ?? 0)) / 2 : 0;
  extent.hidden = !p || radius < 16 || radius > 2 * Math.max(view.width, view.height);
  if (!p || extent.hidden) return;
  // By style object, as the CSP asks.
  extent.style.width = extent.style.height = `${String(Math.round(2 * radius))}px`;
  extent.style.transform = `translate(${String(Math.round(p.x - radius))}px,${String(Math.round(p.y - radius))}px)`;
}

/** Whether `title` under a marker at `p` is clear of what the view's names may not touch. */
function clearUnder(title: string, p: Spot, { taken = [] }: Projection): boolean {
  // Its width not measured, as in `roomForName`, but at a wide letter's 7 px.
  const w = 7 * title.length + 8;
  return hasRoom({ x: p.x - w / 2, y: p.y + 12, w, h: 16 }, taken);
}

interface Spot {
  readonly x: number;
  readonly y: number;
}

/** Whether `title` fits under a marker at `p`: on screen, and clear of the markers `placed` so
 * far and of the nearby galaxies' `names`. */
function roomForName(
  title: string,
  p: Spot,
  view: Projection,
  placed: readonly Spot[],
  names: readonly NameBox[],
): boolean {
  // Half its width, at about 6 px a letter: measuring it would lay the page out on every frame.
  const half = 3 * title.length + 4;
  return (
    p.x < view.width - 150 &&
    !placed.some((q) => Math.abs(q.x - p.x) < 122 && Math.abs(q.y - p.y) < 30) &&
    !names.some(
      (name) =>
        Math.abs(name.y - (p.y + 20)) < 22 &&
        name.x < p.x + half &&
        name.x + name.width > p.x - half,
    )
  );
}

/** Lay the pins out: those in range and on screen, never two on one spot, names where they fit.
 * The selected one gives way, `pictured` (0 to 1), as its picture in space takes over (#2037). */
function place(
  pins: readonly Pin[],
  view: Projection,
  rangeMly: number,
  key: string | null,
  pictured: number,
  names: readonly NameBox[],
) {
  const placed: Spot[] = [];
  // The selected one first, so it always shows.
  const order = pins
    .slice()
    .sort((a, b) => Number(famousKey(b.item) === key) - Number(famousKey(a.item) === key));
  for (const one of order) {
    const { item, button, position, distanceMly } = one;
    const selected = famousKey(item) === key;
    button.hidden = true;
    button.setAttribute('aria-pressed', String(selected));
    size(one, view, null);
    if (!selected && distanceMly > rangeMly * 1.5) continue;
    const p = view.project(position);
    if (!p || p.x < EDGE || p.y < EDGE || p.x > view.width - EDGE || p.y > view.height - EDGE)
      continue;
    if (!selected && placed.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 20)) continue;
    size(one, view, p);
    button.toggleAttribute(
      'data-label',
      clearUnder(item.name, p, view) &&
        (selected || roomForName(item.name, p, view, placed, names)),
    );
    button.style.transform = `translate(${String(Math.round(p.x - 12))}px,${String(Math.round(p.y - 12))}px)`;
    const shown = selected ? 1 - pictured : 1;
    button.style.opacity = shown < 1 ? String(shown) : '';
    button.hidden = shown <= 0.01;
    placed.push(p);
  }
}

export interface FamousSky {
  /** Places the markers for this frame, `formed` (0 to 1) as bright as the universe's clock
   * allows (#1950): none before galaxies formed; the selected one `pictured` (0 to 1) as far
   * gone as its picture in space has taken over (#2037). Their names keep clear of `names`,
   * the nearby galaxies' own. */
  draw(
    view: Projection,
    rangeMly: number,
    key: string | null,
    formed?: number,
    pictured?: number,
    names?: readonly NameBox[],
  ): void;
  /** Opens the card of the object `key` selects, or closes it; `closeUp`, turning round it
   * (#2036), the card shows how each part of it is known (#2037). */
  show(key: string | null, closeUp?: boolean): void;
}

/** The buttons of an object's card. */
function cardActions(
  item: FamousObject,
  {
    select,
    focus,
    compare,
  }: {
    select: Select;
    focus: (item: FamousObject) => void;
    compare: (id: WindId) => void;
  },
): HTMLElement {
  const zoom = element('button', { type: 'button' }, 'Zoom to it');
  zoom.onclick = () => {
    focus(item);
  };
  const clear = element('button', { type: 'button' }, 'Clear selection');
  clear.onclick = () => {
    select(null);
  };
  const actions = element('div', { class: 'sky-actions' }, zoom, clear);
  const { wind } = item;
  if (wind) {
    const button = element('button', { type: 'button' }, 'Compare winds');
    button.onclick = () => {
      compare(wind);
    };
    actions.prepend(button);
  }
  return actions;
}

/** `focus` takes the camera to an object, for "Zoom to it"; `quintet`, what else Stephan's
 * Quintet's card shows. */
export function famousSky(
  root: HTMLElement,
  notes: HTMLElement,
  select: Select,
  focus: (item: FamousObject) => void,
  compare: (id: WindId) => void,
  quintet?: { readonly controls: HTMLElement; readonly sight: HTMLElement },
): FamousSky {
  const layer = element('div', { class: 'famous-pins' });
  root.append(layer);
  const pins = FAMOUS.map((item) => pin(item, layer, focus));
  const title = element('summary', {}, 'Famous objects');
  const choices = element(
    'select',
    { 'aria-label': 'Find a famous object' },
    element('option', { value: '' }, 'Find an object…'),
    ...FAMOUS.map((item) => element('option', { value: famousKey(item) }, item.name)),
  );
  choices.onchange = () => {
    const item = famousByKey(choices.value);
    select(item ? famousKey(item) : null);
    if (item) focus(item);
  };
  const card = element('div', { 'aria-live': 'polite' });
  const key = legend();
  const panel = element('details', { class: 'sky-famous' }, title, choices, card, key);
  notes.append(panel);
  /** The card for a selection, and its grade chips, for its close-up (#2037). */
  function open(current: string | null): HTMLElement | null {
    const item = famousByKey(current);
    choices.value = item ? famousKey(item) : '';
    title.textContent = item?.name ?? 'Famous objects';
    key.hidden = !!item;
    if (!item) {
      card.replaceChildren();
      notes.append(panel);
      return null;
    }
    panel.open = true;
    const actions = cardActions(item, { select, focus, compare });
    const group = item.id === 'stephans-quintet' ? quintet : undefined;
    const chips = gradeChips(famousBody(item));
    // First: in its close-up, what is on screen and how it is known matters before the way to it.
    card.replaceChildren(
      ...(group === undefined ? [] : [group.controls]),
      chips,
      actions,
      famousCard(item, group === undefined ? [] : [group.sight]),
    );
    // The survey may load its own controls above the fold on a phone. Keep the
    // selected object and its actions in view, even if the survey is unavailable.
    notes.prepend(panel);
    notes.scrollTop = 0;
    return chips;
  }
  let previous: string | null | undefined;
  let chips: HTMLElement | null = null;
  return {
    draw(view, rangeMly, current, formed = 1, pictured = 0, names = []) {
      layer.hidden = formed <= 0;
      // By style object, as the CSP asks.
      layer.style.opacity = String(formed);
      place(pins, view, rangeMly, current, pictured, names);
    },
    show(current, closeUp = false) {
      if (current !== previous) {
        previous = current;
        chips = open(current);
      }
      if (chips !== null && chips.hidden === closeUp) chips.hidden = !closeUp;
      if (quintet?.controls.hidden === closeUp) quintet.controls.hidden = !closeUp;
    },
  };
}
