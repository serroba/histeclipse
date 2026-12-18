import { MAP_REACH_MA, MAP_STEP_MA } from './reliefTransition';

type MapAt = (ma: number) => Promise<HTMLCanvasElement>;

interface Pair {
  a: number;
  b: number;
  younger: HTMLCanvasElement;
  older: HTMLCanvasElement;
}
function paint(canvas: HTMLCanvasElement, pair: Pair | undefined, age: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx || !pair) return;
  const { a, b, younger, older } = pair;
  const t = b === a ? 0 : (age - a) / (b - a);
  const height = Math.min(720, canvas.height);
  if (canvas.height !== height) {
    canvas.width = 2 * height;
    canvas.height = height;
  }
  const draw = (map: HTMLCanvasElement) => {
    ctx.drawImage(map, 0.5, 0.5, map.width - 1, map.height - 1, 0, 0, canvas.width, height);
  };
  ctx.imageSmoothingQuality = 'low';
  draw(younger);
  if (t > 0) {
    ctx.globalAlpha = t;
    draw(older);
    ctx.globalAlpha = 1;
  }
  canvas.dataset['scrubbing'] = 'true';
  canvas.dataset['terrainMa'] = String(t < 0.5 ? a : b);
}

// During a continuous sweep, blend the two dated maps by geological age.
// Never queue paints behind a long-running decode. Each pair is requested
// once, and its completion uses the most recent thumb position.
export function scrubTerrain(
  canvas: HTMLCanvasElement,
  mapAt: MapAt,
  start: () => void,
  settle: (ma: number) => void,
): { seek: (ma: number) => boolean; reset: () => void } {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let previous = -Infinity,
    age = -1,
    key = '',
    timer = 0;
  let frame = 0;
  let pair: Pair | undefined;
  function reset() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = timer = 0;
    key = '';
    pair = undefined;
    previous = -Infinity;
    age = -1;
    delete canvas.dataset['scrubbing'];
  }
  function schedule() {
    if (!frame && pair)
      frame = requestAnimationFrame(() => {
        frame = 0;
        paint(canvas, pair, age);
      });
  }
  function request(a: number, b: number) {
    const next = String(a) + '/' + String(b);
    if (next === key) {
      schedule();
      return;
    }
    key = next;
    pair = undefined;
    const first = mapAt(a);
    void Promise.all([first, a === b ? first : mapAt(b)]).then(
      ([younger, older]) => {
        if (key !== next) return;
        pair = { a, b, younger, older };
        schedule();
      },
      () => {
        // Hold the last good image. The full renderer retries the settled age.
        if (key === next) key = '';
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
    const unit = age / MAP_STEP_MA;
    const nearest = Math.round(unit) * MAP_STEP_MA;
    if (reduce.matches) request(nearest, nearest);
    else request(Math.floor(unit) * MAP_STEP_MA, Math.ceil(unit) * MAP_STEP_MA);
    return true;
  }
  return { seek, reset };
}
