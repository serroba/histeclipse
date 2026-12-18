/** Hold the last visible terrain while decoding the next grid. Snapshot only the
 * projected background, before fossil markers, so the evidence never ghosts.
 * A reversal starts from the current blend. */
export function reliefTransition(
  canvas: HTMLCanvasElement,
  redraw: () => void,
): {
  capture: (displayedView?: string) => void;
  composite: (ctx: CanvasRenderingContext2D, view: string) => void;
  reset: () => void;
} {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saved = document.createElement('canvas');
  const pen = saved.getContext('2d');
  let frame = 0;
  let viewKey = '';
  let capture = false;
  let start = 0;
  function reset() {
    delete canvas.dataset['blending'];
    cancelAnimationFrame(frame);
    frame = 0;
    viewKey = '';
    capture = false;
  }
  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      redraw();
    });
  }
  return {
    reset,
    capture(displayedView) {
      if (!pen || motion.matches) return;
      if (displayedView !== undefined) {
        saved.width = canvas.width;
        saved.height = canvas.height;
        pen.drawImage(canvas, 0, 0);
        viewKey = displayedView;
        start = performance.now();
        return;
      }
      // Redraw once with the old grid while it is still current. The callback
      // may be skipped if the sheet has closed since the request began.
      capture = true;
      redraw();
      capture = false;
      start = performance.now();
    },
    composite(ctx, view) {
      if (!pen || motion.matches) {
        reset();
        return;
      }
      if (viewKey && viewKey !== view) viewKey = '';
      if (viewKey) {
        const t = Math.min(1, (performance.now() - start) / 145);
        if (t < 1) {
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalAlpha = 1 - t * t * (3 - 2 * t);
          ctx.drawImage(saved, 0, 0, canvas.width, canvas.height);
          ctx.restore();
          if (!capture) schedule();
        } else viewKey = '';
      }
      if (viewKey) canvas.dataset['blending'] = 'true';
      else delete canvas.dataset['blending'];
      if (!capture) return;
      if (saved.width !== canvas.width) saved.width = canvas.width;
      if (saved.height !== canvas.height) saved.height = canvas.height;
      pen.drawImage(canvas, 0, 0);
      viewKey = view;
    },
  };
}

/** The elevation maps' step and reach (Ma), as `public/data/paleodem/` holds them. */
export const MAP_STEP_MA = 5;
export const MAP_REACH_MA = 540;

// A cache hit still settles asynchronously. Keep painting the current surface
// until the requested one is ready, including when the user reverses direction.
export function terrainGrids(
  canvas: HTMLCanvasElement,
  floorUrl: (ma: number) => string,
  refresh: () => void,
  blend: ReturnType<typeof reliefTransition>,
  maps: (url: string) => Promise<HTMLCanvasElement>,
): {
  current: () => HTMLCanvasElement | null;
  reset: (keepPixels?: boolean) => void;
  load: (ma: number) => void;
} {
  let image: HTMLCanvasElement | null = null;
  let step = -1;
  let generation = 0;
  let warm = 0;
  function clear(keepPixels = false) {
    blend.reset();
    canvas.removeAttribute('aria-busy');
    image = null;
    if (keepPixels) return;
    delete canvas.dataset['grid'];
    delete canvas.dataset['terrainMa'];
  }
  return {
    current: () => image,
    reset(keepPixels) {
      ++generation;
      clearTimeout(warm);
      step = -1;
      clear(keepPixels);
    },
    load(ma: number) {
      const wanted = Math.min(
        MAP_REACH_MA,
        Math.max(0, Math.round(ma / MAP_STEP_MA) * MAP_STEP_MA),
      );
      if (wanted === step) return;
      const direction = step < 0 ? 0 : Math.sign(wanted - step);
      step = wanted;
      const token = ++generation;
      clearTimeout(warm);
      canvas.setAttribute('aria-busy', 'true');
      maps(floorUrl(wanted)).then(
        (painted) => {
          if (token !== generation) return;
          if (image && image !== painted) blend.capture();
          image = painted;
          canvas.removeAttribute('aria-busy');
          canvas.dataset['terrainMa'] = String(wanted);
          canvas.dataset['grid'] = String(painted.width) + '×' + String(painted.height);
          refresh();
          const ahead = wanted + direction * MAP_STEP_MA;
          if (direction && ahead >= 0 && ahead <= MAP_REACH_MA) {
            warm = window.setTimeout(() => {
              void maps(floorUrl(ahead)).catch(() => undefined);
            }, 90);
          }
        },
        () => {
          if (token !== generation) return;
          clear();
          refresh();
        },
      );
    },
  };
}
