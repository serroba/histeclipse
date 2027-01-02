/**
 * Names and the ruler's distance lie over the globe and answer a tap of their own. Of two fingers
 * put down to zoom, one often lands on them: the map then had only the other, and did not zoom.
 */

/** What lies over the view and leaves two fingers to it. */
const OVER_THE_VIEW = '.zoom-reading, .space-name, .outside-name, .famous-pin';

/** Hand the globe the fingers put down on a name once there are two; one alone stays the name's. */
export function fingersOnNames(globe: HTMLElement, rail: HTMLElement): void {
  /** The fingers down on the view: where each was put down if on a name, else null. */
  const down = new Map<number, PointerEvent | null>();
  const press = (event: PointerEvent) => {
    if (event.pointerType !== 'touch' || !(event.target instanceof Element)) return;
    const onName = event.target.closest(OVER_THE_VIEW) !== null;
    if (!onName && !(event.target instanceof HTMLCanvasElement)) return;
    down.set(event.pointerId, onName ? event : null);
    if (down.size < 2) return;
    // All taken note of first: what is handed on comes back through here on its way to the canvas.
    const waiting = [...down.values()].filter((finger) => finger !== null);
    for (const { pointerId } of waiting) down.set(pointerId, null);
    const canvas = globe.querySelector('canvas');
    for (const finger of waiting) canvas?.dispatchEvent(new PointerEvent('pointerdown', finger));
  };
  for (const part of [globe, rail]) part.addEventListener('pointerdown', press, { capture: true });
  for (const end of ['pointerup', 'pointercancel'] as const)
    globe.ownerDocument.addEventListener(
      end,
      ({ pointerId }) => {
        down.delete(pointerId);
      },
      { capture: true },
    );
}
