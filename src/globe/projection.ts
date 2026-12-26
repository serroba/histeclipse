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
  /** The view's size as last measured, px. */
  readonly size: { readonly width: number; readonly height: number };
  setFov(narrowFov: number, free: boolean): void;
  setInsets(next: Partial<Insets>, free: boolean): void;
  /** Move what is drawn `x` px left and `y` px up, beyond what the insets ask (#2331): the
   * Galaxy's centre into the middle, though the camera looks at Earth. */
  setShift(x: number, y: number): void;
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
  let shift = { x: 0, y: 0 };

  function applyFov(free: boolean): void {
    const size = { width: container.clientWidth, height: container.clientHeight };
    camera.fov = verticalFov(narrowFov, size, insets, free);
    camera.updateProjectionMatrix();
    invalidate();
  }

  // The view's size as last read: reading it forces a layout (#783), and the shift moves by frames.
  let measured = { width: 0, height: 0 };

  function offset(): void {
    // Shift the projection so the globe sits centred in the space the panels leave free.
    const x = (insets.right - insets.left) / 2 + shift.x;
    const y = (insets.bottom - insets.top) / 2 + shift.y;
    const { width, height } = measured;
    camera.setViewOffset(width, height, x, y, width, height);
  }

  function resize(free: boolean): void {
    applied = { fov: narrowFov, free };
    measured = { width: container.clientWidth, height: container.clientHeight };
    offset();
    camera.aspect = measured.width / Math.max(measured.height, 1);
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
    get size() {
      return measured;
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
    setShift(x, y) {
      const still = Math.abs(x - shift.x) < 0.25 && Math.abs(y - shift.y) < 0.25;
      const home = x === 0 && y === 0 && (shift.x !== 0 || shift.y !== 0);
      // A quarter of a pixel is not seen; home is home exactly.
      if (still && !home) return;
      shift = { x, y };
      offset();
      camera.updateProjectionMatrix();
      invalidate();
    },
    resize,
  };
}
