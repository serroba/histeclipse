/**
 * Keep the globe centred in the space the panels leave free (#451). The date panel counts when
 * it spans most of the width (on phones, and on wide screens once it fills with controls); a
 * narrow one sits beside the globe. On a short phone the date panel folds, so there is space to
 * keep (#975), and so does the year's bar (#1049).
 */

import { foldBar, foldHud } from './hudFold';
import './pageClip.css';
import './sheetStrip.css';
import './toldBeside.css';
import './touch.css';

/** Pixels the zoom rail needs between the panels: its buttons, a short track and its reading. */
const ZOOM_RAIL_ROOM = 180;

/** As wide as the corner and deep time's bar stand side by side, px (toldBeside.css). */
const TOLD_BESIDE = 900;

export interface Layout {
  readonly root: HTMLElement;
  /** The date panel, and the panel at the bottom. */
  readonly top: HTMLElement;
  readonly bottom: HTMLElement;
  readonly zoomRail: HTMLElement;
  /** The space the panels leave free changed: top, bottom and left, px. */
  readonly onInsets: (top: number, bottom: number, left: number) => void;
}

// In Life a fitted planet can still run under the date panel's lower right
// corner. Shift the centre just far enough right to clear the disc at that
// height, leaving its usual centre alone on wide displays.
function besidePanel(box: DOMRect, middle: number, top: HTMLElement, root: HTMLElement) {
  // Frame the spacecraft and Earth between the date panel and the zoom
  // rail. Its labels extend about 110 px in from the right edge.
  if (root.querySelector('.flare-arrival')) return Math.max(0, box.right - 110);
  if (box.bottom > middle) return box.right;
  if (!top.querySelector('.earth-life:not([hidden])')) return 0;
  const chord = Math.sqrt(middle * middle - (middle - box.bottom) ** 2);
  return Math.max(0, Math.min(box.right, 2 * (box.right + chord) - window.innerWidth));
}

/**
 * Tell the bar whether the panels' sheet is open over the globe, on a phone: a key to the globe's
 * map waits there until the sheet is put away (#2392). Written only when it changes.
 */
function tellSheet(bottom: HTMLElement, panels: HTMLElement | null): void {
  const open = String(
    panels !== null &&
      panels.dataset['position'] !== 'map' &&
      panels.getBoundingClientRect().height > 0,
  );
  if (bottom.dataset['sheetOpen'] !== open) bottom.dataset['sheetOpen'] = open;

  // In Map keep the same primary picker beside Year and speed, even if the open
  // controls scroll. Put it back before the comparison when the sheet returns.
  const path = bottom.querySelector<HTMLSelectElement>('.history-path:not(.history-compare)');
  if (!path) return;
  const onMap =
    panels?.dataset['position'] === 'map' &&
    bottom.querySelector('.futures-key:not([hidden])') !== null;
  const next = bottom.querySelector(onMap ? '.bar-fold' : '.history-compare');
  if (!next || path.nextElementSibling === next) return;
  const focused = document.activeElement === path;
  next.before(path);
  // Return to the key and Play, even after scrolling down to the extra controls.
  if (onMap && next.parentElement) next.parentElement.scrollTop = 0;
  if (focused) path.focus();
}

// A pin centred on a phone should stay above its questions as the evidence fills in.
function hereInset(why: Element | null): number {
  if (why?.matches('.is-here[open]') !== true) return 0;
  const box = why.getBoundingClientRect();
  return box.width >= window.innerWidth - 1 ? window.innerHeight - box.top : 0;
}

/** What stands at the foot of the view and takes room from it: a story as wide as the screen, or
 * the Galaxy's drawer. */
function atFoot(root: HTMLElement): DOMRect | undefined {
  const drawer = root.querySelector('.galaxy-drawer:not([hidden], [data-position="map"])');
  if (drawer !== null) return drawer.getBoundingClientRect();
  const story = root
    .querySelector(
      '.wind-notes:not([hidden]), .thing-notes[data-open], .sky-notes:is([data-follows-light], [data-around])',
    )
    ?.getBoundingClientRect();
  return story !== undefined && story.width > window.innerWidth * 0.55 ? story : undefined;
}

/** Whether a thing is told of while a chart makes deep time's bar tall, with room beside the bar. */
function toldBeside(root: HTMLElement, bottom: HTMLElement): boolean {
  const chart = bottom.querySelector<HTMLElement>('.deep-chart-slot');
  return (
    window.innerWidth >= TOLD_BESIDE &&
    bottom.dataset['deep'] === 'on' &&
    chart !== null &&
    chart.offsetHeight > 0 &&
    root.querySelector('.thing-notes[data-open]') !== null
  );
}

function clockHeight(root: HTMLElement, bottom: HTMLElement) {
  const journey = root.querySelector('.wave-stage[data-chapter="journey"]:not([hidden])');
  const clock = journey
    ? window.innerHeight - journey.getBoundingClientRect().top
    : bottom.getBoundingClientRect().height;
  return clock;
}
export function keepCentred({ root, top, bottom, zoomRail, onInsets }: Layout): void {
  foldHud(top);
  foldBar(bottom);
  const why = root.querySelector('.why-dialog');
  const update = (): void => {
    keepNameClear(top);
    root.toggleAttribute('data-told-beside', toldBeside(root, bottom));
    const box = top.getBoundingClientRect();
    const spans = box.width > window.innerWidth * 0.55;
    // Mobile science panels sit above the clock. Anchor them to the clock alone so
    // moving the globe into the remaining room cannot push the panels up again.
    const clock = clockHeight(root, bottom);
    root.style.setProperty('--clock-bottom', String(clock) + 'px');
    const panels = root.querySelector<HTMLElement>('.globe-panels[data-position]');
    const sheetBox = panels?.getBoundingClientRect();
    tellSheet(bottom, panels);
    const under =
      sheetBox !== undefined && sheetBox.height > 0
        ? Math.max(clock, window.innerHeight - sheetBox.top)
        : clock;
    // The Galaxy's drawer stands on that, and open it takes its own room from the globe (#2333). So
    // does the story of a wind drawn on the Galaxy, of a light followed or of a thing gone to,
    // where the corner is as wide as the screen.
    root.style.setProperty('--under-drawer', `${String(under)}px`);
    const drawer = atFoot(root);
    const insets = {
      top: spans ? box.bottom : 0,
      bottom: Math.max(
        under,
        drawer === undefined ? 0 : window.innerHeight - drawer.top,
        hereInset(why),
      ),
    };
    // A narrow date panel that reaches down past the middle of the free height would cover the
    // globe's left side: the globe moves over into the space to its right (#946).
    const middle = (window.innerHeight - insets.bottom) / 2;
    const left = spans ? 0 : besidePanel(box, middle, top, root);
    onInsets(insets.top, insets.bottom, left);
    // The zoom rail sits at the right, between the panels that reach it: the date panel only
    // when it spans the width (a narrow one, beside the globe, leaves the right edge free).
    root.style.setProperty('--free-top', `${String(insets.top)}px`);
    root.style.setProperty('--free-bottom', `${String(insets.bottom)}px`);
    root.style.setProperty('--free-left', `${String(left)}px`);
    // For what fits itself to the free space (the Galaxy's stop, #2331).
    root.dispatchEvent(new Event('free-space', { bubbles: true }));
    const free = window.innerHeight - insets.top - insets.bottom;
    zoomRail.classList.toggle('is-cramped', free < ZOOM_RAIL_ROOM);
    // Deep time's sheet stops short of the date panel where the two share columns (#237).
    const panel = top.getBoundingClientRect();
    const sheet = bottom.querySelector('.deep-time')?.getBoundingClientRect();
    const shared =
      sheet !== undefined &&
      sheet.width > 0 &&
      panel.right > sheet.left &&
      panel.left < sheet.right;
    root.style.setProperty('--hud-clear', `${String(shared ? panel.bottom + 8 : 0)}px`);
    // The panels beside the globe stop short of the date panel, at the left (#526).
    root.style.setProperty('--hud-right', `${String(panel.right)}px`);
    // And how far in it reaches at the top, where what stands there goes beside it, not under it.
    root.style.setProperty('--hud-beside', `${String(spans ? 0 : panel.right)}px`);
    root.style.setProperty('--hud-bottom', `${String(panel.bottom)}px`);
    panelsFloor(root, bottom);
    // And the date panel stops short of the bottom's cards it shares columns with (#943): its
    // own controls scroll rather than run under an eclipse card. Deep time's sheet gives way
    // to it instead (above), so it does not count here.
    const room = hudRoom(panel, bottom);
    const capped = top.scrollHeight > room;
    root.style.setProperty('--hud-max', capped ? `${String(room)}px` : 'none');
    root.toggleAttribute('data-hud-capped', capped);
  };
  // Set the initial width before observing the panel. Changing it during the first
  // delivery makes the browser defer the new size and shifts the space camera again.
  keepNameClear(top);
  const observer = new ResizeObserver(update);
  root.addEventListener('science-resize', update);
  // The column of panels says when it shows, goes or is moved (ui/globePanels.ts).
  root.addEventListener('panels-placed', () => {
    panelsFloor(root, bottom);
  });
  observer.observe(top);
  observer.observe(bottom);
  if (why) observer.observe(why);
  window.addEventListener('resize', update);
}

/**
 * Where the tools sit over the date panel's top right, the panel is never narrower than the name
 * and them (#1154): with less in it (deep time has no viewpoints) it would shrink under them.
 * Never wider than the screen leaves it.
 */
function keepNameClear(top: HTMLElement): void {
  const tools = top.querySelector<HTMLElement>('.hud-tools');
  const name = top.querySelector<HTMLElement>('h1 > a');
  if (tools === null || name === null || getComputedStyle(tools).position !== 'absolute') {
    top.style.minWidth = '';
    return;
  }
  // The panel's padding at the left (18) and the tools' inset at the right (10), and a gap.
  const wanted = name.getBoundingClientRect().width + tools.getBoundingClientRect().width + 44;
  top.style.minWidth = `${String(Math.ceil(Math.min(wanted, window.innerWidth - 32)))}px`;
}

/**
 * The column of panels beside the globe runs down to the bottom of the screen where nothing of
 * the bottom's is under it (#2389): on a wide screen the years' bar stops short of its columns.
 * Moved by its grip over the bar's columns, it stands on the bar again. A phone's sheet stands on
 * the clock, as it did.
 */
function panelsFloor(root: HTMLElement, bottom: HTMLElement): void {
  const column = root.querySelector('.globe-panels:not([data-position])')?.getBoundingClientRect();
  const under = [...bottom.children, ...root.querySelectorAll('.galaxy-drawer:not([hidden])')];
  const clear =
    column !== undefined &&
    column.width > 0 &&
    under.every((each) => {
      const box = each.getBoundingClientRect();
      const beside = column.right + 8 <= box.left || column.left - 8 >= box.right;
      return beside || box.height === 0 || box.width === 0;
    });
  // Without it the column stands on `--free-bottom` (globePanels.css).
  if (clear) root.style.setProperty('--panels-bottom', '0px');
  else root.style.removeProperty('--panels-bottom');
}

/** The date panel's room: down to the highest card below it in its columns, if any. */
function hudRoom(panel: DOMRect, bottom: HTMLElement): number {
  let highest = Infinity;
  for (const child of bottom.children) {
    if (child.classList.contains('deep-time')) continue;
    const box = child.getBoundingClientRect();
    if (box.height > 0 && box.width > 0 && panel.right > box.left && panel.left < box.right) {
      highest = Math.min(highest, box.top);
    }
  }
  return Math.max(highest - panel.top - 8, 120);
}
