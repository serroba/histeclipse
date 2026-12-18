// On phones the fan can be entirely below the visible globe. Resume on the
// next playback frame and always paint the final still, even off screen.
const visibility = new WeakMap<HTMLCanvasElement, boolean>();
export function offScreen(canvas: HTMLCanvasElement): boolean {
  if (!visibility.has(canvas) && typeof IntersectionObserver !== 'undefined') {
    visibility.set(canvas, true);
    new IntersectionObserver(
      ([entry]) => {
        visibility.set(canvas, entry?.isIntersecting ?? true);
      },
      { rootMargin: '64px' },
    ).observe(canvas);
  }
  return visibility.get(canvas) === false;
}
