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
import {
  atMilkyWayOrBeyond,
  bodyTrack,
  distanceAt,
  distanceMeaning,
  distanceText,
  fromWords,
  galaxyReached,
  railPosition,
  railScale,
  REACHED,
} from './railScale';
import { createZoomTrack } from './zoomTrack';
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
  const ruler = createZoomTrack(bodyTrack(scale), shown, {
    slide(distance) {
      handlers.onZoom(distance, 'instant');
    },
    stop({ distance }) {
      const galaxy = distance === scale.galaxy && galaxyStop?.arrive() === true;
      if (!galaxy) handlers.onZoom(distance);
    },
    step(way) {
      if (way < 0 && entersEarth()) handlers.onInterior();
      else handlers.onZoom(distanceAt(railPosition(shown, scale) + way * STEP, scale));
    },
    held: hold,
  });
  const { zoomIn, track, zoomOut, readout } = ruler;
  const syncGalaxies = () =>
    root.toggleAttribute('data-galaxies', atMilkyWayOrBeyond(scale.body, shown));
  /** The panels and icons change with distance. Keep the track under the pointer. */
  function hold(holding: boolean): void {
    const top = holding ? `${String(zoom.getBoundingClientRect().top)}px` : '';
    const tall = holding ? `0 0 ${String(track.getBoundingClientRect().height)}px` : '';
    root.style.top = top;
    root.style.justifyContent = holding ? 'flex-start' : '';
    zoom.style.marginTop = holding ? '0' : '';
    zoom.style.flex = holding ? 'none' : '';
    track.style.flex = tall;
    if (!holding) syncGalaxies();
  }
  /** The stop after the Milky Way's, in the radii of the body in focus. */
  let pastGalaxy = Infinity;
  const placeStops = (): void => {
    const next = bodyTrack(scale);
    pastGalaxy = next.stops.find((stop) => stop.distance > scale.galaxy)?.distance ?? Infinity;
    ruler.setScale(next);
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
  placeStops();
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
      if (!ruler.holding()) syncGalaxies();
      const full = distanceText(view.distance, scale);
      const from = view.point !== undefined ? ` from ${view.point}` : ` ${fromWords(view.body)}`;
      ruler.show(view.distance, {
        full,
        beside: full.replace(from, ''),
        meaning: distanceMeaning(full),
      });
      offerWayOut();
    },
  };
}
