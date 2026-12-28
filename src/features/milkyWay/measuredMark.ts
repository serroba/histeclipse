/**
 * The mark of the part measured star by star (`measuredPart.ts`, #2340), over the globe's
 * canvas: a round patch of the stars' own colour at the Sun, an outline at their true reach, and
 * one line of words, kept clear of every name shown. Laid out after each frame, once the names
 * of that frame are in place; its words are measured as they are drawn, in the reader's font.
 */

import './measuredMark.css';

import { Vector3 } from 'three';
import type { LayerHost } from '../../globe/layerHost';
import type { Box } from '../../globe/spaceFrame';
import {
  markShown,
  measuredReach,
  MEASURED_REACH,
  outlineRadius,
  patchColour,
  wordsPlace,
} from './measuredPart';
import { inRange } from './nameRule';

/** The mark, as the stars' layer drives it. */
export interface MeasuredMark {
  /** The stars' matrix, light-years about the Sun to the scene, as three.js keeps one; null
   * where the stars are not shown, and the mark with them. */
  place(matrix: readonly number[] | null): void;
  /** The stars, once their file has arrived: their colour fills the patch. */
  stars(stars: { readonly positions: ArrayLike<number>; readonly deep: ArrayLike<number> }): void;
  /** Stars drawn one by one even from outside, out to `lightYears`: the outline is theirs, and
   * they fill it themselves. The patch is left for the view where colour says how we know. */
  drawn(lightYears: number): void;
}

const WORDS = 'Measured star by star';

function elements(container: HTMLElement) {
  const page = container.ownerDocument;
  const part = page.createElement('div');
  part.className = 'measured-part';
  part.dataset['testid'] = 'measured-part';
  part.hidden = true;
  const ring = page.createElement('div');
  ring.className = 'measured-ring';
  const words = page.createElement('span');
  words.className = 'measured-words';
  words.textContent = WORDS;
  part.append(ring, words);
  container.append(part);
  return { part, ring, words };
}

/** What the words keep clear of: every name, and the zoom's stops and distance, which lie over
 * them (#2431). */
const IN_THE_WAY = '.space-name:not([hidden]), .zoom-rail :is(button, .zoom-reading)';

/** What is in the way in `container`, as boxes in its own px. */
function namesShown(container: HTMLElement, origin: DOMRect): Box[] {
  const boxes: Box[] = [];
  for (const name of container.ownerDocument.querySelectorAll(IN_THE_WAY)) {
    const { left, top, width, height } = name.getBoundingClientRect();
    if (width > 0 && height > 0)
      boxes.push({ x: left - origin.left, y: top - origin.top, w: width, h: height });
  }
  return boxes;
}

/** What the panels cover at the top and the bottom, from the layout's own variables. */
function insets(container: HTMLElement) {
  const style = getComputedStyle(container);
  const px = (name: string): number => Number.parseFloat(style.getPropertyValue(name)) || 0;
  return { top: px('--free-top'), bottom: px('--free-bottom') };
}

/** Give the patch the average of the stars' own colours. */
function fill(part: HTMLElement, deep: ArrayLike<number>): void {
  const colour = patchColour(deep);
  if (colour === null) return;
  const channels = colour.map((channel) => String(Math.round(channel * 255))).join(' ');
  part.style.setProperty('--measured-colour', channels);
  part.style.setProperty('--measured-light', '0.6');
}

export function measuredMark(
  host: Pick<LayerHost, 'camera' | 'container' | 'afterRender'>,
): MeasuredMark {
  const { part, ring, words } = elements(host.container);
  const sun = new Vector3();
  const seen = new Vector3();
  const ahead = new Vector3();
  let at: { readonly radiiPerLy: number } | null = null;
  let reach = MEASURED_REACH;
  let theirs = false;
  let waiting = false;
  let out = true;
  const hide = (now: boolean): void => {
    if (out === now) return;
    out = now;
    part.hidden = now;
  };

  /** Whether the mark shows at this camera, and how much: its opacity written, or it hidden. */
  function shown(): number {
    if (at === null) return 0;
    const { camera } = host;
    const now = markShown(camera.position.length() / at.radiiPerLy, reach);
    // Behind the camera it has no place on screen.
    const inFront = seen.copy(sun).sub(camera.position).dot(camera.getWorldDirection(ahead)) > 0;
    return inFront ? now : 0;
  }

  function layOut(): void {
    waiting = false;
    const now = shown();
    if (now <= 0 || at === null) {
      hide(true);
      return;
    }
    hide(false);
    // Read first: the view, the room, the names, the words as this page's font draws them.
    const { camera, container } = host;
    const view = container.getBoundingClientRect();
    const room = { width: view.width, height: view.height, ...insets(container) };
    const size = { width: words.offsetWidth, height: words.offsetHeight };
    const taken = namesShown(container, view);
    seen.copy(sun).project(camera);
    const x = ((seen.x + 1) / 2) * view.width;
    const y = ((1 - seen.y) / 2) * view.height;
    const away = seen.copy(sun).sub(camera.position).length();
    const radius = outlineRadius(reach * at.radiiPerLy, away, camera.fov, view.height);
    // Its words are one of the names the rule counts, with a range of their own (`nameRule.ts`).
    const named = inRange('patch', camera.position.length() / at.radiiPerLy);
    const place = named && size.width > 0 ? wordsPlace({ x, y, radius }, size, room, taken) : null;
    // Then write.
    part.style.opacity = now.toFixed(3);
    ring.style.width = ring.style.height = `${(2 * radius).toFixed(1)}px`;
    ring.style.transform = `translate(${(x - radius).toFixed(1)}px, ${(y - radius).toFixed(1)}px)`;
    words.style.visibility = place === null ? 'hidden' : '';
    if (place !== null) {
      words.style.transform = `translate(${place.x.toFixed(1)}px, ${place.y.toFixed(1)}px)`;
    }
  }

  host.afterRender(() => {
    if (waiting) return;
    if (shown() <= 0 && out) return;
    // After every layer's names of this frame are placed, whichever was made first.
    waiting = true;
    queueMicrotask(layOut);
  });

  return {
    place(matrix) {
      if (matrix === null) {
        at = null;
        hide(true);
        return;
      }
      // Its first column is a light-year along x; its last, where the Sun is.
      sun.fromArray(matrix, 12);
      at = { radiiPerLy: Math.hypot(...matrix.slice(0, 3)) };
    },
    drawn(lightYears) {
      reach = lightYears;
      theirs = true;
      part.dataset['drawn'] = '';
    },
    stars({ positions, deep }) {
      if (!theirs) reach = measuredReach(positions);
      fill(part, deep);
    },
  };
}
