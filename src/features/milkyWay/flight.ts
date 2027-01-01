import { Vector3, type Points } from 'three';
import { element } from '../../ui/dom';
import { holdStar } from '../../ui/starArrival';
import type { LayerHost } from '../../globe/layerHost';

/** How long the whole way takes by itself, ms. */
const FLIGHT_MS = 1100;
/** Zoomed in by this much, a natural log, the star is at half its distance: from there the flight
 * goes on by itself. */
const HALFWAY = Math.LN2;
/** The share of the way drawn by then. */
const BY_HAND = 0.4;
/** How closely the picture follows the hand, ms. A wheel's notches read as one move. */
const FOLLOW_MS = 70;
/** A share of the way too small to see. */
const BACK = 0.002;

interface Trip {
  /** The star's name, which stays beside it on the way. */
  readonly name?: string;
  /** Its colour, for the glow. */
  readonly tint?: string;
  /** Whether the reader zooms in on it. Otherwise it flies there by itself. */
  readonly byHand?: boolean;
  readonly arrive: () => void;
  /** Everything is back where it was: turned back on the way, or the star's own view let go. */
  readonly restored?: () => void;
}

export interface Approach {
  /** Zoom in by this much more, a natural log, or out if negative. Out turns a flight back. */
  zoom(by: number): void;
  /** The hand has let go. Short of halfway the star goes back to its place. */
  letGo(): void;
  /** Put everything back now. */
  readonly cancel: () => void;
}

/** Draw any share of the way to a star. The globe camera keeps the reader's exact return pose.
 * Translate the catalogue relative to the eye, bringing the chosen star onto the optical axis
 * before closing the remaining distance. */
function wayIn(host: LayerHost, cloud: Points, star: Vector3, { name = '', tint }: Trip) {
  const glow = element('i');
  const beacon = element('div', { class: 'star-approach', 'aria-hidden': 'true' }, glow, name);
  if (tint !== undefined) beacon.style.setProperty('--tint', tint);
  host.container.append(beacon);
  const origin = cloud.matrix.clone();
  const from = star.clone().applyMatrix4(origin);
  const eye = host.camera.position.clone();
  const ray = from.clone().sub(eye);
  const ahead = host.camera.getWorldDirection(new Vector3()).multiplyScalar(ray.length());
  const offset = new Vector3().setFromMatrixPosition(origin);
  function draw(progress: number) {
    const t = progress * progress * (3 - 2 * progress);
    // Stop short of the eye so the star never passes behind the camera.
    const aim = Math.min(1, progress * 1.6);
    const remaining = ray
      .clone()
      .lerp(ahead, aim * aim * (3 - 2 * aim))
      .multiplyScalar(0.0001 + 0.9999 * (1 - t) ** 2);
    const projected = remaining.clone().add(eye).project(host.camera);
    beacon.style.left = String(50 + projected.x * 50) + '%';
    beacon.style.top = String(50 - projected.y * 50) + '%';
    glow.style.transform = 'scale(' + String(0.16 + t * 0.84) + ')';
    cloud.matrix.setPosition(remaining.sub(ray).add(offset));
    cloud.matrixWorldNeedsUpdate = true;
    host.requestRender();
  }
  draw(0);
  return {
    draw,
    /** Keep this pose until the star's own view covers it. */
    hold(release: () => void) {
      const { left: x, top: y } = beacon.getBoundingClientRect();
      holdStar(host.container.ownerDocument, { x, y, release });
    },
    restore() {
      beacon.remove();
      cloud.matrix.copy(origin);
      cloud.matrixWorldNeedsUpdate = true;
      host.requestRender();
    },
  };
}

/** With less motion asked for, zooming in far enough goes straight to the star. */
function withoutMotion({ arrive, restored }: Trip): Approach {
  let pulled = 0;
  const end = () => restored?.();
  return {
    zoom(by) {
      pulled = Math.max(0, pulled + by);
      if (pulled < HALFWAY) return;
      end();
      arrive();
    },
    letGo: end,
    cancel: end,
  };
}

/** Travel to a star in the star cloud's frame, by itself or as the reader zooms in. At arrival the
 * system viewer takes over in AU. Undefined if it arrived at once. */
export function approach(
  host: LayerHost,
  cloud: Points,
  star: Vector3,
  trip: Trip,
): Approach | undefined {
  const { arrive, restored, byHand = false } = trip;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (byHand) return withoutMotion(trip);
    arrive();
    return undefined;
  }
  const way = wayIn(host, cloud, star, trip);
  let at = 0;
  let pulled = 0;
  let flying = !byHand;
  let held = byHand;
  let last = performance.now();
  let frame = requestAnimationFrame(step);
  let over = false;
  function restore() {
    if (over) return;
    over = true;
    cancelAnimationFrame(frame);
    way.restore();
    restored?.();
  }
  function step(now: number) {
    const ms = Math.max(0, now - last);
    last = Math.max(last, now);
    const hand = (BY_HAND * pulled) / HALFWAY;
    at = flying ? Math.min(1, at + ms / FLIGHT_MS) : hand + (at - hand) * Math.exp(-ms / FOLLOW_MS);
    if (!flying && !held && at < BACK) {
      restore();
      return;
    }
    way.draw(at);
    if (at < 1) {
      frame = requestAnimationFrame(step);
      return;
    }
    way.hold(restore);
    arrive();
  }
  return {
    zoom(by) {
      if (at === 1 || (flying && by >= 0)) return;
      // Taken up again on its way back, the star goes on from where it is.
      if (flying) pulled = 0;
      else if (!held) pulled = (HALFWAY * at) / BY_HAND;
      held = true;
      pulled = Math.min(HALFWAY, Math.max(0, pulled + by));
      flying = pulled === HALFWAY;
    },
    letGo() {
      held = false;
      if (!flying) pulled = 0;
    },
    cancel: restore,
  };
}
