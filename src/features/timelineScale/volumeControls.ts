interface Controls {
  orbit(dx: number, dy: number): void;
  hold(active: boolean): void;
  zoom(factor: number): void;
  focus(x: number, y: number): void;
  reset: () => void;
}

function keyboard(e: KeyboardEvent, controls: Controls) {
  const moves: Record<string, () => void> = {
    ArrowRight: () => {
      controls.orbit(0.12, 0);
    },
    ArrowLeft: () => {
      controls.orbit(-0.12, 0);
    },
    ArrowUp: () => {
      controls.orbit(0, -0.12);
    },
    ArrowDown: () => {
      controls.orbit(0, 0.12);
    },
    '+': () => {
      controls.zoom(1.25);
    },
    '=': () => {
      controls.zoom(1.25);
    },
    '-': () => {
      controls.zoom(0.8);
    },
    Home: controls.reset,
  };
  const move = moves[e.key];
  if (!move || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault();
  e.stopPropagation();
  move();
}

export function bindVolume(canvas: HTMLElement, controls: Controls): void {
  const pointers = new Map<number, PointerEvent>();
  let start: PointerEvent | undefined;
  function span() {
    const [a, b] = pointers.values();
    return a && b ? Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) : 1;
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    if (pointers.size === 0) controls.hold(true);
    pointers.set(e.pointerId, e);
    start = pointers.size === 1 ? e : undefined;
  };
  canvas.onpointermove = (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    if (start && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) < 5) return;
    start = undefined;
    const old = span();
    pointers.set(e.pointerId, e);
    if (pointers.size > 1) controls.zoom(span() / old);
    else controls.orbit((e.clientX - last.clientX) * 0.006, (e.clientY - last.clientY) * 0.006);
  };
  function release(e: PointerEvent) {
    if (!pointers.delete(e.pointerId)) return;
    if (start && e.type === 'pointerup') controls.focus(e.clientX, e.clientY);
    start = undefined;
    if (pointers.size === 0) controls.hold(false);
  }
  canvas.onpointerup = canvas.onlostpointercapture = canvas.onpointercancel = release;
  canvas.onwheel = (e) => {
    e.preventDefault();
    e.stopPropagation();
    controls.zoom(Math.exp(-e.deltaY * (e.deltaMode === 0 ? 0.002 : 0.035)));
  };
  canvas.onkeydown = (e) => {
    if (canvas.tabIndex === 0) keyboard(e, controls);
  };
}
