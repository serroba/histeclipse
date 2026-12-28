/**
 * Placing the names written over the globe, each frame, at the least cost to the page: a name is
 * moved only when it moves by a whole pixel, and shown or hidden only when that changes. Every
 * write to an element's style or `hidden` makes the browser work out its style again, and with
 * hundreds of names on (the states, the impacts) that was most of a frame's time on a phone.
 */

import { type Camera, Vector3 } from 'three';
import { bendOf, projectGround } from './earthBend';

import { closeUp } from './closeUp';
import type { NamesShown } from '../util/screenNames';
import { type Box, clearOf } from './spaceFrame';

/** The transform last written to each element, so the same one is not written again. */
const written = new WeakMap<HTMLElement, string>();

/** A translation to whole pixels, then `then` (how the name sits on its point). */
export function translation(x: number, y: number, then: string): string {
  return `translate(${String(Math.round(x))}px, ${String(Math.round(y))}px) ${then}`;
}

/** Show `element` with `transform`, or hide it with null, writing only what changed. */
export function placeLabel(element: HTMLElement, transform: string | null): void {
  const hide = transform === null;
  // Read the element's own state, not a copy: other code hides names too.
  if (element.hidden !== hide) element.hidden = hide;
  if (hide || written.get(element) === transform) return;
  written.set(element, transform);
  element.style.transform = transform;
}

/**
 * Where a name `width` by `height`, centred at (`x`, `centre`), can go clear of the names
 * `placed`: there, or up to two lines above or below, where `over` allows; null where none is
 * clear. Where it goes is added to `placed`.
 */
export function roomFor(
  x: number,
  centre: number,
  width: number,
  height: number,
  placed: Box[],
  over: (y: number) => boolean = () => true,
): number | null {
  for (const step of [0, -1, 1, -2, 2]) {
    const y = centre + step * height;
    if (!over(y)) continue;
    const box = { x: x - width / 2, y: y - height / 2, w: width, h: height };
    if (clearOf(box, placed)) {
      placed.push(box);
      return y;
    }
  }
  return null;
}

/** A label pinned to Earth's surface, at `position` (scene units), with its size measured. */
export interface SurfaceLabel {
  readonly element: HTMLElement;
  readonly position: Vector3;
  /** Approximate size on screen, pixels, for keeping names apart. */
  width: number;
  height: number;
  /** Pixels from its left edge to a pin of its own (a dot): kept on its point (#1010). */
  readonly anchor?: number;
  /** A line from an offset name back to its site when finds are crowded (#1597). */
  readonly leader?: HTMLElement;
}

/** A layer's names on Earth's surface, given room in `priority` order (SURFACE_PRIORITY). */
export interface SurfaceSlot {
  readonly priority: number;
  labels: readonly SurfaceLabel[];
}

const projected = new Vector3();

/**
 * Lay out the names on Earth's surface as `camera` sees them, slot by slot in priority order:
 * the larger states' names first, so a crowd of small counts can't take their places, the
 * smaller after, where room is left (#163). Only names on the near side, and none unless `near`;
 * at most `most` from each slot, and none from the slots from `leftOut` on: while the globe
 * turns, each name shown costs a frame's time (#631). Returns how many it shows, of how
 * many, and how many in view were left out so: none, and nothing need be drawn again once
 * the globe stops.
 */
export function layOutSurface(
  slots: readonly SurfaceSlot[],
  camera: Camera,
  view: {
    readonly width: number;
    readonly height: number;
    readonly insets?: { readonly top: number; readonly bottom: number };
    readonly near: boolean;
    readonly leftOut: number;
    readonly most: number;
    /** A point no name may cover, as the place's pin (#955). */
    readonly reserved?: Vector3 | null;
    /** An outline at the same point, for maps where the small gold pin blends in. */
    readonly pinRing?: HTMLElement;
  },
): NamesShown & { readonly leftOut: number } {
  const eye = camera.position.clone().normalize();
  // A name moved to make room stays over Earth (#945): a count pushed off the disc was read as
  // somewhere in space.
  const bend = bendOf(camera);
  const disc = bend ? { x: 0, y: 0, radius: Infinity } : earthDisc(camera, view.width, view.height);
  // Close to the ground names come down to it, or they would stand over other places.
  const share = closeUp(camera);
  const reserved = reservedBoxes(view.reserved ?? null, camera, view);
  const placed: Box[] = [...reserved];
  let total = 0;
  let leftOut = 0;
  for (const { priority, labels } of [...slots].sort((a, b) => a.priority - b.priority)) {
    let left = priority < view.leftOut ? view.most : 0;
    total += labels.length;
    for (const label of labels) {
      const { position } = label;
      const above = projectGround(
        projected.copy(position).setLength(1 + (position.length() - 1) * share),
        camera,
        bend,
      );
      // Near Earth's side the camera faces, and above the horizon from where it is: close to the
      // ground (a telescope's site, #864) that is only a few degrees round.
      const inView =
        view.near &&
        (bend !== undefined || position.dot(eye) > 0.25) &&
        above &&
        Math.max(Math.abs(projected.x), Math.abs(projected.y)) < 1;
      if (inView && left <= 0) leftOut += 1;
      const x = ((projected.x + 1) / 2) * view.width;
      const centre = ((1 - projected.y) / 2) * view.height;
      // A name out of view is hidden without looking for room: most are, behind Earth.
      const at = inView && left > 0 ? { x, y: centre } : null;
      if (placeSurfaceLabel(label, at, placed, disc, view)) left -= 1;
    }
  }
  // Each name shown was given room once, so `placed` less what was reserved counts them.
  return { shown: placed.length - reserved.length, total, leftOut };
}

/** Candidate rows in order of distance from the find, with two pixels between neighbours. */
function nearbyRows(
  placed: readonly Box[],
  x: number,
  centre: number,
  width: number,
  height: number,
): number[] {
  const rows = [Math.round(centre)];
  for (const other of placed) {
    if (other.x > x + width || other.x + other.w < x) continue;
    rows.push(Math.floor(other.y - height / 2 - 2), Math.ceil(other.y + other.h + height / 2 + 2));
  }
  rows.sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre));
  return rows;
}

/**
 * Show `label` with its point at `at` on screen, or as near as there is room over Earth's
 * `disc`, clear of the labels `placed`; hide it where there is none, or with `at` null. Returns
 * whether it is shown.
 */
function placeSurfaceLabel(
  { element, width, height, anchor, leader }: SurfaceLabel,
  at: { readonly x: number; readonly y: number } | null,
  placed: Box[],
  disc: { readonly x: number; readonly y: number; readonly radius: number },
  view: {
    readonly width: number;
    readonly height: number;
    readonly insets?: { readonly top: number; readonly bottom: number };
  },
): boolean {
  if (at === null) {
    placeLabel(element, null);
    return false;
  }
  if (leader) {
    // Pack against the nearest clear edge of a neighbour. A fixed series of offsets
    // can leave unusable gaps and push the last name behind the timeline.
    const radius = 7;
    const gutter = 10;
    const x = Math.max(gutter, Math.min(Math.round(at.x) - radius, view.width - width - gutter));
    const top = view.insets?.top ?? 0;
    const bottom = view.height - (view.insets?.bottom ?? 0);
    for (const y of nearbyRows(placed, x, at.y, width, height)) {
      if (Math.abs(y - at.y) > 5 * (height + 2)) break;
      const box = { x, y: y - height / 2, w: width, h: height };
      if (box.y < top || box.y + height > bottom || !clearOf(box, placed)) continue;
      placed.push(box);
      placeLabel(element, translation(x, y, 'translate(0, -50%)'));
      // A one-pixel line starts at the middle of the 14px dot.
      const dx = Math.round(at.x) - x - radius;
      const dy = Math.round(at.y) - y;
      placeLabel(
        leader,
        `rotate(${String(Math.atan2(dy, dx))}rad) scaleX(${String(Math.hypot(dx, dy))})`,
      );
      return true;
    }
    placeLabel(element, null);
    return false;
  }
  // A label with a pin on its point (#1010) stays where it is, or its pin would mark somewhere
  // else: it is shown there or not at all.
  const pinned = anchor !== undefined;
  const across = pinned ? at.x - anchor + width / 2 : at.x;
  const over = (y: number): boolean =>
    (!pinned || y === at.y) && Math.hypot(at.x - disc.x, y - disc.y) <= disc.radius;
  const y = roomFor(across, at.y, width, height, placed, over);
  if (y === null) {
    placeLabel(element, null);
    return false;
  }
  placeLabel(
    element,
    pinned
      ? translation(at.x - anchor, y, 'translate(0, -50%)')
      : translation(at.x, y, 'translate(-50%, -50%)'),
  );
  return true;
}

/** Earth's disc on screen as `camera` sees it, in pixels: its centre and radius. */
export function earthDisc(
  camera: Camera,
  width: number,
  height: number,
): { x: number; y: number; radius: number } {
  const distance = camera.position.length();
  const eye = camera.position.clone().normalize();
  // A point on the limb: towards the camera by 1/d, then across, in the camera's up direction.
  const across = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  across.addScaledVector(eye, -across.dot(eye)).normalize();
  const limb = eye
    .clone()
    .multiplyScalar(1 / distance)
    .addScaledVector(across, Math.sqrt(Math.max(0, 1 - 1 / distance ** 2)));
  const toScreen = (point: Vector3): [number, number] => {
    const at = point.project(camera);
    return [((at.x + 1) / 2) * width, ((1 - at.y) / 2) * height];
  };
  const [x, y] = toScreen(new Vector3());
  const [limbX, limbY] = toScreen(limb);
  return { x, y, radius: Math.hypot(limbX - x, limbY - y) };
}

/** Pixels kept clear around a reserved point: the place's pin and a little round it. */
const RESERVED_PIXELS = 24;

/** The box a reserved point keeps clear on screen, if it is on the near side. */
function reservedBoxes(
  point: Vector3 | null,
  camera: Camera,
  view: {
    readonly width: number;
    readonly height: number;
    readonly near: boolean;
    readonly pinRing?: HTMLElement;
  },
): Box[] {
  const at = point?.clone();
  if (!at || !projectGround(at, camera)) {
    if (view.pinRing) placeLabel(view.pinRing, null);
    return [];
  }
  const x = ((at.x + 1) / 2) * view.width;
  const y = ((1 - at.y) / 2) * view.height;
  if (view.pinRing)
    placeLabel(view.pinRing, view.near ? translation(x, y, 'translate(-50%, -50%)') : null);
  const half = RESERVED_PIXELS / 2;
  return [{ x: x - half, y: y - half, w: RESERVED_PIXELS, h: RESERVED_PIXELS }];
}
