import type { OrthographicCamera } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { InteriorView } from '../../state/slices/sheets';
import { radius, RADIUS } from './model';

// Guide the reading panel as the camera moves. No geometry changes at these thresholds.
function shellAt(zoom: number): InteriorView {
  if (zoom < 1.32) return 'whole';
  if (zoom < 1.7) return 'crust';
  if (zoom < 2.1) return 'upper-mantle';
  if (zoom < 2.8) return 'lower-mantle';
  if (zoom < 4.55) return 'outer-core';
  return 'inner-core';
}

interface DepthZoom {
  select(view: InteriorView, first: boolean): boolean;
  inspect(): void;
  moved(): void;
  factor(step: number): number;
}

/** Follow an uninterrupted zoom through the shells. An explicit selection lets
 * the reader inspect that layer freely until they pull back past its fitted view. */
export function depthZoom(
  camera: OrthographicCamera,
  controls: OrbitControls,
  choose: (view: InteriorView | null) => void,
): DepthZoom {
  let view: InteriorView = 'whole';
  let follow = true;
  function configure(next: InteriorView, automatic: boolean) {
    view = next;
    follow = automatic;
    controls.zoomToCursor = !follow;
    controls.maxTargetRadius = automatic ? 1 : radius(next) / RADIUS;
    controls.maxZoom = follow
      ? (10 * RADIUS) / radius('inner-core')
      : next === 'crust'
        ? 350
        : next === 'upper-mantle'
          ? 32
          : (10 * RADIUS) / radius(next);
  }
  function relative() {
    return (camera.zoom * radius(view)) / RADIUS;
  }
  function speed() {
    // Even the 200× crust detail should be only a few gestures from the surface.
    return 1 + Math.max(0, Math.log(relative() / 2.5));
  }
  return {
    select(next, first) {
      // The store reflects our own zoom steps too. Keep the camera moving through them.
      if (!first && next === view) return false;
      configure(next, next === 'whole');
      controls.zoomSpeed = 1.2;
      return true;
    },
    inspect() {
      if (view !== 'whole') configure(view, false);
    },
    factor(step) {
      return step < 1 ? step ** (speed() ** 1.45) : step;
    },
    moved() {
      const zoom = camera.zoom;
      if (zoom < 0.91) {
        // Finish the current draw before releasing its WebGL context.
        queueMicrotask(() => {
          choose(null);
        });
        return;
      }
      if (follow || relative() < 0.94) {
        const next = shellAt(zoom);
        if (next !== view) {
          configure(next, true);
          choose(next);
        }
      }
      // A close-up can leave the orbit pivot right at the rim. Bring the
      // centre back into view as the surrounding shells return.
      if (follow || relative() < 2) {
        const offset = controls.target.clone();
        const limit = follow ? 0.28 / zoom : Math.max(0, relative() - 1) * controls.maxTargetRadius;
        controls.target.clampLength(0, limit);
        camera.position.add(controls.target).sub(offset);
      }
      controls.zoomSpeed = Math.min(2, 1.2 * speed());
    },
  };
}
