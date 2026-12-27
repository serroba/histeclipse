/**
 * How far out the view is, on a rail at the side, for whichever body is in focus: the body at
 * the top, out to the observable universe at the bottom, with the stops named so the reader sees that
 * zooming out reaches other galaxies. A stop flies there; the slider and the + and −
 * buttons move along the rail. Away from Earth, a stop at the top takes the view back to it.
 * Below, a small icon draws the planets' orbits, offered wherever they can be seen.
 */

import { EARTH_RADIUS_KM } from '../globe/spaceFrame';
import { nearestDistance, type Body } from '../state/viewState';
import { element } from './dom';
import { markTerm } from './terms';
import {
  atMilkyWayOrBeyond,
  distanceAt,
  distanceMeaning,
  distanceText,
  fromWords,
  galaxyReached,
  railPosition,
  railScale,
  REACHED,
  snappedDistance,
  stopsFor,
} from './railScale';
import { createZoomStops } from './zoomStops';
import { createWayOut, type WayOut } from './zoomWayOut';
import { railColumn, railIcons } from './zoomRailIcons';
import './zoomRail.css';

/** One step of + or −: a tenth of the rail. */
const STEP = 1 / 10;

// Offer the shortcut beside + only as the globe fills the view, at the
// distance where the desktop globe starts loading detailed Earth imagery.
const SURFACE_APPROACH = 1.5;

export interface RailView {
  /** The body in focus, whose radii the distance is in. */
  readonly body: Body;
  readonly distance: number;
  /** The nearest the camera comes to the body on this device, in its radii. */
  readonly near: number;
  readonly point?: string;
  /** Away from the bodies: on a craft (#796), its stops saying nothing of metres, or turning
   * round a body beyond the Galaxy (#2036), its stops not measured from Earth. Only the way back. */
  readonly away?: true;
}

export interface ZoomRail {
  readonly root: HTMLElement;
  /** The view's body and distance; null hides the zoom, leaving the orbits icon. */
  render(view: RailView | null): void;
  /** Whether the orbits icon is offered, and on. */
  setOrbits(offered: boolean, on: boolean): void;
  /** Whether the spacecraft icon is offered, and on. */
  setSpacecraft(offered: boolean, on: boolean): void;
  /** Whether "Why here?" is offered, and on: a tap on the globe then says what is there. */
  setWhyHere(offered: boolean, on: boolean): void;
  /** Whether the span offers layers on the rail (#1156). */
  setLayers(offered: boolean): void;
  /** The Milky Way stop as the Galaxy has it for this screen (#2331). */
  setGalaxyStop(stop: GalaxyStop): void;
  /** The way on from the Milky Way stop, beside − (#2337); null for none. */
  setWayOut(way: WayOut | null): void;
}

/** The Galaxy's say in its stop on the rail: the rail knows where the stop is, not what is there. */
export interface GalaxyStop {
  /** How far out the whole disc fills the screen, Earth radii. */
  readonly distance: number;
  /** Go to the Galaxy's own view from there; false leaves the rail to zoom as to any stop. */
  arrive(): boolean;
}

export function createZoomRail(
  handlers: {
    /** Glide to a stop or follow the slider, in the radii of the body in focus. */
    onZoom(distance: number, transition?: 'glide' | 'instant'): void;
    /** Turn the planets' orbits on or off. */
    onOrbits(): void;
    /** Turn the craft beyond Earth orbit on or off. */
    onSpacecraft(): void;
    /** Turn "Why here?" on or off. */
    onWhyHere(): void;
    readonly onInterior: () => void;
    /** Centre on Earth again. */
    onEarth(): void;
  },
  /** The layers the span offers (#1156), under the rail's own icons. */
  layers: HTMLElement | null = null,
): ZoomRail {
  let scale = railScale('earth', nearestDistance('earth', true));
  let shown = 3;
  let galaxyStop: GalaxyStop | null = null;
  const home = element(
    'button',
    {
      type: 'button',
      class: 'zoom-home',
      'aria-label': 'Back to Earth',
      title: 'Centre on Earth again',
      hidden: '',
    },
    '↑ Earth',
  );
  home.addEventListener('click', () => {
    handlers.onEarth();
  });
  const inside = element(
    'button',
    {
      type: 'button',
      class: 'zoom-home zoom-inside',
      'aria-haspopup': 'dialog',
      title: 'Explore a 3D cutaway from the crust to the core',
    },
    'Inside Earth',
  );
  inside.addEventListener('click', handlers.onInterior);
  const zoomIn = element(
    'button',
    { type: 'button', class: 'zoom-step', 'aria-label': 'Zoom in' },
    '+',
  );
  const zoomOut = element(
    'button',
    { type: 'button', class: 'zoom-step', 'aria-label': 'Zoom out' },
    '−',
  );
  const slider = element('input', {
    type: 'range',
    class: 'zoom-slider',
    min: '0',
    max: '1000',
    step: '1',
    'aria-label': 'Distance',
    'aria-orientation': 'vertical',
  });
  const readout = element('span', { class: 'zoom-reading', 'data-testid': 'zoom-readout' });
  const track = element('div', { class: 'zoom-track' }, slider, readout);
  // The stops for the body in focus, drawn again when it changes, kept apart (#980).
  const stops = createZoomStops(
    track,
    (stop) => {
      const galaxy = stop.distance === scale.galaxy && galaxyStop?.arrive() === true;
      if (!galaxy) handlers.onZoom(stop.distance);
    },
    syncSlider,
  );
  // Highlighting a different label can rearrange the track. Keep its scale until release.
  let drag: { scale: typeof stops.scale; moved: boolean } | undefined;
  function syncSlider() {
    if (!drag) {
      root.toggleAttribute('data-galaxies', atMilkyWayOrBeyond(scale.body, shown));
      const trackPosition = stops.scale.toTrack(railPosition(shown, scale));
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
  /** The stop after the Milky Way's, in the radii of the body in focus. */
  let pastGalaxy = Infinity;
  const placeStops = (): void => {
    const all = stopsFor(scale);
    pastGalaxy = all.find((stop) => stop.distance > scale.galaxy)?.distance ?? Infinity;
    stops.place(all.map((stop) => ({ ...stop, at: railPosition(stop.distance, scale) })));
  };
  const wayOut = createWayOut();
  /** Offer the way out where the last stop reached is the Milky Way's: the next is where it leads. */
  function offerWayOut(): void {
    const reached =
      zooming && !away && shown >= galaxyReached(scale) && shown < pastGalaxy * REACHED;
    wayOut.show(reached, (shown * scale.radiusKm) / EARTH_RADIUS_KM);
  }
  const own = railIcons(handlers);
  const { orbits, spacecraft, whyHere } = own;
  const column = railColumn(own, layers);
  const zoom = element(
    'div',
    { class: 'zoom-parts' },
    home,
    inside,
    zoomIn,
    track,
    zoomOut,
    wayOut.button,
  );
  const root = element(
    'div',
    { class: 'zoom-rail', role: 'group', 'aria-label': 'Zoom', hidden: '' },
    zoom,
    column.root,
  );
  // Zooming, or away from the bodies, with only the way back; shown while either part offers some.
  let [zooming, away, layered] = [false, false, false];
  function sync(): void {
    zoom.hidden = !zooming;
    root.toggleAttribute('data-zooming', zooming);
    column.setLayered(layered);
    readout.hidden = !zooming || away;
    for (const part of [zoomIn, track, zoomOut]) part.hidden = away;
    root.hidden = !zooming && orbits.hidden === true && whyHere.hidden === true && !layered;
  }
  const entersEarth = () => inside.hidden === false && shown <= scale.near + 1e-6;
  zoomIn.addEventListener('click', () => {
    if (entersEarth()) handlers.onInterior();
    else handlers.onZoom(distanceAt(railPosition(shown, scale) - STEP, scale));
  });
  zoomOut.addEventListener('click', () => {
    handlers.onZoom(distanceAt(railPosition(shown, scale) + STEP, scale));
  });
  placeStops();
  slider.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    drag = { scale: stops.scale, moved: false };
    // The panels and icons change with distance. Keep the track under the pointer.
    const { top } = zoom.getBoundingClientRect();
    const { height } = track.getBoundingClientRect();
    root.style.top = `${String(top)}px`;
    root.style.justifyContent = 'flex-start';
    zoom.style.marginTop = '0';
    zoom.style.flex = 'none';
    track.style.flex = `0 0 ${String(height)}px`;
  });
  slider.addEventListener('pointermove', () => {
    if (drag) drag.moved = true;
  });
  slider.addEventListener('lostpointercapture', () => {
    drag = undefined;
    root.style.top = '';
    root.style.justifyContent = '';
    zoom.style.marginTop = '';
    zoom.style.flex = '';
    track.style.flex = '';
    syncSlider();
  });
  slider.addEventListener('input', () => {
    const position = (drag?.scale ?? stops.scale).fromTrack(Number(slider.value) / 1000);
    // Snap a tap beside a label. Drags and arrow keys must move even close to a stop.
    const distance =
      drag && !drag.moved ? snappedDistance(position, scale) : distanceAt(position, scale);
    handlers.onZoom(distance, 'instant');
  });
  return {
    root,
    setLayers(offered) {
      layered = offered;
      sync();
    },
    setGalaxyStop(stop) {
      const moved = stop.distance !== galaxyStop?.distance;
      galaxyStop = stop;
      if (!moved) return;
      scale = railScale(scale.body, scale.near, scale.point, stop.distance);
      placeStops();
      stops.mark(shown);
      syncSlider();
      offerWayOut();
    },
    setWayOut(way) {
      wayOut.set(way);
      offerWayOut();
    },
    setWhyHere(offered, on) {
      whyHere.hidden = !offered;
      whyHere.setAttribute('aria-pressed', String(on));
      sync();
    },
    setOrbits(offered, on) {
      orbits.hidden = !offered;
      orbits.setAttribute('aria-pressed', String(on));
      sync();
    },
    setSpacecraft(offered, on) {
      spacecraft.hidden = !offered;
      spacecraft.setAttribute('aria-pressed', String(on));
      sync();
    },
    render(view) {
      zooming = view !== null;
      away = view?.away === true;
      sync();
      if (view === null) {
        root.removeAttribute('data-galaxies');
        offerWayOut();
        return;
      }
      home.hidden = view.body === 'earth' && !away;
      inside.hidden = !home.hidden || view.distance > SURFACE_APPROACH;
      if (view.body !== scale.body || view.near !== scale.near || view.point !== scale.point) {
        scale = railScale(view.body, view.near, view.point, galaxyStop?.distance);
        placeStops();
      }
      shown = view.distance;
      zoomIn.title = entersEarth() ? 'Zoom inside Earth' : 'Zoom in';
      syncSlider();
      const words = distanceText(view.distance, scale);
      slider.setAttribute('aria-valuetext', words);
      readout.textContent = words.replace(
        view.point !== undefined ? ` from ${view.point}` : ` ${fromWords(view.body)}`,
        '',
      );
      markTerm(readout, distanceMeaning(words));
      stops.mark(view.distance);
      offerWayOut();
    },
  };
}
