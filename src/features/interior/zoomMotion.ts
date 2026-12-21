import type { OrthographicCamera } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Stage } from '../../stage/stage';

/** Wheel notches and clicks add to a single destination. Damping the distance in
 * log space keeps the apparent speed independent of frame rate and scale. Pinches
 * already supply continuous positions, so let OrbitControls track the fingers. */
export function zoomMotion(
  stage: Stage<OrthographicCamera>,
  controls: OrbitControls,
  reduced: MediaQueryList,
  apply: (level: number) => void,
  interrupt: () => void,
): { readonly zoom: (factor: number) => void; readonly cancel: () => void } {
  const { camera } = stage;
  let goal: number | undefined;
  let previous = 0;
  function cancel() {
    goal = undefined;
  }
  function step(now: number) {
    if (goal === undefined) return false;
    const dt = Math.max(0, now - previous);
    previous = now;
    const left = Math.log(camera.zoom / goal) * Math.exp(-dt / 53);
    const level = goal;
    const settled = Math.abs(left) < 0.0005;
    if (settled) cancel();
    apply(settled ? level : level * Math.exp(left));
    return true;
  }
  function zoom(factor: number) {
    interrupt();
    const current = goal ?? camera.zoom;
    // Stop momentum on a reversal so the view immediately follows the hand.
    const reversing = (current - camera.zoom) * (factor - 1) < 0;
    if (goal === undefined || reversing) previous = performance.now();
    const next = (reversing ? camera.zoom : current) * factor;
    goal = Math.min(controls.maxZoom, Math.max(controls.minZoom, next));
    if (reduced.matches) step(Infinity);
    else stage.invalidate();
  }
  function wheel(e: WheelEvent) {
    if (!e.deltaY) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const units = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 800 : 1;
    const amount = e.deltaY * units * (e.ctrlKey ? 0.009 : 0.00122);
    const speed = amount > 0 ? 1 + Math.max(0, Math.log(camera.zoom / 6)) : 1;
    zoom(Math.exp(-Math.max(-0.42, Math.min(0.42, amount)) * speed));
  }
  const canvas = stage.renderer.domElement;
  canvas.addEventListener('wheel', wheel, { capture: true, passive: false });
  controls.addEventListener('start', cancel);
  stage.add({
    step,
    dispose() {
      canvas.removeEventListener('wheel', wheel, true);
      controls.removeEventListener('start', cancel);
    },
  });
  return { cancel, zoom };
}
