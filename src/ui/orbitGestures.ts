interface Point {
  x: number;
  y: number;
}
interface Gestures {
  /** Let vertical touch swipes scroll the surrounding page. */
  pageScroll?: boolean;
  hover?: (p: Point | null) => void;
  drag: (dx: number, dy: number) => void;
  zoom: (p: Point, factor: number) => void;
  tap?: (p: Point) => void;
  reset: () => void;
}

// Leave native scrolling (including inertia) to the browser. Wait for a
// sideways start before moving the view, so pointercancel cannot leave a
// small rotation behind. A second finger claims both axes for the view.
function pageSwipes(canvas: HTMLCanvasElement, active: () => boolean) {
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener(
    'touchstart',
    (event) => {
      if (active() && event.targetTouches.length > 1 && event.cancelable) event.preventDefault();
    },
    { passive: false },
  );
  let intent: 'pending' | 'scroll' | 'drag' = 'pending';
  return {
    start(count: number) {
      intent = count === 1 ? 'pending' : 'drag';
    },
    accepts(dx: number, dy: number) {
      if (intent === 'pending' && Math.hypot(dx, dy) >= 6)
        intent = Math.abs(dx) > Math.abs(dy) ? 'drag' : 'scroll';
      return intent === 'drag';
    },
  };
}

/** Both projections distinguish a tap from a drag or a two-finger zoom. */
export function gestures(
  canvas: HTMLCanvasElement,
  actions: Gestures,
  active: () => boolean = () => true,
): void {
  const pointers = new Map<number, Point>();
  const swipes = actions.pageScroll === true ? pageSwipes(canvas, active) : undefined;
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
    swipes?.start(pointers.size);
    dragged = pointers.size === 1 ? 0 : 10;
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = local(e),
      before = pointers.get(e.pointerId);
    if (!before) {
      actions.hover?.(p);
      return;
    }
    const dx = p.x - before.x,
      dy = p.y - before.y;
    const scrollable = e.pointerType === 'touch' ? swipes : undefined;
    if (scrollable && pointers.size === 1 && !scrollable.accepts(dx, dy)) {
      dragged = Math.max(dragged, Math.hypot(dx, dy));
      return;
    }
    const previous = separation();
    pointers.set(e.pointerId, p);
    if (pointers.size > 1) {
      if (scrollable && pointers.size === 2) actions.drag(dx / 2, dy / 2);
      const [a, b] = pointers.values();
      if (a && b && previous > 0)
        actions.zoom({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, separation() / previous);
      return;
    }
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
