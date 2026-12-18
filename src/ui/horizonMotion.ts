interface HorizonMotion {
  bind(button: HTMLButtonElement, selected: () => boolean, choose: () => void): void;
  travel(to: number, recenter?: boolean): void;
  depth(): number;
  clear(): void;
}

// The same continuous fraction drives the camera, the selected point and its branches.
// A release holds any intermediate view. A tap travels the rest of the way.
export function horizonMotion(
  change: (depth: number) => void,
  start: () => void,
  land: () => void,
): HorizonMotion {
  let depth = 0,
    frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
  };
  function move(value: number) {
    const next = Math.min(1, Math.max(0, value));
    if (next === depth) return;
    if (!depth) start();
    depth = next;
    change(depth);
  }
  function travel(to: number, recenter = true) {
    stop();
    const from = depth,
      begin = performance.now();
    if (from > 0 && to === 0 && recenter) land();
    const duration = 1250 * Math.abs(to - from);
    if (!duration || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      move(to);
      return;
    }
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - begin) / duration));
      move(from + (to - from) * t * t * (3 - 2 * t));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  function bind(button: HTMLButtonElement, selected: () => boolean, choose: () => void) {
    let drag: { id: number; y: number; from: number; span: number } | undefined,
      moved = false;
    button.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      moved = false;
      if (!selected()) return;
      stop();
      button.setPointerCapture(e.pointerId);
      drag = {
        id: e.pointerId,
        y: e.clientY,
        from: depth,
        span: Math.max(92, window.innerHeight * 0.23),
      };
    });
    button.addEventListener('pointermove', (e) => {
      if (drag?.id !== e.pointerId) return;
      const dy = drag.y - e.clientY;
      if (!moved && Math.abs(dy) < 5) return;
      if (!moved && dy < 0 && drag.from > 0) land();
      moved = true;
      move(drag.from + dy / drag.span);
    });
    button.addEventListener('lostpointercapture', () => {
      drag = undefined;
    });
    button.addEventListener('click', (e) => {
      if (moved && e.detail !== 0) return;
      if (selected()) travel(depth < 0.5 ? 1 : 0);
      else choose();
    });
  }
  return {
    bind,
    travel,
    depth: () => depth,
    clear() {
      stop();
      move(0);
    },
  };
}
