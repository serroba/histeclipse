/**
 * The ruler every view in space is zoomed by: + and −, and between them a slider with its named
 * stops and the distance beside the knob. The zoom rail (`zoomRail.ts`) has it for the bodies out
 * to the universe, and `viewRuler.ts` for the views with a camera of their own. Styled by
 * `zoomRail.css`.
 */

import { element } from './dom';
import { snappedDistance, type TrackScale, type ZoomStop } from './railScale';
import { markTerm } from './terms';
import { createZoomStops } from './zoomStops';

export interface TrackHandlers {
  /** The slider moved, by hand or key: the view follows at once. */
  slide(distance: number): void;
  /** A named stop was pressed. */
  readonly stop: (stop: ZoomStop) => void;
  /** + or − was pressed, `way` −1 for nearer and 1 for farther. */
  step(way: -1 | 1): void;
  /** The knob was taken hold of, or let go: whatever would move the track should wait. */
  held?(holding: boolean): void;
}

/** What to say of a distance: in full for a screen reader, beside the knob, and on a tap. */
interface TrackWords {
  readonly full: string;
  readonly beside: string;
  readonly meaning: string | null;
}

export interface ZoomTrack {
  readonly zoomIn: HTMLButtonElement;
  readonly track: HTMLElement;
  readonly zoomOut: HTMLButtonElement;
  readonly readout: HTMLElement;
  /** Whether the knob is held. */
  readonly holding: () => boolean;
  /** Draw this scale's stops. */
  setScale(scale: TrackScale): void;
  /** Put the knob at a distance, and say it. */
  show(distance: number, words: TrackWords): void;
}

const stepButton = (said: string, sign: string, run: () => void): HTMLButtonElement => {
  const node = element('button', { type: 'button', class: 'zoom-step', 'aria-label': said }, sign);
  node.addEventListener('click', run);
  return node;
};

const distanceSlider = (): HTMLInputElement =>
  element('input', {
    type: 'range',
    class: 'zoom-slider',
    min: '0',
    max: '1000',
    step: '1',
    'aria-label': 'Distance',
    'aria-orientation': 'vertical',
  });

export function createZoomTrack(
  first: TrackScale,
  shownFirst: number,
  on: TrackHandlers,
): ZoomTrack {
  let scale = first;
  let shown = shownFirst;
  const slider = distanceSlider();
  const readout = element('span', { class: 'zoom-reading', 'data-testid': 'zoom-readout' });
  const track = element('div', { class: 'zoom-track' }, slider, readout);
  // The stops for the body in focus, drawn again when it changes, kept apart (#980).
  const stops = createZoomStops(track, on.stop, sync);
  // Highlighting a different label can rearrange the track, and the view can let go of what it is
  // measured from, for a ruler of another length. Keep both as they were until release.
  let drag: { drawn: typeof stops.scale; scale: TrackScale; moved: boolean } | undefined;
  function sync(): void {
    if (!drag) {
      const trackPosition = stops.scale.toTrack(scale.position(shown));
      slider.value = String(Math.round(trackPosition * 1000));
    }
    placeReading();
  }
  // Beside the knob (#2337), wherever it is drawn: mid-drag too, when the slider keeps its own.
  let readingAt = '';
  function placeReading(): void {
    const { top, inset } = stops.reading(Number(slider.value) / 1000);
    const at = `${String(Math.round(top))} ${String(inset)}`;
    if (at === readingAt) return;
    readingAt = at;
    readout.style.top = `${String(Math.round(top))}px`;
    readout.style.setProperty('--name-width', `${String(inset)}px`);
  }
  function placeStops(): void {
    stops.place(scale.stops.map((stop) => ({ ...stop, at: scale.position(stop.distance) })));
  }
  slider.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    drag = { drawn: stops.scale, scale, moved: false };
    on.held?.(true);
  });
  slider.addEventListener('pointermove', () => {
    if (drag) drag.moved = true;
  });
  slider.addEventListener('lostpointercapture', () => {
    drag = undefined;
    on.held?.(false);
    sync();
  });
  slider.addEventListener('input', () => {
    const { drawn, scale: ruled } = drag ?? { drawn: stops.scale, scale };
    const position = drawn.fromTrack(Number(slider.value) / 1000);
    // Snap a tap beside a label. Drags and arrow keys must move even close to a stop.
    on.slide(drag && !drag.moved ? snappedDistance(position, ruled) : ruled.distance(position));
  });
  placeStops();
  return {
    zoomIn: stepButton('Zoom in', '+', () => {
      on.step(-1);
    }),
    track,
    zoomOut: stepButton('Zoom out', '−', () => {
      on.step(1);
    }),
    readout,
    holding: () => drag !== undefined,
    setScale(next) {
      scale = next;
      placeStops();
      stops.mark(shown);
      sync();
    },
    show(distance, { full, beside, meaning }) {
      shown = distance;
      sync();
      slider.setAttribute('aria-valuetext', full);
      readout.textContent = beside;
      markTerm(readout, meaning);
      stops.mark(distance);
    },
  };
}
