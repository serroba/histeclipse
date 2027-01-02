/**
 * Going to a marker on Earth, and telling of it in the corner of the view (`things.ts`). A tap
 * flies all the way to it. Zooming in to one by hand tells of it too, once the view has stayed
 * with it for a moment. Zooming out again, or turning the globe to somewhere else, lets it go.
 */

import type { GeoPoint } from '../../core/geo';
import { angularDistance } from '../../eclipses/visibility';
import type { GlobeCamera, ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../markerCard';
import { overEarth } from './onEarth';
import type { Tell } from './things';

const RADIANS = Math.PI / 180;
/** Half the view across its narrower side, radians: the camera's 35°. */
const HALF_LENS = (17.5 * Math.PI) / 180;
/** By hand, one is told of from this much higher than a tap would take the camera. */
const BY_HAND = 2;
/** And near the middle of the view: within this share of half of it. */
const IN_THE_MIDDLE = 0.3;
/** One told of is let go this much higher than a tap takes the camera. */
const LET_GO = 3;
/** Or this far from the middle of the view, as a share of half of it. */
const ASIDE = 0.7;
/** From here, Earth radii from its centre, much of a side of the globe is in view. */
const WIDE = 3.2;
/** How long the view stays with one before it is told of, ms: none is told of in passing. */
const STAYED_MS = 400;

/** A marker as it is drawn now. */
export interface Spot {
  readonly id: string;
  readonly point: GeoPoint;
}

interface Ways {
  readonly cards: { readonly tell: Tell };
  readonly camera: { setCamera(camera: GlobeCamera): void };
  change(update: (state: ViewState) => ViewState, history?: 'step'): void;
}

interface Told {
  /** What is told of one; null where nothing is known of it. */
  readonly card: (id: string) => MarkerCardContent | null;
  /** How near a tap takes the camera, Earth radii from its centre: what suits its size. */
  readonly near: (id: string) => number;
  /** How many of its facts are in sight, before the rest is opened: one, if not said. */
  readonly inSight?: number;
}

export interface MarkerTeller {
  /** The one told of. */
  readonly told: () => string | null;
  /** Flies to one and tells of it: whether it is marked now. */
  readonly go: (id: string) => boolean;
  /**
   * Goes to one, or waits for it to be marked: a link or a passage opened it along with its moment.
   * It then takes no step of its own, as Back returns from both at once.
   */
  readonly ask: (id: string) => void;
  /** Waits for none. */
  readonly unask: () => void;
  /**
   * What is marked now, or nothing, and where the view is. `playing`: time runs past the markers,
   * and none is told of by hand.
   */
  readonly keep: (camera: GlobeCamera | null, spots: readonly Spot[], playing?: boolean) => void;
  /** A step within its story (how it was dated), or the way back from one. */
  readonly show: (card: MarkerCardContent) => void;
  /** More is known of it: told again, unless a step within it is open. */
  readonly again: () => void;
  /** Lets it go though the view stays: what it offered takes the view over. */
  readonly leave: () => void;
  /** Lets it go and rises from it, to see it among the others. */
  readonly rise: () => void;
}

/** How much of the ground half the view spans from `distance`, radians about Earth's centre. */
function halfView(distance: number): number {
  const across = distance * Math.sin(HALF_LENS);
  return across < 1 ? Math.asin(across) - HALF_LENS : Math.acos(1 / distance);
}

/** How far `point` is from the middle of the view, radians about Earth's centre. */
function offMiddle(camera: GlobeCamera, point: GeoPoint): number {
  return angularDistance(camera.target, point) * RADIANS;
}

/** How near the view has come to the one told of since: its height over the ground, and how far off. */
interface Reached {
  readonly high: number;
  readonly off: number;
}

const FAR: Reached = { high: Infinity, off: Infinity };

function within(reached: Reached, camera: GlobeCamera, { point }: Spot): Reached {
  return {
    high: Math.min(reached.high, camera.distance - 1),
    off: Math.min(reached.off, offMiddle(camera, point)),
  };
}

/** Whether the view has left it. On its way there, it has not: it only comes nearer. */
function gone(camera: GlobeCamera, { point }: Spot, near: number, reached: Reached): boolean {
  const high = camera.distance - 1;
  return (
    high > Math.max((near - 1) * LET_GO, reached.high * 1.5) ||
    offMiddle(camera, point) > Math.max(halfView(camera.distance) * ASIDE, reached.off * 1.3 + 0.03)
  );
}

/** The marker the view has been brought to by hand, if it has come near one. */
function broughtTo(
  camera: GlobeCamera,
  spots: readonly Spot[],
  near: (id: string) => number,
): Spot | null {
  const middle = halfView(camera.distance) * IN_THE_MIDDLE;
  let nearest: Spot | null = null;
  let least = middle;
  for (const spot of spots) {
    const off = offMiddle(camera, spot.point);
    if (off > least || camera.distance - 1 > (near(spot.id) - 1) * BY_HAND) continue;
    [nearest, least] = [spot, off];
  }
  return nearest;
}

/** The view as it is once it has been at one for a moment, and no longer draws back from it. */
function staying(arrived: (id: string) => void) {
  let at: string | null = null;
  let high = Infinity;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function stop(): void {
    clearTimeout(timer);
    at = null;
  }
  return {
    stop,
    at(id: string | null, now: number): void {
      const leaving = now > high * 1.001;
      high = now;
      if (id === at && !leaving) return;
      stop();
      if (id === null) return;
      at = id;
      timer = setTimeout(() => {
        at = null;
        arrived(id);
      }, STAYED_MS);
    },
  };
}

interface Says {
  readonly told: () => string | null;
  readonly tell: (id: string, quiet: boolean) => boolean;
  readonly show: (content: MarkerCardContent) => void;
  readonly again: () => void;
  readonly forget: () => void;
}

/** What the corner tells of them: one at a time, or a step within its story. */
function corner(by: string, tell: Tell, { card, inSight = 1 }: Told): Says {
  let told: string | null = null;
  /** A step within its story is open in its place. */
  let aside = false;
  function put(id: string, content: MarkerCardContent, quiet: boolean): void {
    tell(by, { key: `${by} ${id}`, card: content, stays: true, quiet, inSight });
  }
  return {
    told: () => told,
    tell(id, quiet) {
      const content = card(id);
      if (content === null) return false;
      [told, aside] = [id, false];
      put(id, content, quiet);
      return true;
    },
    show(content) {
      if (told === null) return;
      aside = content.title !== card(told)?.title;
      put(told, content, false);
    },
    again() {
      const content = told === null || aside ? null : card(told);
      if (told !== null && content !== null) put(told, content, true);
    },
    forget() {
      if (told !== null) tell(by, null);
      [told, aside] = [null, false];
    },
  };
}

interface Flight {
  readonly to: GlobeCamera;
  /** Where it sets off from, as seen from the one it goes to. */
  readonly from: Reached;
}

/** The way to one. One in view from nearer already is not backed away from. */
function flightTo(spot: Spot, near: number, here: GlobeCamera | null): Flight {
  const from = here === null ? FAR : within(FAR, here, spot);
  const seen = here !== null && from.off < halfView(here.distance);
  return {
    to: { target: spot.point, distance: seen ? Math.min(near, here.distance) : near },
    from,
  };
}

/** Changes the view to another over Earth, and flies there. A `step` is one Back returns from. */
function fly(ways: Ways, to: (state: ViewState) => GlobeCamera, history?: 'step'): void {
  const at: GlobeCamera[] = [];
  ways.change((state) => {
    at[0] = to(state);
    return { ...state, focus: 'earth', view: 'free', on: null, camera: at[0] };
  }, history);
  if (at[0] !== undefined) ways.camera.setCamera(at[0]);
}

export function markerTeller(by: string, ways: Ways, told: Told): MarkerTeller {
  const { near } = told;
  const says = corner(by, ways.cards.tell, told);
  let reached = FAR;
  let spots: readonly Spot[] = [];
  /** The one let go with the view still on it: not told of again until the view has left it. */
  let left: string | null = null;
  /** The view is being changed: where it was is no longer where it is. */
  let changing = false;
  /** The one to go to once it is marked. */
  let asked: string | null = null;

  const stay = staying((id) => {
    says.tell(id, true);
  });
  function leave(): void {
    left = says.told();
    says.forget();
  }
  /** Whether the view is still with the one told of. */
  function still(at: GlobeCamera): boolean {
    const spot = spots.find(({ id }) => id === says.told());
    if (spot === undefined) return false;
    reached = within(reached, at, spot);
    return !gone(at, spot, near(spot.id), reached);
  }

  function go(id: string, history?: 'step'): boolean {
    const spot = spots.find((each) => each.id === id);
    if (spot === undefined) return false;
    stay.stop();
    says.forget();
    left = null;
    changing = true;
    fly(
      ways,
      (state) => {
        const flight = flightTo(spot, near(id), overEarth(state));
        reached = flight.from;
        return flight.to;
      },
      history,
    );
    changing = false;
    return says.tell(id, false);
  }
  /** Goes to the one waited for, if it is marked now, once all else has been drawn. */
  function goToAsked(): void {
    const id = asked;
    if (id === null || spots.every((spot) => spot.id !== id)) return;
    asked = null;
    queueMicrotask(() => {
      go(id);
    });
  }

  return {
    told: says.told,
    go: (id) => go(id, 'step'),
    ask(id) {
      asked = go(id, 'step') ? null : id;
    },
    unask() {
      asked = null;
    },
    keep(at, now, playing = false) {
      spots = now;
      goToAsked();
      if (changing || (at !== null && still(at))) return;
      says.forget();
      const next = at === null ? null : broughtTo(at, now, near);
      if (next?.id !== left) left = null;
      reached = at === null || next === null ? FAR : within(FAR, at, next);
      stay.at(
        next === null || playing || next.id === left ? null : next.id,
        at?.distance ?? Infinity,
      );
    },
    show: says.show,
    again: says.again,
    leave,
    rise() {
      leave();
      fly(ways, ({ camera }) => ({ ...camera, distance: Math.max(WIDE, camera.distance) }), 'step');
    },
  };
}
