/**
 * Dragging along a record's strip under the years' slider: the years go to the year under the
 * pointer, as the slider's do. A share of the strip is a share of the years shown. A finger going
 * up or down scrolls the strips instead (`touch-action: pan-y`), so its touch picks a year only
 * once it moves along or lifts.
 */

/** `plot` dragged along says the year under the pointer; nothing while `shown` gives no years. */
export function dragYears(
  plot: HTMLElement,
  shown: () => { readonly first: number; readonly last: number } | null,
  onYear: (year: number) => void,
): void {
  const move = (event: PointerEvent): void => {
    const years = shown();
    const box = plot.getBoundingClientRect();
    if (years === null || box.width === 0) return;
    const share = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    onYear(Math.round(years.first + share * (years.last - years.first)));
  };
  plot.addEventListener('pointerdown', (event) => {
    plot.setPointerCapture(event.pointerId);
    if (event.pointerType !== 'touch') move(event);
  });
  plot.addEventListener('pointerup', (event) => {
    if (event.pointerType === 'touch') move(event);
  });
  plot.addEventListener('pointermove', (event) => {
    if (plot.hasPointerCapture(event.pointerId)) move(event);
  });
}
