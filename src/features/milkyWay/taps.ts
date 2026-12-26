/**
 * Taps on the globe's canvas, not on anything over it nor at the end of a drag: where each fell
 * within `container`, in CSS pixels. Gives back how to stop listening.
 */
export function taps(container: HTMLElement, hit: (x: number, y: number) => void): () => void {
  let x = 0;
  let y = 0;
  function down(event: PointerEvent) {
    x = event.clientX;
    y = event.clientY;
  }
  function click(event: MouseEvent) {
    if (
      !(event.target instanceof HTMLCanvasElement) ||
      Math.hypot(event.clientX - x, event.clientY - y) > 5
    )
      return;
    const box = container.getBoundingClientRect();
    hit(event.clientX - box.left, event.clientY - box.top);
  }
  container.addEventListener('pointerdown', down, true);
  container.addEventListener('click', click, true);
  return () => {
    container.removeEventListener('pointerdown', down, true);
    container.removeEventListener('click', click, true);
  };
}
