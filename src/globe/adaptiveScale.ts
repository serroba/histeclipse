/**
 * How big to draw something costly, so a weaker GPU (or software WebGL) stays responsive: smaller
 * while frames come slowly, growing back once they run quickly. Shared by the nebulae's volumes
 * and the simulated giant impact.
 */

/**
 * How long, ms, the next frame comes after a draw: the time the GPU took over it, as the browser
 * holds the next frame back until it is done. Past SLOW twice running, or past SPIKE once, it is
 * drawn smaller, aiming at AIM. It grows back only after RUN frames running under QUICK, since
 * the same scale costs many times more with the camera close in than further out.
 */
const SLOW = 40,
  SPIKE = 160,
  QUICK = 20,
  AIM = 30,
  RUN = 6;
/** The smallest share of the asked-for size it falls back to. */
const LEAST = 0.25;

export interface AdaptiveScale {
  /** Call as each frame is drawn: times how long the next takes to come. */
  time(): void;
  /** The share of the asked-for width and height to draw at, in eighths: 1 on a quick GPU. */
  step(): number;
}

/**
 * A scale starting from `learned`, where the last one on this device ended; told of each change,
 * for the next to start from.
 */
export function adaptiveScale(learned = 1, learn?: (scale: number) => void): AdaptiveScale {
  let scale = learned,
    slow = 0,
    quick = 0,
    timing = false;
  function adapt(cost: number) {
    if (cost < SLOW) {
      slow = 0;
      quick = cost < QUICK ? quick + 1 : 0;
      if (quick >= RUN) {
        quick = 0;
        scale = Math.min(1, scale * 1.2);
      }
    } else {
      quick = 0;
      // Once may be the page busy with something else; twice running, or once by far, is the GPU.
      if (++slow < 2 && cost < SPIKE) return;
      scale = Math.max(LEAST, scale * Math.max(0.5, Math.sqrt(AIM / cost)));
    }
    learn?.(scale);
  }
  return {
    time() {
      if (timing) return;
      timing = true;
      const start = performance.now();
      requestAnimationFrame(() => {
        timing = false;
        adapt(performance.now() - start);
      });
    },
    // In eighths, so a target is reallocated only when the scale crosses a step.
    step: () => Math.max(1, Math.round(scale * 8)) / 8,
  };
}
