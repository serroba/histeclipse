import type { Pose } from './volumeTracks';

interface Controls {
  pose: Pose;
  pause(): void;
  redraw(): void;
  zoom(factor: number): void;
  focus(x: number, y: number): void;
  reset: () => void;
}

function orbit(controls: Controls, dx: number, dy: number) {
  const p = controls.pose;
  p.yaw += dx;
  p.pitch = Math.min(Math.PI / 2, Math.max(-Math.PI / 2, p.pitch + dy));
  controls.redraw();
}

function keyboard(e: KeyboardEvent, controls: Controls) {
  const moves: Record<string, () => void> = {
    ArrowRight: () => {
      orbit(controls, 0.12, 0);
    },
    ArrowLeft: () => {
      orbit(controls, -0.12, 0);
    },
    ArrowUp: () => {
      orbit(controls, 0, -0.12);
    },
    ArrowDown: () => {
      orbit(controls, 0, 0.12);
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
  controls.pause();
  move();
}

export function bindVolume(canvas: HTMLCanvasElement, controls: Controls): void {
  const pointers = new Map<number, PointerEvent>();
  let start: PointerEvent | undefined;
  function span() {
    const [a, b] = pointers.values();
    return a && b ? Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) : 1;
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    controls.pause();
    canvas.setPointerCapture(e.pointerId);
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
    else orbit(controls, (e.clientX - last.clientX) * 0.006, (e.clientY - last.clientY) * 0.006);
  };
  canvas.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    if (start) controls.focus(e.clientX, e.clientY);
    start = undefined;
  };
  canvas.onlostpointercapture = canvas.onpointercancel = (e: PointerEvent) => {
    if (pointers.delete(e.pointerId)) start = undefined;
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    e.stopPropagation();
    controls.pause();
    controls.zoom(Math.exp(-e.deltaY * (e.deltaMode === 0 ? 0.002 : 0.035)));
  };
  canvas.onkeydown = (e) => {
    if (canvas.tabIndex === 0) keyboard(e, controls);
  };
}
