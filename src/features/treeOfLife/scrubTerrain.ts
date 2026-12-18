import { MAP_REACH_MA, MAP_STEP_MA } from './reliefTransition';
import { drawScrubFrame, SCRUB_TILE_HEIGHT } from './scrubAtlas';

type Frame = HTMLCanvasElement | HTMLImageElement;
type MapAt = (ma: number) => Frame | Promise<HTMLCanvasElement> | undefined;

export interface ScrubDisplay {
  height(): number;
  painted(): void;
}

interface Pair {
  a: number;
  b: number;
  younger: Frame;
  older: Frame;
}
function paint(canvas: HTMLCanvasElement, pair: Pair, age: number, target = canvas.height) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { a, b, younger, older } = pair;
  const t = b === a ? 0 : (age - a) / (b - a);
  // Blend atlas tiles at 1:1. The browser already scales the result for display.
  // A starting grid or fallback has real detail worth drawing at a larger size.
  const grid = younger instanceof HTMLCanvasElement || older instanceof HTMLCanvasElement;
  const height = grid ? Math.min(720, target) : SCRUB_TILE_HEIGHT;
  if (canvas.height !== height) {
    canvas.width = 2 * height;
    canvas.height = height;
  }
  ctx.imageSmoothingQuality = 'low';
  drawScrubFrame(ctx, younger, a, canvas.width, height);
  if (t > 0) {
    ctx.globalAlpha = t;
    drawScrubFrame(ctx, older, b, canvas.width, height);
    ctx.globalAlpha = 1;
  }
  canvas.dataset['scrubbing'] = 'true';
  canvas.dataset['terrainMa'] = String(t < 0.5 ? a : b);
}

function neighbours(age: number, reduced: boolean): [number, number] {
  const unit = age / MAP_STEP_MA;
  const nearest = Math.round(unit) * MAP_STEP_MA;
  return reduced
    ? [nearest, nearest]
    : [Math.floor(unit) * MAP_STEP_MA, Math.ceil(unit) * MAP_STEP_MA];
}

// During a continuous sweep, blend the two dated maps by geological age.
// Never queue paints behind a long-running decode. Each pair is requested
// once, and its completion uses the most recent thumb position.
export function scrubTerrain(
  canvas: HTMLCanvasElement,
  mapAt: MapAt,
  start: () => void,
  settle: (ma: number) => void,
  display?: ScrubDisplay,
): { seek: (ma: number) => boolean; reset: () => void; refresh: () => void } {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let previous = -Infinity,
    age = -1,
    timer = 0;
  let wanted: { a: number; b: number } | undefined;
  let frame = 0;
  let pair: Pair | undefined;
  function reset() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = timer = 0;
    wanted = undefined;
    pair = undefined;
    previous = -Infinity;
    age = -1;
    delete canvas.dataset['scrubbing'];
  }
  function schedule() {
    if (!frame && pair)
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!pair) return;
        paint(canvas, pair, age, display?.height());
        display?.painted();
      });
  }
  function request(a: number, b: number, refresh = false) {
    if (!refresh && wanted?.a === a && wanted.b === b) {
      schedule();
      return;
    }
    const next = { a, b };
    wanted = next;
    pair = undefined;
    const first = mapAt(a);
    const second = a === b ? first : mapAt(b);
    if (!first || !second) return;
    void Promise.all([first, second]).then(
      ([younger, older]) => {
        if (wanted !== next) return;
        pair = { a, b, younger, older };
        schedule();
      },
      () => {
        // Hold the last good image. The full renderer retries the settled age.
        if (wanted === next) wanted = undefined;
      },
    );
  }
  function seek(ma: number) {
    if (ma === age) return !!timer;
    const now = performance.now(),
      elapsed = now - previous;
    previous = now;
    age = Math.max(0, Math.min(MAP_REACH_MA, ma));
    if (!timer && (elapsed === 0 || elapsed > 130)) return false;
    if (!timer) start();
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      const at = age;
      reset();
      settle(at);
    }, 145);
    request(...neighbours(age, reduce.matches));
    return true;
  }
  return {
    seek,
    reset,
    refresh() {
      if (wanted) request(wanted.a, wanted.b, true);
    },
  };
}
