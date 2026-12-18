interface Point {
  x: number;
  y: number;
}
interface Gestures {
  hover?: (p: Point | null) => void;
  drag: (dx: number, dy: number) => void;
  zoom: (p: Point, factor: number) => void;
  tap?: (p: Point) => void;
  reset: () => void;
}

/** Both projections distinguish a tap from a drag or a two-finger zoom. */
export function gestures(
  canvas: HTMLCanvasElement,
  actions: Gestures,
  active: () => boolean = () => true,
): void {
  const pointers = new Map<number, Point>();
  let dragged = 0;
  function local(e: MouseEvent): Point {
    const box = canvas.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  }
  function separation(): number {
    const [a, b] = pointers.values();
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!active()) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, local(e));
    dragged = pointers.size === 1 ? 0 : 10;
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = local(e),
      before = pointers.get(e.pointerId);
    if (!before) {
      actions.hover?.(p);
      return;
    }
    const previous = separation();
    pointers.set(e.pointerId, p);
    if (pointers.size > 1) {
      const [a, b] = pointers.values();
      if (a && b && previous > 0)
        actions.zoom({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, separation() / previous);
      return;
    }
    const dx = p.x - before.x,
      dy = p.y - before.y;
    dragged += Math.hypot(dx, dy);
    actions.drag(dx, dy);
  });
  const release = (e: PointerEvent): void => {
    const p = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (p && dragged <= 4 && e.type === 'pointerup') actions.tap?.(p);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('pointerleave', () => {
    actions.hover?.(null);
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!active()) return;
      e.preventDefault();
      actions.zoom(local(e), Math.exp(-e.deltaY * 0.0015));
    },
    { passive: false },
  );
  canvas.addEventListener('dblclick', () => {
    if (active()) actions.reset();
  });
}
