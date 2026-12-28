/**
 * Bring a button into view in a row that is longer than its room and scrolls sideways: the
 * Galaxy's topics on a phone, and the topics of the year ahead (#2404).
 */
export function keepInRow(row: HTMLElement, button: HTMLElement | undefined): void {
  if (button === undefined) return;
  const left = button.offsetLeft - 8;
  const right = button.offsetLeft + button.offsetWidth + 8;
  if (left < row.scrollLeft) row.scrollLeft = left;
  else if (right > row.scrollLeft + row.clientWidth) row.scrollLeft = right - row.clientWidth;
}
