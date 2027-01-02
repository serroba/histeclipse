/**
 * A picture in a story grows where it is, and nothing opens over the view. The story's corner takes
 * more room, with the rest of the story set aside. A second tap, the button under the picture or
 * Escape makes it small again, and the story comes back at the place it was left.
 */

import { element } from './dom';
import './pictureInPlace.css';

/** What tells a story beside the view: the corner, Life's panel, and its card of a find. */
const TELLERS = '.sky-notes, .life-panel, .life-card';

/** A picture that cannot grow this many times whole is drawn larger than its frame, and panned. */
const WORTH_IT = 1.6;
const AT_MOST = 4;

const MOTION = { duration: 280, easing: 'cubic-bezier(0.2, 0, 0, 1)' };

interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Grown {
  /** The box the picture is in, under its link. */
  readonly box: HTMLElement;
  readonly preview: HTMLElement;
  readonly image: HTMLImageElement;
  /** The larger file, asked for only now, and what "Full size" opens. */
  readonly display: string;
  readonly full: HTMLAnchorElement;
  /** Told once it is small again. */
  readonly onSmall: () => void;
}

/** The story a picture is part of, if it stands beside the view and not on a page over it. */
export function tellerOf(picture: HTMLElement): HTMLElement | null {
  return picture.closest('dialog') === null ? picture.closest<HTMLElement>(TELLERS) : null;
}

/** How wide a picture is drawn in `room`, px. `from`: how wide it was. */
export function largeWidth(natural: Size, room: Size, from: number): number {
  const across = room.width / natural.width;
  const down = room.height / natural.height;
  const whole = Math.min(across, down) * natural.width;
  if (whole >= from * WORTH_IT) return whole;
  const filled = Math.max(across, down) * natural.width;
  return Math.min(Math.max(filled, from * WORTH_IT), from * AT_MOST);
}

/** One that has not loaded yet has no size: it is taken as square until the larger file comes. */
const naturalSize = (image: HTMLImageElement): Size => ({
  width: Math.max(1, image.naturalWidth),
  height: Math.max(1, image.naturalHeight),
});

/** How wide the whole picture is as shown, px: one cropped to its frame is wider than the frame. */
function shownWidth(image: HTMLImageElement): number {
  const natural = naturalSize(image);
  const { width, height } = image.getBoundingClientRect();
  const scales = [width / natural.width, height / natural.height];
  const cropped = getComputedStyle(image).objectFit === 'cover';
  return natural.width * (cropped ? Math.max(...scales) : Math.min(...scales));
}

/** Where on the picture it was tapped, as shares of it. From the keyboard, its middle. */
function tappedAt(image: HTMLImageElement, event: MouseEvent, width: number) {
  if (event.detail === 0) return { across: 0.5, down: 0.5 };
  const box = image.getBoundingClientRect();
  const natural = naturalSize(image);
  const height = (width * natural.height) / natural.width;
  return {
    across: 0.5 + (event.clientX - box.left - box.width / 2) / Math.max(1, width),
    down: 0.5 + (event.clientY - box.top - box.height / 2) / Math.max(1, height),
  };
}

/** What the picture is in: the teller, and what stands between it and the picture's figure. */
function around(
  figure: HTMLElement,
  teller: HTMLElement,
): readonly [HTMLElement, ...HTMLElement[]] {
  const inside = [...teller.querySelectorAll<HTMLElement>('*')];
  return [teller, ...inside.filter((each) => each !== figure && each.contains(figure))];
}

/** Give the picture the room its teller has, and the teller no more width than the picture needs. */
function fit(
  preview: HTMLElement,
  image: HTMLImageElement,
  [teller, ...inside]: readonly [HTMLElement, ...HTMLElement[]],
  from: number,
) {
  const natural = naturalSize(image);
  teller.style.removeProperty('--teller-wide');
  const beside = teller.offsetWidth - preview.clientWidth;
  let height = window.innerHeight;
  const settle = (): void => {
    preview.style.height = `${String(height)}px`;
    const over = [teller, ...inside].reduce(
      (sum, each) => sum + each.scrollHeight - each.clientHeight,
      0,
    );
    height = Math.max(120, height - over);
    const wide = largeWidth(natural, { width: preview.clientWidth, height }, from);
    const tall = (wide * natural.height) / natural.width;
    image.style.width = `${String(wide)}px`;
    preview.style.height = `${String(Math.min(height, tall))}px`;
    teller.style.setProperty('--teller-wide', `${String(Math.ceil(wide + beside))}px`);
  };
  settle();
  // In a narrower teller, the words under the picture take more lines.
  settle();
}

/** The teller goes from one size to the other, unless the reader asks for less motion. */
async function moved(teller: HTMLElement, before: DOMRect, image: HTMLElement, from: number) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const after = teller.getBoundingClientRect();
  const size = (box: DOMRect) => ({
    width: `${String(box.width)}px`,
    height: `${String(box.height)}px`,
  });
  const free = { maxWidth: 'none', maxHeight: 'none', overflow: 'hidden' };
  // The corner stands on its foot; the others hang from their top.
  const foot = teller.matches('.sky-notes') ? before.bottom - after.bottom : 0;
  image.animate([{ scale: String(from / image.offsetWidth) }, { scale: '1' }], MOTION);
  await teller.animate(
    [
      { ...free, ...size(before), translate: `0 ${String(foot)}px` },
      { ...free, ...size(after), translate: '0 0' },
    ],
    MOTION,
  ).finished;
}

/** Show the larger file once it is here. Without it, the displayed copy stays, and opens instead. */
async function loadLarger(
  grown: Grown,
  settled: Promise<void>,
  show: (large: HTMLImageElement) => void,
) {
  const { image, display, full } = grown;
  if (display === (image.currentSrc || image.src)) return;
  const large = element('img', { alt: image.alt, referrerpolicy: 'no-referrer' });
  const came = new Promise<boolean>((done) => {
    large.addEventListener('load', () => {
      done(true);
    });
    large.addEventListener('error', () => {
      done(false);
    });
  });
  large.src = display;
  const here = await came;
  await settled;
  if (here) show(large);
  else full.href = image.src;
}

/** Hear what makes it small: Escape, and a press on anything else the teller still shows. */
function listen(teller: HTMLElement, figure: HTMLElement, small: () => void, refit: () => void) {
  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    const { target } = event;
    const here =
      target === document.body ||
      (target instanceof Node && teller.parentElement?.contains(target) === true);
    if (!here || document.querySelector('dialog[open]') !== null) return;
    // Before the story's own Escape, which would put the story away.
    event.preventDefault();
    event.stopPropagation();
    small();
  };
  const onPress = (event: MouseEvent): void => {
    if (event.target instanceof Node && !figure.contains(event.target)) small();
  };
  document.addEventListener('keydown', onKey, true);
  teller.addEventListener('click', onPress, true);
  window.addEventListener('resize', refit);
  return () => {
    document.removeEventListener('keydown', onKey, true);
    teller.removeEventListener('click', onPress, true);
    window.removeEventListener('resize', refit);
  };
}

/** Grow the picture in `teller`, about where it was tapped. Returns what makes it small again. */
export function growInPlace(grown: Grown, teller: HTMLElement, event: MouseEvent): () => void {
  const { box, preview, image, full } = grown;
  const figure = box.closest('figure') ?? box;
  const path = around(figure, teller);
  const places = path.map((each) => each.scrollTop);
  const from = shownWidth(image);
  const tapped = tappedAt(image, event, from);
  const button = element('button', { type: 'button', class: 'source-small' }, 'Make smaller');
  let shown = image;

  const resized = (): void => {
    teller.dispatchEvent(new Event('science-resize', { bubbles: true }));
  };
  const centred = (): void => {
    fit(preview, shown, path, from);
    for (const each of path) each.scrollTop = 0;
    preview.scrollLeft = tapped.across * preview.scrollWidth - preview.clientWidth / 2;
    preview.scrollTop = tapped.down * preview.scrollHeight - preview.clientHeight / 2;
  };
  const show = (next: HTMLImageElement): void => {
    shown.removeAttribute('style');
    if (next !== shown) shown.replaceWith(next);
    shown = next;
  };
  function marked(on: boolean): void {
    for (const each of path) each.toggleAttribute('data-around', on);
    figure.toggleAttribute('data-kept', on);
    box.toggleAttribute('data-large', on);
  }

  function small(): void {
    unheard();
    retold.disconnect();
    hidden.disconnect();
    const before = teller.getBoundingClientRect();
    const was = shown.getBoundingClientRect().width;
    const within = box.contains(document.activeElement);
    marked(false);
    button.remove();
    full.remove();
    preview.removeAttribute('style');
    teller.style.removeProperty('--teller-wide');
    show(image);
    grown.onSmall();
    const back = (): void => {
      path.forEach((each, at) => {
        each.scrollTop = places[at] ?? 0;
      });
    };
    back();
    if (within) preview.focus({ preventScroll: true });
    resized();
    // Out of view, or with something else told meanwhile, it goes at once. A short story has no
    // place to scroll to until the corner is small.
    if (box.checkVisibility()) void moved(teller, before, image, was).then(back);
  }

  const before = teller.getBoundingClientRect();
  marked(true);
  preview.after(button);
  box.append(full);
  centred();
  resized();
  const unheard = listen(teller, figure, small, centred);
  // What it was in may be told anew, or leave with the view.
  const retold = new MutationObserver(() => {
    if (!box.isConnected) small();
  });
  retold.observe(teller, { childList: true, subtree: true });
  const hidden = new ResizeObserver(() => {
    if (!teller.checkVisibility()) small();
  });
  hidden.observe(teller);
  button.addEventListener('click', small);
  void loadLarger(grown, moved(teller, before, image, from), (large) => {
    if (!box.hasAttribute('data-large')) return;
    show(large);
    centred();
  });
  return small;
}
