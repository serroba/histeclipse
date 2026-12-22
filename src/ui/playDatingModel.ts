/** Play a dating card's illustration from the current slider position. Scrubbing pauses it. */
const PLAY_MS = 6000;

export function playDatingModel(
  slider: HTMLInputElement,
  play: HTMLButtonElement,
  show: (fraction: number) => void,
): () => void {
  const max = Number(slider.max);
  let frame = 0;
  const step = (value: number) => {
    slider.value = String(Math.round(value * max));
    show(value);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = 'Play';
  };
  slider.addEventListener('input', () => {
    stop();
    step(Number(slider.value) / max);
  });
  play.addEventListener('click', () => {
    if (frame !== 0) {
      stop();
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      step(1);
      return;
    }
    const from = Number(slider.value) >= max ? 0 : Number(slider.value) / max;
    const started = performance.now() - from * PLAY_MS;
    play.textContent = 'Pause';
    const tick = (now: number) => {
      const value = Math.max(0, Math.min((now - started) / PLAY_MS, 1));
      step(value);
      if (value < 1) frame = requestAnimationFrame(tick);
      else stop();
    };
    frame = requestAnimationFrame(tick);
  });
  return stop;
}
