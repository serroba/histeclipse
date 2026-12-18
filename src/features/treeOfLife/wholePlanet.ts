/** A unit sphere has angular radius asin(1 / distance). In the main globe's
 * 40° lens the shorter viewport dimension sets the scale, even in portrait.
 * Keep 4% clear on each side, as in the Life globe's fitted view. */
function fit(width: number, height: number, left: number, top: number, bottom: number) {
  const short = Math.min(width, height);
  const room = Math.min(width - left, height - top - bottom);
  const fraction = room > 0 ? room / short : 1;
  return Math.hypot(1, 1 / (0.92 * fraction * Math.tan(Math.PI / 9)));
}

/** The HUD stays in layout above the horizon. Read the same insets that
 * keepCentred gives the main camera, including any resize during the journey. */
export function wholePlanetDistance(root: HTMLElement): number {
  const style = (root.closest<HTMLElement>('#app') ?? root).style;
  const pixels = (edge: string) => parseFloat(style.getPropertyValue('--free-' + edge)) || 0;
  return fit(
    root.clientWidth || window.innerWidth,
    root.clientHeight || window.innerHeight,
    pixels('left'),
    pixels('top'),
    pixels('bottom'),
  );
}
