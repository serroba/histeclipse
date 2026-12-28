/**
 * A curtain down the globe (#2405): the frame drawn in two parts either side of a line, the Earth
 * wearing its painted map's other side to the right of it. Nothing else differs between the two
 * parts, so the picture is whole across the line. With no line, or no other side to show, the
 * frame is drawn once, as ever.
 *
 * Two drawings of half a screen each cost the graphics card what one of the whole does; measured
 * on #2405. The shader has no texture to spare for a second map (`earthMesh.ts`), which is why
 * the map is swapped between two drawings and not mixed in one.
 */

import { Vector2, type WebGLRenderer } from 'three';

/** What the curtain needs of the painted map (`EarthOverlays`). */
interface TwoSided {
  readonly twoSided: boolean;
  side(other: boolean): void;
}

/** What it needs of the stage: to draw the frame itself, and to ask for one. */
interface DrawnThrough {
  drawWith(draw: (render: () => void) => void): void;
  invalidate(): void;
}

/**
 * Draws `stage`'s frames through the curtain. Returns the way to put the line `at` px from the
 * view's left edge, or with null to take it away.
 */
export function createCurtain(
  renderer: Pick<WebGLRenderer, 'getSize' | 'setScissor' | 'setScissorTest'>,
  map: TwoSided,
  stage: DrawnThrough,
): (at: number | null) => void {
  let line: number | null = null;
  const size = new Vector2();
  stage.drawWith((render) => {
    if (line === null || !map.twoSided) {
      render();
      return;
    }
    const { x: width, y: height } = renderer.getSize(size);
    const at = Math.round(Math.max(0, Math.min(width, line)));
    renderer.setScissorTest(true);
    if (at > 0) {
      renderer.setScissor(0, 0, at, height);
      render();
    }
    if (at < width) {
      map.side(true);
      // A pixel past the edge: rounded to the screen's own pixels, the part must still reach it.
      renderer.setScissor(at, 0, width - at + 1, height);
      render();
      map.side(false);
    }
    renderer.setScissorTest(false);
  });
  return (at) => {
    if (at === line) return;
    line = at;
    stage.invalidate();
  };
}
