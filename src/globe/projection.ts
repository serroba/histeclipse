/**
 * The camera's lens: the field of view, fixed on the screen's narrower side, and the shift that
 * centres the globe in the space the panels leave free.
 */

import type { PerspectiveCamera } from 'three';

/** The free orbit camera's angle across the shorter screen dimension. */
export const NARROW_SIDE_FOV_DEGREES = 40;

export interface Insets {
  readonly top: number;
  readonly bottom: number;
  readonly right: number;
  /** The date panel beside the globe, when it reaches down past the middle (#946). */
  readonly left: number;
}

export interface Projection {
  readonly insets: Insets;
  /** The field of view on the narrower side, before widening for an attached view. */
  readonly narrowFov: number;
  setFov(narrowFov: number, free: boolean): void;
  setInsets(next: Partial<Insets>, free: boolean): void;
  resize(free: boolean): void;
}

/**
 * The vertical field of view, in degrees, for `narrowFov` on the narrower side. Attached views
 * (`free` false) frame their body in the space the panels leave, not the whole screen, so the
 * card doesn't cut across the Sun and Moon: the lens widens by how much smaller that is.
 */
export function verticalFov(
  narrowFov: number,
  size: { readonly width: number; readonly height: number },
  insets: Insets,
  free: boolean,
): number {
  const narrow = Math.max(Math.min(size.width, size.height), 1);
  const room = Math.max(
    Math.min(size.width - insets.left - insets.right, size.height - insets.top - insets.bottom),
    narrow / 4,
  );
  const widen = free ? 1 : Math.max(1, narrow / room);
  const halfAngle = Math.atan(Math.tan((narrowFov / 2) * (Math.PI / 180)) * widen);
  const aspect = size.width / Math.max(size.height, 1);
  return aspect >= 1
    ? (2 * halfAngle * 180) / Math.PI
    : (2 * Math.atan(Math.tan(halfAngle) / aspect) * 180) / Math.PI;
}

export function createProjection(
  camera: PerspectiveCamera,
  container: HTMLElement,
  invalidate: () => void,
): Projection {
  let insets: Insets = { top: 0, bottom: 0, right: 0, left: 0 };
  let narrowFov = NARROW_SIDE_FOV_DEGREES;
  // The field asked for last, free or not: the camera's pose sets it every frame, and reading
  // the container's size forces a layout, so an unchanged one is left as it is (#783).
  let applied: { fov: number; free: boolean } | null = null;

  function applyFov(free: boolean): void {
    const size = { width: container.clientWidth, height: container.clientHeight };
    camera.fov = verticalFov(narrowFov, size, insets, free);
    camera.updateProjectionMatrix();
    invalidate();
  }

  function resize(free: boolean): void {
    applied = { fov: narrowFov, free };
    const { clientWidth, clientHeight } = container;
    // Shift the projection so the globe sits centred in the space the panels leave free.
    const [x, y] = [(insets.right - insets.left) / 2, (insets.bottom - insets.top) / 2];
    camera.setViewOffset(clientWidth, clientHeight, x, y, clientWidth, clientHeight);
    camera.aspect = clientWidth / Math.max(clientHeight, 1);
    // Fix the field of view on the narrower side, so a camera distance frames the globe the
    // same way on a portrait phone as on a landscape laptop (and shared links look alike).
    applyFov(free);
  }

  return {
    get insets() {
      return insets;
    },
    get narrowFov() {
      return narrowFov;
    },
    setFov(next, free) {
      if (applied?.fov === next && applied.free === free) return;
      applied = { fov: next, free };
      narrowFov = next;
      applyFov(free);
    },
    setInsets(next, free) {
      const was = JSON.stringify(insets);
      insets = { ...insets, ...next };
      if (JSON.stringify(insets) !== was) resize(free);
    },
    resize,
  };
}
