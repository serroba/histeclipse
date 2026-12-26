/** Trace a small view while orbiting. After a pause, finish a sharper view in strips,
 * keeping the preview visible until every strip is ready. Only the composite runs again
 * for an unchanged camera. */
import { WebGLRenderTarget, type Texture } from 'three';
import type { Projection } from '../../globe/galaxyProjection';
import { STEPS } from './volumeShader';

type Trace = (target: WebGLRenderTarget, steps: number) => void;
interface Detail {
  /** `heavy`: too much to trace sharply on every frame of a moving view. */
  draw(view: Projection, weight: number, heavy: boolean, trace: Trace): Texture;
  reset(): void;
  dispose(): void;
}
const PHONE = { moving: 85_000, steps: 28, still: 430_000, samples: 112, strips: 16 };
const LARGE = { moving: 190_000, steps: 36, still: 960_000, samples: STEPS, strips: 16 };

function fit(target: WebGLRenderTarget, view: Projection, budget: number) {
  const scale = Math.min(
    2,
    globalThis.devicePixelRatio || 1,
    Math.sqrt(budget / Math.max(1, view.width * view.height)),
  );
  target.setSize(
    Math.max(1, Math.floor(view.width * scale)),
    Math.max(1, Math.floor(view.height * scale)),
  );
}

function sameView(a: Projection, b: Projection) {
  // A held camera can drift by a few floating point ulps when Earth turns underneath it.
  return (
    a.width === b.width &&
    a.height === b.height &&
    a.eye.distanceToSquared(b.eye) < 1e-14 &&
    a.matrix.elements.every(
      (v, i) => Math.abs(v - (b.matrix.elements[i] ?? 0)) < 1e-9 * Math.max(1, Math.abs(v)),
    )
  );
}

export function volumeDetail(redraw: () => void): Detail {
  const preview = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  const detail = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  let last: Projection | undefined;
  let fade = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let row = 0;
  let lastMove = 0;
  let slowFrames = 0;

  function reset() {
    clearTimeout(timer);
    timer = undefined;
    last = undefined;
    row = 0;
  }

  // Back off during sustained slow gestures, once per gesture to avoid reallocating
  // targets as the frame rate fluctuates. Full quality is unchanged after settling.
  function moving(view: Projection, trace: Trace, level: typeof PHONE) {
    const now = performance.now();
    if (now - lastMove > 250) slowFrames = 0;
    else if (now - lastMove > 30) slowFrames++;
    lastMove = now;
    const slow = slowFrames >= 4;
    fit(preview, view, slow ? level.moving * 0.62 : level.moving);
    trace(preview, slow ? 22 : level.steps);
    timer = setTimeout(() => {
      timer = undefined;
      slowFrames = 0;
      redraw();
    }, 150);
  }
  function draw(view: Projection, weight: number, heavy: boolean, trace: Trace) {
    const level = Math.min(view.width, view.height) <= 740 ? PHONE : LARGE;
    if (!last || fade !== weight || !sameView(last, view)) {
      reset();
      last = view;
      fade = weight;
      if (heavy) moving(view, trace, level);
      else {
        fit(preview, view, 400_000);
        trace(preview, 48);
      }
      return preview.texture;
    }
    if (!heavy || timer !== undefined) return preview.texture;
    if (!row) {
      fit(detail, view, level.still);
      detail.scissorTest = true;
    }
    if (row < detail.height) {
      const rows = Math.min(detail.height - row, Math.ceil(detail.height / level.strips));
      detail.scissor.set(0, row, detail.width, rows);
      trace(detail, level.samples);
      row += rows;
      if (row < detail.height) redraw();
    }
    return row === detail.height ? detail.texture : preview.texture;
  }
  return {
    draw,
    reset,
    dispose() {
      reset();
      preview.dispose();
      detail.dispose();
    },
  };
}
